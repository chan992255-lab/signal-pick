import { useMemo, useState } from 'react';
import type { PredictionRecord } from '../lib/storage';
import { score } from '../lib/storage';
import { dday, formatDateLabel, formatPrice, formatPct } from '../lib/format';

type Props = {
  records: PredictionRecord[];
  onDelete: (id: string) => void;
  onCheck: () => void;
  checking: boolean;
  onGoAnalysis: () => void;
};

type Filter = 'all' | 'pending' | 'hit' | 'miss';

const money = (v: number, currency: string) =>
  currency === 'KRW' ? formatPrice(v, 'KRW') : `$${formatPrice(v, 'USD')}`;

export default function RecordsView({ records, onDelete, onCheck, checking, onGoAnalysis }: Props) {
  const [filter, setFilter] = useState<Filter>('all');
  const stats = useMemo(() => score(records), [records]);
  const pending = records.filter((r) => !r.result).length;

  const list = records.filter((r) => {
    if (filter === 'all') return true;
    if (filter === 'pending') return !r.result;
    return r.result === filter;
  });

  const rate = stats.rate ?? 0;
  const R = 34;
  const C = 2 * Math.PI * R;

  return (
    <div className="space-y-3">
      <section className="card p-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[19px] font-extrabold tracking-tight text-white">내 예측 기록</h1>
            <p className="mt-1 text-[11.5px] text-[#6E7783]">저장한 예측이 실제로 맞았는지 자동으로 채점해요</p>
          </div>
          <button
            onClick={onCheck}
            disabled={checking}
            className="tap flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-[11px] font-semibold text-[#B9C2CE] disabled:opacity-50"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" className={checking ? 'animate-spin' : ''}>
              <path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v4h-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {checking ? '확인 중' : '지금 채점'}
          </button>
        </div>

        <div className="mt-5 flex items-center gap-5">
          <div className="relative h-[88px] w-[88px] shrink-0">
            <svg width="88" height="88" viewBox="0 0 88 88" className="-rotate-90">
              <circle cx="44" cy="44" r={R} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="8" />
              <circle
                cx="44"
                cy="44"
                r={R}
                fill="none"
                stroke="#4CD7B0"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${(rate / 100) * C} ${C}`}
                style={{ transition: 'stroke-dasharray 0.8s ease' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="num text-[21px] font-extrabold leading-none text-white">{stats.rate === null ? '—' : `${rate}%`}</span>
              <span className="mt-1 text-[9.5px] text-[#6E7783]">적중률</span>
            </div>
          </div>
          <div className="grid flex-1 grid-cols-3 gap-2">
            {[
              { k: '평가 완료', v: `${stats.judged}건` },
              { k: '적중', v: `${stats.hits}건`, tone: 'text-brand' },
              { k: '대기 중', v: `${pending}건`, tone: 'text-[#F5C451]' },
            ].map((s) => (
              <div key={s.k} className="rounded-xl border border-white/[0.05] bg-white/[0.02] px-2.5 py-2.5">
                <div className="text-[9.5px] text-[#6E7783]">{s.k}</div>
                <div className={`num mt-1 text-[13px] font-bold ${s.tone || 'text-[#DDE3EC]'}`}>{s.v}</div>
              </div>
            ))}
          </div>
        </div>
        {stats.judged === 0 && records.length > 0 && (
          <p className="mt-4 text-[11px] leading-relaxed text-[#7C8695]">
            평가 시점이 지나면 앱을 열 때마다 실제 가격과 비교해 적중 여부를 채점해요.
          </p>
        )}
      </section>

      <div className="flex gap-1.5 overflow-x-auto hide-scroll pb-0.5">
        {(
          [
            { id: 'all', label: `전체 ${records.length}` },
            { id: 'pending', label: `대기 ${pending}` },
            { id: 'hit', label: '적중' },
            { id: 'miss', label: '빗나감' },
          ] as { id: Filter; label: string }[]
        ).map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
              filter === f.id
                ? 'border-white/20 bg-white text-[#0B0D11]'
                : 'border-white/[0.07] bg-white/[0.02] text-[#9AA4B2]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {records.length === 0 ? (
        <section className="card flex flex-col items-center px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.07] bg-white/[0.03]">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" className="text-[#5F6B7A]">
              <path d="M4 17l5-5 3.5 3L19 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4 20h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
            </svg>
          </div>
          <h3 className="mt-4 text-[14px] font-bold text-[#DDE3EC]">아직 저장한 예측이 없어요</h3>
          <p className="mt-1.5 max-w-[260px] text-[11.5px] leading-relaxed text-[#7C8695]">
            종목을 분석하고 상승·하락 예측을 저장하면 1주·1개월 뒤에 실제 결과와 비교해 드려요.
          </p>
          <button onClick={onGoAnalysis} className="tap mt-5 rounded-xl bg-brand px-4 py-2.5 text-[12.5px] font-bold text-[#04241C]">
            종목 분석하러 가기
          </button>
        </section>
      ) : (
        <div className="space-y-2">
          {list.map((r) => {
            const change = r.priceAtCheck ? ((r.priceAtCheck - r.priceAtSave) / r.priceAtSave) * 100 : null;
            const hit = r.result === 'hit';
            return (
              <article key={r.id} className="card px-4 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[13.5px] font-bold text-[#EDF1F7]">{r.name}</span>
                      <span className="num text-[10px] text-[#6E7783]">{r.symbol}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[10.5px] text-[#7C8695]">
                      <span>{r.horizon === 7 ? '1주 예측' : '1개월 예측'}</span>
                      <span className="text-white/15">·</span>
                      <span className="num">{formatDateLabel(r.createdAt / 1000, '1d')} 저장</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {r.result ? (
                      <span
                        className={`rounded-md px-2 py-1 text-[10px] font-bold ${
                          hit ? 'bg-brand/12 text-brand' : 'bg-white/[0.06] text-[#94A0B0]'
                        }`}
                      >
                        {hit ? '적중' : '빗나감'}
                      </span>
                    ) : (
                      <span className="num rounded-md bg-[#F5C451]/10 px-2 py-1 text-[10px] font-bold text-[#F5C451]">
                        {dday(r.dueAt)}
                      </span>
                    )}
                    <button
                      onClick={() => onDelete(r.id)}
                      aria-label="예측 삭제"
                      className="rounded-md p-1 text-[#4F5966] hover:text-[#F04452]"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                        <path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between rounded-xl bg-white/[0.025] px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        r.direction === 'up' ? 'bg-up/12 text-[#FF8A93]' : 'bg-down/12 text-[#7DB0FF]'
                      }`}
                    >
                      {r.direction === 'up' ? '상승 예측' : '하락 예측'}
                    </span>
                    <span className="num text-[10.5px] text-[#7C8695]">확률 {r.prob}%</span>
                  </div>
                  <div className="num flex items-center gap-1.5 text-[11px]">
                    <span className="text-[#A7B1BF]">{money(r.priceAtSave, r.currency)}</span>
                    <svg width="9" height="9" viewBox="0 0 12 12" fill="none" className="text-[#5F6B7A]">
                      <path d="M2 6h8M7 3l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className={r.result ? (hit ? 'font-bold text-brand' : 'font-bold text-[#DDE3EC]') : 'text-[#5F6B7A]'}>
                      {r.priceAtCheck ? money(r.priceAtCheck, r.currency) : '평가 전'}
                    </span>
                    {change !== null && (
                      <span className={change >= 0 ? 'text-up' : 'text-down'}>({formatPct(change, 1)})</span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
          {!list.length && (
            <div className="rounded-xl border border-white/[0.05] bg-white/[0.02] py-10 text-center text-[12px] text-[#6E7783]">
              해당하는 기록이 없어요.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
