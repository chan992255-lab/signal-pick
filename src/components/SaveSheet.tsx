import { useEffect, useState } from 'react';
import type { Analysis, Horizon } from '../lib/engine';
import { formatPrice } from '../lib/format';

type Props = {
  open: boolean;
  onClose: () => void;
  onConfirm: (direction: 'up' | 'down', horizon: Horizon) => void;
  name: string;
  symbol: string;
  analysisShort: Analysis | null;
  analysisMid: Analysis | null;
  horizon: Horizon;
  price: number;
  currency: string;
};

const josa = (word: string) => {
  const code = word.charCodeAt(word.length - 1);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0 ? '이' : '가';
  return '가';
};

export default function SaveSheet({ open, onClose, onConfirm, name, symbol, analysisShort, analysisMid, horizon, price, currency }: Props) {
  const [direction, setDirection] = useState<'up' | 'down'>('up');
  const [h, setH] = useState<Horizon>(horizon);

  useEffect(() => {
    if (!open) return;
    const a = horizon === 'short' ? analysisShort : analysisMid;
    setDirection((a?.up ?? 50) >= 50 ? 'up' : 'down');
    setH(horizon);
  }, [open, analysisShort?.up, analysisMid?.up, horizon]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  const a = h === 'short' ? analysisShort : analysisMid;
  const myProb = direction === 'up' ? a?.up ?? 50 : a?.down ?? 50;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
      <div className="fade-enter absolute inset-0 bg-black/65 backdrop-blur-[2px]" onClick={onClose} />
      <div className="sheet-enter relative w-full max-w-[440px] rounded-t-[24px] border border-white/[0.08] bg-[#12151B] p-5 pb-[calc(20px+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[24px] sm:pb-5">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15 sm:hidden" />
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-[16px] font-extrabold text-white">예측 저장하기</h3>
            <p className="num mt-1 text-[11px] text-[#6E7783]">
              {name} · {symbol}
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-[#8A94A2] hover:text-white" aria-label="닫기">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-[11.5px] text-[#8A94A2]">저장 기준 현재가</span>
            <span className="num text-[17px] font-bold text-white">
              {formatPrice(price, currency)}
              <span className="ml-1 text-[11px] font-medium text-[#8A94A2]">{currency === 'KRW' ? '원' : 'USD'}</span>
            </span>
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-2 text-[11.5px] font-semibold text-[#8A94A2]">어떤 방향으로 예측할까요?</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setDirection('up')}
              className={`tap rounded-xl border px-3 py-3 text-left transition-colors ${
                direction === 'up' ? 'border-up/50 bg-up/10' : 'border-white/[0.07] bg-white/[0.02]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className={`text-[12.5px] font-bold ${direction === 'up' ? 'text-up' : 'text-[#B9C2CE]'}`}>상승 예측</span>
                {direction === 'up' && <span className="text-[10px] text-up">✓</span>}
              </div>
              <div className="num mt-1 text-[11px] text-[#7C8695]">확률 {a?.up ?? '-'}%</div>
            </button>
            <button
              onClick={() => setDirection('down')}
              className={`tap rounded-xl border px-3 py-3 text-left transition-colors ${
                direction === 'down' ? 'border-down/50 bg-down/10' : 'border-white/[0.07] bg-white/[0.02]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className={`text-[12.5px] font-bold ${direction === 'down' ? 'text-down' : 'text-[#B9C2CE]'}`}>하락 예측</span>
                {direction === 'down' && <span className="text-[10px] text-down">✓</span>}
              </div>
              <div className="num mt-1 text-[11px] text-[#7C8695]">확률 {a?.down ?? '-'}%</div>
            </button>
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-2 text-[11.5px] font-semibold text-[#8A94A2]">평가 시점</div>
          <div className="flex gap-2">
            {(
              [
                { id: 'short', label: '1주 뒤' },
                { id: 'mid', label: '1개월 뒤' },
              ] as { id: Horizon; label: string }[]
            ).map((x) => (
              <button
                key={x.id}
                onClick={() => setH(x.id)}
                className={`tap flex-1 rounded-xl border py-2.5 text-[12.5px] font-semibold ${
                  h === x.id ? 'border-brand/40 bg-brand/[0.08] text-brand' : 'border-white/[0.07] bg-white/[0.02] text-[#A7B1BF]'
                }`}
              >
                {x.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-white/[0.03] px-3.5 py-2.5 text-[10.5px] leading-relaxed text-[#7C8695]">
          {name}{josa(name)} {h === 'short' ? '1주' : '1개월'} 뒤 저장가보다 {direction === 'up' ? '오르면 적중' : '내리면 적중'}으로 기록돼요.
          (확률 {myProb}%)
        </div>

        <button
          onClick={() => onConfirm(direction, h)}
          className="tap mt-4 h-12 w-full rounded-xl bg-brand text-[14px] font-extrabold text-[#04241C]"
        >
          이 예측 저장하기
        </button>
        <button onClick={onClose} className="mt-2 h-10 w-full text-[12.5px] font-semibold text-[#7C8695]">
          취소
        </button>
      </div>
    </div>
  );
}
