import { POPULAR, searchCurated, STOCKS, findStock, krxStats } from './_stocks.js';

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=900');
  res.end(JSON.stringify(body));
}

async function getJson(url, timeout = 5000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: ctrl.signal });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// 종목 자동완성(카탈로그에 없는 신규 상장·변경 종목 보완)
async function searchAutoComplete(q) {
  const data = await getJson(`https://ac.stock.naver.com/ac?q=${encodeURIComponent(q)}&target=stock`);
  const items = Array.isArray(data?.items) ? data.items : [];
  return items
    .filter((x) => x && x.code && x.name && x.category === 'stock' && x.nationCode === 'KOR')
    .map((x) => {
      const market = x.typeCode === 'KOSDAQ' ? 'KQ' : 'KS';
      const known = findStock(`${x.code}.${market}`);
      return {
        symbol: `${x.code}.${market}`,
        name: known?.name || x.name,
        en: known?.en || '',
        market: 'KR',
        exchange: x.typeCode === 'KOSDAQ' ? 'KOSDAQ' : 'KOSPI',
        sector: known?.sector || '',
      };
    });
}

// 해외 종목 검색(카탈로그에 없는 티커까지)
async function searchYahoo(q) {
  const data = await getJson(
    `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=8&newsCount=0&listsCount=0&enableFuzzyQuery=false&quotesQueryId=tss_match_phrase_query`
  );
  const quotes = Array.isArray(data?.quotes) ? data.quotes : [];
  return quotes
    .filter((x) => x.symbol && ['EQUITY', 'ETF', 'MUTUALFUND'].includes(x.quoteType))
    .map((x) => {
      const known = findStock(x.symbol);
      return {
        symbol: x.symbol,
        name: known?.name || x.longname || x.shortname || x.symbol,
        en: known?.en || x.longname || x.shortname || '',
        market: /\.(KS|KQ)$/.test(x.symbol) ? 'KR' : /^[A-Z0-9]{6}\.(T)$/.test(x.symbol) ? 'JP' : 'US',
        exchange: x.exchDisp || x.exchange || '',
        sector: known?.sector || '',
      };
    });
}

export default async function handler(req, res) {
  const q = String(req.query?.q || '').trim();
  if (!q) {
    return json(res, 200, {
      ok: true,
      catalog: krxStats(),
      results: POPULAR.map((s) => {
        const x = STOCKS.find((y) => y.symbol === s);
        return { symbol: x.symbol, name: x.name, en: x.en, market: x.market, sector: x.sector };
      }),
    });
  }

  const local = searchCurated(q);
  const seen = new Set(local.map((r) => r.symbol));
  const add = (rows) => rows.filter((r) => !seen.has(r.symbol) && seen.add(r.symbol));

  let merged = local;
  if (merged.length < 6) merged = [...merged, ...add(await searchAutoComplete(q))];
  if (merged.length < 6) merged = [...merged, ...add(await searchYahoo(q))];

  return json(res, 200, { ok: true, query: q, catalog: krxStats(), results: merged.slice(0, 12) });
}
