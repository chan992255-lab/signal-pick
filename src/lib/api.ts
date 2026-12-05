import type { Candle, NewsPayload, Quote } from './engine';

export type StockResponse = {
  ok: boolean;
  source: 'live' | 'sample';
  symbol: string;
  name?: string;
  range: string;
  interval: string;
  candles: Candle[];
  quote: Quote;
  serverTime: string;
};

type CacheEntry = { at: number; data: StockResponse };

const stockCache = new Map<string, CacheEntry>();
const newsCache = new Map<string, { at: number; data: NewsPayload }>();

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const r = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`request failed ${r.status}`);
  return (await r.json()) as T;
}

export async function fetchStock(
  symbol: string,
  range = '1y',
  interval = '1d',
  signal?: AbortSignal,
  maxAgeMs = 60_000
): Promise<StockResponse> {
  const key = `${symbol}|${range}|${interval}`;
  const hit = stockCache.get(key);
  if (hit && Date.now() - hit.at < maxAgeMs) return hit.data;
  const data = await getJson<StockResponse>(
    `/api/stock?symbol=${encodeURIComponent(symbol)}&range=${range}&interval=${interval}`,
    signal
  );
  if (data?.ok) stockCache.set(key, { at: Date.now(), data });
  return data;
}

export async function fetchNews(symbol: string, name: string, signal?: AbortSignal): Promise<NewsPayload> {
  const key = `${symbol}`;
  const hit = newsCache.get(key);
  if (hit && Date.now() - hit.at < 5 * 60_000) return hit.data;
  const data = await getJson<NewsPayload>(
    `/api/news?symbol=${encodeURIComponent(symbol)}&name=${encodeURIComponent(name)}`,
    signal
  );
  newsCache.set(key, { at: Date.now(), data });
  return data;
}

export type SearchResult = { symbol: string; name: string; en?: string; market?: string; exchange?: string; sector?: string };

export async function searchStocks(q: string, signal?: AbortSignal): Promise<SearchResult[]> {
  const data = await getJson<{ ok: boolean; results: SearchResult[] }>(
    `/api/search?q=${encodeURIComponent(q)}`,
    signal
  );
  return data?.results || [];
}
