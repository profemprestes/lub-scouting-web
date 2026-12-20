import { getPercentileTier } from '@/lib/analytics/formulas';

interface PercentileBarProps {
  value: string;
  pct: number;
  lowSample?: boolean;
  label?: string;
}

const TIER_STYLES = {
  elite: { fill: '#0F766E', bg: '#CCFBF1', text: '#0F766E' },
  good: { fill: '#0369A1', bg: '#E0F2FE', text: '#0369A1' },
  mid: { fill: '#64748B', bg: '#F1F5F9', text: '#475569' },
  low: { fill: '#B45309', bg: '#FEF3C7', text: '#B45309' },
  poor: { fill: '#B91C1C', bg: '#FEE2E2', text: '#B91C1C' },
};

export function PercentileBar({
  value,
  pct,
  lowSample = false,
  label,
}: PercentileBarProps) {
  const clamped = Math.max(0, Math.min(99, Math.round(pct)));
  const tier = getPercentileTier(clamped);
  const style = TIER_STYLES[tier];

  return (
    <div
      className={`flex items-center gap-2 ${lowSample ? 'opacity-45' : ''}`}
      title={label ? `${label}: Percentil ${clamped}` : `Percentil ${clamped}`}
    >
      <span className="w-12 text-right text-xs font-semibold tabular-nums text-[var(--ink)]">
        {value}
      </span>
      <span
        className="relative h-1.5 flex-1 min-w-[56px] overflow-hidden rounded-full bg-slate-200"
        aria-label={`Percentil ${clamped}`}
      >
        <span
          className="absolute top-0 bottom-0 left-1/2 z-10 w-[1px] bg-slate-400"
          aria-hidden="true"
        />
        <span
          className="absolute top-0 bottom-0 left-0 rounded-full"
          style={{ width: `${clamped}%`, backgroundColor: style.fill }}
        />
      </span>
      <span
        className="w-9 rounded px-1 py-0.5 text-center text-[10px] font-bold tabular-nums"
        style={{ backgroundColor: style.bg, color: style.text }}
      >
        P{clamped}
      </span>
    </div>
  );
}
