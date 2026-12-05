import Logo from './Logo';
import type { Tab } from '../App';

type Props = {
  tab: Tab;
  onTab: (t: Tab) => void;
  marketLabel: string;
  live: boolean;
};

const TABS: { id: Tab; label: string }[] = [
  { id: 'analysis', label: '시그널 분석' },
  { id: 'records', label: '내 예측 기록' },
];

export default function Header({ tab, onTab, marketLabel, live }: Props) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.055] bg-[#08090C]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-4 px-4 sm:px-6">
        <button onClick={() => onTab('analysis')} className="flex items-center gap-2.5">
          <Logo size={32} />
          <div className="text-left leading-none">
            <div className="text-[17px] font-extrabold tracking-tight text-white">
              시그널픽<span className="ml-1 text-[11px] font-semibold tracking-normal text-[#5F6B7A]">SignalPick</span>
            </div>
          </div>
        </button>

        <nav className="hidden items-center gap-1 rounded-full border border-white/[0.06] bg-white/[0.03] p-1 lg:flex">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => onTab(t.id)}
              className={`rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                tab === t.id ? 'bg-white text-[#0B0D11]' : 'text-[#8A94A2] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${live ? 'bg-brand animate-pulse-soft' : 'bg-[#F5C451]'}`}
            />
            <span className="text-[11px] font-semibold text-[#A7B1BF]">{marketLabel}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
