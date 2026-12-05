export function formatPrice(v: number | null | undefined, currency = 'KRW'): string {
  if (v === null || v === undefined || !isFinite(v)) return '-';
  if (currency === 'KRW') return Math.round(v).toLocaleString('ko-KR');
  return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function currencyUnit(currency = 'KRW'): string {
  return currency === 'KRW' ? '원' : '$';
}

export function formatPct(v: number | null | undefined, digits = 2): string {
  if (v === null || v === undefined || !isFinite(v)) return '-';
  return `${v > 0 ? '+' : ''}${v.toFixed(digits)}%`;
}

export function formatVolume(v: number | null | undefined): string {
  if (!v) return '-';
  if (v >= 1e8) return `${(v / 1e8).toFixed(1)}억`;
  if (v >= 1e4) return `${Math.round(v / 1e4).toLocaleString('ko-KR')}만`;
  return v.toLocaleString('ko-KR');
}

export function timeAgo(iso: string): string {
  const t = new Date(iso).getTime();
  if (!isFinite(t)) return '';
  const diff = Date.now() - t;
  const m = Math.floor(diff / 60000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}일 전`;
  return new Date(iso).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
}

export function formatDateLabel(ts: number, interval = '1d'): string {
  const d = new Date(ts * 1000);
  if (interval.endsWith('m') || interval.endsWith('h')) {
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

export function formatAxisLabel(ts: number, interval: string, spanDays: number): string {
  const d = new Date(ts * 1000);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  if (interval.endsWith('m') || interval.endsWith('h')) {
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  if (spanDays > 300) return `${String(d.getFullYear()).slice(2)}.${mm}`;
  return `${mm}.${dd}`;
}

export function formatCompactPrice(v: number | null | undefined, currency = 'KRW'): string {
  if (v === null || v === undefined || !isFinite(v)) return '-';
  if (currency === 'KRW') {
    if (Math.abs(v) >= 1e8) return `${(v / 1e8).toFixed(1)}억`;
    if (Math.abs(v) >= 1e4) return `${(v / 1e4).toFixed(1)}만`;
    return Math.round(v).toLocaleString('ko-KR');
  }
  return v.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

export function marketStateLabel(state: string): string {
  switch (state) {
    case 'REGULAR':
      return '장중';
    case 'PRE':
      return '장전';
    case 'POST':
    case 'POSTPOST':
      return '장후';
    case 'CLOSED':
      return '장마감';
    default:
      return '휴장';
  }
}

export function dday(dueAt: number): string {
  const days = Math.ceil((dueAt - Date.now()) / 86400000);
  if (days > 0) return `D-${days}`;
  if (days === 0) return 'D-Day';
  return `D+${Math.abs(days)}`;
}
