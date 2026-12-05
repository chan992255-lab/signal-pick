export type Candle = { t: number; o: number; h: number; l: number; c: number; v: number };

export type Quote = {
  price: number;
  prevClose: number;
  change: number;
  changePct: number;
  open: number | null;
  high: number | null;
  low: number | null;
  volume: number;
  currency: string;
  exchange: string;
  marketState: string;
  fiftyTwoHigh: number | null;
  fiftyTwoLow: number | null;
  regularMarketTime: number | null;
  timezone: string;
};

export type NewsItem = {
  title: string;
  link: string;
  source: string;
  publishedAt: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  rawScore: number;
  hits: { word: string; weight: number; tone: string }[];
};

export type NewsPayload = {
  ok: boolean;
  source: 'live' | 'unavailable';
  items: NewsItem[];
  summary: string[];
  sentiment: {
    score: number;
    positive: number;
    negative: number;
    neutral: number;
    total: number;
    keywords: { word: string; tone: string; n: number }[];
  };
};

export type Horizon = 'short' | 'mid';

export type Reason = {
  tone: 'positive' | 'negative' | 'neutral';
  tag: string;
  title: string;
  detail: string;
  strength: number;
};

export type Analysis = {
  horizon: Horizon;
  up: number;
  down: number;
  summary: string;
  confidence: '높음' | '보통' | '낮음';
  reasons: Reason[];
  indicators: {
    ma5: number | null;
    ma20: number | null;
    ma60: number | null;
    rsi: number | null;
    mom5: number | null;
    mom20: number | null;
    volRatio: number | null;
    volatility: number | null;
    trend: 'up' | 'down' | 'flat';
  };
  newsScore: number;
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function sma(candles: Candle[], n: number, end = candles.length): number | null {
  if (candles.length < n) return null;
  let sum = 0;
  for (let i = end - n; i < end; i++) sum += candles[i].c;
  return sum / n;
}

export function rsi14(candles: Candle[]): number | null {
  if (candles.length < 16) return null;
  let gain = 0;
  let loss = 0;
  for (let i = candles.length - 14; i < candles.length; i++) {
    const diff = candles[i].c - candles[i - 1].c;
    if (diff >= 0) gain += diff;
    else loss -= diff;
  }
  if (gain + loss === 0) return 50;
  const rs = gain / Math.max(loss, 1e-9);
  return 100 - 100 / (1 + rs);
}

function pctChange(candles: Candle[], n: number): number | null {
  if (candles.length < n + 1) return null;
  const a = candles[candles.length - 1 - n].c;
  const b = candles[candles.length - 1].c;
  if (!a) return null;
  return ((b - a) / a) * 100;
}

function volatility(candles: Candle[], n = 20): number | null {
  if (candles.length < n + 1) return null;
  const rets: number[] = [];
  for (let i = candles.length - n; i < candles.length; i++) {
    const prev = candles[i - 1]?.c;
    if (prev) rets.push((candles[i].c - prev) / prev);
  }
  if (!rets.length) return null;
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
  const varc = rets.reduce((a, b) => a + (b - mean) ** 2, 0) / rets.length;
  return Math.sqrt(varc) * 100;
}

function volumeRatio(candles: Candle[]): number | null {
  if (candles.length < 21) return null;
  const last5 = candles.slice(-5).reduce((a, c) => a + c.v, 0) / 5;
  const prev20 = candles.slice(-20).reduce((a, c) => a + c.v, 0) / 20;
  if (!prev20) return null;
  return last5 / prev20;
}

export function analyze(candles: Candle[], news: NewsPayload | null, horizon: Horizon, currency = 'KRW'): Analysis {
  const clean = candles.filter((c) => typeof c.c === 'number' && c.c > 0);
  const price = clean[clean.length - 1]?.c ?? 0;
  const ma5 = sma(clean, 5);
  const ma20 = sma(clean, 20);
  const ma60 = sma(clean, 60);
  const rsi = rsi14(clean);
  const mom5 = pctChange(clean, 5);
  const mom20 = pctChange(clean, 20);
  const volRatio = volumeRatio(clean);
  const vol = volatility(clean, 20);
  const newsScore = news?.sentiment?.score ?? 0;
  const newsCount = news?.sentiment?.total ?? 0;

  let trend: 'up' | 'down' | 'flat' = 'flat';
  if (ma5 && ma20) {
    const gap = ((ma5 - ma20) / ma20) * 100;
    if (gap > 0.4) trend = 'up';
    else if (gap < -0.4) trend = 'down';
  }

  const posMa20 = ma20 ? ((price - ma20) / ma20) * 100 : null;
  const signals: { key: string; score: number; weight: number }[] = [];

  // 1) 이동평균 배열
  if (ma5 && ma20 && ma60) {
    let s = 0;
    if (ma5 > ma20) s += 0.6;
    else s -= 0.6;
    if (ma20 > ma60) s += 0.4;
    else s -= 0.4;
    signals.push({ key: 'ma', score: clamp(s, -1, 1), weight: horizon === 'short' ? 0.22 : 0.2 });
  } else if (ma5 && ma20) {
    signals.push({ key: 'ma', score: ma5 > ma20 ? 0.7 : -0.7, weight: 0.18 });
  }

  // 2) 현재가 위치 (20일선)
  if (posMa20 !== null) {
    signals.push({ key: 'ma20pos', score: clamp(posMa20 / 4, -1, 1), weight: 0.13 });
  }

  // 3) RSI
  if (rsi !== null) {
    let s = 0;
    if (rsi < 30) s = 0.85;
    else if (rsi < 42) s = 0.4;
    else if (rsi <= 56) s = 0;
    else if (rsi <= 66) s = -0.25;
    else if (rsi <= 74) s = -0.55;
    else s = -0.9;
    signals.push({ key: 'rsi', score: s, weight: horizon === 'short' ? 0.16 : 0.1 });
  }

  // 4) 모멘텀
  if (mom5 !== null) signals.push({ key: 'mom5', score: clamp(mom5 / 6, -1, 1), weight: horizon === 'short' ? 0.2 : 0.13 });
  if (mom20 !== null) signals.push({ key: 'mom20', score: clamp(mom20 / 13, -1, 1), weight: horizon === 'short' ? 0.07 : 0.15 });

  // 5) 거래량 (최근 움직임과 같은 방향일 때 의미)
  if (volRatio !== null && mom5 !== null) {
    const dir = mom5 >= 0 ? 1 : -1;
    const strength = clamp((volRatio - 1) / 0.8, -1, 1);
    signals.push({ key: 'volume', score: dir * Math.abs(strength) * (strength > 0 ? 1 : 0.5), weight: 0.08 });
  }

  // 6) 뉴스 감성
  if (newsCount >= 3) {
    signals.push({ key: 'news', score: clamp(newsScore * 1.15, -1, 1), weight: horizon === 'short' ? 0.2 : 0.27 });
  } else if (newsCount > 0) {
    signals.push({ key: 'news', score: clamp(newsScore, -1, 1), weight: 0.1 });
  }

  // 7) 변동성 (높으면 방향 확신을 낮춘다)
  if (vol !== null) {
    const s = vol > 4 ? -0.45 : vol > 2.9 ? -0.2 : vol < 1.4 ? 0.15 : 0;
    signals.push({ key: 'vol', score: s, weight: 0.06 });
  }

  const weightSum = signals.reduce((a, s) => a + s.weight, 0) || 1;
  const zRaw = signals.reduce((a, s) => a + s.score * s.weight, 0) / weightSum;
  const k = horizon === 'short' ? 3.4 : 3.1;
  let p = 1 / (1 + Math.exp(-zRaw * k));
  p = clamp(p, 0.24, 0.76);
  const up = Math.round(p * 100);
  const down = 100 - up;

  const reasons = buildReasons({
    horizon,
    price,
    ma5,
    ma20,
    ma60,
    rsi,
    mom5,
    mom20,
    volRatio,
    vol,
    posMa20,
    newsScore,
    newsCount,
    news,
    trend,
    signals,
    weightSum,
    currency,
  });

  const diff = Math.abs(up - 50);
  let confidence: Analysis['confidence'] = diff >= 14 ? '높음' : diff >= 6 ? '보통' : '낮음';
  if (news?.source === 'unavailable') confidence = confidence === '높음' ? '보통' : '낮음';

  return {
    horizon,
    up,
    down,
    summary: summaryLine(up, horizon, trend, newsScore, newsCount),
    confidence,
    reasons,
    indicators: {
      ma5: ma5 ?? null,
      ma20: ma20 ?? null,
      ma60: ma60 ?? null,
      rsi: rsi !== null ? Number(rsi.toFixed(1)) : null,
      mom5: mom5 !== null ? Number(mom5.toFixed(2)) : null,
      mom20: mom20 !== null ? Number(mom20.toFixed(2)) : null,
      volRatio: volRatio !== null ? Number(volRatio.toFixed(2)) : null,
      volatility: vol !== null ? Number(vol.toFixed(2)) : null,
      trend,
    },
    newsScore: Number(newsScore.toFixed(3)),
  };
}

function summaryLine(up: number, horizon: Horizon, trend: string, newsScore: number, newsCount: number) {
  const h = horizon === 'short' ? '단기' : '한 달';
  const newsTone = newsCount < 3 ? 'neutral' : newsScore > 0.18 ? 'positive' : newsScore < -0.18 ? 'negative' : 'neutral';
  if (up >= 62) {
    if (trend === 'up' && newsTone === 'positive') return `${h} 모멘텀과 뉴스 흐름이 모두 긍정적이에요`;
    if (trend === 'up') return `${h} 추세가 살아 있고 매수세가 우위예요`;
    return `뉴스 흐름이 좋아 ${h} 반등 기대가 커요`;
  }
  if (up >= 53) return `${h} 기준으로 상승 신호가 조금 더 우세해요`;
  if (up > 47) return `${h} 방향성은 아직 뚜렷하지 않아요`;
  if (up > 38) return `${h} 기준으로 하락 신호가 조금 더 우세해요`;
  if (trend === 'down' && newsTone === 'negative') return `${h} 추세와 뉴스 모두 부담이에요`;
  return `${h} 흐름이 약해 조정 가능성이 보여요`;
}

function buildReasons(ctx: {
  horizon: Horizon;
  price: number;
  ma5: number | null;
  ma20: number | null;
  ma60: number | null;
  rsi: number | null;
  mom5: number | null;
  mom20: number | null;
  volRatio: number | null;
  vol: number | null;
  posMa20: number | null;
  newsScore: number;
  newsCount: number;
  news: NewsPayload | null;
  trend: string;
  signals: { key: string; score: number; weight: number }[];
  weightSum: number;
  currency: string;
}): Reason[] {
  const { price, ma5, ma20, ma60, rsi, mom5, mom20, volRatio, vol, posMa20, newsScore, newsCount, news, signals, weightSum, currency } = ctx;
  const money = (v: number) =>
    currency === 'KRW' ? `${Math.round(v).toLocaleString('ko-KR')}원` : `$${v.toFixed(2)}`;
  const out: Reason[] = [];
  const rank = (key: string) => {
    const s = signals.find((x) => x.key === key);
    return s ? (s.score * s.weight) / weightSum : 0;
  };

  if (ma5 && ma20 && ma60) {
    const gap = ((ma5 - ma20) / ma20) * 100;
    const aligned = ma5 > ma20 && ma20 > ma60;
    const reversed = ma5 < ma20 && ma20 < ma60;
    out.push({
      tone: aligned ? 'positive' : reversed ? 'negative' : 'neutral',
      tag: '차트 신호',
      title: aligned ? '이동평균선이 정배열이에요' : reversed ? '이동평균선이 역배열이에요' : '이동평균선이 엇갈려 있어요',
      detail: `5일선 ${money(ma5)} · 20일선 ${money(ma20)} · 60일선 ${money(ma60)}. 5일선이 20일선보다 ${Math.abs(gap).toFixed(2)}% ${gap >= 0 ? '위' : '아래'}에 있어요.`,
      strength: rank('ma') * 100,
    });
  }

  if (mom5 !== null) {
    out.push({
      tone: mom5 > 0.8 ? 'positive' : mom5 < -0.8 ? 'negative' : 'neutral',
      tag: '가격 흐름',
      title: mom5 >= 0 ? `최근 5거래일 ${mom5.toFixed(2)}% 상승` : `최근 5거래일 ${Math.abs(mom5).toFixed(2)}% 하락`,
      detail: `현재가 ${money(price)}. 20일 수익률은 ${mom20 !== null ? `${mom20 >= 0 ? '+' : ''}${mom20.toFixed(2)}%` : '-'}이고, 20일선 대비 ${posMa20 !== null ? `${posMa20 >= 0 ? '+' : ''}${posMa20.toFixed(2)}%` : '-'} 위치예요.`,
      strength: rank('mom5') * 100,
    });
  }

  if (rsi !== null) {
    const tone = rsi < 35 ? 'positive' : rsi > 68 ? 'negative' : 'neutral';
    out.push({
      tone,
      tag: '과열도',
      title:
        rsi >= 70
          ? `RSI ${rsi.toFixed(0)} · 단기 과열 구간`
          : rsi <= 30
            ? `RSI ${rsi.toFixed(0)} · 과매도 구간`
            : `RSI ${rsi.toFixed(0)} · ${rsi > 55 ? '상승 우위' : rsi < 45 ? '하락 우위' : '중립'} 구간`,
      detail:
        rsi >= 70
          ? '단기간 많이 올라 차익 실현 매물이 나올 수 있는 자리예요.'
          : rsi <= 30
            ? '많이 빠진 자리라 기술적 반등이 나올 수 있어요.'
            : '과열도가 극단으로 치우치지 않아 추세가 이어질 여지가 있어요.',
      strength: rank('rsi') * 100,
    });
  }

  if (newsCount >= 3 && news) {
    const { positive, negative, neutral } = news.sentiment;
    out.push({
      tone: newsScore > 0.15 ? 'positive' : newsScore < -0.15 ? 'negative' : 'neutral',
      tag: '뉴스 흐름',
      title:
        newsScore > 0.15
          ? '최근 뉴스가 호재 위주예요'
          : newsScore < -0.15
            ? '최근 뉴스에 악재가 섞여 있어요'
            : '뉴스는 중립에 가까워요',
      detail: `최근 뉴스 ${newsCount}건 중 긍정 ${positive} · 부정 ${negative} · 중립 ${neutral}. ${
        news.sentiment.keywords.length ? `키워드: ${news.sentiment.keywords.map((k) => k.word).join(', ')}` : ''
      }`.trim(),
      strength: rank('news') * 100,
    });
  } else {
    out.push({
      tone: 'neutral',
      tag: '뉴스 흐름',
      title: '뉴스 신호가 충분하지 않아요',
      detail: '최근 뉴스를 3건 이상 확보하지 못해 차트 지표 중심으로 확률을 계산했어요.',
      strength: 0,
    });
  }

  if (volRatio !== null && vol !== null) {
    out.push({
      tone: volRatio > 1.3 ? 'positive' : volRatio < 0.7 ? 'negative' : 'neutral',
      tag: '수급·변동성',
      title:
        volRatio > 1.3
          ? `거래량이 20일 평균의 ${volRatio.toFixed(2)}배`
          : volRatio < 0.7
            ? `거래량이 20일 평균의 ${volRatio.toFixed(2)}배로 줄었어요`
            : '거래량은 평소 수준이에요',
      detail: `최근 20일 하루 변동성은 ±${vol.toFixed(2)}% 수준이에요. ${
        volRatio > 1.3 ? '관심이 실리면서 움직임이 커진 구간이에요.' : volRatio < 0.7 ? '방향을 정하기 전 관망세로 볼 수 있어요.' : ''
      }`.trim(),
      strength: rank('volume') * 100,
    });
  }

  const byStrength = out.filter((r) => r.tone !== 'neutral' || r.strength === 0).sort((a, b) => Math.abs(b.strength) - Math.abs(a.strength));
  const picked: Reason[] = [];
  for (const r of byStrength) {
    if (picked.length >= 4) break;
    picked.push(r);
  }
  if (picked.length < 3) {
    for (const r of out) {
      if (picked.length >= 3) break;
      if (!picked.includes(r)) picked.push(r);
    }
  }
  return picked.slice(0, 4);
}
