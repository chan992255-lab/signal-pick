import type { NewsPayload } from '../lib/engine';
import { timeAgo } from '../lib/format';

type Props = {
  news: NewsPayload | null;
  loading: boolean;
  onRetry: () => void;
};

const TONE = {
  positive: { label: '호재', cls: 'bg-up/12 text-[#FF8A93] border-up/20' },
  negative: { label: '악재', cls: 'bg-down/12 text-[#7DB0FF] border-down/20' },
  neutral: { label: '중립', cls: 'bg-white/[0.05] text-[#94A0B0] border-white/10' },
};

export default function NewsPanel({ news, loading, onRetry }: Props) {
  const s = news?.sentiment;
  const total = s?.total || 0;
  const hasNews = !!news?.items?.length;

  return (
    <section className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-[14px] font-bold text-white">관련 뉴스</h2>
            {news?.source === 'live' && total > 0 && (
              <span className="rounded bg-white/[0.05] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#8A94A2]">
                {total}건 분석
              </span>
            )}
          </div>
          <p className="mt-1 text-[10.5px] text-[#6E7783]">최신 뉴스 제목의 호재·악재 키워드를 분석했어요</p>
        </div>
        {total > 0 && (
          <div className="flex shrink-0 gap-1">
            <span className="rounded-md border border-up/20 bg-up/10 px-1.5 py-0.5 text-[10px] font-bold text-[#FF8A93]">
              호재 {s?.positive}
            </span>
            <span className="rounded-md border border-down/20 bg-down/10 px-1.5 py-0.5 text-[10px] font-bold text-[#7DB0FF]">
              악재 {s?.negative}
            </span>
          </div>
        )}
      </div>

      {total > 0 && (
        <div className="mt-3 flex h-1.5 w-full gap-[2px] overflow-hidden rounded-full bg-white/[0.04]">
          <div className="h-full bg-up/70" style={{ width: `${(s!.positive / total) * 100}%` }} />
          <div className="h-full bg-white/20" style={{ width: `${(s!.neutral / total) * 100}%` }} />
          <div className="h-full bg-down/70" style={{ width: `${(s!.negative / total) * 100}%` }} />
        </div>
      )}

      {loading && !news && (
        <div className="mt-4 space-y-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl bg-white/[0.03] p-3.5">
              <div className="h-3 w-4/5 animate-pulse rounded bg-white/[0.06]" />
              <div className="mt-2 h-2.5 w-2/5 animate-pulse rounded bg-white/[0.04]" />
            </div>
          ))}
        </div>
      )}

      {news?.source === 'unavailable' && (
        <div className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-6 text-center">
          <p className="text-[12.5px] text-[#8A94A2]">뉴스 피드를 불러오지 못했어요.</p>
          <button onClick={onRetry} className="tap mt-3 rounded-lg bg-white/[0.08] px-3 py-1.5 text-[11.5px] font-semibold text-white">
            다시 불러오기
          </button>
        </div>
      )}

      {hasNews && (
        <>
          <div className="mt-3.5 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3.5 py-3">
            {news!.summary.slice(0, 2).map((line, i) => (
              <p key={i} className="text-[11.5px] leading-relaxed text-[#99A3B1]">
                {line}
              </p>
            ))}
          </div>

          <ul className="mt-2 divide-y divide-white/[0.05]">
            {news!.items.slice(0, 8).map((item) => {
              const tone = TONE[item.sentiment];
              return (
                <li key={item.link + item.title}>
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start gap-3 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[12.5px] font-medium leading-snug text-[#DDE3EC] group-hover:text-white">
                        {item.title}
                      </p>
                      <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-[#6E7783]">
                        <span className="max-w-[130px] truncate">{item.source}</span>
                        <span className="text-white/15">·</span>
                        <span>{timeAgo(item.publishedAt)}</span>
                      </div>
                    </div>
                    <span className={`mt-0.5 shrink-0 rounded border px-1.5 py-0.5 text-[9.5px] font-bold ${tone.cls}`}>
                      {tone.label}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[#5F6B7A]">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
              <path d="M12 11v5M12 8h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            뉴스 제목·요약의 키워드 기반 분석으로, 사실 관계를 검증한 결과는 아니에요.
          </div>
        </>
      )}
    </section>
  );
}
