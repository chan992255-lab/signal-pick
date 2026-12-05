// 네이버 금융 공개 시세 API 래퍼 (한국·미국 주식 일봉/분봉/현재가)
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

const isKrSymbol = (symbol) => /^\d{6}\.(KS|KQ)$/.test(String(symbol));

function num(v) {
  if (v === null || v === undefined) return null;
  const n = Number(String(v).replace(/[,\s]/g, ''));
  return isFinite(n) ? n : null;
}

function ymd(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
}

async function getText(url, timeout = 7000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json, text/plain, */*', Referer: 'https://m.stock.naver.com/' },
      signal: ctrl.signal,
    });
    if (!r.ok) throw new Error(`naver ${r.status}`);
    return await r.text();
  } finally {
    clearTimeout(timer);
  }
}

async function getJson(url, timeout) {
  const txt = await getText(url, timeout);
  return JSON.parse(txt);
}

const dayEpoch = (dateStr) => {
  const y = Number(dateStr.slice(0, 4));
  const m = Number(dateStr.slice(4, 6));
  const d = Number(dateStr.slice(6, 8));
  return Math.floor(Date.UTC(y, m - 1, d) / 1000);
};

const kstEpoch = (dt) => {
  // dt: YYYYMMDDHHMMSS
  const y = Number(dt.slice(0, 4));
  const mo = Number(dt.slice(4, 6));
  const d = Number(dt.slice(6, 8));
  const h = Number(dt.slice(8, 10) || 0);
  const mi = Number(dt.slice(10, 12) || 0);
  return Math.floor(Date.UTC(y, mo - 1, d, h, mi) / 1000) - 9 * 3600;
};

const usCandidates = (symbol) => {
  const base = symbol.replace(/\.(KS|KQ)$/, '');
  if (/\.(O|N|A)$/.test(base)) return [base];
  return [base, `${base}.O`, `${base}.N`, `${base}.A`];
};

// ── 일봉 ──
export async function fetchDaily(symbol) {
  const end = new Date();
  const start = new Date(Date.now() - 400 * 86400000);

  if (isKrSymbol(symbol)) {
    const code = symbol.slice(0, 6);
    const url =
      `https://api.finance.naver.com/siseJson.naver?symbol=${code}` +
      `&requestType=1&startTime=${ymd(start)}&endTime=${ymd(end)}&timeframe=day`;
    const txt = await getText(url);
    const normalized = txt.replace(/'/g, '"');
    const rows = JSON.parse(normalized);
    const candles = [];
    for (const row of rows) {
      if (!Array.isArray(row) || typeof row[0] !== 'string' || !/^\d{8}$/.test(row[0])) continue;
      const [, o, h, l, c, v] = row;
      if ([o, h, l, c].some((x) => typeof x !== 'number')) continue;
      candles.push({ t: dayEpoch(row[0]), o, h, l, c, v: Number(v) || 0 });
    }
    if (!candles.length) throw new Error('naver kr daily empty');
    return candles;
  }

  let lastErr;
  for (const code of usCandidates(symbol)) {
    try {
      const url =
        `https://api.stock.naver.com/chart/foreign/item/${encodeURIComponent(code)}/day` +
        `?startDateTime=${ymd(start)}0000&endDateTime=${ymd(end)}2359`;
      const rows = await getJson(url);
      if (!Array.isArray(rows) || !rows.length) {
        lastErr = new Error('empty us daily');
        continue;
      }
      const candles = rows
        .map((r) => ({
          t: dayEpoch(r.localDate),
          o: num(r.openPrice),
          h: num(r.highPrice),
          l: num(r.lowPrice),
          c: num(r.closePrice),
          v: Number(r.accumulatedTradingVolume) || 0,
        }))
        .filter((c) => c.o !== null && c.c !== null);
      if (candles.length) return candles;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('naver us daily failed');
}

// ── 현재가 ──
export async function fetchQuote(symbol) {
  if (isKrSymbol(symbol)) {
    const code = symbol.slice(0, 6);
    const data = await getJson(`https://polling.finance.naver.com/api/realtime/domestic/stock/${code}`);
    const d = data?.datas?.[0];
    if (!d) throw new Error('naver kr quote empty');
    const price = num(d.closePrice);
    const change = num(d.compareToPreviousClosePrice) || 0;
    return {
      name: d.stockName,
      price,
      prevClose: price !== null ? price - change : null,
      change,
      changePct: num(d.fluctuationsRatio) || 0,
      open: num(d.openPrice),
      high: num(d.highPrice),
      low: num(d.lowPrice),
      volume: num(d.accumulatedTradingVolume) || 0,
      currency: 'KRW',
      exchange: d.stockExchangeType?.nameKor || d.stockExchangeType?.name || 'KRX',
      marketState: mapMarketState(d.marketStatus),
      regularMarketTime: d.localTradedAt ? Math.floor(Date.parse(d.localTradedAt) / 1000) : null,
      timezone: 'Asia/Seoul',
    };
  }

  let lastErr;
  for (const code of usCandidates(symbol)) {
    try {
      const d = await getJson(`https://api.stock.naver.com/stock/${encodeURIComponent(code)}/basic`);
      if (!d || !d.closePrice) {
        lastErr = new Error('empty us quote');
        continue;
      }
      const price = num(d.closePrice);
      const change = num(d.compareToPreviousClosePrice) || 0;
      return {
        name: d.stockName,
        price,
        prevClose: price !== null ? price - change : null,
        change,
        changePct: num(d.fluctuationsRatio) || 0,
        open: num(d.openPrice),
        high: num(d.highPrice),
        low: num(d.lowPrice),
        volume: num(d.accumulatedTradingVolume) || 0,
        currency: 'USD',
        exchange: d.stockExchangeName || 'NASDAQ',
        marketState: mapMarketState(d.marketStatus),
        regularMarketTime: d.localTradedAt ? Math.floor(Date.parse(d.localTradedAt) / 1000) : null,
        timezone: 'America/New_York',
      };
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('naver us quote failed');
}

function mapMarketState(s) {
  const v = String(s || '').toUpperCase();
  if (v === 'OPEN') return 'REGULAR';
  if (v === 'PRE' || v === 'PREOPEN') return 'PRE';
  if (v === 'AFTER' || v === 'AFTERMARKET') return 'POST';
  if (v === 'CLOSE' || v === 'CLOSED') return 'CLOSED';
  return 'CLOSED';
}

// ── 분봉 (한국만 제공, 미국은 빈 배열) ──
export async function fetchMinuteCandles(symbol, intervalMinutes = 5, sessions = 5) {
  if (!isKrSymbol(symbol)) return [];
  const code = symbol.slice(0, 6);
  const start = new Date(Date.now() - (sessions + 4) * 86400000);
  const url =
    `https://api.stock.naver.com/chart/domestic/item/${code}/minute` +
    `?startDateTime=${ymd(start)}0900&endDateTime=${ymd(new Date())}2359`;
  const rows = await getJson(url);
  if (!Array.isArray(rows) || !rows.length) return [];

  const bars = rows
    .filter((r) => {
      const hh = Number(String(r.localDateTime).slice(8, 10));
      const mm = Number(String(r.localDateTime).slice(10, 12));
      return hh * 60 + mm >= 9 * 60 && hh * 60 + mm <= 15 * 60 + 30;
    })
    .map((r) => ({
      t: kstEpoch(String(r.localDateTime)),
      o: num(r.openPrice),
      h: num(r.highPrice),
      l: num(r.lowPrice),
      c: num(r.currentPrice),
      v: Number(r.accumulatedTradingVolume) || 0,
    }))
    .filter((b) => b.o !== null && b.c !== null);

  if (!bars.length) return [];

  // 세션(날짜)별로 묶어서 interval 단위로 합친다.
  const byDay = new Map();
  for (const b of bars) {
    const d = new Date((b.t + 9 * 3600) * 1000);
    const key = `${d.getUTCFullYear()}${d.getUTCMonth()}${d.getUTCDate()}`;
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key).push(b);
  }

  const out = [];
  for (const dayBars of byDay.values()) {
    dayBars.sort((a, b) => a.t - b.t);
    for (let i = 0; i < dayBars.length; i += intervalMinutes) {
      const group = dayBars.slice(i, i + intervalMinutes);
      if (!group.length) continue;
      out.push({
        t: group[0].t,
        o: group[0].o,
        h: Math.max(...group.map((g) => g.h ?? g.c)),
        l: Math.min(...group.map((g) => g.l ?? g.c)),
        c: group[group.length - 1].c,
        v: group.reduce((a, g) => a + (g.v || 0), 0),
      });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

export { isKrSymbol };
