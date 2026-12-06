import type { TradeTiming } from '../lib/timing';
import { formatPrice } from '../lib/format';

type Props = {
  timing: TradeTiming | null;
};

const STANCE_STYLE: Record<TradeTiming['stance'], string> = {
  buy: 'border-up/25 bg-up/12 text-[#FF8A93]',
  dip: 'border-brand/25 bg-brand/12 text-brand',
  hold: 'border-white/10 bg-white/[0.06] text-[#C4CCD8]',
  sell: 'border-down/25 bg-down/12 text-[#7DB0FF]',
};

export default function TimingCard({ timing }: Props) {
  if (!timing) {
    return (
      <section className="card p-5">
        <div className="h-4 w-28 animate-pulse rounded bg-white/[0.06]" />
        <div className="mt-3 h-12 w-full animate-pulse rounded-xl bg-white/[0.04]" />
        <div className="mt-3 h-16 w-full animate-pulse rounded-xl bg-white/[0.03]" />
      </section>
    );
  }

  const { stanceLabel, stance, currency, buyZone, sellTarget, stopLine, support, resistance, reasons, forecast } = timing;
  const money = (v: number | null | undefined) => (v === null || v === undefined ? '-' : formatPrice(v, currency));

  const cells: { label: string; value: string; hint: string; color: string }[] = [
    {
      label: '매수 참고 구간',
      value: buyZone ? `${money(buyZone.low)} ~ ${money(buyZone.high)}` : '-',
      hint: support ? `20일 지지선 ${money(support)}` : '지지선 계산 중',
      color: 'text-[#5FD8B8]',
    },
    {
      label: `1차 목표 매도가`,
      value: money(sellTarget),
      hint: resistance ? `20일 저항선 ${money(resistance)}` : '저항선 기준',
      color: 'text-up',
    },
    {
      label: '추세 이탈 주의선',
      value: money(stopLine),
      hint: '20일선·지지선 아래',
      color: 'text-down',
    },
  ];

  return (
    <section className="card p-4 sm:p-5">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-brand/10">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
              <path d="M12 3v18M7 8l5-5 5 5" stroke="#4CD7B0" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <h2 className="text-[14px] font-bold text-white">매수·매도 타이밍</h2>
        </div>
        <span className={`shrink-0 rounded-lg border px-2 py-1 text-[10.5px] font-bold ${STANCE_STYLE[stance]}`}>{stanceLabel}</span>
      </div>

      <div className="mt-3.5 grid grid-cols-3 gap-2">
        {cells.map((c) => (
          <div key={c.label} className="rounded-xl border border-white/[0.05] bg-white/[0.025] px-2.5 py-2.5">
            <div className="text-[9.5px] leading-tight text-[#6E7783]">{c.label}</div>
            <div className={`num mt-1.5 text-[12.5px] font-bold leading-tight ${c.color}`}>{c.value}</div>
            <div className="num mt-1 text-[9px] leading-tight text-[#5A6472]">{c.hint}</div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2.5">
        <span className="mt-0.5 shrink-0">
          <svg width="22" height="12" viewBox="0 0 24 12" fill="none">
            <path
              d="M1 9c3-1 5-4 8-3s4 4 6 2 3-5 8-6"
              stroke={forecast.direction === 'down' ? '#7DB0FF' : '#5FD8B8'}
              strokeWidth="1.6"
              strokeDasharray="3 2.5"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="text-[11.5px] font-semibold leading-snug text-[#DDE3EC]">{forecast.summary}</p>
          <p className="mt-1 text-[9.5px] text-[#5F6B7A]">
            차트 오른쪽 점선이 같은 엔진으로 계산한 5~15거래일 예상 흐름이에요.
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-1 border-t border-white/[0.05] pt-2.5">
        {reasons.map((r, i) => (
          <p key={i} className="num text-[10.5px] leading-relaxed text-[#7C8695]">
            {r}
          </p>
        ))}
      </div>

      <p className="mt-2 text-[9.5px] leading-relaxed text-[#4E5865]">
        실제 시세·차트 지표·뉴스 감성에서만 계산한 참고 구간이며, 확정 예측이 아니에요.
      </p>
    </section>
  );
}
