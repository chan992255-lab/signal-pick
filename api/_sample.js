// 네트워크 실패 시 사용할 결정적 샘플 시세 생성기 (종목별로 항상 같은 모양)
function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BASE_PRICE = {
  '005930.KS': 72400,
  '000660.KS': 198500,
  '373220.KS': 412000,
  '005380.KS': 245000,
  '000270.KS': 104500,
  '035420.KS': 213000,
  '035720.KS': 48200,
  '068270.KS': 182500,
  NVDA: 183.4,
  AAPL: 247.8,
  TSLA: 421.6,
  MSFT: 489.2,
};

export function sampleSeries(symbol, interval = '1d', range = '1y') {
  const seed = hashSeed(symbol + interval + range);
  const rnd = mulberry32(seed);
  const base = BASE_PRICE[symbol] || 10000 + (seed % 90000);
  const krw = /\.(KS|KQ)$/.test(symbol);
  const minute = interval.endsWith('m') || interval.endsWith('h');

  const countMap = { '1d': 78, '5d': 65, '1mo': 22, '3mo': 64, '6mo': 128, '1y': 250, '2y': 500 };
  const n = minute ? (range === '1d' ? 78 : 65) : countMap[range] || 250;

  const stepMs = minute
    ? (interval === '5m' ? 5 : interval === '15m' ? 15 : 60) * 60 * 1000
    : 24 * 3600 * 1000;
  const now = Date.now();
  const start = now - n * stepMs;

  const candles = [];
  let price = base * (0.82 + rnd() * 0.18);
  const drift = (rnd() - 0.44) * 0.0022;
  const vol = krw ? 0.012 + rnd() * 0.012 : 0.016 + rnd() * 0.016;

  for (let i = 0; i < n; i++) {
    const shock = (rnd() - 0.5) * 2;
    const ret = drift + shock * vol;
    const open = price;
    const close = Math.max(open * (1 + ret), open * 0.9);
    const high = Math.max(open, close) * (1 + rnd() * vol * 0.6);
    const low = Math.min(open, close) * (1 - rnd() * vol * 0.6);
    const volume = Math.round((krw ? 6e6 : 2.4e7) * (0.5 + rnd() * 1.6) * (1 + Math.abs(ret) * 12));
    candles.push({
      t: Math.round((start + i * stepMs) / 1000),
      o: round(open, krw),
      h: round(high, krw),
      l: round(low, krw),
      c: round(close, krw),
      v: volume,
    });
    price = close;
  }

  const last = candles[candles.length - 1];
  const prev = candles[candles.length - 2] || last;
  return {
    candles,
    quote: {
      price: last.c,
      prevClose: prev.c,
      change: round(last.c - prev.c, krw),
      changePct: Number((((last.c - prev.c) / prev.c) * 100).toFixed(2)),
      open: last.o,
      high: last.h,
      low: last.l,
      volume: last.v,
      dayHigh: Math.max(...candles.slice(-20).map((c) => c.h)),
      dayLow: Math.min(...candles.slice(-20).map((c) => c.l)),
    },
  };
}

function round(v, krw) {
  return krw ? Math.round(v) : Number(v.toFixed(2));
}
