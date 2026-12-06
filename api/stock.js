import { sampleSeries } from './_sample.js';
import { displayName } from './_stocks.js';
import { fetchDaily, fetchMinuteCandles, fetchQuote, isKrSymbol } from './_naver.js';

const RANGES = new Set(['1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y', 'max']);
const INTERVALS = new Set(['1m', '5m', '15m', '30m', '60m', '1d', '1wk', '1mo']);

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

const DAILY_COUNT = { '1d': 2, '5d': 6, '1mo': 24, '3mo': 66, '6mo': 130, '1y': 252, '2y': 500, '5y': 1000, max: 1300 };

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=180');
  res.end(JSON.stringify(body));
}

function cleanSymbol(raw) {
  const s = String(raw || '').trim().toUpperCase();
  if (!/^[A-Z0-9.^=-]{1,20}$/.test(s)) return null;
  return s;
}

function mergeQuote(candles, quote) {
  if (!quote?.price || !candles.length) return candles;
  const last = candles[candles.length - 1];
  const d = quote.regularMarketTime ? new Date(quote.regularMarketTime * 1000) : null;
  const sameDay = d
    ? Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 1000) === last.t
    : true;
  if (sameDay) {
    last.c = quote.price;
    last.h = quote.high ? Math.max(last.h, quote.high, quote.price) : Math.max(last.h, quote.price);
    last.l = quote.low ? Math.min(last.l, quote.low, quote.price) : Math.min(last.l, quote.price);
    if (quote.volume) last.v = Math.max(last.v || 0, quote.volume);
    return candles;
  }
  candles.push({
    t: last.t + 86400,
    o: quote.open ?? quote.price,
    h: quote.high ?? quote.price,
    l: quote.low ?? quote.price,
    c: quote.price,
    v: quote.volume || 0,
  });
  return candles;
}

function sliceSessions(candles, n) {
  if (!candles.length) return candles;
  const days = [];
  for (let i = candles.length - 1; i >= 0; i--) {
    const d = new Date((candles[i].t + 9 * 3600) * 1000);
    const key = `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}`;
    if (!days.includes(key)) days.push(key);
    if (days.length > n) return candles.slice(i + 1);
  }
  return candles;
}

function quoteFromCandles(candles, currency) {
  const last = candles[candles.length - 1];
  const prev = candles[candles.length - 2] || last;
  const change = last.c - prev.c;
  return {
    price: last.c,
    prevClose: prev.c,
    change: Number(change.toFixed(currency === 'KRW' ? 0 : 2)),
    changePct: prev.c ? Number(((change / prev.c) * 100).toFixed(2)) : 0,
    open: last.o,
    high: last.h,
    low: last.l,
    volume: last.v,
    currency,
    exchange: currency === 'KRW' ? 'KRX' : 'NASDAQ',
    marketState: 'CLOSED',
    regularMarketTime: last.t,
    timezone: currency === 'KRW' ? 'Asia/Seoul' : 'America/New_York',
  };
}

async function fromNaver(symbol, range, interval) {
  const daily = await fetchDaily(symbol);
  let quote = null;
  try {
    quote = await fetchQuote(symbol);
  } catch {
    quote = null;
  }
  const currency = isKrSymbol(symbol) ? 'KRW' : 'USD';
  if (!quote) quote = quoteFromCandles(daily, currency);

  let candles;
  let usedInterval = interval;
  const minuteMinutes = { '1m': 1, '5m': 5, '15m': 15, '30m': 30, '60m': 60 };

  if (minuteMinutes[interval]) {
    let minute = [];
    try {
      minute = await fetchMinuteCandles(symbol, minuteMinutes[interval], range === '1d' ? 1 : 5);
    } catch {
      minute = [];
    }
    if (minute.length) {
      candles = range === '1d' ? sliceSessions(minute, 1) : sliceSessions(minute, 5);
    } else {
      candles = daily.slice(-(range === '1d' ? 24 : 6));
      usedInterval = '1d';
    }
  } else if (interval === '1wk') {
    const weekly = [];
    const sorted = daily.slice();
    for (let i = 0; i < sorted.length; i += 5) {
      const group = sorted.slice(i, i + 5);
      weekly.push({
        t: group[0].t,
        o: group[0].o,
        h: Math.max(...group.map((g) => g.h)),
        l: Math.min(...group.map((g) => g.l)),
        c: group[group.length - 1].c,
        v: group.reduce((a, g) => a + (g.v || 0), 0),
      });
    }
    candles = weekly.slice(-Math.ceil((DAILY_COUNT[range] || 250) / 5));
  } else {
    candles = daily.slice(-(DAILY_COUNT[range] || 250));
    mergeQuote(candles, quote);
  }

  const last250 = daily.slice(-250);
  const high52 = Math.max(...last250.map((c) => c.h));
  const low52 = Math.min(...last250.map((c) => c.l));

  return {
    ok: true,
    source: 'live',
    isSample: false,
    feed: 'market',
    symbol,
    name: quote.name || displayName(symbol),
    range,
    interval: usedInterval,
    candles,
    quote: {
      ...quote,
      currency,
      fiftyTwoHigh: high52,
      fiftyTwoLow: low52,
    },
    serverTime: new Date().toISOString(),
  };
}

