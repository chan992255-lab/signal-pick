export default function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="lg-mark" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#2FD3A8" />
          <stop offset="1" stopColor="#9BF3DA" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="#0F1A17" />
      <rect x="1" y="1" width="38" height="38" rx="10" stroke="rgba(76,215,176,0.25)" strokeWidth="1" fill="none" />
      <path
        d="M7.5 26.5L14 21.2L19 24.3L25 16.6L32.5 13"
        stroke="url(#lg-mark)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32.5" cy="13" r="2.4" fill="#7DEBCB" />
    </svg>
  );
}
