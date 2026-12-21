import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getScoutingRepository } from '@/lib/data/repository';
import { KpiDeltaCard } from '@/components/scouting/KpiDeltaCard';
import { TacticalKeysBox } from '@/components/scouting/TacticalKeysBox';
import { PercentileBar } from '@/components/scouting/PercentileBar';
import { FibaZoneCourtSvg } from '@/components/scouting/FibaZoneCourtSvg';
import { ArchetypeBadge } from '@/components/scouting/ArchetypeBadge';
import { PrintA4Button } from '@/components/scouting/PrintA4Button';
import { ResponsivePairTabs } from '@/components/scouting/ResponsivePairTabs';

export const dynamic = 'force-dynamic';

export default async function TeamScoutingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const repo = getScoutingRepository();
  const d = await repo.getTeamDossier(slug);
  if (!d) notFound();

  const dOrtgL5 = d.last5.ortg - d.season.ortg;
  const dDrtgL5 = d.last5.drtg - d.season.drtg;
  const dNetL5 = d.last5.netRtg - d.season.netRtg;

  return (
    <div className="space-y-5">
      {/* Header Táctico */}
      <section className="hero-surface avoid-break p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="no-print mb-1.5 flex items-center gap-2 text-xs text-[var(--mute)]">
              <Link href="/" className="hover:text-[var(--accent)] hover:underline">
                ← Posiciones
              </Link>
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl leading-none">
              {d.equipo}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--ink-2)] tabular-nums">
              <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-bold text-[var(--accent)]">
                Récord {d.standing.pg}-{d.standing.pp} ({d.standing.pj} PJ)
              </span>
              <span>Pace: {d.season.pace.toFixed(1)}</span>
              {d.trend && (
                <>
                  <span>·</span>
                  <span>
                    Clutch: {d.trend.clutchPm > 0 ? '+' : ''}
                    {d.trend.clutchPm} ({d.trend.clutchMin.toFixed(1)} min)
                  </span>
                  <span>·</span>
                  <span>
                    Asist.: {d.trend.p2AsistPct.toFixed(0)}% 2P /{' '}
                    {d.trend.p3AsistPct.toFixed(0)}% 3P
                  </span>
                </>
              )}
              {d.standing.sancion !== 0 && (
                <span className="rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-800">
                  Sanción FUBB: {d.standing.sancion} pts
                </span>
              )}
              {d.trendAlert && (
                <span className="rounded bg-[#E0F2FE] px-2 py-0.5 font-semibold text-[#0369A1]">
                  {d.trendAlert}
                </span>
              )}
            </div>
          </div>

          <div className="no-print flex items-center gap-2">
            <Link
              href={`/matchup?a=${d.slug}`}
              className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
            >
              Analizar Matchup
            </Link>
            <PrintA4Button />
          </div>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiDeltaCard
          label="ORtg (Ataque)"
          value={d.season.ortg.toFixed(1)}
          sub={`#${d.percentiles.ortg.rank} de ${d.totalTeams} LUB`}
          pct={d.percentiles.ortg.pct}
          deltaText={`L5: ${dOrtgL5 >= 0 ? '+' : ''}${dOrtgL5.toFixed(1)}`}
          deltaPositive={dOrtgL5 >= 0}
          sparkline={d.l5OrtgSeries}
        />
        <KpiDeltaCard
          label="DRtg (Defensa)"
          value={d.season.drtg.toFixed(1)}
          sub={`#${d.percentiles.drtg.rank} de ${d.totalTeams} LUB`}
          pct={d.percentiles.drtg.pct}
          deltaText={`L5: ${dDrtgL5 >= 0 ? '+' : ''}${dDrtgL5.toFixed(1)}`}
          deltaPositive={dDrtgL5 <= 0}
          sparkline={d.l5DrtgSeries}
        />
        <KpiDeltaCard
          label="NetRtg"
          value={`${d.season.netRtg > 0 ? '+' : ''}${d.season.netRtg.toFixed(1)}`}
          sub={`#${d.percentiles.netRtg.rank} de ${d.totalTeams} LUB`}
          pct={d.percentiles.netRtg.pct}
          deltaText={`L5: ${dNetL5 >= 0 ? '+' : ''}${dNetL5.toFixed(1)}`}
          deltaPositive={dNetL5 >= 0}
          sparkline={d.l5NetSeries}
        />
        <KpiDeltaCard
          label="ATO PPP"
          value={d.trend ? d.trend.atoPpp.toFixed(2) : '—'}
          sub={
            d.trend
              ? `${d.trend.atoPosesiones} pos. · Pelota viva: ${d.trend.tovVivaPct.toFixed(1)}%`
              : undefined
          }
          pct={d.percentiles.atoPpp.pct}
          badge={d.trend && d.trend.atoPosesiones < 10 ? 'Muestra baja' : undefined}
        />
      </section>

      {/* Claves tácticas + Fortalezas/Vulnerabilidades */}
      <div className="grid gap-4 lg:grid-cols-2">
        <TacticalKeysBox items={d.tacticalKeys} />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sheet-card avoid-break border-t-4 border-t-[#0F766E] p-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#0F766E]">
              Fortalezas
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-[var(--ink-2)]">
              {d.strengths.map((s, i) => (
                <li key={i}>• {s}</li>
              ))}
            </ul>
          </div>
          <div className="sheet-card avoid-break border-t-4 border-t-[#B91C1C] p-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#B91C1C]">
              Focos vulnerables
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-[var(--ink-2)]">
              {d.vulnerabilities.map((v, i) => (
                <li key={i}>• {v}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Four Factors + Splits Contextuales */}
      <section className="sheet-card avoid-break overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hair)] px-4 py-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
            Four Factors y Splits Contextuales
          </h2>
          {d.biggestVdGap && (
            <span className="text-[11px] font-semibold text-[var(--accent)] tabular-nums">
              Mayor brecha V vs D: {d.biggestVdGap.label} ({d.biggestVdGap.gap > 0 ? '+' : ''}
              {d.biggestVdGap.gap.toFixed(1)} pp)
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead className="bg-[var(--bg-subtle)] text-[10px] font-bold uppercase text-[var(--mute)]">
              <tr className="border-b border-[var(--hair)]">
                <th className="px-3 py-2 text-left">Factor</th>
                <th className="px-3 py-2 text-left w-52">Temporada (Pxx LUB)</th>
                <th className="px-2.5 py-2 text-right">L5 ({d.last5.pj} PJ)</th>
                <th className="px-2.5 py-2 text-right">
                  V ({d.wins.pj}){d.wins.pj < 3 ? '*' : ''}
                </th>
                <th className="px-2.5 py-2 text-right">
                  D ({d.losses.pj}){d.losses.pj < 3 ? '*' : ''}
                </th>
                <th className="px-2.5 py-2 text-right">Loc ({d.home.pj})</th>
                <th className="px-2.5 py-2 text-right">Vis ({d.away.pj})</th>
                <th className="px-2.5 py-2 text-right">vs Top ({d.vsTop.pj})</th>
                <th className="px-2.5 py-2 text-right">vs Bot ({d.vsBottom.pj})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hair)] tabular-nums">
              {[
                {
                  label: 'eFG% (Tiro)',
                  pct: d.percentiles.efgPct.pct,
                  get: (m: typeof d.season) => `${m.efgPct.toFixed(1)}%`,
                },
                {
                  label: 'TOV% (Pérdidas)',
                  pct: d.percentiles.tovPct.pct,
                  get: (m: typeof d.season) => `${m.tovPct.toFixed(1)}%`,
                },
                {
                  label: 'ORB% (Reb. Of.)',
                  pct: d.percentiles.orbPct.pct,
                  get: (m: typeof d.season) => `${m.orbPct.toFixed(1)}%`,
                },
                {
                  label: 'DRB% (Reb. Def.)',
                  pct: d.percentiles.drbPct.pct,
                  get: (m: typeof d.season) => `${m.drbPct.toFixed(1)}%`,
                },
                {
                  label: 'FTr (Libres)',
                  pct: d.percentiles.ftr.pct,
                  get: (m: typeof d.season) => `${m.ftr.toFixed(1)}%`,
                },
                {
                  label: 'ORtg',
                  pct: d.percentiles.ortg.pct,
                  get: (m: typeof d.season) => m.ortg.toFixed(1),
                },
                {
                  label: 'DRtg',
                  pct: d.percentiles.drtg.pct,
                  get: (m: typeof d.season) => m.drtg.toFixed(1),
                },
              ].map((row) => (
                <tr key={row.label} className="hover:bg-[var(--bg-subtle)]">
                  <td className="px-3 py-2 font-semibold text-[var(--ink)]">{row.label}</td>
                  <td className="px-3 py-2">
                    <PercentileBar value={row.get(d.season)} pct={row.pct} label={row.label} />
                  </td>
                  <td className="px-2.5 py-2 text-right font-semibold">{row.get(d.last5)}</td>
                  <td className="px-2.5 py-2 text-right text-[#0F766E]">{d.wins.pj ? row.get(d.wins) : '—'}</td>
                  <td className="px-2.5 py-2 text-right text-[#B91C1C]">{d.losses.pj ? row.get(d.losses) : '—'}</td>
                  <td className="px-2.5 py-2 text-right">{d.home.pj ? row.get(d.home) : '—'}</td>
                  <td className="px-2.5 py-2 text-right">{d.away.pj ? row.get(d.away) : '—'}</td>
                  <td className="px-2.5 py-2 text-right">{d.vsTop.pj ? row.get(d.vsTop) : '—'}</td>
                  <td className="px-2.5 py-2 text-right">{d.vsBottom.pj ? row.get(d.vsBottom) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(d.wins.pj < 3 || d.losses.pj < 3) && (
          <div className="border-t border-[var(--hair)] bg-[var(--bg-subtle)] px-4 py-1.5 text-[11px] text-[var(--mute)]">
            * Subgrupo con muestra chica (&lt;3 PJ).
          </div>
        )}
      </section>

      {/* Perfil Espacial 5 Zonas FIBA (Ataque + Defensa) */}
      <ResponsivePairTabs
        leftLabel="Ataque propio"
        rightLabel="Defensa concedida"
        leftAccent="primary"
        rightAccent="elite"
        leftContent={
          <div className="sheet-card avoid-break p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--accent)]">
                Ataque propio · 5 Zonas FIBA
              </h2>
              <span className="text-[11px] font-semibold text-[var(--mute)] tabular-nums">
                xPPS {d.shotQuality.xPps.toFixed(2)} · Real {d.shotQuality.pps.toFixed(2)} ({d.shotQuality.quadrant})
              </span>
            </div>
            <FibaZoneCourtSvg
              zones={d.offZones.map((z) => ({
                zona: z.zona,
                fgPct: z.fgPct,
                frecPct: z.frecPct,
                diffVsLub: z.difFgVsLub,
                attempts: z.intentos,
              }))}
              mode="offense"
              minSample={20}
              label={`Ataque de ${d.equipo}`}
            />
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[11px] tabular-nums">
                <thead className="bg-[var(--bg-subtle)] text-[10px] font-bold uppercase text-[var(--mute)]">
                  <tr className="border-y border-[var(--hair)]">
                    <th className="px-2 py-1.5 text-left">Zona</th>
                    <th className="px-1.5 py-1.5 text-right">Int.</th>
                    <th className="px-1.5 py-1.5 text-right">Frec%</th>
                    <th className="px-1.5 py-1.5 text-right">FG%</th>
                    <th className="px-1.5 py-1.5 text-right">PPS</th>
                    <th className="px-2 py-1.5 text-right">Δ LUB</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hair)]">
                  {d.offZones.map((z) => (
                    <tr key={z.zona} className={z.intentos < 20 ? 'opacity-60' : ''}>
                      <td className="px-2 py-1 font-medium text-[var(--ink)]">{z.zona}</td>
                      <td className="px-1.5 py-1 text-right text-[var(--mute)]">{z.intentos}</td>
                      <td className="px-1.5 py-1 text-right">{z.frecPct.toFixed(1)}%</td>
                      <td className="px-1.5 py-1 text-right font-semibold">{z.fgPct.toFixed(1)}%</td>
                      <td className="px-1.5 py-1 text-right">{z.pps.toFixed(2)}</td>
                      <td
                        className={`px-2 py-1 text-right font-bold ${
                          z.difFgVsLub >= 3
                            ? 'text-[#0F766E]'
                            : z.difFgVsLub <= -3
                              ? 'text-[#B91C1C]'
                              : 'text-[var(--ink-2)]'
                        }`}
                      >
                        {z.difFgVsLub > 0 ? '+' : ''}
                        {z.difFgVsLub.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        }
        rightContent={
          <div className="sheet-card avoid-break p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wide text-[#0F766E]">
                Defensa concedida · 5 Zonas FIBA
              </h2>
              <span className="text-[11px] text-[var(--mute)]">
                Teal = defensa sobre media LUB
              </span>
            </div>
            <FibaZoneCourtSvg
              zones={d.defZones.map((z) => ({
                zona: z.zona,
                fgPct: z.oppFgPct,
                frecPct: z.oppFrecPct,
                diffVsLub: z.difOppFgVsLub,
                attempts: z.intentos,
              }))}
              mode="defense"
              minSample={20}
              label={`Defensa concedida por ${d.equipo}`}
            />
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[11px] tabular-nums">
                <thead className="bg-[var(--bg-subtle)] text-[10px] font-bold uppercase text-[var(--mute)]">
                  <tr className="border-y border-[var(--hair)]">
                    <th className="px-2 py-1.5 text-left">Zona</th>
                    <th className="px-1.5 py-1.5 text-right">Int.</th>
                    <th className="px-1.5 py-1.5 text-right">Frec%</th>
                    <th className="px-1.5 py-1.5 text-right">OPP FG%</th>
                    <th className="px-1.5 py-1.5 text-right">OPP PPS</th>
                    <th className="px-2 py-1.5 text-right">Δ LUB</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hair)]">
                  {d.defZones.map((z) => (
                    <tr key={z.zona} className={z.intentos < 20 ? 'opacity-60' : ''}>
                      <td className="px-2 py-1 font-medium text-[var(--ink)]">{z.zona}</td>
                      <td className="px-1.5 py-1 text-right text-[var(--mute)]">{z.intentos}</td>
                      <td className="px-1.5 py-1 text-right">{z.oppFrecPct.toFixed(1)}%</td>
                      <td className="px-1.5 py-1 text-right font-semibold">{z.oppFgPct.toFixed(1)}%</td>
                      <td className="px-1.5 py-1 text-right">{z.oppPps.toFixed(2)}</td>
                      <td
                        className={`px-2 py-1 text-right font-bold ${
                          z.difOppFgVsLub <= -3
                            ? 'text-[#0F766E]'
                            : z.difOppFgVsLub >= 3
                              ? 'text-[#B91C1C]'
                              : 'text-[var(--ink-2)]'
                        }`}
                      >
                        {z.difOppFgVsLub > 0 ? '+' : ''}
                        {z.difOppFgVsLub.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        }
      />

      {/* Resultados Recientes */}
      {d.recentGames.length > 0 && (
        <section className="sheet-card avoid-break p-4">
          <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
            Resultados Recientes
          </h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6 tabular-nums">
            {d.recentGames.map((g) => (
              <div
                key={g.gameId}
                className={`rounded-lg border p-2.5 ${
                  g.gano
                    ? 'border-[#99F6E4] bg-[#CCFBF1]/35'
                    : 'border-[#FECACA] bg-[#FEE2E2]/35'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="text-[var(--mute)]">{g.fecha}</span>
                  <span className={g.gano ? 'text-[#0F766E]' : 'text-[#B91C1C]'}>
                    {g.gano ? 'V' : 'D'}
                  </span>
                </div>
                <div className="mt-1 truncate text-[11px] font-semibold text-[var(--ink)]">
                  {g.condicion === 'Local' ? 'vs' : '@'} {g.rival}
                </div>
                <div className="mt-0.5 text-sm font-extrabold text-[var(--ink)]">
                  {g.pts} - {g.ptsRival}
                </div>
                <div className="text-[10px] text-[var(--mute)]">
                  Net {g.netRtg > 0 ? '+' : ''}{g.netRtg.toFixed(1)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Página 2 en impresión: Quintetos + Rotación + Duplas */}
      <div className="print-page-break space-y-5">
        {/* Top Quintetos */}
        <section className="sheet-card avoid-break overflow-hidden">
          <div className="border-b border-[var(--hair)] px-4 py-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
              Top Quintetos (sin garbage time)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead className="bg-[var(--bg-subtle)] text-[10px] font-bold uppercase text-[var(--mute)]">
                <tr className="border-b border-[var(--hair)]">
                  <th className="px-3 py-2 text-left">Quinteto</th>
                  <th className="px-2.5 py-2 text-right">MIN</th>
                  <th className="px-2.5 py-2 text-right">ORtg</th>
                  <th className="px-2.5 py-2 text-right">DRtg</th>
                  <th className="px-2.5 py-2 text-right">NetRtg</th>
                  <th className="px-2.5 py-2 text-right">DRB%</th>
                  <th className="px-2.5 py-2 text-right">+/-</th>
                  <th className="px-2.5 py-2 text-right">Clutch</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hair)] tabular-nums">
                {d.lineups.map((q, idx) => (
                  <tr key={idx} className="hover:bg-[var(--bg-subtle)]">
                    <td className="px-3 py-2 font-medium text-[var(--ink)]">
                      {q.quinteto}
                    </td>
                    <td className="px-2.5 py-2 text-right">{q.min.toFixed(1)}</td>
                    <td className="px-2.5 py-2 text-right">{q.ortg.toFixed(1)}</td>
                    <td className="px-2.5 py-2 text-right">{q.drtg.toFixed(1)}</td>
                    <td
                      className={`px-2.5 py-2 text-right font-bold ${
                        q.netRtg >= 0 ? 'text-[#0F766E]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {q.netRtg > 0 ? '+' : ''}
                      {q.netRtg.toFixed(1)}
                    </td>
                    <td className="px-2.5 py-2 text-right">{q.drbPct.toFixed(1)}%</td>
                    <td className="px-2.5 py-2 text-right">
                      {q.plusMinus > 0 ? '+' : ''}
                      {q.plusMinus}
                    </td>
                    <td className="px-2.5 py-2 text-right text-[var(--mute)]">
                      {q.minClutch > 0
                        ? `${q.pmClutch > 0 ? '+' : ''}${q.pmClutch} (${q.minClutch.toFixed(1)}m)`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Rotación Principal + Duplas */}
        <div className="grid gap-4 lg:grid-cols-3">
          <section className="sheet-card avoid-break overflow-hidden lg:col-span-2">
            <div className="border-b border-[var(--hair)] px-4 py-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
                Rotación Principal
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead className="bg-[var(--bg-subtle)] text-[10px] font-bold uppercase text-[var(--mute)]">
                  <tr className="border-b border-[var(--hair)]">
                    <th className="px-3 py-2 text-left">Jugador</th>
                    <th className="px-2 py-2 text-left">Arquetipo</th>
                    <th className="px-2 py-2 text-right">PJ</th>
                    <th className="px-2 py-2 text-right">MIN</th>
                    <th className="px-2 py-2 text-right">PTS</th>
                    <th className="px-2 py-2 text-right">REB</th>
                    <th className="px-2 py-2 text-right">AST</th>
                    <th className="px-2 py-2 text-right">TS%</th>
                    <th className="px-2.5 py-2 text-right">On/Off</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hair)] tabular-nums">
                  {d.roster.map((p) => (
                    <tr key={p.slug} className="hover:bg-[var(--bg-subtle)]">
                      <td className="px-3 py-2 font-semibold text-[var(--ink)] whitespace-nowrap">
                        <Link
                          href={`/jugadores/${p.slug}`}
                          className="hover:text-[var(--accent)] hover:underline"
                        >
                          {p.camiseta ? `#${p.camiseta} ` : ''}
                          {p.jugador}
                        </Link>
                        {p.rotationAlert === 'up' && (
                          <span className="ml-1 text-[10px] font-bold text-[#0F766E]" title="Subió minutos en L5">
                            ▲
                          </span>
                        )}
                        {p.rotationAlert === 'down' && (
                          <span className="ml-1 text-[10px] font-bold text-[#B91C1C]" title="Bajó minutos en L5">
                            ▼
                          </span>
                        )}
                        {p.rotationAlert === 'new' && (
                          <span className="ml-1 rounded bg-sky-100 px-1 text-[9px] font-bold text-sky-800">
                            NUEVO
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2">
                        <ArchetypeBadge archetype={p.archetype} compact />
                      </td>
                      <td className="px-2 py-2 text-right">{p.pj}</td>
                      <td className="px-2 py-2 text-right">{p.minPj.toFixed(1)}</td>
                      <td className="px-2 py-2 text-right font-semibold">{p.ptsPj.toFixed(1)}</td>
                      <td className="px-2 py-2 text-right">{p.rebPj.toFixed(1)}</td>
                      <td className="px-2 py-2 text-right">{p.astPj.toFixed(1)}</td>
                      <td className="px-2 py-2 text-right">{p.tsPct.toFixed(1)}%</td>
                      <td
                        className={`px-2.5 py-2 text-right font-bold ${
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="sheet-card avoid-break overflow-hidden">
            <div className="border-b border-[var(--hair)] px-4 py-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
                Top Duplas de Asistencia
              </h2>
            </div>
            <ul className="divide-y divide-[var(--hair)] text-xs">
              {d.assistPairs.map((pair, idx) => (
                <li key={idx} className="flex items-center justify-between gap-2 px-4 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-[var(--ink)]">
                      {pair.asistente} → {pair.anotador}
                    </div>
                    <div className="text-[10px] text-[var(--mute)] tabular-nums">
                      {pair.pt2} de 2PT · {pair.pt3} de 3PT
                    </div>
                  </div>
                  <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-extrabold tabular-nums text-[var(--accent)]">
                    {pair.asistencias}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
