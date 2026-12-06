import { useCallback, useEffect, useRef, useState } from 'react';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import SearchBar from './components/SearchBar';
import StockOverview from './components/StockOverview';
import ProbabilityCard from './components/ProbabilityCard';
import NewsPanel from './components/NewsPanel';
import RecordsView from './components/RecordsView';
import SaveSheet from './components/SaveSheet';
import PicksSection from './components/PicksSection';
import TimingCard from './components/TimingCard';
import { fetchNews, fetchStock, type SearchResult, type StockResponse } from './lib/api';
import { analyze, type Horizon, type NewsPayload } from './lib/engine';
import { buildTiming } from './lib/timing';
import { POPULAR } from './lib/popular';
import {
  addRecord,
  loadStore,
  removeRecord,
  score,
  updateRecord,
  updateSettings,
  type Period,
  type PredictionRecord,
  type Store,
} from './lib/storage';
import { marketStateLabel } from './lib/format';

export type Tab = 'analysis' | 'records';

const PERIOD_PARAMS: Record<Period, { range: string; interval: string }> = {
  '1d': { range: '1d', interval: '5m' },
  '1w': { range: '5d', interval: '30m' },
  '1m': { range: '1mo', interval: '1d' },
  '3m': { range: '3mo', interval: '1d' },
  '1y': { range: '1y', interval: '1d' },
};

type Toast = { id: number; message: string; tone: 'default' | 'up' | 'down' };

