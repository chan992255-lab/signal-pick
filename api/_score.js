// 종목 점수 계산 (src/lib/engine.ts 의 확률 엔진과 같은 신호·가중치)
// 실제 일봉·거래량·뉴스 감성만 입력으로 받는다.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function sma(candles, n) {
  if (candles.length < n) return null;
  let sum = 0;
  for (let i = candles.length - n; i < candles.length; i++) sum += candles[i].c;
  return sum / n;
}

export function rsi14(candles) {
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

function pctChange(candles, n) {
  if (candles.length < n + 1) return null;
  const a = candles[candles.length - 1 - n].c;
  const b = candles[candles.length - 1].c;
  if (!a) return null;
  return ((b - a) / a) * 100;
}

function volatility(candles, n = 20) {
  if (candles.length < n + 1) return null;
  const rets = [];
  for (let i = candles.length - n; i < candles.length; i++) {
    const prev = candles[i - 1]?.c;
    if (prev) rets.push((candles[i].c - prev) / prev);
  }
  if (!rets.length) return null;
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
  const varc = rets.reduce((a, b) => a + (b - mean) ** 2, 0) / rets.length;
  return Math.sqrt(varc) * 100;
}

function volumeRatio(candles) {
  if (candles.length < 21) return null;
  const last5 = candles.slice(-5).reduce((a, c) => a + c.v, 0) / 5;
  const prev20 = candles.slice(-20).reduce((a, c) => a + c.v, 0) / 20;
  if (!prev20) return null;
  return last5 / prev20;
}

export function scoreStock(candles, sentimentScore, newsCount, horizon = 'short') {
  const clean = (candles || []).filter((c) => typeof c.c === 'number' && c.c > 0);
  if (clean.length < 30) return null;

  const price = clean[clean.length - 1].c;
  const ma5 = sma(clean, 5);
  const ma20 = sma(clean, 20);
  const ma60 = sma(clean, 60);
  const rsi = rsi14(clean);
  const mom5 = pctChange(clean, 5);
  const mom20 = pctChange(clean, 20);
  const volRatio = volumeRatio(clean);
  const vol = volatility(clean, 20);
  const newsScore = sentimentScore || 0;

  let trend = 'flat';
  if (ma5 && ma20) {
    const gap = ((ma5 - ma20) / ma20) * 100;
    if (gap > 0.4) trend = 'up';
    else if (gap < -0.4) trend = 'down';
  }

  const posMa20 = ma20 ? ((price - ma20) / ma20) * 100 : null;
  const signals = [];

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

  if (posMa20 !== null) signals.push({ key: 'ma20pos', score: clamp(posMa20 / 4, -1, 1), weight: 0.13 });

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

  if (mom5 !== null) signals.push({ key: 'mom5', score: clamp(mom5 / 6, -1, 1), weight: horizon === 'short' ? 0.2 : 0.13 });
  if (mom20 !== null) signals.push({ key: 'mom20', score: clamp(mom20 / 13, -1, 1), weight: horizon === 'short' ? 0.07 : 0.15 });

  if (volRatio !== null && mom5 !== null) {
    const dir = mom5 >= 0 ? 1 : -1;
    const strength = clamp((volRatio - 1) / 0.8, -1, 1);
    signals.push({ key: 'volume', score: dir * Math.abs(strength) * (strength > 0 ? 1 : 0.5), weight: 0.08 });
  }

  if (newsCount >= 3) {
    signals.push({ key: 'news', score: clamp(newsScore * 1.15, -1, 1), weight: horizon === 'short' ? 0.2 : 0.27 });
  } else if (newsCount > 0) {
    signals.push({ key: 'news', score: clamp(newsScore, -1, 1), weight: 0.1 });
  }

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

  return {
    up,
    down: 100 - up,
    trend,
    price,
    indicators: {
      ma5: ma5 ?? null,
      ma20: ma20 ?? null,
      ma60: ma60 ?? null,
      rsi: rsi !== null ? Number(rsi.toFixed(1)) : null,
      mom5: mom5 !== null ? Number(mom5.toFixed(2)) : null,
      mom20: mom20 !== null ? Number(mom20.toFixed(2)) : null,
      volRatio: volRatio !== null ? Number(volRatio.toFixed(2)) : null,
      volatility: vol !== null ? Number(vol.toFixed(2)) : null,
    },
    newsScore: Number(newsScore.toFixed(3)),
  };
}

export function rangeOf(candles, n = 20) {
  const win = (candles || []).slice(-n);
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
