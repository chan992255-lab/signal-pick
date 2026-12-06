import { aggregate, scoreText, summarize, toneOf } from './_sentiment.js';
import { displayName, findStock } from './_stocks.js';

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

function json(res, status, body, cache = 's-maxage=180, stale-while-revalidate=600') {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache);
  res.end(JSON.stringify(body));
}

const decode = (s) =>
  String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();

function pick(block, tag) {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
  return m ? decode(m[1]) : '';
}

function parseRss(xml) {
  const items = [];
  const re = /<item>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = re.exec(xml)) && items.length < 14) {
    const block = m[1];
    const rawTitle = pick(block, 'title');
    const source = pick(block, 'source') || (rawTitle.split(' - ').pop() || '').trim();
    const title = rawTitle.replace(/\s+-\s+[^-]{1,30}$/, '').trim() || rawTitle;
    items.push({
      title,
      link: pick(block, 'link'),
      source,
      publishedAt: new Date(pick(block, 'pubDate') || Date.now()).toISOString(),
      description: pick(block, 'description'),
    });
  }
  return items;
}

async function fetchRss(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/xml, text/xml' }, signal: ctrl.signal });
    if (!r.ok) throw new Error(`rss ${r.status}`);
    return await r.text();
  } finally {
    clearTimeout(timer);
  }
}

// 종목 뉴스(제목+요약)와 감성 집계. 실패하면 throw 한다.
export async function collectNews(symbol, nameOverride) {
  const stock = findStock(symbol);
  const name = String(nameOverride || '').trim() || displayName(symbol);
  const isKr = /\.(KS|KQ)$/.test(symbol) || stock?.market === 'KR';
  const query = isKr ? `"${name}" 주가` : `"${stock?.en || name}" stock`;
  const url = isKr
    ? `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=ko&gl=KR&ceid=KR:ko`
    : `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;

  const xml = await fetchRss(url);
  const raw = parseRss(xml);
  if (!raw.length) throw new Error('no news');

  const seen = new Set();
  const items = raw
    .filter((it) => {
      if (!it.title || seen.has(it.title)) return false;
      seen.add(it.title);
      return true;
    })
    .slice(0, 10)
    .map((it) => {
      const { score, hits } = scoreText(`${it.title} ${it.description || ''}`);
      return {
        title: it.title,
        link: it.link,
        source: it.source.replace(/^Google 뉴스$/, '구글 뉴스'),
        publishedAt: it.publishedAt,
        sentiment: toneOf(score),
        rawScore: Number(score.toFixed(2)),
        hits: hits.slice(0, 4),
      };
    });

  const agg = aggregate(items);
  const summary = summarize(items, agg, name);

  return {
    ok: true,
    source: 'live',
    symbol,
    name,
    items,
    summary,
    sentiment: agg,
    fetchedAt: new Date().toISOString(),
  };
}

export default async function handler(req, res) {
  const symbol = String(req.query?.symbol || '').trim().toUpperCase();
  if (!/^[A-Z0-9.^=-]{1,20}$/.test(symbol)) return json(res, 400, { ok: false, error: 'invalid symbol' });

  const name = String(req.query?.name || '').trim() || displayName(symbol);

  try {
    return json(res, 200, await collectNews(symbol, name));
  } catch {
    return json(
      res,
      200,
      {
        ok: false,
        source: 'unavailable',
        symbol,
        name,
        items: [],
        summary: ['뉴스 피드를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'],
        sentiment: { score: 0, positive: 0, negative: 0, neutral: 0, total: 0, keywords: [] },
        error: 'news-feed-unavailable',
        fetchedAt: new Date().toISOString(),
      },
      's-maxage=60'
    );
  }
}
