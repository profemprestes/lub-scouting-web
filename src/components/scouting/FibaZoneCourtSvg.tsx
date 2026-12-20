import type { FibaZone } from '@/lib/types';

export interface ZoneCourtDatum {
  zona: FibaZone;
  fgPct: number;
  frecPct: number;
  diffVsLub: number;
  attempts: number;
}

interface FibaZoneCourtSvgProps {
  zones: ZoneCourtDatum[];
  mode?: 'offense' | 'defense';
  minSample?: number;
  label?: string;
}

function zoneColors(
  diff: number | null,
  mode: 'offense' | 'defense',
  lowSample: boolean
): { fill: string; text: string; strokeDash?: string } {
  if (lowSample || diff === null) {
    return { fill: '#F8FAFC', text: '#64748B', strokeDash: '4 3' };
  }
  // In defense mode, negative diff (allowing lower FG%) is GOOD (teal)
  const effectiveDiff = mode === 'defense' ? -diff : diff;
  if (effectiveDiff >= 3.0) {
    return { fill: '#CCFBF1', text: '#0F766E' };
  }
  if (effectiveDiff <= -3.0) {
    return { fill: '#FEE2E2', text: '#B91C1C' };
  }
  return { fill: '#F1F5F9', text: '#334155' };
}

export function FibaZoneCourtSvg({
  zones,
  mode = 'offense',
  minSample = 20,
  label = 'Zonas FIBA',
}: FibaZoneCourtSvgProps) {
  const cw = 490;
  const ch = 420;
  const cx0 = 115;
  const cy0 = 16;
  const baseY = cy0 + ch;

  const mx = (ym: number) => cx0 + (ym / 15.0) * cw;
  const my = (xm: number) => cy0 + ch - (xm / 14.0) * ch;

  const bx = mx(7.5);
  const by = my(1.575);
  const r3x = (6.75 / 15.0) * cw;
  const r3y = (6.75 / 14.0) * ch;
  const arcY = my(2.99);
  const cl = mx(0.9);
  const cr = mx(14.1);
  const px1 = mx(5.05);
  const px2 = mx(9.95);
  const pyt = my(5.8);
  const rftx = (1.8 / 15.0) * cw;
  const rfty = (1.8 / 14.0) * ch;
  const rrx = (1.25 / 15.0) * cw;
  const rry = (1.25 / 14.0) * ch;
  const cornerTopY = my(3.1);

  const byZone = new Map<FibaZone, ZoneCourtDatum>();
  for (const z of zones) byZone.set(z.zona, z);

  const info = (zName: FibaZone) => {
    const d = byZone.get(zName);
    if (!d) {
      return {
        ...zoneColors(null, mode, true),
        fg: '—',
        sub: '0 int.',
      };
    }
    const lowSample = d.attempts < minSample;
    const colors = zoneColors(d.diffVsLub, mode, lowSample);
    const sign = d.diffVsLub > 0 ? '+' : '';
    return {
      ...colors,
      fg: `${d.fgPct.toFixed(1)}%`,
      sub: `${sign}${d.diffVsLub.toFixed(1)} · ${d.frecPct.toFixed(0)}% fr.`,
    };
  };

  const z3f = info('Triple Frontal / 45°');
  const z3c = info('Triple Esquina');
  const zMd = info('Media Distancia');
  const zPt = info('Pintura No Restringida');
  const zAr = info('Aro / Zona Restringida');

  return (
    <figure className="avoid-break w-full">
      <svg
        viewBox="0 0 720 478"
        className="w-full h-auto"
        role="img"
        aria-label={label}
      >
        {/* Triple Frontal / 45° */}
        <rect
          x={cx0}
          y={cy0}
          width={cw}
          height={ch}
          fill={z3f.fill}
          stroke="#64748B"
          strokeWidth="1.4"
          strokeDasharray={z3f.strokeDash}
        />

        {/* Triples de Esquina */}
        <rect
          x={cx0}
          y={cornerTopY}
          width={cl - cx0}
          height={baseY - cornerTopY}
          fill={z3c.fill}
          stroke="#94A3B8"
          strokeWidth="1"
          strokeDasharray={z3c.strokeDash}
        />
        <rect
          x={cr}
          y={cornerTopY}
          width={cx0 + cw - cr}
          height={baseY - cornerTopY}
          fill={z3c.fill}
          stroke="#94A3B8"
          strokeWidth="1"
          strokeDasharray={z3c.strokeDash}
        />

        {/* Media Distancia */}
        <path
          d={`M ${cl} ${baseY} L ${cl} ${arcY} A ${r3x} ${r3y} 0 0 1 ${cr} ${arcY} L ${cr} ${baseY} Z`}
          fill={zMd.fill}
          stroke="#475569"
          strokeWidth="1.5"
          strokeDasharray={zMd.strokeDash}
        />

        {/* Pintura No Restringida */}
        <rect
          x={px1}
          y={pyt}
          width={px2 - px1}
          height={baseY - pyt}
          fill={zPt.fill}
          stroke="#475569"
          strokeWidth="1.3"
          strokeDasharray={zPt.strokeDash}
        />
        <path
          d={`M ${bx - rftx} ${pyt} A ${rftx} ${rfty} 0 0 1 ${bx + rftx} ${pyt}`}
          fill="none"
          stroke="#64748B"
          strokeWidth="1.1"
          strokeDasharray="4 3"
        />

        {/* Aro / Zona Restringida */}
        <path
          d={`M ${bx - rrx} ${baseY} L ${bx - rrx} ${by} A ${rrx} ${rry} 0 0 1 ${bx + rrx} ${by} L ${bx + rrx} ${baseY} Z`}
          fill={zAr.fill}
          stroke="#334155"
          strokeWidth="1.3"
          strokeDasharray={zAr.strokeDash}
        />

        {/* Tablero y Aro */}
        <line
          x1={bx - 26}
          y1={my(1.2)}
          x2={bx + 26}
          y2={my(1.2)}
          stroke="#0F172A"
          strokeWidth="2.4"
        />
        <circle cx={bx} cy={by} r="7" fill="none" stroke="#B91C1C" strokeWidth="2" />

        {/* Etiquetas */}
        <g fontFamily="system-ui, -apple-system, sans-serif" textAnchor="middle">
          <text x={bx} y={my(11.3)} fontSize="11" fontWeight="700" fill={z3f.text}>
            TRIPLE FRONTAL / 45°
          </text>
          <text x={bx} y={my(10.25)} fontSize="18" fontWeight="800" fill={z3f.text}>
            {z3f.fg}
          </text>
          <text x={bx} y={my(9.5)} fontSize="11" fill={z3f.text}>
            {z3f.sub}
          </text>

          <text x={bx} y={my(7.45)} fontSize="11" fontWeight="700" fill={zMd.text}>
            MEDIA DISTANCIA
          </text>
          <text x={bx} y={my(6.65)} fontSize="16" fontWeight="800" fill={zMd.text}>
            {zMd.fg}
          </text>
          <text x={bx} y={my(6.05)} fontSize="10.5" fill={zMd.text}>
            {zMd.sub}
          </text>

          <text x={bx} y={my(4.65)} fontSize="10.5" fontWeight="700" fill={zPt.text}>
            PINTURA
          </text>
          <text x={bx} y={my(3.9)} fontSize="15" fontWeight="800" fill={zPt.text}>
            {zPt.fg}
          </text>
          <text x={bx} y={my(3.3)} fontSize="10" fill={zPt.text}>
            {zPt.sub}
          </text>

          <text x={bx} y={my(2.25)} fontSize="10" fontWeight="700" fill={zAr.text}>
            ARO {zAr.fg}
          </text>
          <text x={bx} y={my(0.45)} fontSize="9.5" fontWeight="600" fill={zAr.text}>
            {zAr.sub}
          </text>

          <text x={cx0 - 54} y={my(2.0)} fontSize="10.5" fontWeight="700" fill={z3c.text}>
            ESQUINAS
          </text>
          <text x={cx0 - 54} y={my(1.25)} fontSize="15" fontWeight="800" fill={z3c.text}>
            {z3c.fg}
          </text>
          <text x={cx0 - 54} y={my(0.6)} fontSize="10" fill={z3c.text}>
            {z3c.sub}
          </text>
          <line
            x1={cx0 - 10}
            y1={my(1.4)}
            x2={cx0 + 12}
            y2={my(1.4)}
            stroke="#64748B"
            strokeWidth="1"
          />
        </g>

        {/* Leyenda */}
        <g fontFamily="system-ui, -apple-system, sans-serif" fontSize="11.5" fill="#334155">
          <rect x="115" y="452" width="13" height="12" fill="#CCFBF1" stroke="#0F766E" strokeWidth="0.9" />
          <text x="134" y="462">
            {mode === 'defense' ? 'Defensa élite (≤ -3 pp)' : 'Caliente (≥ +3 pp)'}
          </text>
          <rect x="295" y="452" width="13" height="12" fill="#F1F5F9" stroke="#64748B" strokeWidth="0.9" />
          <text x="314" y="462">Media LUB</text>
          <rect x="405" y="452" width="13" height="12" fill="#FEE2E2" stroke="#B91C1C" strokeWidth="0.9" />
          <text x="424" y="462">
            {mode === 'defense' ? 'Vulnerable (≥ +3 pp)' : 'Fría (≤ -3 pp)'}
          </text>
          <rect x="565" y="452" width="13" height="12" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" strokeDasharray="3 2" />
          <text x="584" y="462">&lt;{minSample} FGA</text>
        </g>
      </svg>
    </figure>
  );
}
