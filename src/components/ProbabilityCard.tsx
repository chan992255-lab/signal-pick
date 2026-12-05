import type { Analysis, Horizon } from '../lib/engine';

type Props = {
  analysis: Analysis | null;
  horizon: Horizon;
  onHorizon: (h: Horizon) => void;
  onSave: () => void;
  saving?: boolean;
  symbolName: string;
};

export default function ProbabilityCard({ analysis, horizon, onHorizon, onSave, saving, symbolName }: Props) {
  if (!analysis) {
    return (
      <div className="card p-5">
        <div className="mb-4 h-5 w-28 animate-pulse rounded bg-white/[0.06]" />
        <div className="mb-3 h-12 w-40 animate-pulse rounded bg-white/[0.05]" />
        <div className="h-3 w-full animate-pulse rounded-full bg-white/[0.05]" />
        <div className="mt-6 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-white/[0.03]" />
          ))}
        </div>
      </div>
    );
  }

  const { up, down, summary, confidence, reasons } = analysis;

  return (
    <section className="card relative overflow-hidden p-5 shadow-card">
      <div
        className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full blur-3xl"
        style={{ background: up >= down ? 'rgba(240,68,82,0.16)' : 'rgba(49,130,246,0.16)' }}
      />
      <div className="relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-brand/10">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                <path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12L13 2z" fill="#4CD7B0" />
              </svg>
            </span>
            <h2 className="text-[14px] font-bold text-white">상승 확률 분석</h2>
          </div>
          <div className="flex rounded-lg bg-white/[0.05] p-0.5">
            {(
              [
                { id: 'short', label: '1주' },
                { id: 'mid', label: '1개월' },
              ] as { id: Horizon; label: string }[]
            ).map((h) => (
              <button
                key={h.id}
                onClick={() => onHorizon(h.id)}
                className={`rounded-md px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                  horizon === h.id ? 'bg-[#2A2F38] text-white shadow-sm' : 'text-[#8A94A2]'
                }`}
              >
                {h.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-end justify-between">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="num text-[44px] font-extrabold leading-none tracking-tight text-up">{up}</span>
              <span className="text-[17px] font-bold text-up/80">%</span>
            </div>
            <div className="mt-1.5 text-[12px] font-semibold text-[#B9C2CE]">상승 확률</div>
          </div>
          <div className="mb-1 text-right">
            <div className="flex items-baseline justify-end gap-1">
              <span className="num text-[22px] font-bold leading-none text-down">{down}</span>
              <span className="text-[12px] font-bold text-down/80">%</span>
            </div>
            <div className="mt-1.5 text-[11px] font-medium text-[#7C8695]">하락 확률</div>
          </div>
        </div>

        <div className="mt-3.5 flex h-3 w-full gap-[3px] overflow-hidden rounded-full bg-white/[0.04]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#F04452] to-[#FF6B76] transition-all duration-700"
            style={{ width: `calc(${up}% - 1.5px)` }}
          />
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#2F73DE] to-[#3182F6] transition-all duration-700"
            style={{ width: `calc(${down}% - 1.5px)` }}
          />
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-white/[0.05] bg-white/[0.025] px-3.5 py-3">
          <span
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${
              up >= down ? 'bg-up/12 text-up' : 'bg-down/12 text-down'
            }`}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" className={up >= down ? '' : 'rotate-180'}>
              <path d="M12 19V5M6 11l6-6 6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold leading-snug text-[#E6EBF2]">{summary}</p>
            <div className="mt-1.5 flex items-center gap-2 text-[10.5px] text-[#7C8695]">
              <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-medium">신뢰도 {confidence}</span>
              <span className="num">
                지표 {analysis.indicators.rsi !== null ? `RSI ${analysis.indicators.rsi}` : '분석 중'}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <h3 className="text-[12px] font-bold text-[#8A94A2]">왜 이런 결과가 나왔나요</h3>
          <span className="text-[10px] text-[#5F6B7A]">차트 지표 + 뉴스 흐름</span>
        </div>

        <ul className="mt-2.5 space-y-2">
          {reasons.map((r, i) => (
            <li
              key={i}
              className={`rounded-xl border px-3.5 py-3 ${
                r.tone === 'positive'
                  ? 'border-up/15 bg-up/[0.055]'
                  : r.tone === 'negative'
                    ? 'border-down/15 bg-down/[0.055]'
                    : 'border-white/[0.06] bg-white/[0.02]'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold ${
                    r.tone === 'positive'
                      ? 'bg-up/15 text-[#FF8A93]'
                      : r.tone === 'negative'
                        ? 'bg-down/15 text-[#7DB0FF]'
                        : 'bg-white/[0.07] text-[#9AA4B2]'
                  }`}
                >
                  {r.tag}
                </span>
                <span className="text-[12.5px] font-semibold text-[#E6EBF2]">{r.title}</span>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#8A94A2]">{r.detail}</p>
            </li>
          ))}
        </ul>

        <button
          onClick={onSave}
          disabled={saving}
          className="tap mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-[14px] font-extrabold text-[#04241C] shadow-glow disabled:opacity-60"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M5 4h11l3 3v13H5V4z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
            <path d="M8 4v5h7V4M8 20v-6h8v6" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          </svg>
          {symbolName} {horizon === 'short' ? '1주' : '1개월'} 예측 저장
        </button>
        <p className="mt-2 text-center text-[10px] leading-relaxed text-[#5F6B7A]">
          저장한 시점의 가격과 비교해 적중 여부를 자동으로 확인해 드려요.
        </p>
      </div>
    </section>
  );
}
