import { fetchDaily, fetchQuote } from './_naver.js';
import { collectNews } from './news.js';
import { rangeOf, scoreStock } from './_score.js';
import { displayName } from './_stocks.js';

// 오늘의 펀드매니저 추천: 유동성 높은 대표 종목을 실제 시세·차트·뉴스로 평가한다.
const CANDIDATES = [
  '015760.KS', // 한국전력
  '005930.KS', // 삼성전자
  '000660.KS', // SK하이닉스
  '005380.KS', // 현대차
  '035420.KS', // NAVER
  '034020.KS', // 두산에너빌리티
  '196170.KQ', // 알테오젠
  '247540.KQ', // 에코프로비엠
  '277810.KQ', // 레인보우로보틱스
  '058470.KQ', // 리노공업
  'NVDA',
  'AAPL',
];

const CACHE_MS = 5 * 60 * 1000;
let memo = { at: 0, body: null };

function json(res, status, body, cache = 's-maxage=300, stale-while-revalidate=900') {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache);
  res.end(JSON.stringify(body));
}

const isKr = (symbol) => /\.(KS|KQ)$/.test(symbol);
const money = (v, currency) => (currency === 'KRW' ? Math.round(v) : Number(v.toFixed(2)));

function commentLines(score, newsCount, positive, negative) {
  const { ma5, ma20, rsi, mom5, volRatio } = score.indicators;
  const maText =
    ma5 && ma20 ? `5일선이 20일선 ${ma5 >= ma20 ? '위' : '아래'}에서 ${ma5 >= ma20 ? '지지' : '눌림'}` : '이평선 데이터 부족';
  const rsiText = rsi !== null ? `RSI ${rsi.toFixed(0)}` : 'RSI -';
  const momText = mom5 !== null ? `최근 5일 ${mom5 >= 0 ? '+' : ''}${mom5.toFixed(1)}%` : '5일 흐름 -';
  const volText = volRatio !== null ? `거래량 20일 평균의 ${volRatio.toFixed(2)}배` : '거래량 평균 대비 -';
  const newsText =
    newsCount > 0 ? `뉴스 ${newsCount}건 중 긍정 ${positive}·부정 ${negative}` : '최근 뉴스 확보 부족';
  return [`${maText} · ${rsiText} · ${momText}`, `${volText} · ${newsText}`];
}

async function evaluate(symbol) {
  const name = displayName(symbol);
  const currency = isKr(symbol) ? 'KRW' : 'USD';
  const [dailyRes, quoteRes, newsRes] = await Promise.allSettled([
    fetchDaily(symbol),
    fetchQuote(symbol),
    collectNews(symbol, name),
  ]);
  if (dailyRes.status !== 'fulfilled' || !dailyRes.value.length) return null;

  const candles = dailyRes.value.slice(-140);
  const quote = quoteRes.status === 'fulfilled' ? quoteRes.value : null;
  const news = newsRes.status === 'fulfilled' ? newsRes.value : null;
  const sentiment = news?.sentiment || { score: 0, total: 0, positive: 0, negative: 0 };

  const score = scoreStock(candles, sentiment.score, sentiment.total, 'short');
  if (!score) return null;

  const price = quote?.price || score.price;
  const changePct =
    quote?.changePct !== undefined && quote?.changePct !== null
      ? Number(quote.changePct.toFixed(2))
      : (() => {
          const prev = candles[candles.length - 2];
          const last = candles[candles.length - 1];
          return prev ? Number((((last.c - prev.c) / prev.c) * 100).toFixed(2)) : 0;
        })();
  const { low: support, high: resistance } = rangeOf(candles, 20);

  return {
    symbol,
    name: quote?.name || name,
    market: isKr(symbol) ? 'KR' : 'US',
    currency,
    price: money(price, currency),
    changePct,
    up: score.up,
    down: score.down,
    trend: score.trend,
    support: support === null ? null : money(support, currency),
    resistance: resistance === null ? null : money(resistance, currency),
    newsCount: sentiment.total,
    points: commentLines(score, sentiment.total, sentiment.positive, sentiment.negative, currency),
    indicators: score.indicators,
  };
}

async function build() {
  const settled = await Promise.allSettled(CANDIDATES.map((s) => evaluate(s)));
  const scored = settled.filter((r) => r.status === 'fulfilled' && r.value).map((r) => r.value);
  const picks = scored
    .sort((a, b) => b.up - a.up || b.newsCount - a.newsCount)
    .slice(0, 4)
    .map((p, i) => ({ rank: i + 1, ...p }));

  return {
    ok: picks.length > 0,
    source: 'live',
    asOf: new Date().toISOString(),
    evaluated: scored.length,
    universe: CANDIDATES.length,
    basis: '일봉·이동평균·RSI·거래량·뉴스 감성 종합',
    picks,
  };
}

export default async function handler(req, res) {
  if (memo.body && Date.now() - memo.at < CACHE_MS) return json(res, 200, memo.body);
  try {
    const body = await build();
    if (body.ok) memo = { at: Date.now(), body };
    return json(res, 200, body);
  } catch {
    return json(res, 200, { ok: false, source: 'unavailable', asOf: new Date().toISOString(), picks: [] }, 's-maxage=60');
  }
}
