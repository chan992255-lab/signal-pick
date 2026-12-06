import PriceChart from './PriceChart';
import type { Period } from '../lib/storage';
import type { StockResponse } from '../lib/api';
import { currencyUnit, formatPct, formatPrice, formatVolume, formatDateLabel, formatCompactPrice, marketStateLabel } from '../lib/format';
import type { Candle } from '../lib/engine';
import type { ForecastPoint } from '../lib/timing';

type Props = {
  stock: StockResponse | null;
  chart: StockResponse | null;
  name: string;
  symbol: string;
  period: Period;
  onPeriod: (p: Period) => void;
  chartType: 'candle' | 'line';
  onChartType: (t: 'candle' | 'line') => void;
  chartLoading: boolean;
  dailyCandles: Candle[];
  forecast?: ForecastPoint[];
};

const PERIODS: { id: Period; label: string }[] = [
  { id: '1d', label: '1일' },
  { id: '1w', label: '1주' },
  { id: '1m', label: '1달' },
  { id: '3m', label: '3달' },
  { id: '1y', label: '1년' },
];

function ma(candles: Candle[], n: number): number | null {
  if (candles.length < n) return null;
  return candles.slice(-n).reduce((a, c) => a + c.c, 0) / n;
}

export default function StockOverview({
  stock,
  chart,
  name,
  symbol,
  period,
  onPeriod,
  chartType,
  onChartType,
  chartLoading,
  dailyCandles,
  forecast,
}: Props) {
  const q = stock?.quote;
  const up = (q?.changePct ?? 0) >= 0;
  const currency = q?.currency || 'KRW';
  const isKr = currency === 'KRW';

  const ma5 = ma(dailyCandles, 5);
  const ma20 = ma(dailyCandles, 20);
  const ma60 = ma(dailyCandles, 60);

  return (
    <div className="space-y-3">
      <section className="card p-5">
        <div className="flex items-start justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                  isKr ? 'bg-[#1A2A26] text-[#5FD8B8]' : 'bg-[#1A2333] text-[#77ADF7]'
                }`}
              >
                {isKr ? '한국' : '미국'}
              </span>
              <h1 className="truncate text-[19px] font-extrabold tracking-tight text-white">{name}</h1>
            </div>
            <div className="num mt-1 text-[11.5px] text-[#6E7783]">
              {symbol} · {q?.exchange || (isKr ? 'KRX' : 'NASDAQ')}
            </div>
          </div>
          <div className="shrink-0 rounded-lg border border-white/[0.06] bg-white/[0.03] px-2 py-1">
            <span className="text-[10.5px] font-semibold text-[#9AA4B2]">
              {marketStateLabel(q?.marketState || '')}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-x-3 gap-y-1">
          <div className="flex items-baseline gap-1.5">
            <span className="num text-[34px] font-extrabold leading-none tracking-tight text-white">
              {stock ? formatPrice(q?.price, currency) : '—'}
            </span>
            <span className="text-[14px] font-semibold text-[#8A94A2]">{currencyUnit(currency)}</span>
          </div>
          <div className={`num flex items-center gap-1 pb-0.5 text-[14px] font-bold ${up ? 'text-up' : 'text-down'}`}>
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" className={up ? '' : 'rotate-180'}>
              <path d="M6 2.2L10.2 8H1.8L6 2.2z" fill="currentColor" />
            </svg>
            {stock ? formatPrice(Math.abs(q?.change ?? 0), currency) : '—'}
            <span className="ml-0.5 rounded px-1 py-0.5 text-[11.5px] font-semibold" style={{ background: up ? 'rgba(240,68,82,0.12)' : 'rgba(49,130,246,0.12)' }}>
              {formatPct(q?.changePct)}
            </span>
          </div>
        </div>

        <div className="num mt-2.5 text-[10.5px] text-[#5F6B7A]">
          {q?.regularMarketTime ? `${formatDateLabel(q.regularMarketTime, '1d')} 최근 거래 기준` : '최근 거래 기준'}
          {stock?.source === 'sample' ? ' · 샘플 데이터' : ''}
        </div>

        <div className="divider my-4" />

        <div className="mt-4 grid grid-cols-4 gap-2">
          {[
            { k: '시가', v: q ? formatPrice(q.open, currency) : '—' },
            { k: '고가', v: q ? formatPrice(q.high, currency) : '—', tone: 'up' },
            { k: '저가', v: q ? formatPrice(q.low, currency) : '—', tone: 'down' },
            { k: '거래량', v: formatVolume(q?.volume) },
          ].map((s) => (
            <div key={s.k}>
              <div className="text-[10.5px] text-[#6E7783]">{s.k}</div>
              <div
                className={`num mt-1 text-[13px] font-semibold ${
                  s.tone === 'up' ? 'text-up' : s.tone === 'down' ? 'text-down' : 'text-[#DDE3EC]'
                }`}
              >
                {s.v}
              </div>
            </div>
          ))}
        </div>

        {(q?.fiftyTwoHigh || q?.fiftyTwoLow) && (
          <div className="mt-3 flex items-center gap-3 border-t border-white/[0.04] pt-2.5 text-[10px] text-[#6E7783]">
            <span className="whitespace-nowrap">
              52주 최고 <span className="num font-semibold text-[#F04452]/85">{formatPrice(q?.fiftyTwoHigh, currency)}</span>
            </span>
            <span className="whitespace-nowrap">
              52주 최저 <span className="num font-semibold text-[#3182F6]/85">{formatPrice(q?.fiftyTwoLow, currency)}</span>
            </span>
          </div>
        )}
      </section>

      <section className="card overflow-hidden p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <div className="flex gap-0.5">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                onClick={() => onPeriod(p.id)}
                className={`rounded-lg px-2.5 py-1.5 text-[11.5px] font-bold transition-colors ${
                  period === p.id ? 'bg-white/[0.09] text-white' : 'text-[#707B8A] hover:text-[#B9C2CE]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex rounded-lg bg-white/[0.04] p-0.5">
            <button
              onClick={() => onChartType('candle')}
              aria-label="봉차트"
              className={`rounded-md px-2 py-1 text-[10.5px] font-bold ${chartType === 'candle' ? 'bg-[#2A2F38] text-white' : 'text-[#707B8A]'}`}
            >
              캔들
            </button>
            <button
              onClick={() => onChartType('line')}
              aria-label="라인차트"
              className={`rounded-md px-2 py-1 text-[10.5px] font-bold ${chartType === 'line' ? 'bg-[#2A2F38] text-white' : 'text-[#707B8A]'}`}
            >
              라인
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[10px] text-[#7C8695]">
          {[
            { label: '5일선', v: ma5, color: '#F5C451' },
            { label: '20일선', v: ma20, color: '#4CD7B0' },
            { label: '60일선', v: ma60, color: '#B490F5' },
          ].map((m) => (
            <div key={m.label} className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
              <span className="h-[2px] w-3 rounded-full" style={{ background: m.color }} />
              <span>{m.label}</span>
              <span className="num text-[#A7B1BF]">{m.v ? formatCompactPrice(m.v, currency) : '-'}</span>
            </div>
          ))}
          {forecast && forecast.length > 0 && chart?.interval === '1d' && (
            <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
              <span
                className="h-0 w-3 border-t border-dashed"
                style={{ borderColor: forecast[forecast.length - 1].price >= (chart.candles[chart.candles.length - 1]?.c ?? 0) ? '#5FD8B8' : '#7DB0FF' }}
              />
              <span>예상 흐름</span>
              <span className="text-[#5A6472]">추정</span>
            </div>
          )}
        </div>

        {chart && chart.interval === '1d' && (period === '1d' || period === '1w') && (
          <p className="mt-1.5 text-[9.5px] text-[#5A6472]">
            이 종목은 장중 분봉 정보가 없어 최근 일봉 흐름으로 보여드려요.
          </p>
        )}

        <div className={`relative mt-2 transition-opacity ${chartLoading ? 'opacity-40' : 'opacity-100'}`}>
          {chartLoading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/15 border-t-brand" />
            </div>
          )}
          <PriceChart
            candles={chart?.candles || []}
            interval={chart?.interval || '1d'}
            currency={chart?.quote?.currency || currency}
            type={chartType}
            height={248}
            forecast={chart?.interval === '1d' ? forecast : undefined}
          />
        </div>
      </section>
    </div>
  );
}
