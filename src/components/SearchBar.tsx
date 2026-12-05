import { useEffect, useRef, useState } from 'react';
import { searchStocks, type SearchResult } from '../lib/api';

type Props = {
  onSelect: (s: SearchResult) => void;
  compact?: boolean;
};

export default function SearchBar({ onSelect, compact = false }: Props) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setLoading(true);
      try {
        const r = await searchStocks(query.trim(), ctrl.signal);
        setResults(r);
        setActive(0);
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setResults([]);
      } finally {
        if (!abortRef.current?.signal.aborted) setLoading(false);
      }
    }, query ? 220 : 0);
    return () => clearTimeout(t);
  }, [query, open]);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const choose = (s: SearchResult) => {
    onSelect(s);
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
  };

  return (
    <div ref={boxRef} className="relative w-full">
      <div
        className={`flex items-center gap-2.5 rounded-2xl border border-white/[0.07] bg-ink-800/80 px-4 transition-colors focus-within:border-brand/40 ${
          compact ? 'h-11' : 'h-13 py-3.5'
        }`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="shrink-0 text-[#7E8794]">
          <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
          <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, results.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === 'Enter' && results[active]) {
              choose(results[active]);
            } else if (e.key === 'Escape') {
              setOpen(false);
            }
          }}
          placeholder="종목명·티커 검색  예: 삼성전자, NVDA"
          aria-label="종목 검색"
          className="w-full bg-transparent text-[15px] font-medium text-white placeholder:text-[#69707C] focus:outline-none"
        />
        {query && (
          <button
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="shrink-0 text-[#69707C] hover:text-white"
            aria-label="검색어 지우기"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.25" />
              <path d="M9 9l6 6M15 9l-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>

      {open && (
        <div className="fade-enter absolute left-0 right-0 top-[calc(100%+8px)] z-40 overflow-hidden rounded-2xl border border-white/10 bg-[#12151B] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85)]">
          <div className="flex items-center justify-between px-4 pb-1 pt-3">
            <span className="text-[11px] font-semibold tracking-wide text-[#6E7783]">
              {query ? '검색 결과' : '인기 종목'}
            </span>
            {loading && <span className="text-[11px] text-[#6E7783]">찾는 중…</span>}
          </div>
          <div className="max-h-[320px] overflow-y-auto hide-scroll pb-2">
            {results.map((r, i) => (
              <button
                key={r.symbol}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(r)}
                className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors ${
                  i === active ? 'bg-white/[0.055]' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[14px] font-semibold text-[#EDF1F7]">{r.name}</span>
                    <span className="num shrink-0 text-[11px] text-[#6E7783]">{r.symbol}</span>
                  </div>
                  {r.en && <div className="truncate text-[11px] text-[#6E7783]">{r.en}</div>}
                </div>
                <span
                  className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                    r.market === 'KR' ? 'bg-[#1B2A26] text-[#5FD8B8]' : 'bg-[#1A2333] text-[#6FA8F5]'
                  }`}
                >
                  {r.market === 'KR' ? '한국' : r.market === 'JP' ? '일본' : '미국'}
                </span>
              </button>
            ))}
            {!loading && !results.length && (
              <div className="px-4 py-6 text-center text-[13px] text-[#6E7783]">
                검색 결과가 없어요. 티커로 직접 검색해 보세요.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
