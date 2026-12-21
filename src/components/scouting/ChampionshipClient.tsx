'use client';

import { useState } from 'react';
import Link from 'next/link';
import type {
  ChampionshipResult,
  PlayoffSeries,
  TeamStandingSim,
} from '@/lib/analytics/championship';

interface ChampionshipClientProps {
  initialResult: ChampionshipResult;
}

type ChampTab = 'probs' | 'clasif' | 'liguilla' | 'reclasif' | 'playoffs';

function ZoneBadge({ zone }: { zone: TeamStandingSim['zone'] }) {
  if (zone === 'liguilla')
    return <span className="rounded bg-[#CCFBF1] px-1.5 py-0.5 text-[10px] font-bold text-[#0F766E]">Liguilla</span>;
  if (zone === 'reclasificatorio')
    return <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">Reclasif.</span>;
  if (zone === 'playoffs')
    return <span className="rounded bg-[#E0F2FE] px-1.5 py-0.5 text-[10px] font-bold text-[#0369A1]">Playoffs</span>;
  if (zone === 'descenso')
    return <span className="rounded bg-[#FEE2E2] px-1.5 py-0.5 text-[10px] font-bold text-[#B42318]">Descenso</span>;
  return <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">Permanencia</span>;
}

function StandingsTable({
  rows,
  showCarry = false,
  splitAfterPos,
}: {
  rows: TeamStandingSim[];
  showCarry?: boolean;
  splitAfterPos?: number;
}) {
  return (
    <div className="sheet-card overflow-hidden">
      {/* Móvil (< md) */}
      <div className="divide-y divide-[var(--hair)] md:hidden">
        {rows.map((r) => (
          <div
            key={r.equipo}
            className={`p-3.5 text-xs tabular-nums ${
              splitAfterPos && r.pos === splitAfterPos + 1
                ? 'border-t-2 border-t-amber-400'
                : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--bg-page)] font-bold text-[var(--ink-2)]">
                  {r.pos}
                </span>
                <div className="min-w-0">
                  <Link
                    href={`/equipos/${r.slug}`}
                    className="truncate font-extrabold text-[var(--ink)] hover:text-[var(--accent)]"
                  >
                    {r.equipo}
                  </Link>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--mute)]">
                    <span>{r.pg}-{r.pp} ({r.pj} PJ)</span>
                    <ZoneBadge zone={r.zone} />
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-display text-2xl font-extrabold leading-none text-[var(--accent)]">
                  {r.ptsTotal}
                </div>
                <div className="text-[9px] font-bold uppercase text-[var(--mute)]">PTS</div>
              </div>
            </div>
            {showCarry && (
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-[var(--mute)]">
                <span>Arrastre: {r.ptsCarry} pts · Fase: +{r.ptsFase} pts</span>
                <span>Dif: {r.dif > 0 ? '+' : ''}{r.dif}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Desktop (md+) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border-collapse text-xs tabular-nums">
          <thead className="bg-[var(--bg-subtle)] text-[10px] font-bold uppercase text-[var(--mute)]">
            <tr className="border-b border-[var(--hair)]">
              <th className="sticky-col px-3 py-2.5 text-center w-10">Pos</th>
              <th className="px-3 py-2.5 text-left">Equipo</th>
              <th className="px-2 py-2.5 text-right">PJ</th>
              <th className="px-2 py-2.5 text-right">PG-PP</th>
              {showCarry && <th className="px-2 py-2.5 text-right">Arrastre</th>}
              {showCarry && <th className="px-2 py-2.5 text-right">PTS Fase</th>}
              <th className="px-2 py-2.5 text-right">PTS</th>
              <th className="px-2 py-2.5 text-right">Dif.</th>
              <th className="px-3 py-2.5 text-right">Destino</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--hair)]">
            {rows.map((r) => (
              <tr
                key={r.equipo}
                className={
                  splitAfterPos && r.pos === splitAfterPos + 1
                    ? 'border-t-2 border-t-amber-400'
                    : ''
                }
              >
                <td className="sticky-col px-3 py-2 text-center font-bold text-[var(--mute)]">
                  {r.pos}
                </td>
                <td className="px-3 py-2 font-bold text-[var(--ink)] whitespace-nowrap">
                  <Link href={`/equipos/${r.slug}`} className="hover:text-[var(--accent)] hover:underline">
                    {r.equipo}
                  </Link>
                  {r.sancion !== 0 && (
                    <span className="ml-1.5 rounded bg-amber-100 px-1 py-0.5 text-[10px] font-bold text-amber-800">
                      {r.sancion}
                    </span>
                  )}
                </td>
                <td className="px-2 py-2 text-right">{r.pj}</td>
                <td className="px-2 py-2 text-right font-semibold">{r.pg}-{r.pp}</td>
                {showCarry && <td className="px-2 py-2 text-right text-[var(--mute)]">{r.ptsCarry}</td>}
                {showCarry && <td className="px-2 py-2 text-right text-[var(--mute)]">+{r.ptsFase}</td>}
                <td className="px-2 py-2 text-right font-extrabold text-[var(--accent)]">{r.ptsTotal}</td>
                <td className={`px-2 py-2 text-right font-semibold ${r.dif >= 0 ? 'text-[#0F766E]' : 'text-[#B42318]'}`}>
                  {r.dif > 0 ? '+' : ''}{r.dif}
                </td>
                <td className="px-3 py-2 text-right">
                  <ZoneBadge zone={r.zone} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SeriesCard({ series }: { series: PlayoffSeries }) {
  const [open, setOpen] = useState(series.round === 'final');
  const aWon = series.winner === series.teamA;
  const bWon = series.winner === series.teamB;

  return (
    <div
      className={`sheet-card avoid-break overflow-hidden ${
        series.round === 'final' ? 'border-t-4 border-t-[var(--accent)]' : ''
      }`}
    >
      <div className="flex items-center justify-between border-b border-[var(--hair)] bg-[var(--bg-subtle)] px-3 py-1.5 text-[10px] font-bold uppercase text-[var(--mute)]">
        <span>
          {series.round === 'cuartos'
            ? 'Cuartos · Mejor de 5'
            : series.round === 'semis'
              ? 'Semifinal · Mejor de 5'
              : 'Final · Mejor de 7'}
        </span>
        {series.venueNote && (
          <span className="text-[var(--accent)]">{series.venueNote}</span>
        )}
      </div>

      <div className="divide-y divide-[var(--hair)] text-xs tabular-nums">
        <div className={`flex items-center justify-between px-3 py-2 ${aWon ? 'bg-[#CCFBF1]/35 font-extrabold' : ''}`}>
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-5 text-[10px] font-bold text-[var(--mute)]">#{series.seedA}</span>
            <span className="truncate text-[var(--ink)]">{series.teamA}</span>
          </div>
          <span className={`font-display text-xl font-extrabold leading-none ${aWon ? 'text-[#0F766E]' : 'text-[var(--mute)]'}`}>
            {series.winsA}
          </span>
        </div>
        <div className={`flex items-center justify-between px-3 py-2 ${bWon ? 'bg-[#CCFBF1]/35 font-extrabold' : ''}`}>
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-5 text-[10px] font-bold text-[var(--mute)]">#{series.seedB}</span>
            <span className="truncate text-[var(--ink)]">{series.teamB}</span>
          </div>
          <span className={`font-display text-xl font-extrabold leading-none ${bWon ? 'text-[#0F766E]' : 'text-[var(--mute)]'}`}>
            {series.winsB}
          </span>
        </div>
      </div>

      <div className="border-t border-[var(--hair)] px-3 py-1.5">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="text-[11px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
        >
          {open ? 'Ocultar partidos' : `Ver ${series.games.length} partidos`}
        </button>
        {open && (
          <ul className="mt-1.5 space-y-1 text-[11px] tabular-nums text-[var(--ink-2)]">
            {series.games.map((g, idx) => (
              <li key={idx} className="flex items-center justify-between gap-2">
                <span className="truncate">
                  J{idx + 1}: {g.local.split(' ')[0]} vs {g.visitante.split(' ')[0]}
                </span>
                <span className="font-bold whitespace-nowrap">
                  {g.ptsLocal}–{g.ptsVisitante}{g.ot ? ' OT' : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function ChampionshipClient({ initialResult }: ChampionshipClientProps) {
  const [result, setResult] = useState<ChampionshipResult>(initialResult);
  const [tab, setTab] = useState<ChampTab>('probs');
  const [form, setForm] = useState<'sea' | 'l5'>(initialResult.params.form);
  const [homeAdv, setHomeAdv] = useState<number>(initialResult.params.homeAdv);
  const [loading, setLoading] = useState(false);

  const reSimulate = async () => {
    setLoading(true);
    try {
      const seed = Math.floor(Math.random() * 999999);
      const qs = new URLSearchParams({
        form,
        homeAdv: String(homeAdv),
        iterations: '500',
        seed: String(seed),
      });
      const res = await fetch(`/api/campeonato?${qs.toString()}`);
      if (res.ok) {
        setResult((await res.json()) as ChampionshipResult);
      }
    } finally {
      setLoading(false);
    }
  };

  const champ = result.sampleRun.playoffs.champion;
  const runnerUp = result.sampleRun.playoffs.runnerUp;
  const relegated = result.sampleRun.playoffs.relegated;
  const topContender = result.probabilities[0];

  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <section className="hero-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl leading-none">
              Simulación del Campeonato LUB 26/27
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-[var(--mute)] tabular-nums">
              {result.progress.playedClasifGames} jugados · {result.progress.remainingClasifGames} pendientes del Clasificatorio (22 fechas) · {result.params.iterations} temporadas simuladas
            </p>
          </div>
          {topContender && (
            <div className="rounded-xl bg-[var(--accent-soft)] px-4 py-2 text-right tabular-nums">
              <div className="text-[10px] font-bold uppercase text-[var(--accent)]">
                Máximo favorito
              </div>
              <div className="font-display text-2xl font-extrabold leading-tight text-[var(--ink)]">
                {topContender.equipo} ({topContender.championPct.toFixed(1)}%)
              </div>
            </div>
          )}
        </div>

        {/* Escenario destacado de la corrida */}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
          <div className="rounded-lg border border-[#99F6E4] bg-[#CCFBF1]/45 px-3 py-2">
            <div className="text-[10px] font-bold uppercase text-[#0F766E]">Campeón proyectado (corrida)</div>
            <div className="font-display text-xl font-extrabold text-[var(--ink)]">{champ}</div>
          </div>
          <div className="rounded-lg border border-[var(--hair)] bg-[var(--bg-subtle)] px-3 py-2">
            <div className="text-[10px] font-bold uppercase text-[var(--mute)]">Subcampeón (Final Antel Arena)</div>
            <div className="font-display text-xl font-extrabold text-[var(--ink)]">{runnerUp}</div>
          </div>
          <div className="rounded-lg border border-[#FECACA] bg-[#FEE2E2]/45 px-3 py-2">
            <div className="text-[10px] font-bold uppercase text-[#B42318]">Descensos (Liga de Ascenso)</div>
            <div className="font-display text-lg font-extrabold text-[var(--ink)]">
              {relegated.join(' · ')}
            </div>
          </div>
        </div>
      </section>

      {/* Controles */}
      <section className="no-print sheet-card p-4">
        <div className="flex flex-wrap items-end gap-4 text-xs">
          <div>
            <label className="font-semibold text-[var(--ink-2)]">Base de fuerza</label>
            <select
              value={form}
              onChange={(e) => setForm(e.target.value as 'sea' | 'l5')}
              className="mt-1 block min-h-[40px] rounded-lg border border-[var(--hair)] bg-white px-3 font-semibold"
            >
              <option value="sea">Temporada completa</option>
              <option value="l5">Últimos 5 PJ</option>
            </select>
          </div>
          <div className="min-w-[180px] flex-1 max-w-xs">
            <label className="flex justify-between font-semibold text-[var(--ink-2)]">
              <span>Localía (Final = neutral 0.0)</span>
              <span className="tabular-nums">+{homeAdv.toFixed(1)} pts</span>
            </label>
            <input
              type="range"
              min="0"
              max="5"
              step="0.5"
              value={homeAdv}
              onChange={(e) => setHomeAdv(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--accent)]"
            />
          </div>
          <button
            type="button"
            onClick={reSimulate}
            disabled={loading}
            className="pressable min-h-[40px] rounded-lg bg-[var(--accent)] px-5 font-bold text-white cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Simulando 500 temporadas...' : 'Re-simular campeonato'}
          </button>
        </div>
      </section>

      {/* Tabs de Fases */}
      <div
        role="tablist"
        className="no-print grid grid-cols-2 gap-1 rounded-xl border border-[var(--hair)] bg-white p-1 sm:grid-cols-5"
      >
        {(
          [
            ['probs', 'Probabilidades'],
            ['clasif', 'Clasificatorio'],
            ['liguilla', 'Liguilla (Top 6)'],
            ['reclasif', 'Reclasificatorio'],
            ['playoffs', 'Playoffs'],
          ] as Array<[ChampTab, string]>
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`pressable min-h-[42px] rounded-lg px-2 text-xs font-bold cursor-pointer ${
              tab === k
                ? 'bg-[var(--accent)] text-white shadow-xs'
                : 'text-[var(--ink-2)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* Tab 1: Probabilidades */}
      {tab === 'probs' && (
        <div className="sheet-card overflow-hidden panel-reveal">
          <div className="border-b border-[var(--hair)] px-4 py-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
              Probabilidades por Equipo ({result.params.iterations} temporadas simuladas)
            </h2>
          </div>

          {/* Móvil */}
          <div className="divide-y divide-[var(--hair)] md:hidden">
            {result.probabilities.map((p, idx) => (
              <div key={p.slug} className="p-3.5 text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <div className="font-extrabold text-[var(--ink)]">
                    {idx + 1}. {p.equipo}
                  </div>
                  <div className="font-display text-xl font-extrabold text-[var(--accent)]">
                    {p.championPct.toFixed(1)}% <span className="text-[10px] font-sans font-semibold text-[var(--mute)]">título</span>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-1.5 text-center text-[10px]">
                  <div className="rounded bg-[var(--bg-subtle)] p-1">
                    <div className="font-bold text-[#0F766E]">{p.top6Pct.toFixed(0)}%</div>
                    <div className="text-[var(--mute)]">Top 6</div>
                  </div>
                  <div className="rounded bg-[var(--bg-subtle)] p-1">
                    <div className="font-bold text-[#0369A1]">{p.playoffsPct.toFixed(0)}%</div>
                    <div className="text-[var(--mute)]">Playoffs</div>
                  </div>
                  <div className="rounded bg-[var(--bg-subtle)] p-1">
                    <div className="font-bold text-[var(--ink)]">{p.finalPct.toFixed(1)}%</div>
                    <div className="text-[var(--mute)]">Final</div>
                  </div>
                  <div className="rounded bg-[#FEE2E2]/50 p-1">
                    <div className="font-bold text-[#B42318]">{p.relegationPct.toFixed(1)}%</div>
                    <div className="text-[var(--mute)]">Desc.</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse text-xs tabular-nums">
              <thead className="bg-[var(--bg-subtle)] text-[10px] font-bold uppercase text-[var(--mute)]">
                <tr className="border-b border-[var(--hair)]">
                  <th className="sticky-col px-3 py-2.5 text-left">Equipo</th>
                  <th className="px-2 py-2.5 text-right">NetRtg</th>
                  <th className="px-2 py-2.5 text-right">PTS Clasif.</th>
                  <th className="px-2 py-2.5 text-right">Liguilla (Top 6)</th>
                  <th className="px-2 py-2.5 text-right">Playoffs (Top 8)</th>
                  <th className="px-2 py-2.5 text-right">Final</th>
                  <th className="px-3 py-2.5 text-right">Campeón</th>
                  <th className="px-3 py-2.5 text-right">Descenso</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hair)]">
                {result.probabilities.map((p) => (
                  <tr key={p.slug}>
                    <td className="sticky-col px-3 py-2 font-bold text-[var(--ink)] whitespace-nowrap">
                      <Link href={`/equipos/${p.slug}`} className="hover:text-[var(--accent)] hover:underline">
                        {p.equipo}
                      </Link>
                    </td>
                    <td className={`px-2 py-2 text-right font-semibold ${p.netRtg >= 0 ? 'text-[#0F766E]' : 'text-[#B42318]'}`}>
                      {p.netRtg > 0 ? '+' : ''}{p.netRtg.toFixed(1)}
                    </td>
                    <td className="px-2 py-2 text-right text-[var(--mute)]">{p.avgClasifPts.toFixed(1)}</td>
                    <td className="px-2 py-2 text-right font-semibold text-[#0F766E]">{p.top6Pct.toFixed(1)}%</td>
                    <td className="px-2 py-2 text-right font-semibold text-[#0369A1]">{p.playoffsPct.toFixed(1)}%</td>
                    <td className="px-2 py-2 text-right">{p.finalPct.toFixed(1)}%</td>
                    <td className="px-3 py-2 text-right font-extrabold text-[var(--accent)]">{p.championPct.toFixed(1)}%</td>
                    <td className="px-3 py-2 text-right font-bold text-[#B42318]">{p.relegationPct.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Clasificatorio */}
      {tab === 'clasif' && (
        <div className="space-y-2.5 panel-reveal">
          <p className="text-xs text-[var(--mute)]">
            Todos contra todos a dos ruedas (22 fechas · 132 partidos). Incluye {result.progress.playedClasifGames} resultados reales + {result.progress.remainingClasifGames} partidos simulados y sanciones FUBB (<strong>AGUADA -2</strong>, <strong>LARRAÑAGA -3</strong>).
          </p>
          <StandingsTable rows={result.sampleRun.clasificatorio} splitAfterPos={6} />
        </div>
      )}

      {/* Tab 3: Liguilla */}
      {tab === 'liguilla' && (
        <div className="space-y-2.5 panel-reveal">
          <p className="text-xs text-[var(--mute)]">
            Hexagonal Top 6 a dos ruedas (30 partidos), arrastrando puntaje del Clasificatorio. Ordena los puestos <strong>1.º al 6.º</strong> para playoffs.
          </p>
          <StandingsTable rows={result.sampleRun.liguilla} showCarry />
        </div>
      )}

      {/* Tab 4: Reclasificatorio */}
      {tab === 'reclasif' && (
        <div className="space-y-2.5 panel-reveal">
          <p className="text-xs text-[var(--mute)]">
            Hexagonal últimos 6 a dos ruedas (30 partidos), arrastrando puntaje del Clasificatorio. Define <strong>7.º y 8.º (cupos playoffs)</strong> y <strong>2 descensos</strong> a la Liga de Ascenso.
          </p>
          <StandingsTable rows={result.sampleRun.reclasificatorio} showCarry splitAfterPos={8} />
        </div>
      )}

      {/* Tab 5: Playoffs */}
      {tab === 'playoffs' && (
        <div className="space-y-5 panel-reveal">
          <div>
            <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
              Cuartos de Final (al mejor de 5)
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {result.sampleRun.playoffs.cuartos.map((s) => (
                <SeriesCard key={s.id} series={s} />
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
              Semifinales (al mejor de 5)
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {result.sampleRun.playoffs.semis.map((s) => (
                <SeriesCard key={s.id} series={s} />
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--accent)]">
              Finales (al mejor de 7 · Antel Arena / escenario neutral)
            </h2>
            <div className="max-w-xl">
              <SeriesCard series={result.sampleRun.playoffs.final} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
