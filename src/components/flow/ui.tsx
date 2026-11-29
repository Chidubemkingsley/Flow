import type { ReactNode } from "react";
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl bg-card p-6 shadow-[0_1px_0_var(--border)] ${className}`}>{children}</div>;
}
export function PageTitle({ title, sub }: { title: string; sub?: string }) {
  return <div className="mb-6"><h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>{sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}</div>;
}
export function ScoreGauge({ score }: { score: number }) {
  const pct = (score - 300) / 550;
  const r = 70, c = Math.PI * r;
  return (
    <svg viewBox="0 0 180 100" className="w-full max-w-[220px]">
      <path d="M20 90a70 70 0 0 1 140 0" stroke="var(--muted)" strokeWidth="16" fill="none" strokeLinecap="round" />
      <path d="M20 90a70 70 0 0 1 140 0" stroke="var(--lime)" strokeWidth="16" fill="none" strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} />
      <text x="90" y="80" textAnchor="middle" className="fill-foreground font-display text-3xl font-bold">{score}</text>
    </svg>
  );
}
