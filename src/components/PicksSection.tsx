import { useEffect, useState } from 'react';
import type { SearchResult } from '../lib/api';
import { formatPct, formatPrice } from '../lib/format';

type Pick = {
  rank: number;
  symbol: string;
  name: string;
  market: 'KR' | 'US';
  currency: string;
  price: number;
  changePct: number;
  up: number;
  down: number;
  trend: 'up' | 'down' | 'flat';
  newsCount: number;
  points: string[];
};

type Props = {
  onSelect: (r: SearchResult) => void;
};

export default function PicksSection({ onSelect }: Props) {
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const ac = new AbortController();
    fetch('/api/picks', { signal: ac.signal, headers: { Accept: 'application/json' } })
      .then((r) => r.json())
      .then((d: { ok?: boolean; picks?: Pick[] }) => {
        if (ac.signal.aborted) return;
        if (d?.ok && Array.isArray(d.picks) && d.picks.length) setPicks(d.picks);
        else setFailed(true);
      })
      .catch(() => {
        if (!ac.signal.aborted) setFailed(true);
      });
    return () => ac.abort();
  }, []);

  if (failed) return null;

  return (
    <section className="mb-3">
      <div className="mb-2 flex items-end justify-between px-0.5">
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-brand/10">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
              <path d="M4 18V9M10 18V5M16 18v-6M22 18V3" stroke="#4CD7B0" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </span>
          <h2 className="text-[14px] font-bold text-white">오늘의 펀드매니저 추천</h2>
        </div>
        <span className="text-[10px] text-[#5F6B7A]">시세·차트·뉴스로 매일 다시 계산</span>
      </div>

      <div className="hide-scroll -mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {picks === null
          ? [0, 1, 2, 3].map((i) => (
              <div key={i} className="card h-[134px] w-[244px] shrink-0 animate-pulse p-4 sm:w-auto">
                <div className="h-3 w-20 rounded bg-white/[0.06]" />
                <div className="mt-3 h-6 w-28 rounded bg-white/[0.06]" />
                <div className="mt-3 h-3 w-full rounded bg-white/[0.04]" />
              </div>
            ))
          : picks.map((p) => (
              <button
                key={p.symbol}
                onClick={() => onSelect({ symbol: p.symbol, name: p.name, market: p.market })}
                className="card tap group w-[244px] shrink-0 snap-start p-3.5 text-left transition-colors hover:border-white/[0.12] sm:w-auto"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="num rounded bg-brand/12 px-1 py-0.5 text-[9.5px] font-bold text-brand">
                        {p.rank}위
                      </span>
                      <span className="truncate text-[13.5px] font-bold text-white">{p.name}</span>
                    </div>
                    <div className="num mt-1 text-[10px] text-[#6E7783]">{p.symbol}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="flex items-baseline justify-end gap-0.5">
                      <span className="num text-[17px] font-extrabold leading-none text-up">{p.up}</span>
                      <span className="text-[10.5px] font-bold text-up/80">%</span>
                    </div>
                    <div className="mt-1 text-[9.5px] text-[#6E7783]">상승 확률</div>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center gap-2">
                  <span className="num text-[13px] font-bold text-[#E6EBF2]">
                    {formatPrice(p.price, p.currency)}
                    <span className="ml-0.5 text-[10px] font-medium text-[#8A94A2]">{p.currency === 'KRW' ? '원' : 'USD'}</span>
                  </span>
                  <span
                    className={`num rounded px-1 py-0.5 text-[10.5px] font-bold ${
                      p.changePct >= 0 ? 'bg-up/12 text-up' : 'bg-down/12 text-down'
                    }`}
                  >
                    {formatPct(p.changePct)}
                  </span>
                </div>

                <div className="mt-2 space-y-0.5">
                  {p.points.map((line, i) => (
                    <p key={i} className="truncate text-[10.5px] leading-relaxed text-[#8A94A2]">
                      · {line}
                    </p>
                  ))}
                </div>
              </button>
            ))}
      </div>
      <p className="mt-1.5 px-0.5 text-[9.5px] text-[#4E5865]">
        실제 일봉·이동평균·거래량·뉴스 감성으로 계산한 참고 결과예요. 투자 판단의 책임은 본인에게 있습니다.
      </p>
    </section>
  );
}
