// Brand mark: a heart with a heartbeat line cut through it.
export default function Logo({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 28.5C5.5 20.5 2.5 15 2.5 10.6A6.9 6.9 0 0 1 16 8.2a6.9 6.9 0 0 1 13.5 2.4C29.5 15 26.5 20.5 16 28.5Z" fill="var(--acc)" />
      <path d="M6 16.5h6l2.2-5.5 3.2 10.5 2.6-7.5 1.2 2.5H26" fill="none" stroke="var(--bg)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
