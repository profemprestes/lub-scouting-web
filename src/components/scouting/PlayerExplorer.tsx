'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { ArchetypeLabel, PlayerSummary } from '@/lib/types';
import { ArchetypeBadge } from './ArchetypeBadge';

interface PlayerExplorerProps {
  teams: Array<{ equipo: string; slug: string }>;
  players: PlayerSummary[];
}

type SortKey =
  | 'effPj'
  | 'ptsPj'
  | 'pts40'
  | 'rebPj'
  | 'astPj'
  | 'tsPct'
  | 'p3Pct'
  | 'shotMaking'
  | 'onOff';

const ARCHETYPE_OPTIONS: ArchetypeLabel[] = [
  'Creador Primario',
  'Anotador con Balón',
  'Stretch Big',
  'Interior Finalizador / Rim Runner',
  'Tirador Especialista (C&S)',
  '3&D / Especialista Perimetral',
  'Conector / Rol Híbrido',
  'Muestra en desarrollo',
];

export function PlayerExplorer({ teams, players }: PlayerExplorerProps) {
  const [query, setQuery] = useState('');
  const [teamFilter, setTeamFilter] = useState('all');
  const [archetypeFilter, setArchetypeFilter] = useState('all');
  const [onlyValid, setOnlyValid] = useState(true);
  const [sortBy, setSortBy] = useState<SortKey>('effPj');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = players.filter((p) => {
      if (onlyValid && !p.validSample) return false;
      if (teamFilter !== 'all' && p.teamSlug !== teamFilter) return false;
      if (archetypeFilter !== 'all' && p.archetype.label !== archetypeFilter)
        return false;
      if (
        q &&
        !p.jugador.toLowerCase().includes(q) &&
        !p.equipo.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const val = (p: PlayerSummary): number => {
      switch (sortBy) {
        case 'ptsPj':
          return p.ptsPj;
        case 'pts40':
          return p.pts40;
        case 'rebPj':
          return p.rebPj;
        case 'astPj':
          return p.astPj;
        case 'tsPct':
          return p.tsPct;
        case 'p3Pct':
          return p.p3a >= 10 ? p.p3Pct : -1;
        case 'shotMaking':
          return (p.shotQuality?.attempts ?? 0) >= 20
            ? (p.shotQuality?.shotMakingFg ?? -99)
            : -99;
        case 'onOff':
          return p.onOff && !p.onOff.lowSample ? p.onOff.deltaNetRtg : -99;
        case 'effPj':
        default:
          return p.effPj;
      }
    };

    return [...list].sort((a, b) => val(b) - val(a));
  }, [players, query, teamFilter, archetypeFilter, onlyValid, sortBy]);

  return (
    <div className="space-y-4">
      <section className="sheet-card p-4">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar jugador o equipo..."
            className="min-h-[44px] w-full rounded-lg border border-[var(--hair)] bg-white px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:border-[var(--accent)] focus:outline-none"
          />

          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="min-h-[44px] rounded-lg border border-[var(--hair)] bg-white px-3 py-2 text-sm font-medium text-[var(--ink)]"
            aria-label="Filtrar por equipo"
          >
            <option value="all">Todos los equipos</option>
            {teams.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.equipo}
              </option>
            ))}
          </select>

          <select
            value={archetypeFilter}
            onChange={(e) => setArchetypeFilter(e.target.value)}
            className="min-h-[44px] rounded-lg border border-[var(--hair)] bg-white px-3 py-2 text-sm font-medium text-[var(--ink)]"
            aria-label="Filtrar por arquetipo"
          >
            <option value="all">Todos los arquetipos</option>
            {ARCHETYPE_OPTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="min-h-[44px] rounded-lg border border-[var(--hair)] bg-white px-3 py-2 text-sm font-semibold text-[var(--accent)]"
            aria-label="Ordenar por métrica"
          >
            <option value="effPj">Ordenar: Valoración (EFF/PJ)</option>
            <option value="ptsPj">Ordenar: Puntos / PJ</option>
            <option value="pts40">Ordenar: Puntos / 40 min</option>
            <option value="rebPj">Ordenar: Rebotes / PJ</option>
            <option value="astPj">Ordenar: Asistencias / PJ</option>
            <option value="tsPct">Ordenar: TS% (Eficiencia)</option>
            <option value="p3Pct">Ordenar: 3P% (≥10 int.)</option>
            <option value="shotMaking">Ordenar: Shot Making (≥20 FGA)</option>
            <option value="onOff">Ordenar: On/Off ΔNet (≥100 pos.)</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <label className="inline-flex min-h-[36px] items-center gap-2 font-medium text-[var(--ink-2)] cursor-pointer">
            <input
              type="checkbox"
              checked={onlyValid}
              onChange={(e) => setOnlyValid(e.target.checked)}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            Solo muestra válida (PJ ≥ 5 · MIN ≥ 75)
          </label>
          <span className="font-semibold text-[var(--mute)] tabular-nums">
            Mostrando {filtered.length} de {players.length} jugadores
          </span>
        </div>
      </section>

      <section className="sheet-card overflow-hidden">
        {/* Tarjetas en móvil (< md) */}
        <div className="divide-y divide-[var(--hair)] md:hidden">
          {filtered.map((p, idx) => (
            <Link
              key={p.slug}
              href={`/jugadores/${p.slug}`}
              className="block p-3.5 active:bg-[var(--bg-subtle)]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-[var(--mute)] tabular-nums">
                      {idx + 1}.
                    </span>
                    <span className="truncate text-sm font-extrabold text-[var(--ink)]">
                      {p.camiseta ? `#${p.camiseta} ` : ''}
                      {p.jugador}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--mute)]">
                    <span>{p.equipo}</span>
                    <ArchetypeBadge archetype={p.archetype} compact />
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-base font-extrabold tabular-nums text-[var(--accent)]">
                    {p.effPj.toFixed(1)}
                  </div>
                  <div className="text-[9px] font-bold uppercase text-[var(--mute)]">
                    EFF/PJ
                  </div>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-5 gap-1.5 rounded-lg bg-[var(--bg-subtle)] px-2 py-1.5 text-center text-[11px] tabular-nums">
                <div>
                  <div className="font-bold text-[var(--ink)]">{p.ptsPj.toFixed(1)}</div>
                  <div className="text-[9px] uppercase text-[var(--mute)]">PTS</div>
                </div>
                <div>
                  <div className="font-bold text-[var(--ink)]">{p.rebPj.toFixed(1)}</div>
                  <div className="text-[9px] uppercase text-[var(--mute)]">REB</div>
                </div>
                <div>
                  <div className="font-bold text-[var(--ink)]">{p.astPj.toFixed(1)}</div>
                  <div className="text-[9px] uppercase text-[var(--mute)]">AST</div>
                </div>
                <div>
                  <div className="font-bold text-[var(--ink)]">{p.tsPct.toFixed(0)}%</div>
                  <div className="text-[9px] uppercase text-[var(--mute)]">TS%</div>
                </div>
                <div>
                  <div
                    className={`font-bold ${
                      p.onOff && !p.onOff.lowSample
                        ? p.onOff.deltaNetRtg >= 0
                          ? 'text-[#0F766E]'
                          : 'text-[#B91C1C]'
                        : 'text-slate-400'
                    }`}
                  >
                    {p.onOff
                      ? `${p.onOff.deltaNetRtg > 0 ? '+' : ''}${p.onOff.deltaNetRtg.toFixed(1)}`
                      : '—'}
                  </div>
                  <div className="text-[9px] uppercase text-[var(--mute)]">On/Off</div>
                </div>
              </div>
            </Link>
          ))}
          {filtered.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-[var(--mute)]">
              No se encontraron jugadores con esos filtros.
            </div>
          )}
        </div>

        {/* Tabla en tablet y desktop (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-[var(--bg-subtle)] text-[10px] font-bold uppercase tracking-wide text-[var(--mute)]">
              <tr className="border-b border-[var(--hair)]">
                <th className="sticky-col px-3 py-2.5 text-center w-10">#</th>
                <th className="px-3 py-2.5">Jugador</th>
                <th className="px-2.5 py-2.5">Arquetipo</th>
                <th className="px-2 py-2.5 text-right">PJ</th>
                <th className="px-2 py-2.5 text-right">MIN</th>
                <th className="px-2 py-2.5 text-right">PTS</th>
                <th className="px-2 py-2.5 text-right">REB</th>
                <th className="px-2 py-2.5 text-right">AST</th>
                <th className="px-2 py-2.5 text-right">TS%</th>
                <th className="px-2 py-2.5 text-right">3P%</th>
                <th className="px-2 py-2.5 text-right">Shot M.</th>
                <th className="px-2 py-2.5 text-right">On/Off</th>
                <th className="px-3 py-2.5 text-right">EFF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hair)] tabular-nums">
              {filtered.map((p, idx) => (
                <tr key={p.slug}>
                  <td className="sticky-col px-3 py-2.5 text-center font-bold text-[var(--mute)]">
                    {idx + 1}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <Link
                      href={`/jugadores/${p.slug}`}
                      className="font-bold text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
                    >
                      {p.camiseta ? `#${p.camiseta} ` : ''}
                      {p.jugador}
                    </Link>
                    <div className="text-[11px] text-[var(--mute)]">
                      <Link
                        href={`/equipos/${p.teamSlug}`}
                        className="hover:text-[var(--accent)] hover:underline"
                      >
                        {p.equipo}
                      </Link>
                      {p.posicion ? ` · ${p.posicion}` : ''}
                    </div>
                  </td>
                  <td className="px-2.5 py-2.5">
                    <ArchetypeBadge archetype={p.archetype} compact />
                  </td>
                  <td className="px-2 py-2.5 text-right">{p.pj}</td>
                  <td className="px-2 py-2.5 text-right">{p.minPj.toFixed(1)}</td>
                  <td className="px-2 py-2.5 text-right">
                    <div className="font-bold text-[var(--ink)]">{p.ptsPj.toFixed(1)}</div>
                    <div className="text-[10px] text-[var(--mute)]">{p.pts40.toFixed(1)}/40</div>
                  </td>
                  <td className="px-2 py-2.5 text-right">{p.rebPj.toFixed(1)}</td>
                  <td className="px-2 py-2.5 text-right">{p.astPj.toFixed(1)}</td>
                  <td className="px-2 py-2.5 text-right font-semibold">{p.tsPct.toFixed(1)}%</td>
                  <td className="px-2 py-2.5 text-right">
                    {p.p3a > 0 ? `${p.p3Pct.toFixed(1)}%` : '—'}
                  </td>
                  <td
                    className={`px-2 py-2.5 text-right font-semibold ${
                      p.shotQuality && p.shotQuality.attempts >= 20
                        ? p.shotQuality.shotMakingFg >= 0
                          ? 'text-[#0F766E]'
                          : 'text-[#B91C1C]'
                        : 'text-slate-400'
                    }`}
                  >
                    {p.shotQuality && p.shotQuality.attempts >= 20
                      ? `${p.shotQuality.shotMakingFg > 0 ? '+' : ''}${p.shotQuality.shotMakingFg.toFixed(1)}`
                      : '—'}
                  </td>
                  <td
                    className={`px-2 py-2.5 text-right font-bold ${
                      p.onOff && !p.onOff.lowSample
                        ? p.onOff.deltaNetRtg >= 0
                          ? 'text-[#0F766E]'
                          : 'text-[#B91C1C]'
                        : 'text-slate-400'
                    }`}
                  >
                    {p.onOff
                      ? `${p.onOff.deltaNetRtg > 0 ? '+' : ''}${p.onOff.deltaNetRtg.toFixed(1)}${p.onOff.lowSample ? '*' : ''}`
                      : '—'}
                  </td>
                  <td className="px-3 py-2.5 text-right font-extrabold text-[var(--accent)]">
                    {p.effPj.toFixed(1)}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={13}
                    className="px-4 py-8 text-center text-sm text-[var(--mute)]"
                  >
                    No se encontraron jugadores con esos filtros.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-[var(--hair)] bg-[var(--bg-subtle)] px-4 py-2 text-[11px] text-[var(--mute)]">
          <strong>*</strong> On/Off marcado con asterisco indica muestra menor a 100 posesiones en cancha o en banco.
        </div>
      </section>
    </div>
  );
}
