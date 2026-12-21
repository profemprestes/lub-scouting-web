'use client';

import { useState } from 'react';
import type { ShotRecord } from '@/lib/types';

interface PlayerShotChartSvgProps {
  shots: ShotRecord[];
  games: Array<{ id: number; fecha: string; rival: string; condicion: string }>;
}

export function PlayerShotChartSvg({ shots, games }: PlayerShotChartSvgProps) {
  const [selectedGame, setSelectedGame] = useState<string>('all');

  const cw = 490;
  const ch = 456;
  const cx0 = 115;
  const cy0 = 18;
  const baseY = cy0 + ch;

  const mapPt = (xVal: number, yVal: number): [number, number] => {
    const xf = xVal > 50 ? 100 - xVal : xVal;
    const yf = xVal > 50 ? 100 - yVal : yVal;
    const sx = cx0 + (yf / 100) * cw;
    const sy = cy0 + ch - (xf / 50) * ch;
    return [
      Math.max(cx0 + 5, Math.min(cx0 + cw - 5, sx)),
      Math.max(cy0 + 5, Math.min(cy0 + ch - 5, sy)),
    ];
  };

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

  const highlightId = selectedGame === 'all' ? null : Number(selectedGame);
  const madeTotal = shots.filter((s) => s.anotado).length;
  const missTotal = shots.length - madeTotal;

  return (
    <div className="avoid-break">
      <div className="no-print mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--mute)]">
          {shots.length} tiros registrados ({madeTotal}/{shots.length} TC)
        </span>
        <select
          value={selectedGame}
          onChange={(e) => setSelectedGame(e.target.value)}
          className="rounded border border-[var(--hair)] bg-white px-2 py-1 text-xs font-medium text-[var(--ink)]"
          aria-label="Filtrar mapa de tiros por partido"
        >
          <option value="all">Toda la temporada</option>
          {games.map((g) => (
            <option key={g.id} value={String(g.id)}>
              {g.fecha} · {g.condicion === 'Local' ? 'vs' : '@'} {g.rival}
            </option>
          ))}
        </select>
      </div>

      <svg
        viewBox="0 0 720 510"
        className="w-full h-auto"
        role="img"
        aria-label="Mapa de tiros en media cancha FIBA"
      >
        <defs>
          <clipPath id="half-court-clip">
            <rect x={cx0} y={cy0} width={cw} height={ch} />
          </clipPath>
        </defs>
        <rect
          x={cx0}
          y={cy0}
          width={cw}
          height={ch}
          fill="#F8FAFC"
          stroke="#94A3B8"
          strokeWidth="1.4"
        />
        <g clipPath="url(#half-court-clip)">
          <image
            href="/media_cancha.webp"
            x={cx0 - 14}
            y={cy0 - 18}
            width={cw + 28}
            height={ch + 36}
            preserveAspectRatio="xMidYMid slice"
            opacity="0.28"
            transform={`translate(0, ${2 * cy0 + ch}) scale(1, -1)`}
          />
        </g>
        <rect
          x={px1}
          y={pyt}
          width={px2 - px1}
          height={baseY - pyt}
          fill="#FFFFFF"
          fillOpacity="0.28"
          stroke="#475569"
          strokeWidth="1.2"
        />
        <path
          d={`M ${bx - rftx} ${pyt} A ${rftx} ${rfty} 0 0 1 ${bx + rftx} ${pyt}`}
          fill="none"
          stroke="#94A3B8"
          strokeWidth="1.2"
        />
        <line x1={cl} y1={baseY} x2={cl} y2={arcY} stroke="#64748B" strokeWidth="1.4" />
        <line x1={cr} y1={baseY} x2={cr} y2={arcY} stroke="#64748B" strokeWidth="1.4" />
        <path
          d={`M ${cl} ${arcY} A ${r3x} ${r3y} 0 0 1 ${cr} ${arcY}`}
          fill="none"
          stroke="#64748B"
          strokeWidth="1.4"
        />
        <line
          x1={bx - 28}
          y1={my(1.2)}
          x2={bx + 28}
          y2={my(1.2)}
          stroke="#0F172A"
          strokeWidth="2.4"
        />
        <circle cx={bx} cy={by} r="7.5" fill="none" stroke="#B91C1C" strokeWidth="2" />

        {/* Season background shots */}
        {shots.map((s, idx) => {
          if (highlightId !== null && s.gameId === highlightId) return null;
          const [sx, sy] = mapPt(s.x, s.y);
          const isHighlightMode = highlightId !== null;
          return (
            <circle
              key={`bg-${idx}`}
              cx={sx}
              cy={sy}
              r={s.anotado ? (isHighlightMode ? 4 : 5.3) : isHighlightMode ? 3.2 : 4.5}
              fill={s.anotado ? '#0F766E' : '#B91C1C'}
              fillOpacity={
                isHighlightMode ? (s.anotado ? 0.25 : 0.14) : s.anotado ? 0.8 : 0.38
              }
              stroke={s.anotado && !isHighlightMode ? '#FFFFFF' : 'none'}
              strokeWidth="0.9"
            />
          );
        })}

        {/* Highlighted game shots */}
        {highlightId !== null &&
          shots
            .filter((s) => s.gameId === highlightId)
            .map((s, idx) => {
              const [sx, sy] = mapPt(s.x, s.y);
              return (
                <circle
                  key={`hl-${idx}`}
                  cx={sx}
                  cy={sy}
                  r={s.anotado ? 7.5 : 6.8}
                  fill={s.anotado ? '#0F3578' : '#B91C1C'}
                  stroke={s.anotado ? '#FACC15' : '#0F172A'}
                  strokeWidth={s.anotado ? '2.2' : '1.6'}
                />
              );
            })}

        {/* Legend */}
        <g fontFamily="system-ui, -apple-system, sans-serif" fontSize="12" fill="#334155">
          {highlightId !== null ? (
            <>
              <circle cx="145" cy="492" r="6" fill="#0F3578" stroke="#FACC15" strokeWidth="2" />
              <text x="157" y="496">Convertido (partido)</text>
              <circle cx="320" cy="492" r="5.5" fill="#B91C1C" stroke="#0F172A" strokeWidth="1.4" />
              <text x="332" y="496">Errado (partido)</text>
              <circle cx="470" cy="492" r="4" fill="#0F766E" fillOpacity="0.4" />
              <text x="480" y="496">Temporada ({madeTotal}/{shots.length})</text>
            </>
          ) : (
            <>
              <circle cx="220" cy="492" r="5" fill="#0F766E" fillOpacity="0.85" />
              <text x="232" y="496">Convertidos ({madeTotal})</text>
              <circle cx="395" cy="492" r="5" fill="#B91C1C" fillOpacity="0.5" />
              <text x="407" y="496">Errados ({missTotal})</text>
            </>
          )}
        </g>
      </svg>
    </div>
  );
}
