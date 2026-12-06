import type { Analysis, Candle, NewsPayload } from './engine';
import { formatPrice } from './format';

export type ForecastPoint = { day: number; price: number; lo: number; hi: number };

export type TradeTiming = {
  stance: 'buy' | 'dip' | 'hold' | 'sell';
  stanceLabel: string;
  tone: 'up' | 'down' | 'neutral';
  price: number;
  currency: string;
  support: number | null;
  resistance: number | null;
  buyZone: { low: number; high: number } | null;
  sellTarget: number | null;
  stopLine: number | null;
  reasons: string[];
  forecast: {
    points: ForecastPoint[];
    days: number;
    endPrice: number;
    summary: string;
    direction: 'up' | 'down' | 'flat';
  };
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const round = (v: number, currency: string) => (currency === 'KRW' ? Math.round(v) : Math.round(v * 100) / 100);

function rangeOf(candles: Candle[], n = 20) {
  const win = candles.slice(-n);
  if (!win.length) return { low: null, high: null };
  let low = Infinity;
  let high = -Infinity;
  for (const c of win) {
    const l = typeof c.l === 'number' ? c.l : c.c;
    const h = typeof c.h === 'number' ? c.h : c.c;
    if (l < low) low = l;
    if (h > high) high = h;
  }
  return { low: isFinite(low) ? low : null, high: isFinite(high) ? high : null };
}

/**
 * 실제 일봉·거래량·뉴스 감성에서만 계산한 매수·매도 참고 구간과 예상 흐름.
 * 확률 엔진(analyze)과 같은 지표를 입력으로 받아 서로 어긋나지 않게 한다.
 */
export function buildTiming(
  candles: Candle[],
  analysis: Analysis,
  news: NewsPayload | null,
  currency = 'KRW'
): TradeTiming | null {
  const clean = candles.filter((c) => typeof c.c === 'number' && c.c > 0);
  if (clean.length < 21) return null;

  const price = clean[clean.length - 1].c;
  const { ma5, ma20, ma60, rsi, mom5, mom20, volRatio, volatility, trend } = analysis.indicators;
  const { low: support, high: resistance } = rangeOf(clean, 20);
  const posMa20 = ma20 ? ((price - ma20) / ma20) * 100 : null;
  const newsCount = news?.sentiment?.total ?? 0;
  const positive = news?.sentiment?.positive ?? 0;
  const negative = news?.sentiment?.negative ?? 0;

  // ── 현재 포지션 판단 근거: 과열 구간 ──
  const overbought = (rsi !== null && rsi >= 70) || (posMa20 !== null && posMa20 >= 9);

  // ── 예상 일간 드리프트: 모멘텀 + 20일선 이격 되돌림 + 뉴스 감성 + 과열도 ──
  let drift = ((mom5 ?? 0) / 5) * 0.45 + ((mom20 ?? 0) / 20) * 0.55;
  drift = clamp(drift, -0.9, 0.9);
  if (newsCount >= 3) drift += clamp(analysis.newsScore * 0.3, -0.35, 0.35);
  if (posMa20 !== null) drift += clamp(-posMa20 * 0.035, -0.55, 0.45);
  if (rsi !== null) {
    if (rsi >= 70) drift -= 0.12;
    else if (rsi <= 30) drift += 0.12;
  }
  // 과열 구간에서는 추세 지속보다 되돌림을 크게 본다 (매도 검토 판단과 같은 방향)
  if (overbought) drift = Math.min(drift, 0.05) - 0.08;
  drift = clamp(drift, -0.9, 0.9);

  // ── 현재 포지션 판단 (예상 흐름과 같은 근거로 결정) ──
  let stance: TradeTiming['stance'];
  if (overbought) stance = 'sell';
  else if (ma20 && price <= ma20 * 1.012 && analysis.up >= 55 && drift >= -0.05) stance = 'buy';
  else if (rsi !== null && rsi <= 40 && analysis.up >= 50 && drift >= -0.05) stance = 'buy';
  else if (drift <= -0.05 && (posMa20 === null || posMa20 > 2)) stance = 'dip';
  else if (trend === 'up' && ma5 && price < ma5 && analysis.up >= 47) stance = 'dip';
  else if (posMa20 !== null && posMa20 < 0 && analysis.up < 47) stance = 'dip';
  else stance = 'hold';

  const stanceLabel =
    stance === 'buy' ? '분할 매수 구간' : stance === 'dip' ? '눌림목 매수 대기' : stance === 'sell' ? '차익 실현(매도) 검토' : '보유·관망';
  const tone: TradeTiming['tone'] = stance === 'buy' ? 'up' : stance === 'sell' ? 'down' : 'neutral';

  // ── 매수 참고 구간 (지지선·20일선 기준) ──
  const base = support ?? price * 0.95;
  let zoneLow = Math.max(base, (ma20 ?? base) * 0.975);
  let zoneHigh = Math.min(price, (ma20 ?? price) * 1.012);
  if (!(zoneLow < zoneHigh)) {
    zoneLow = base * 0.998;
    zoneHigh = base * 1.02;
  }
  if (zoneHigh > price) zoneHigh = price;
  if (zoneLow >= zoneHigh) {
    zoneLow = price * 0.965;
    zoneHigh = price * 0.995;
  }
  const buyZone = { low: round(zoneLow, currency), high: round(zoneHigh, currency) };

  // ── 1차 목표 매도가 / 추세 이탈 주의선 ──
  const target = resistance && resistance > price * 1.02 ? resistance : price * 1.045;
  const sellTarget = round(target, currency);
  const stopCandidates = [base * 0.985];
  if (ma20) stopCandidates.push(ma20 * 0.96);
  const belowPrice = stopCandidates.filter((v) => v < price * 0.985);
  const stopBase = belowPrice.length ? Math.max(...belowPrice) : price * 0.95;
  const stopLine = round(stopBase, currency);

  // ── 근거 (실제 수치) ──
  const fmt = (v: number | null | undefined) => (v === null || v === undefined ? '-' : formatPrice(v, currency));
  const rsiText = rsi !== null ? `RSI ${rsi.toFixed(0)}` : 'RSI -';
  const gapText = posMa20 !== null ? `20일선 대비 ${posMa20 >= 0 ? '+' : ''}${posMa20.toFixed(1)}%` : '20일선 -';
  const momText = mom5 !== null ? `5일 ${mom5 >= 0 ? '+' : ''}${mom5.toFixed(1)}%` : '5일 -';
  const reasons = [
    `5일선 ${fmt(ma5)} · 20일선 ${fmt(ma20)} · 60일선 ${fmt(ma60)} — ${gapText}, ${rsiText}`,
    `${momText} · 거래량 20일 평균의 ${volRatio ? volRatio.toFixed(2) : '-'}배 · 뉴스 ${newsCount}건(긍정 ${positive}·부정 ${negative})`,
  ];

  // ── 예상 흐름 (5~15거래일) ──
  const volPct = clamp(volatility ?? 1.8, 0.6, 6);
  const points: ForecastPoint[] = [];
  for (let d = 1; d <= 15; d += 1) {
    const mid = price * Math.pow(1 + drift / 100, d);
    const band = price * (volPct / 100) * Math.sqrt(d) * 0.9;
    points.push({
      day: d,
      price: round(mid, currency),
      lo: round(Math.max(0, mid - band), currency),
      hi: round(mid + band, currency),
    });
  }
  const endPrice = points[points.length - 1].price;

  let days = 15;
  let direction: 'up' | 'down' | 'flat' = 'flat';
  let summary: string;
  if (drift >= 0.03) {
    const needed = Math.round(((target / price - 1) * 100) / drift);
    if (needed <= 15) {
      days = clamp(needed, 4, 15);
      summary = `현재 모멘텀 기준 약 ${days}거래일 내 ${fmt(target)} 부근까지 단기 상승 여력이 있어 보여요 (데이터 기반 추정)`;
    } else {
      days = 15;
      summary = `현재 모멘텀 기준 2주 내 ${fmt(endPrice)} 부근까지 완만한 상승 흐름이 예상돼요 (데이터 기반 추정)`;
    }
    direction = 'up';
  } else if (drift <= -0.03) {
    const levels = [support, ma20].filter((v): v is number => v !== null && v < price * 0.995);
    const key = levels.length ? Math.max(...levels) : price * 0.95;
    const needed = Math.round(((1 - key / price) * 100) / Math.abs(drift));
    if (needed <= 15) {
      days = clamp(needed, 4, 15);
      summary = `현재 모멘텀 기준 약 ${days}거래일 내 ${fmt(key)} 부근 조정 가능성이 있어 보여요 (데이터 기반 추정)`;
    } else {
      days = 15;
      summary = `현재 모멘텀 기준 단기 조정 시 ${fmt(key)} 부근이 1차 지지선으로 보여요 (데이터 기반 추정)`;
    }
    direction = 'down';
  } else {
    summary = `현재 모멘텀 기준 약 2주간 ${fmt(price * 0.97)}~${fmt(price * 1.03)} 박스권 흐름이 예상돼요 (데이터 기반 추정)`;
  }

  return {
    stance,
    stanceLabel,
    tone,
    price,
    currency,
    support: support === null ? null : round(support, currency),
    resistance: resistance === null ? null : round(resistance, currency),
    buyZone,
    sellTarget,
    stopLine,
    reasons,
    forecast: { points, days, endPrice, summary, direction },
  };
}
