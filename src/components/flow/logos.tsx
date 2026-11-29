export function SolanaLogo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 100" className={className} aria-label="Solana">
      <defs>
        <linearGradient id="sol" x1="0" y1="100" x2="120" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#9945FF" />
          <stop offset="1" stopColor="#14F195" />
        </linearGradient>
      </defs>
      <path fill="url(#sol)" d="M20 76h96l-16 18H4zM20 6h96l-16 18H4zM100 41H4l16 18h96z" />
    </svg>
  );
}
export function PollarLogo({ className = "" }: { className?: string }) {
  // Official Pollar logo from docs.pollar.xyz/logo.png (polar bear on ice).
  return <img src="/pollar-logo.png" alt="Pollar" className={className} />;
}
export function FlowMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-label="Flow">
      <path d="M6 12c8-6 14 6 28 0M6 20c8-6 14 6 28 0M6 28c8-6 14 6 28 0" stroke="currentColor" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}
