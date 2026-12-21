import { getPercentileTier } from '@/lib/analytics/formulas';

interface KpiDeltaCardProps {
  label: string;
  value: string;
  sub?: string;
  deltaText?: string;
  deltaPositive?: boolean | null;
  pct?: number;
  sparkline?: number[];
  badge?: string;
}

const PILL_COLORS = {
  elite: 'bg-[#CCFBF1] text-[#0F766E]',
  good: 'bg-[#E0F2FE] text-[#0369A1]',
  mid: 'bg-[#F1F5F9] text-[#475569]',
  low: 'bg-[#FEF3C7] text-[#B45309]',
  poor: 'bg-[#FEE2E2] text-[#B42318]',
};

const TOP_BORDER = {
  elite: 'border-t-2 border-t-[#0F766E]',
  good: 'border-t-2 border-t-[#0369A1]',
  mid: '',
  low: '',
  poor: 'border-t-2 border-t-[#B42318]',
};

function Sparkline({ data }: { data: number[] }) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const w = 64;
  const h = 22;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * (w - 6) + 3;
    const y = h - 3 - ((v - min) / range) * (h - 6);
    return { x, y };
  });
  const path = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <polyline
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={path}
      />
      <circle cx={last.x} cy={last.y} r="2.4" fill="var(--accent)" />
    </svg>
  );
}

export function KpiDeltaCard({
  label,
  value,
  sub,
  deltaText,
  deltaPositive,
  pct,
  sparkline,
  badge,
}: KpiDeltaCardProps) {
  const tier = typeof pct === 'number' ? getPercentileTier(pct) : null;
  return (
    <div
      className={`sheet-card avoid-break flex flex-col justify-between p-3.5 ${
        tier ? TOP_BORDER[tier] : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[var(--mute)]">
          {label}
        </span>
        {tier && typeof pct === 'number' && (
          <span
            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${PILL_COLORS[tier]}`}
          >
            P{pct}
          </span>
        )}
        {badge && (
          <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
            {badge}
          </span>
        )}
      </div>

      <div className="mt-1 flex items-end justify-between gap-2">
        <span className="font-display text-3xl font-extrabold leading-none tracking-tight tabular-nums text-[var(--ink)]">
          {value}
        </span>
        {sparkline && sparkline.length >= 2 && <Sparkline data={sparkline} />}
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
        {sub ? (
          <span className="truncate text-[var(--mute)] tabular-nums">{sub}</span>
        ) : (
          <span />
        )}
        {deltaText && (
          <span
            className={`font-semibold tabular-nums whitespace-nowrap ${
              deltaPositive === true
                ? 'text-[#0F766E]'
                : deltaPositive === false
                  ? 'text-[#B42318]'
                  : 'text-[var(--ink-2)]'
            }`}
          >
            {deltaText}
          </span>
        )}
      </div>
    </div>
  );
}
