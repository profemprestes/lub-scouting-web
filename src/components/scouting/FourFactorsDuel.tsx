interface DuelRow {
  label: string;
  valueA: number;
  valueB: number;
  unit?: string;
  lowerIsBetter?: boolean;
  subA?: string;
  subB?: string;
}

interface FourFactorsDuelProps {
  nameA: string;
  nameB: string;
  rows: DuelRow[];
}

export function FourFactorsDuel({ nameA, nameB, rows }: FourFactorsDuelProps) {
  return (
    <div className="sheet-card avoid-break p-4">
      <div className="mb-3 flex items-center justify-between text-xs font-bold uppercase tracking-wide">
        <span className="text-[var(--accent)]">{nameA}</span>
        <span className="text-[var(--mute)]">Comparativa directa</span>
        <span className="text-[var(--rival)]">{nameB}</span>
      </div>

      <div className="space-y-3">
        {rows.map((row) => {
          const sum = Math.abs(row.valueA) + Math.abs(row.valueB) || 1;
          const pctA = Math.max(8, Math.min(92, (Math.abs(row.valueA) / sum) * 100));
          const pctB = 100 - pctA;
          const aWins = row.lowerIsBetter
            ? row.valueA < row.valueB
            : row.valueA > row.valueB;
          const bWins = row.lowerIsBetter
            ? row.valueB < row.valueA
            : row.valueB > row.valueA;
          const unit = row.unit ?? '%';

          return (
            <div key={row.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span
                  className={`tabular-nums ${
                    aWins ? 'font-bold text-[var(--accent)]' : 'text-[var(--ink-2)]'
                  }`}
                >
                  {row.valueA.toFixed(1)}
                  {unit}
                  {row.subA ? (
                    <span className="ml-1 text-[10px] text-[var(--mute)]">{row.subA}</span>
                  ) : null}
                </span>
                <span className="text-[11px] font-semibold text-[var(--mute)]">
                  {row.label}
                </span>
                <span
                  className={`tabular-nums ${
                    bWins ? 'font-bold text-[var(--rival)]' : 'text-[var(--ink-2)]'
                  }`}
                >
                  {row.subB ? (
                    <span className="mr-1 text-[10px] text-[var(--mute)]">{row.subB}</span>
                  ) : null}
                  {row.valueB.toFixed(1)}
                  {unit}
                </span>
              </div>
              <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full"
                  style={{
                    width: `${pctA}%`,
                    backgroundColor: aWins ? '#0F3578' : '#93C5FD',
                  }}
                />
                <div className="w-0.5 bg-white" />
                <div
                  className="h-full"
                  style={{
                    width: `${pctB}%`,
                    backgroundColor: bWins ? '#B91C1C' : '#FCA5A5',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
