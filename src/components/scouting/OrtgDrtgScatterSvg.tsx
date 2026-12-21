'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { TeamStandingRow } from '@/lib/types';

export function OrtgDrtgScatterSvg({ teams }: { teams: TeamStandingRow[] }) {
  const [hovered, setHovered] = useState<TeamStandingRow | null>(null);

  if (teams.length === 0) return null;

  const w = 680;
  const h = 340;
  const padL = 52;
  const padR = 26;
  const padT = 26;
  const padB = 42;
  const pw = w - padL - padR;
  const ph = h - padT - padB;

  const ortgs = teams.map((t) => t.ortg);
  const drtgs = teams.map((t) => t.drtg);
  const minX = Math.floor(Math.min(...ortgs) - 2);
  const maxX = Math.ceil(Math.max(...ortgs) + 2);
  const minY = Math.floor(Math.min(...drtgs) - 2);
  const maxY = Math.ceil(Math.max(...drtgs) + 2);
  const avgX = ortgs.reduce((a, b) => a + b, 0) / ortgs.length;
  const avgY = drtgs.reduce((a, b) => a + b, 0) / drtgs.length;

  const sx = (v: number) => padL + ((v - minX) / (maxX - minX || 1)) * pw;
  // Inverted Y-axis: lower DRtg (better defense) is at the TOP
  const sy = (v: number) => padT + ((v - minY) / (maxY - minY || 1)) * ph;

  const avgPx = sx(avgX);
  const avgPy = sy(avgY);

  return (
    <div className="sheet-card avoid-break p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
            Mapa de Eficiencia (ORtg vs. DRtg)
          </h2>
          <p className="text-[11px] text-[var(--mute)]">
            Arriba a la derecha = mejor ataque y mejor defensa · Clic en un equipo para abrir su ficha
          </p>
        </div>
        {hovered && (
          <div className="rounded-md bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent)] tabular-nums">
            {hovered.equipo}: O {hovered.ortg.toFixed(1)} · D {hovered.drtg.toFixed(1)} · Net{' '}
            {hovered.netRtg > 0 ? '+' : ''}
            {hovered.netRtg.toFixed(1)}
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto"
        role="img"
        aria-label="Gráfico de dispersión ORtg versus DRtg de los equipos LUB"
      >
        {/* Elite quadrant shading (top-right) */}
        <rect
          x={avgPx}
          y={padT}
          width={w - padR - avgPx}
          height={avgPy - padT}
          fill="#CCFBF1"
          fillOpacity="0.35"
        />
        {/* Weak quadrant shading (bottom-left) */}
        <rect
          x={padL}
          y={avgPy}
          width={avgPx - padL}
          height={h - padB - avgPy}
          fill="#FEE2E2"
          fillOpacity="0.28"
        />

        {/* Border box */}
        <rect
          x={padL}
          y={padT}
          width={pw}
          height={ph}
          fill="none"
          stroke="#CBD5E1"
          strokeWidth="1"
        />

        {/* League average lines */}
        <line
          x1={avgPx}
          y1={padT}
          x2={avgPx}
          y2={h - padB}
          stroke="#64748B"
          strokeWidth="1"
          strokeDasharray="4 3"
        />
        <line
          x1={padL}
          y1={avgPy}
          x2={w - padR}
          y2={avgPy}
          stroke="#64748B"
          strokeWidth="1"
          strokeDasharray="4 3"
        />

        {/* Quadrant labels */}
        <text x={w - padR - 8} y={padT + 14} textAnchor="end" fontSize="10" fontWeight="700" fill="#0F766E">
          Élite (alto O / bajo D)
        </text>
        <text x={padL + 8} y={h - padB - 8} textAnchor="start" fontSize="10" fontWeight="700" fill="#B42318">
          Rezagado
        </text>

        {/* Axis labels */}
        <text x={padL + pw / 2} y={h - 10} textAnchor="middle" fontSize="11" fontWeight="600" fill="#334155">
          ORtg (Eficiencia ofensiva — mayor es mejor →)
        </text>
        <text
          x={14}
          y={padT + ph / 2}
          textAnchor="middle"
          fontSize="11"
          fontWeight="600"
          fill="#334155"
          transform={`rotate(-90 14 ${padT + ph / 2})`}
        >
          DRtg (Defensa — menor es mejor ↑)
        </text>

        {/* Team dots */}
        {teams.map((t) => {
          const cx = sx(t.ortg);
          const cy = sy(t.drtg);
          const isHot = hovered?.slug === t.slug;
          const color =
            t.netRtg >= 4 ? '#0F766E' : t.netRtg <= -4 ? '#B42318' : '#0E3A8A';
          const short = t.equipo.length > 10 ? t.equipo.split(' ')[0] : t.equipo;
          return (
            <Link
              key={t.slug}
              href={`/equipos/${t.slug}`}
              onMouseEnter={() => setHovered(t)}
              onMouseLeave={() => setHovered(null)}
            >
              <g className="cursor-pointer">
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHot ? 9 : 6.5}
                  fill={color}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x={cx}
                  y={cy - 10}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight={isHot ? '800' : '600'}
                  fill="#0B1220"
                >
                  {short}
                </text>
              </g>
            </Link>
          );
        })}
      </svg>
    </div>
  );
}