// ── 보조: Yahoo 차트 (네이버 실패 시) ──
async function fromYahoo(symbol, range, interval) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}&includePrePost=false`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: ctrl.signal });
    if (!r.ok) throw new Error(`yahoo ${r.status}`);
    const data = await r.json();
    const result = data?.chart?.result?.[0];
    if (!result?.timestamp) throw new Error('empty yahoo');
    const q = result.indicators?.quote?.[0] || {};
    const candles = [];
    result.timestamp.forEach((t, i) => {
      const o = q.open?.[i];
      const h = q.high?.[i];
      const l = q.low?.[i];
      const c = q.close?.[i];
      if ([o, h, l, c].some((v) => typeof v !== 'number')) return;
      candles.push({ t, o, h, l, c, v: Math.round(q.volume?.[i] || 0) });
    });
    if (!candles.length) throw new Error('no candles');
    const meta = result.meta || {};
    const last = candles[candles.length - 1];
    const prev = candles[candles.length - 2] || last;
    const price = meta.regularMarketPrice || last.c;
    return {
      ok: true,
      source: 'live',
      isSample: false,
      feed: 'market',
      symbol,
      name: displayName(symbol),
      range,
      interval,
      candles,
      quote: {
        price,
        prevClose: meta.chartPreviousClose || prev.c,
        change: Number((price - (meta.chartPreviousClose || prev.c)).toFixed(2)),
        changePct: Number((((price - (meta.chartPreviousClose || prev.c)) / (meta.chartPreviousClose || prev.c)) * 100).toFixed(2)),
        open: last.o,
        high: last.h,
        low: last.l,
        volume: last.v,
        currency: meta.currency || 'USD',
        exchange: meta.fullExchangeName || '',
        marketState: meta.marketState || 'CLOSED',
        fiftyTwoHigh: meta.fiftyTwoWeekHigh || null,
        fiftyTwoLow: meta.fiftyTwoWeekLow || null,
        regularMarketTime: meta.regularMarketTime || last.t,
        timezone: meta.exchangeTimezoneName || 'America/New_York',
      },
      serverTime: new Date().toISOString(),
    };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  const symbol = cleanSymbol(req.query?.symbol);
  const range = RANGES.has(String(req.query?.range)) ? String(req.query.range) : '1y';
  const interval = INTERVALS.has(String(req.query?.interval)) ? String(req.query.interval) : '1d';
  if (!symbol) return json(res, 400, { ok: false, error: 'invalid symbol' });

  let naverError = null;
  try {
    return json(res, 200, await fromNaver(symbol, range, interval));
  } catch (e) {
    naverError = e;
  }

  try {
    return json(res, 200, await fromYahoo(symbol, range, interval));
  } catch {
    /* 아래 샘플로 */
  }

  const sample = sampleSeries(symbol, interval, range);
  const currency = isKrSymbol(symbol) ? 'KRW' : 'USD';
  return json(res, 200, {
    ok: true,
    source: 'sample',
    isSample: true,
    reason: 'market-feed-unavailable',
    symbol,
    name: displayName(symbol),
    range,
    interval,
    serverTime: new Date().toISOString(),
    ...sample,
    quote: {
      ...sample.quote,
      currency,
      exchange: currency === 'KRW' ? 'KRX' : 'NASDAQ',
      marketState: 'CLOSED',
      regularMarketTime: sample.candles[sample.candles.length - 1].t,
      timezone: currency === 'KRW' ? 'Asia/Seoul' : 'America/New_York',
      fiftyTwoHigh: null,
      fiftyTwoLow: null,
    },
  });
}