export default function App() {
  const [store, setStore] = useState<Store>(() => loadStore());
  const storeRef = useRef(store);
  storeRef.current = store;

  const [tab, setTab] = useState<Tab>('analysis');
  const [symbol, setSymbol] = useState(store.settings.lastSymbol || '005930.KS');
  const [name, setName] = useState(
    () => POPULAR.find((p) => p.symbol === (store.settings.lastSymbol || '005930.KS'))?.name || ''
  );
  const [period, setPeriod] = useState<Period>(store.settings.lastPeriod || '1m');
  const [chartType, setChartType] = useState<'candle' | 'line'>('candle');
  const [horizon, setHorizon] = useState<Horizon>(store.settings.lastHorizon || 'short');

  const [daily, setDaily] = useState<StockResponse | null>(null);
  const [dailyLoading, setDailyLoading] = useState(true);
  const [dailyError, setDailyError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [chart, setChart] = useState<StockResponse | null>(null);
  const [chartLoading, setChartLoading] = useState(false);
  const [news, setNews] = useState<NewsPayload | null>(null);
  const [newsLoading, setNewsLoading] = useState(true);

  const [saveOpen, setSaveOpen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [evaluating, setEvaluating] = useState(false);

  const dailyAbort = useRef<AbortController | null>(null);
  const chartAbort = useRef<AbortController | null>(null);
  const newsAbort = useRef<AbortController | null>(null);
  const evalAbort = useRef<AbortController | null>(null);

  const showToast = useCallback((message: string, tone: Toast['tone'] = 'default') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((cur) => (cur && cur.id === id ? null : cur));
    }, 2800);
  }, []);

  // ── 종목 일봉 + 뉴스 ──
  useEffect(() => {
    dailyAbort.current?.abort();
    newsAbort.current?.abort();
    const ac = new AbortController();
    const nc = new AbortController();
    dailyAbort.current = ac;
    newsAbort.current = nc;

    setDailyLoading(true);
    setDailyError(false);
    setNewsLoading(true);
    setNews(null);

    fetchStock(symbol, '1y', '1d', ac.signal)
      .then((data) => {
        if (ac.signal.aborted) return;
        setDaily(data);
        if (data.name) setName(data.name);
        if (data.source === 'sample') {
          setToast({ id: Date.now(), message: '실시간 시세 연결이 지연되어 샘플 데이터로 표시해요', tone: 'default' });
        }
      })
      .catch((e) => {
        if ((e as Error).name === 'AbortError') return;
        setDailyError(true);
      })
      .finally(() => {
        if (!ac.signal.aborted) setDailyLoading(false);
      });

    fetchNews(symbol, name, nc.signal)
      .then((data) => {
        if (nc.signal.aborted) return;
        setNews(data);
      })
      .catch(() => {
        if (!nc.signal.aborted) setNews({ ok: false, source: 'unavailable', items: [], summary: [], sentiment: { score: 0, positive: 0, negative: 0, neutral: 0, total: 0, keywords: [] } });
      })
      .finally(() => {
        if (!nc.signal.aborted) setNewsLoading(false);
      });

    return () => {
      ac.abort();
      nc.abort();
    };
    // name은 뉴스 검색어로만 쓰이므로 종목 변경 시점에만 갱신한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, reloadKey]);

  // ── 차트 기간 ──
  useEffect(() => {
    if (period === '1y') {
      setChartLoading(false);
      return;
    }
    const { range, interval } = PERIOD_PARAMS[period];
    chartAbort.current?.abort();
    const ac = new AbortController();
    chartAbort.current = ac;
    setChartLoading(true);
    fetchStock(symbol, range, interval, ac.signal)
      .then((data) => {
        if (!ac.signal.aborted) setChart(data);
      })
      .catch((e) => {
        if ((e as Error).name !== 'AbortError') setChart(null);
      })
      .finally(() => {
        if (!ac.signal.aborted) setChartLoading(false);
      });
    return () => ac.abort();
  }, [symbol, period]);

  const displayChart = period === '1y' ? daily && { ...daily, interval: '1d' } : chart;

  const analysisShort = daily?.candles?.length
    ? analyze(daily.candles, news, 'short', daily?.quote?.currency)
    : null;
  const analysisMid = daily?.candles?.length
    ? analyze(daily.candles, news, 'mid', daily?.quote?.currency)
    : null;
  const analysis = horizon === 'short' ? analysisShort : analysisMid;

  const timing =
    daily?.candles?.length && analysisShort
      ? buildTiming(daily.candles, analysisShort, news, daily?.quote?.currency || 'KRW')
      : null;

  const chooseStock = (s: SearchResult) => {
    if (s.symbol === symbol) return;
    setSymbol(s.symbol);
    setName(s.name);
    setChart(null);
    setStore((prev) => updateSettings(prev, { lastSymbol: s.symbol }));
  };

  const changeHorizon = (h: Horizon) => {
    setHorizon(h);
    setStore((prev) => updateSettings(prev, { lastHorizon: h }));
  };

  const changePeriod = (p: Period) => {
    setPeriod(p);
    setStore((prev) => updateSettings(prev, { lastPeriod: p }));
  };

  // ── 예측 저장 ──
  const savePrediction = (direction: 'up' | 'down', h: Horizon) => {
    const price = daily?.quote?.price;
    if (!price) {
      showToast('시세를 불러온 뒤 저장할 수 있어요');
      return;
    }
    const now = Date.now();
    const days = h === 'short' ? 7 : 30;
    const saved = daily?.candles?.length ? analyze(daily.candles, news, h, daily?.quote?.currency) : null;
    const rec: PredictionRecord = {
      id: `sp_${now}`,
      symbol,
      name,
      direction,
      horizon: days as 7 | 30,
      prob: direction === 'up' ? saved?.up ?? 50 : saved?.down ?? 50,
      priceAtSave: price,
      currency: daily?.quote?.currency || 'KRW',
      createdAt: now,
      dueAt: now + days * 86400000,
    };
    setStore((prev) => addRecord(prev, rec));
    setSaveOpen(false);
    showToast(`${name} ${days === 7 ? '1주' : '1개월'} ${direction === 'up' ? '상승' : '하락'} 예측을 저장했어요`, direction);
  };

  const deleteRecord = (id: string) => {
    const rec = storeRef.current.records.find((r) => r.id === id);
    setStore((prev) => removeRecord(prev, id));
    if (rec) showToast('예측 기록을 삭제했어요');
  };

  // ── 예측 자동 채점 ──
  const evaluateRecords = useCallback(
    async (manual = false) => {
      const due = storeRef.current.records.filter((r) => !r.result && Date.now() >= r.dueAt);
      if (!due.length) {
        if (manual) showToast('아직 평가 시점이 되지 않은 예측이에요');
        return;
      }
      if (evaluating) return;
      setEvaluating(true);
      evalAbort.current?.abort();
      const ac = new AbortController();
      evalAbort.current = ac;

      const symbols = [...new Set(due.map((r) => r.symbol))];
      const prices = new Map<string, number>();
      await Promise.all(
        symbols.map(async (sym) => {
          try {
            const data = await fetchStock(sym, '5d', '1d', ac.signal, 60_000);
            if (data?.quote?.price) prices.set(sym, data.quote.price);
          } catch {
            /* 개별 실패는 넘어간다 */
          }
        })
      );

      let count = 0;
      let next = storeRef.current;
      for (const r of due) {
        const price = prices.get(r.symbol);
        if (!price) continue;
        const hit = r.direction === 'up' ? price > r.priceAtSave : price < r.priceAtSave;
        next = updateRecord(next, r.id, {
          checkedAt: Date.now(),
          priceAtCheck: price,
          result: hit ? 'hit' : 'miss',
        });
        count++;
      }
      if (count) {
        setStore(next);
        const s = score(next.records);
        showToast(`${count}건을 채점했어요 · 적중률 ${s.rate ?? 0}%`);
      } else if (manual) {
        showToast('시세를 불러오지 못해 채점하지 못했어요');
      }
      setEvaluating(false);
    },
    [evaluating, showToast]
  );

  useEffect(() => {
    if (tab === 'records') void evaluateRecords(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const stockName = name || symbol.replace(/\.(KS|KQ)$/, '');

  return (
    <div className="min-h-screen">
      <Header
        tab={tab}
        onTab={setTab}
        marketLabel={daily?.quote ? marketStateLabel(daily.quote.marketState) : '연결 중'}
        live={daily?.source === 'live'}
      />

      <main className="mx-auto max-w-[1180px] px-4 pb-4 pt-4 safe-bottom sm:px-6 sm:pt-6">
        {tab === 'analysis' ? (
          <>
            <div className="mb-3.5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="w-full lg:max-w-[420px]">
                <SearchBar onSelect={chooseStock} />
              </div>
              <div className="flex gap-1.5 overflow-x-auto hide-scroll pb-0.5">
                {POPULAR.map((p) => (
                  <button
                    key={p.symbol}
                    onClick={() => chooseStock({ symbol: p.symbol, name: p.name, market: p.symbol.includes('.') ? 'KR' : 'US' })}
                    className={`chip tap shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
                      symbol === p.symbol ? 'border-brand/40 bg-brand/[0.1] text-brand' : 'text-[#A7B1BF]'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <PicksSection onSelect={chooseStock} />

            {daily?.source === 'sample' && (
              <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-[#F5C451]/20 bg-[#F5C451]/[0.06] px-3.5 py-2.5">
                <span className="mt-0.5 text-[12px]">⚠️</span>
                <p className="text-[11.5px] leading-relaxed text-[#D9C58B]">
                  실시간 시세 연결이 지연되어 최근 종목 기준 <b>샘플 데이터</b>로 보여드리고 있어요. 표시된 가격과 확률은
                  참고용이며 실제 시세와 다를 수 있어요.
                </p>
              </div>
            )}

            {dailyError && (
              <div className="mb-3 flex items-center justify-between rounded-xl border border-down/20 bg-down/[0.06] px-3.5 py-3">
                <p className="text-[11.5px] text-[#A9C6F5]">시세를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
                <button
                  onClick={() => setReloadKey((k) => k + 1)}
                  className="shrink-0 rounded-lg bg-white/[0.08] px-2.5 py-1.5 text-[11px] font-semibold text-white"
                >
                  다시 시도
                </button>
              </div>
            )}

            <div className="grid gap-3 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                <StockOverview
                  stock={daily}
                  chart={displayChart}
                  name={stockName}
                  symbol={symbol}
                  period={period}
                  onPeriod={changePeriod}
                  chartType={chartType}
                  onChartType={setChartType}
                  chartLoading={chartLoading || (period === '1y' && dailyLoading)}
                  dailyCandles={daily?.candles || []}
                  forecast={timing?.forecast.points}
                />
                <TimingCard timing={dailyLoading ? null : timing} />
                <div className="lg:hidden">
                  <ProbabilityCard
                    analysis={analysis}
                    horizon={horizon}
                    onHorizon={changeHorizon}
                    onSave={() => setSaveOpen(true)}
                    saving={dailyLoading}
                    symbolName={stockName}
                  />
                </div>
              </div>

              <div className="space-y-3 lg:col-span-5">
                <div className="hidden lg:block">
                  <ProbabilityCard
                    analysis={analysis}
                    horizon={horizon}
                    onHorizon={changeHorizon}
                    onSave={() => setSaveOpen(true)}
                    saving={dailyLoading}
                    symbolName={stockName}
                  />
                </div>
                <NewsPanel
                  news={news}
                  loading={newsLoading}
                  onRetry={() => {
                    newsAbort.current?.abort();
                    const nc = new AbortController();
                    newsAbort.current = nc;
                    setNewsLoading(true);
                    fetchNews(symbol, stockName, nc.signal)
                      .then((d) => setNews(d))
                      .catch(() =>
                        setNews({
                          ok: false,
                          source: 'unavailable',
                          items: [],
                          summary: [],
                          sentiment: { score: 0, positive: 0, negative: 0, neutral: 0, total: 0, keywords: [] },
                        })
                      )
                      .finally(() => setNewsLoading(false));
                  }}
                />
              </div>
            </div>
          </>
        ) : (
          <RecordsView
            records={store.records}
            onDelete={deleteRecord}
            onCheck={() => void evaluateRecords(true)}
            checking={evaluating}
            onGoAnalysis={() => setTab('analysis')}
          />
        )}

        <footer className="mx-auto mt-8 max-w-[720px] px-2 text-center">
          <p className="text-[10.5px] leading-relaxed text-[#5A6472]">
            본 분석은 과거 시세와 뉴스 데이터를 바탕으로 한 참고용 확률이며, 투자 판단의 책임은 본인에게 있습니다.
          </p>
          <p className="mt-2 text-[10px] text-[#3F4854]">
            시그널픽 SignalPick · 시장 데이터와 공개 뉴스를 자체 분석 엔진으로 처리합니다 · v1.0
          </p>
        </footer>
      </main>

      <BottomNav tab={tab} onTab={setTab} recordCount={store.records.filter((r) => !r.result).length} />

      <SaveSheet
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        onConfirm={savePrediction}
        name={stockName}
        symbol={symbol}
        analysisShort={analysisShort}
        analysisMid={analysisMid}
        horizon={horizon}
        price={daily?.quote?.price || 0}
        currency={daily?.quote?.currency || 'KRW'}
      />

      {toast && (
        <div className="pointer-events-none fixed bottom-[92px] left-1/2 z-[60] w-[calc(100%-32px)] max-w-[380px] -translate-x-1/2 lg:bottom-8">
          <div className="fade-enter rounded-xl border border-white/10 bg-[#1A1F27]/97 px-4 py-3 text-center text-[12px] font-medium text-[#E6EBF2] shadow-2xl backdrop-blur">
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}
