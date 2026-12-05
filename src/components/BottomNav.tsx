import type { Tab } from '../App';

type Props = { tab: Tab; onTab: (t: Tab) => void; recordCount: number };

export default function BottomNav({ tab, onTab, recordCount }: Props) {
  const items: { id: Tab; label: string; icon: JSX.Element }[] = [
    {
      id: 'analysis',
      label: '시그널 분석',
      icon: (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
          <path
            d="M4 16.5l4.5-5 3.5 2.5 4-6 4 3"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M4 20h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.45" />
        </svg>
      ),
    },
    {
      id: 'records',
      label: '내 예측',
      icon: (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
          <rect x="4" y="4" width="16" height="17" rx="3.2" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8 9h8M8 13h5M8 17h3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      ),
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-white/[0.07] bg-[#0B0D11]/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <div className="mx-auto flex max-w-[480px] items-stretch justify-around">
        {items.map((it) => {
          const on = tab === it.id;
          return (
            <button
              key={it.id}
              onClick={() => onTab(it.id)}
              className={`relative flex flex-1 flex-col items-center gap-1 py-2.5 ${on ? 'text-white' : 'text-[#6E7783]'}`}
            >
              {it.icon}
              <span className={`text-[10.5px] font-semibold ${on ? '' : 'text-[#6E7783]'}`}>{it.label}</span>
              {it.id === 'records' && recordCount > 0 && (
                <span className="absolute right-[28%] top-1.5 min-w-[15px] rounded-full bg-brand px-1 text-[9px] font-bold leading-[15px] text-[#06231C]">
                  {recordCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
