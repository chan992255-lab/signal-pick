import { POPULAR, searchCurated, STOCKS, findStock } from './_stocks.js';

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=900');
  res.end(JSON.stringify(body));
}

// Yahoo 종목 검색(카탈로그에 없는 티커까지)
async function searchYahoo(q) {
  const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=8&newsCount=0&listsCount=0&enableFuzzyQuery=false&quotesQueryId=tss_match_phrase_query`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: ctrl.signal });
    if (!r.ok) return [];
    const data = await r.json();
    return (data?.quotes || [])
      .filter((x) => x.symbol && ['EQUITY', 'ETF', 'MUTUALFUND'].includes(x.quoteType))
      .map((x) => {
        const known = findStock(x.symbol);
        return {
          symbol: x.symbol,
          name: known?.name || x.longname || x.shortname || x.symbol,
          en: known?.en || x.longname || x.shortname || '',
          market: /\.(KS|KQ)$/.test(x.symbol) ? 'KR' : /^\d{6}\.T$/.test(x.symbol) ? 'JP' : 'US',
          exchange: x.exchDisp || x.exchange || '',
          sector: known?.sector || '',
        };
      });
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  const q = String(req.query?.q || '').trim();
  if (!q) {
    return json(res, 200, {
      ok: true,
      results: POPULAR.map((s) => {
        const x = STOCKS.find((y) => y.symbol === s);
        return { symbol: x.symbol, name: x.name, en: x.en, market: x.market, sector: x.sector };
      }),
    });
  }

  const local = searchCurated(q);
  let remote = [];
  if (local.length < 6 && q.length >= 1) {
    remote = (await searchYahoo(q)).filter((r) => !local.some((l) => l.symbol === r.symbol));
  }
  const results = [...local, ...remote].slice(0, 10);
  return json(res, 200, { ok: true, query: q, results });
}
