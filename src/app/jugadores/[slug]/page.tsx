import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getScoutingRepository } from '@/lib/data/repository';
import { KpiDeltaCard } from '@/components/scouting/KpiDeltaCard';
import { ArchetypeBadge } from '@/components/scouting/ArchetypeBadge';
import { PercentileBar } from '@/components/scouting/PercentileBar';
import { PlayerShotChartSvg } from '@/components/scouting/PlayerShotChartSvg';
import { TacticalKeysBox } from '@/components/scouting/TacticalKeysBox';
import { PrintA4Button } from '@/components/scouting/PrintA4Button';
import { ResponsivePairTabs } from '@/components/scouting/ResponsivePairTabs';

export const dynamic = 'force-dynamic';

export default async function PlayerCardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const repo = getScoutingRepository();
  const d = await repo.getPlayerDossier(slug);
  if (!d) notFound();

  const p = d.player;
  const unassistedPct = Math.max(0, 100 - p.pctAsistTotal);

  return (
    <div className="space-y-4">
      {/* Header Jugador */}
      <section className="hero-surface avoid-break p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="no-print mb-1.5 flex items-center gap-3 text-xs text-[var(--mute)]">
              <Link
                href={`/equipos/${d.teamSlug}`}
                className="hover:text-[var(--accent)] hover:underline"
              >
                ← {p.equipo}
              </Link>
              <span>·</span>
              <Link
                href="/jugadores"
                className="hover:text-[var(--accent)] hover:underline"
              >
                Todos los jugadores
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {p.camiseta && (
                <span className="font-display rounded-lg bg-[var(--accent)] px-2.5 py-0.5 text-2xl font-extrabold leading-none text-white tabular-nums">
                  #{p.camiseta}
                </span>
              )}
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl leading-none">
                {p.jugador}
              </h1>
              <ArchetypeBadge archetype={p.archetype} />
              {p.rotationAlert === 'up' && (
                <span className="rounded bg-[#CCFBF1] px-2 py-0.5 text-[11px] font-bold text-[#0F766E]">
                  ▲ Más minutos en L5
                </span>
              )}
              {p.rotationAlert === 'down' && (
                <span className="rounded bg-[#FEE2E2] px-2 py-0.5 text-[11px] font-bold text-[#B91C1C]">
                  ▼ Menos minutos en L5
                </span>
              )}
              {p.rotationAlert === 'new' && (
                <span className="rounded bg-[#E0F2FE] px-2 py-0.5 text-[11px] font-bold text-[#0369A1]">
                  Recambio / Alta reciente
                </span>
              )}
            </div>
            <p className="mt-1 text-xs font-medium text-[var(--ink-2)] tabular-nums">
              {p.equipo}
              {p.posicion ? ` · ${p.posicion}` : ''} · {p.pj} PJ ({p.titularPj} tit.) ·{' '}
              {p.minPj.toFixed(1)} MIN/PJ ({p.minTot.toFixed(0)} min totales)
            </p>
          </div>
          <PrintA4Button label="Imprimir Ficha A4" />
        </div>
      </section>

      {/* Lectura Ejecutiva en 30 segundos */}
      <TacticalKeysBox
        title="Lectura de Scouting en 30 segundos"
        items={d.tacticalKeys}
      />

      {/* KPI Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiDeltaCard
          label="PTS / 40"
          value={p.pts40.toFixed(1)}
          sub={`${p.ptsPj.toFixed(1)} / PJ`}
          pct={p.validSample ? d.percentiles.pts40 : undefined}
          deltaText={`L5: ${p.l5PtsPj.toFixed(1)}/PJ`}
        />
        <KpiDeltaCard
          label="REB / 40"
          value={p.reb40.toFixed(1)}
          sub={`${p.rebPj.toFixed(1)} / PJ (${p.ro40.toFixed(1)} RO)`}
          pct={p.validSample ? d.percentiles.reb40 : undefined}
          deltaText={`L5: ${p.l5RebPj.toFixed(1)}/PJ`}
        />
        <KpiDeltaCard
          label="AST / 40"
          value={p.ast40.toFixed(1)}
          sub={`${p.astPj.toFixed(1)} / PJ`}
          pct={p.validSample ? d.percentiles.ast40 : undefined}
          deltaText={`L5: ${p.l5AstPj.toFixed(1)}/PJ`}
        />
        <KpiDeltaCard
          label="TS% (Eficiencia)"
          value={`${p.tsPct.toFixed(1)}%`}
          sub={
            p.shotQuality
              ? `Shot Making: ${p.shotQuality.shotMakingFg > 0 ? '+' : ''}${p.shotQuality.shotMakingFg.toFixed(1)} pp`
              : undefined
          }
          pct={p.validSample ? d.percentiles.tsPct : undefined}
          deltaText={`L5: ${p.l5TsPct.toFixed(1)}%`}
        />
        {p.onOff && !p.onOff.lowSample ? (
          <KpiDeltaCard
            label="On/Off ΔNet"
            value={`${p.onOff.deltaNetRtg > 0 ? '+' : ''}${p.onOff.deltaNetRtg.toFixed(1)}`}
            sub={`On ${p.onOff.possOn.toFixed(0)} / Off ${p.onOff.possOff.toFixed(0)} pos.`}
            deltaPositive={p.onOff.deltaNetRtg >= 0}
            deltaText={`ΔORtg ${p.onOff.deltaOrtg > 0 ? '+' : ''}${p.onOff.deltaOrtg.toFixed(1)}`}
          />
        ) : (
          <KpiDeltaCard
            label="EFF / PJ"
            value={p.effPj.toFixed(1)}
            sub={p.onOff ? 'On/Off: muestra baja' : `+/- tot: ${p.plusMinusTot}`}
            badge={p.onOff?.lowSample ? 'Muestra baja' : undefined}
          />
        )}
      </section>

      {/* Splits de Tiro Completos */}
      <section className="sheet-card avoid-break p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
            Splits de Tiro y Volumen de Temporada
          </h2>
          {p.low3pa && (
            <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
              ⚠ &lt;50 3PA (regresión a la media)
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6 tabular-nums">
          {[
            { label: 'TC%', val: `${p.tcPct.toFixed(1)}%`, sub: `${p.fgm}/${p.fga}` },
            { label: '2P%', val: `${p.p2Pct.toFixed(1)}%`, sub: `${p.p2m}/${p.p2a}` },
            { label: '3P%', val: p.p3a > 0 ? `${p.p3Pct.toFixed(1)}%` : '—', sub: `${p.p3m}/${p.p3a}` },
            { label: 'TL%', val: p.fta > 0 ? `${p.tlPct.toFixed(1)}%` : '—', sub: `${p.ftm}/${p.fta}` },
            { label: '3PAr', val: `${p.p3Ar.toFixed(1)}%`, sub: 'del total TC' },
            { label: 'FTr', val: `${p.ftr.toFixed(1)}%`, sub: 'FTA / FGA' },
          ].map((s) => (
            <div key={s.label} className="rounded-lg bg-[var(--bg-subtle)] p-2.5 text-center border border-[var(--hair)]">
              <div className="text-[10px] font-bold uppercase text-[var(--mute)]">{s.label}</div>
              <div className="mt-0.5 text-lg font-extrabold text-[var(--ink)]">{s.val}</div>
              <div className="text-[10px] text-[var(--mute)]">{s.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Promedios + Percentiles LUB (todos los 8) */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="sheet-card avoid-break overflow-hidden">
          <div className="border-b border-[var(--hair)] px-4 py-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
              Producción: Temporada · L5 · Por 40 min
            </h2>
          </div>
          <table className="w-full border-collapse text-xs tabular-nums">
            <thead className="bg-[var(--bg-subtle)] text-[10px] font-bold uppercase text-[var(--mute)]">
              <tr className="border-b border-[var(--hair)]">
                <th className="px-3 py-2 text-left">Línea</th>
                <th className="px-2 py-2 text-right">MIN</th>
                <th className="px-2 py-2 text-right">PTS</th>
                <th className="px-2 py-2 text-right">REB</th>
                <th className="px-2 py-2 text-right">AST</th>
                <th className="px-2 py-2 text-right">TS%</th>
                <th className="px-3 py-2 text-right">TOV%</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hair)]">
              <tr>
                <td className="px-3 py-2 font-semibold">Temporada ({p.pj} PJ)</td>
                <td className="px-2 py-2 text-right">{p.minPj.toFixed(1)}</td>
                <td className="px-2 py-2 text-right font-bold">{p.ptsPj.toFixed(1)}</td>
                <td className="px-2 py-2 text-right">{p.rebPj.toFixed(1)}</td>
                <td className="px-2 py-2 text-right">{p.astPj.toFixed(1)}</td>
                <td className="px-2 py-2 text-right">{p.tsPct.toFixed(1)}%</td>
                <td className="px-3 py-2 text-right">{p.tovPct.toFixed(1)}%</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-semibold">Últimos {p.l5Pj} PJ</td>
                <td className="px-2 py-2 text-right">{p.l5MinPj.toFixed(1)}</td>
                <td className="px-2 py-2 text-right font-bold">{p.l5PtsPj.toFixed(1)}</td>
                <td className="px-2 py-2 text-right">{p.l5RebPj.toFixed(1)}</td>
                <td className="px-2 py-2 text-right">{p.l5AstPj.toFixed(1)}</td>
                <td className="px-2 py-2 text-right">{p.l5TsPct.toFixed(1)}%</td>
                <td className="px-3 py-2 text-right text-[var(--mute)]">—</td>
              </tr>
              <tr className="bg-[var(--bg-subtle)]">
                <td className="px-3 py-2 font-semibold">Por 40 min</td>
                <td className="px-2 py-2 text-right">40.0</td>
                <td className="px-2 py-2 text-right font-bold">{p.pts40.toFixed(1)}</td>
                <td className="px-2 py-2 text-right">{p.reb40.toFixed(1)}</td>
                <td className="px-2 py-2 text-right">{p.ast40.toFixed(1)}</td>
                <td className="px-2 py-2 text-right">{p.uso40.toFixed(1)} uso</td>
                <td className="px-3 py-2 text-right">{p.tov40.toFixed(1)}/40</td>
              </tr>
            </tbody>
          </table>

          {/* Impacto On/Off Detallado */}
          {p.onOff && (
            <div className="border-t border-[var(--hair)] bg-[var(--bg-subtle)]/50 p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wide text-[var(--ink)]">
                  Impacto On/Off sin Garbage Time
                </h3>
                {p.onOff.lowSample && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                    Muestra baja (&lt;100 pos.)
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
                <div className="rounded border border-[var(--hair)] bg-white p-2">
                  <div className="text-[10px] font-semibold uppercase text-[var(--mute)]">
                    En Cancha ({p.onOff.possOn.toFixed(0)} pos.)
                  </div>
                  <div className="mt-1 font-extrabold text-[var(--ink)]">
                    {p.onOff.netRtgOn > 0 ? '+' : ''}
                    {p.onOff.netRtgOn.toFixed(1)} Net
                  </div>
                  <div className="text-[10px] text-[var(--mute)]">
                    O {p.onOff.ortgOn.toFixed(1)} · D {p.onOff.drtgOn.toFixed(1)}
                  </div>
                </div>
                <div className="rounded border border-[var(--hair)] bg-white p-2">
                  <div className="text-[10px] font-semibold uppercase text-[var(--mute)]">
                    En Banco ({p.onOff.possOff.toFixed(0)} pos.)
                  </div>
                  <div className="mt-1 font-extrabold text-[var(--ink)]">
                    {p.onOff.netRtgOff > 0 ? '+' : ''}
                    {p.onOff.netRtgOff.toFixed(1)} Net
                  </div>
                  <div className="text-[10px] text-[var(--mute)]">
                    O {p.onOff.ortgOff.toFixed(1)} · D {p.onOff.drtgOff.toFixed(1)}
                  </div>
                </div>
                <div className="rounded border border-[var(--hair)] bg-white p-2">
                  <div className="text-[10px] font-semibold uppercase text-[var(--mute)]">
                    Diferencia (On - Off)
                  </div>
                  <div
                    className={`mt-1 font-extrabold ${
                      p.onOff.lowSample
                        ? 'text-slate-500'
                        : p.onOff.deltaNetRtg >= 0
                          ? 'text-[#0F766E]'
                          : 'text-[#B91C1C]'
                    }`}
                  >
                    {p.onOff.deltaNetRtg > 0 ? '+' : ''}
                    {p.onOff.deltaNetRtg.toFixed(1)} Net
                  </div>
                  <div className="text-[10px] text-[var(--mute)]">
                    ΔO {p.onOff.deltaOrtg > 0 ? '+' : ''}{p.onOff.deltaOrtg.toFixed(1)} · ΔD {p.onOff.deltaDrtg > 0 ? '+' : ''}{p.onOff.deltaDrtg.toFixed(1)}
                  </div>
                </div>
              </div>
              {p.onOff.starterCollinearityPct > 75 && (
                <div className="mt-2 text-[10px] text-amber-800">
                  ⚠ Comparte el {p.onOff.starterCollinearityPct.toFixed(0)}% de sus minutos con los titulares (alta colinealidad).
                </div>
              )}
            </div>
          )}
        </div>

        <div className="sheet-card avoid-break p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
              Percentiles LUB ({d.totalValidPlayers} jugadores con PJ≥5 · MIN≥75)
            </h2>
            {!p.validSample && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                Muestra baja
              </span>
            )}
          </div>
          <div className="space-y-2.5">
            {[
              { label: 'PTS / 40', val: p.pts40.toFixed(1), pct: d.percentiles.pts40 },
              { label: 'REB / 40', val: p.reb40.toFixed(1), pct: d.percentiles.reb40 },
              { label: 'AST / 40', val: p.ast40.toFixed(1), pct: d.percentiles.ast40 },
              { label: 'eFG%', val: `${p.efgPct.toFixed(1)}%`, pct: d.percentiles.efgPct },
              { label: 'TS%', val: `${p.tsPct.toFixed(1)}%`, pct: d.percentiles.tsPct },
              { label: '3PAr', val: `${p.p3Ar.toFixed(1)}%`, pct: d.percentiles.p3Ar },
              { label: 'FTr', val: `${p.ftr.toFixed(1)}%`, pct: d.percentiles.ftr },
              { label: 'TOV% (inv.)', val: `${p.tovPct.toFixed(1)}%`, pct: d.percentiles.tovPct },
            ].map((item) => (
              <div key={item.label} className="grid grid-cols-[84px_1fr] items-center gap-2 text-xs">
                <span className="font-semibold text-[var(--ink-2)]">{item.label}</span>
                <PercentileBar value={item.val} pct={item.pct} lowSample={!p.validSample} label={item.label} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Panel Espacial + Creación */}
      <ResponsivePairTabs
        leftLabel="Mapa de Tiros"
        rightLabel="Zonas y Origen"
        leftAccent="primary"
        rightAccent="elite"
        leftContent={
          <div className="sheet-card avoid-break p-4">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
              Mapa de Tiros FIBA (elige un partido para destacarlo)
            </h2>
            <PlayerShotChartSvg shots={d.shots} games={d.games} />
          </div>
        }
        rightContent={
          <div className="space-y-4">
            {/* Calidad de Tiro (xFG% / xPPS / Shot Making) */}
            {p.shotQuality && p.shotQuality.attempts > 0 && (
              <div className="sheet-card avoid-break p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
                    Calidad de Tiro y Shot Making
                  </h2>
                  <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                    {p.shotQuality.quadrant}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
                  <div className="rounded bg-[var(--bg-subtle)] p-2">
                    <div className="text-[10px] uppercase text-[var(--mute)]">FG% Real / Esp.</div>
                    <div className="font-extrabold text-[var(--ink)]">
                      {p.shotQuality.fgPct.toFixed(1)}% / {p.shotQuality.xFgPct.toFixed(1)}%
                    </div>
                  </div>
                  <div className="rounded bg-[var(--bg-subtle)] p-2">
                    <div className="text-[10px] uppercase text-[var(--mute)]">PPS Real / Esp.</div>
                    <div className="font-extrabold text-[var(--ink)]">
                      {p.shotQuality.pps.toFixed(2)} / {p.shotQuality.xPps.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded bg-[var(--bg-subtle)] p-2">
                    <div className="text-[10px] uppercase text-[var(--mute)]">Pts vs Esperado</div>
                    <div
                      className={`font-extrabold ${
                        p.shotQuality.pointsOverExpected >= 0 ? 'text-[#0F766E]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {p.shotQuality.pointsOverExpected > 0 ? '+' : ''}
                      {p.shotQuality.pointsOverExpected.toFixed(1)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tabla de 5 zonas */}
            {d.zones.length > 0 && (
              <div className="sheet-card avoid-break overflow-hidden">
                <div className="border-b border-[var(--hair)] px-4 py-2.5">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
                    Perfil por 5 Zonas vs LUB
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-xs tabular-nums">
                    <thead className="bg-[var(--bg-subtle)] text-[10px] font-bold uppercase text-[var(--mute)]">
                      <tr className="border-b border-[var(--hair)]">
                        <th className="px-3 py-2 text-left">Zona</th>
                        <th className="px-2 py-2 text-right">M/I</th>
                        <th className="px-2 py-2 text-right">Frec%</th>
                        <th className="px-2 py-2 text-right">FG%</th>
                        <th className="px-2 py-2 text-right">LUB</th>
                        <th className="px-3 py-2 text-right">Δ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--hair)]">
                      {d.zones.map((z) => (
                        <tr key={z.zona} className={z.intentos < 15 ? 'opacity-60' : ''}>
                          <td className="px-3 py-1.5 font-medium text-[var(--ink)]">{z.zona}</td>
                          <td className="px-2 py-1.5 text-right text-[var(--mute)]">
                            {z.convertidos}/{z.intentos}
                          </td>
                          <td className="px-2 py-1.5 text-right">{z.frecPct.toFixed(0)}%</td>
                          <td className="px-2 py-1.5 text-right font-semibold">{z.fgPct.toFixed(1)}%</td>
                          <td className="px-2 py-1.5 text-right text-[var(--mute)]">{z.fgLigaPct.toFixed(1)}%</td>
                          <td
                            className={`px-3 py-1.5 text-right font-bold ${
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
            )}

            {/* Creación: Asistidos vs Creados solos */}
            <div className="sheet-card avoid-break p-4">
              <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
                Origen del Tiro (sin garbage time)
              </h2>
              <div className="mt-2 flex h-4 overflow-hidden rounded-full bg-slate-100 text-[10px] font-bold text-white">
                <div
                  className="flex items-center justify-center bg-[var(--accent)]"
                  style={{ width: `${p.pctAsistTotal}%` }}
                >
                  {p.pctAsistTotal >= 18 ? `${p.pctAsistTotal.toFixed(0)}% Asist.` : ''}
                </div>
                <div
                  className="flex items-center justify-center bg-slate-500"
                  style={{ width: `${unassistedPct}%` }}
                >
                  {unassistedPct >= 18 ? `${unassistedPct.toFixed(0)}% Solo` : ''}
                </div>
              </div>
              <div className="mt-2 flex justify-between text-[11px] text-[var(--mute)] tabular-nums">
                <span>2P Asist.: {p.pct2pAsist.toFixed(1)}%</span>
                <span>3P Asist.: {p.pct3pAsist.toFixed(1)}%</span>
              </div>

              {(d.whoAssists.length > 0 || d.assistsTo.length > 0) && (
                <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[var(--hair)] pt-3 sm:grid-cols-2 text-xs">
                  {d.whoAssists.length > 0 && (
                    <div>
                      <div className="mb-1 text-[10px] font-bold uppercase text-[var(--mute)]">
                        Quién lo asiste
                      </div>
                      <ul className="space-y-1">
                        {d.whoAssists.map((a, i) => (
                          <li key={i} className="flex justify-between tabular-nums">
                            <span className="truncate">{a.asistente}</span>
                            <span className="font-bold text-[var(--accent)]">{a.asistencias}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {d.assistsTo.length > 0 && (
                    <div>
                      <div className="mb-1 text-[10px] font-bold uppercase text-[var(--mute)]">
                        A quién asiste
                      </div>
                      <ul className="space-y-1">
                        {d.assistsTo.map((a, i) => (
                          <li key={i} className="flex justify-between tabular-nums">
                            <span className="truncate">{a.anotador}</span>
                            <span className="font-bold text-[#0F766E]">{a.asistencias}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        }
      />

      {/* Pie Compacto: Récords + FODA completo + Perfiles Similares */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="sheet-card avoid-break p-4">
          <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
            Máximos de Temporada
          </h2>
          <div className="mt-2 grid grid-cols-2 gap-2 text-center tabular-nums">
            <div className="rounded bg-[var(--bg-subtle)] p-2">
              <div className="text-xl font-extrabold text-[var(--accent)]">{d.seasonHighs.pts}</div>
              <div className="text-[10px] font-semibold uppercase text-[var(--mute)]">PTS</div>
            </div>
            <div className="rounded bg-[var(--bg-subtle)] p-2">
              <div className="text-xl font-extrabold text-[var(--ink)]">{d.seasonHighs.reb}</div>
              <div className="text-[10px] font-semibold uppercase text-[var(--mute)]">REB</div>
            </div>
            <div className="rounded bg-[var(--bg-subtle)] p-2">
              <div className="text-xl font-extrabold text-[var(--ink)]">{d.seasonHighs.ast}</div>
              <div className="text-[10px] font-semibold uppercase text-[var(--mute)]">AST</div>
            </div>
            <div className="rounded bg-[var(--bg-subtle)] p-2">
              <div className="text-xl font-extrabold text-[#0F766E]">{d.seasonHighs.eff}</div>
              <div className="text-[10px] font-semibold uppercase text-[var(--mute)]">EFF</div>
            </div>
          </div>
        </div>

        <div className="sheet-card avoid-break p-4">
          <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
            Lectura Rápida (FODA)
          </h2>
          <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded bg-[#CCFBF1]/50 p-2">
              <div className="font-bold text-[#0F766E]">Fortalezas</div>
              <ul className="mt-0.5 space-y-0.5 text-[var(--ink-2)]">
                {d.swot.strengths.map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
            <div className="rounded bg-[#E0F2FE]/60 p-2">
              <div className="font-bold text-[#0369A1]">Oportunidades</div>
              <ul className="mt-0.5 space-y-0.5 text-[var(--ink-2)]">
                {d.swot.opportunities.map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
            <div className="rounded bg-[#FEE2E2]/50 p-2">
              <div className="font-bold text-[#B91C1C]">Debilidades</div>
              <ul className="mt-0.5 space-y-0.5 text-[var(--ink-2)]">
                {d.swot.weaknesses.map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
            <div className="rounded bg-[#FEF3C7]/60 p-2">
              <div className="font-bold text-[#B45309]">Riesgos</div>
              <ul className="mt-0.5 space-y-0.5 text-[var(--ink-2)]">
                {d.swot.threats.map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {d.similarPlayers.length > 0 && (
          <div className="sheet-card avoid-break p-4">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
              Perfiles Similares LUB
            </h2>
            <ul className="mt-2 divide-y divide-[var(--hair)] text-xs">
              {d.similarPlayers.map((sp) => (
                <li
                  key={sp.player.slug}
                  className="flex items-center justify-between gap-2 py-1.5"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/jugadores/${sp.player.slug}`}
                      className="truncate font-semibold text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
                    >
                      {sp.player.jugador}
                    </Link>
                    <div className="text-[10px] text-[var(--mute)]">{sp.player.equipo}</div>
                  </div>
                  <span className="rounded bg-[var(--bg-page)] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[var(--ink-2)]">
                    {sp.similarity}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Desglose Partido a Partido (Game Log) */}
      <section className="sheet-card avoid-break overflow-hidden">
        <div className="border-b border-[var(--hair)] px-4 py-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
            Desglose Partido a Partido ({d.gameLog.length} partidos)
          </h2>
        </div>

        {/* Tarjetas móviles (< md) */}
        <div className="divide-y divide-[var(--hair)] md:hidden">
          {d.gameLog.map((g) => (
            <div key={g.gameId} className="p-3.5 text-xs tabular-nums">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-[var(--mute)]">{g.fecha}</span>
                  <span className="mx-1.5 text-[var(--mute)]">·</span>
                  <span className="font-bold text-[var(--ink)]">
                    {g.condicion === 'Local' ? 'vs' : '@'} {g.rival}
                  </span>
                  {g.titular && (
                    <span className="ml-1.5 rounded bg-[var(--bg-page)] px-1 text-[9px] font-bold text-[var(--mute)]">
                      TIT
                    </span>
                  )}
                </div>
                <div className="text-right">
                  <span className="font-extrabold text-[var(--accent)]">{g.eff}</span>
                  <span className="ml-1 text-[9px] uppercase text-[var(--mute)]">EFF</span>
                </div>
              </div>

              <div className="mt-2 grid grid-cols-5 gap-1.5 rounded-lg bg-[var(--bg-subtle)] px-2 py-1.5 text-center">
                <div>
                  <div className="font-bold text-[var(--ink)]">{g.min.toFixed(0)}&apos;</div>
                  <div className="text-[9px] uppercase text-[var(--mute)]">MIN</div>
                </div>
                <div>
                  <div className="font-extrabold text-[var(--ink)]">{g.pts}</div>
                  <div className="text-[9px] uppercase text-[var(--mute)]">PTS</div>
                </div>
                <div>
                  <div className="font-bold text-[var(--ink)]">{g.reb}</div>
                  <div className="text-[9px] uppercase text-[var(--mute)]">REB</div>
                </div>
                <div>
                  <div className="font-bold text-[var(--ink)]">{g.ast}</div>
                  <div className="text-[9px] uppercase text-[var(--mute)]">AST</div>
                </div>
                <div>
                  <div
                    className={`font-bold ${
                      g.plusMinus > 0
                        ? 'text-[#0F766E]'
                        : g.plusMinus < 0
                          ? 'text-[#B91C1C]'
                          : 'text-[var(--mute)]'
                    }`}
                  >
                    {g.plusMinus > 0 ? '+' : ''}
                    {g.plusMinus}
                  </div>
                  <div className="text-[9px] uppercase text-[var(--mute)]">+/-</div>
                </div>
              </div>

              <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--mute)]">
                <span>TC {g.fgm}/{g.fga} · 3P {g.p3m}/{g.p3a} · TL {g.ftm}/{g.fta}</span>
                <span>TS {g.tsPct.toFixed(0)}%</span>
              </div>
            </div>
          ))}
        </div>

        {/* Tabla tablet/desktop (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse text-xs tabular-nums">
            <thead className="bg-[var(--bg-subtle)] text-[10px] font-bold uppercase text-[var(--mute)]">
              <tr className="border-b border-[var(--hair)]">
                <th className="sticky-col px-3 py-2 text-left">Fecha</th>
                <th className="px-2.5 py-2 text-left">Rival</th>
                <th className="px-2 py-2 text-right">MIN</th>
                <th className="px-2 py-2 text-right">PTS</th>
                <th className="px-2 py-2 text-right">REB</th>
                <th className="px-2 py-2 text-right">AST</th>
                <th className="px-2 py-2 text-right">TOV</th>
                <th className="px-2 py-2 text-right">ROB</th>
                <th className="px-2 py-2 text-right">TC</th>
                <th className="px-2 py-2 text-right">3P</th>
                <th className="px-2 py-2 text-right">TL</th>
                <th className="px-2 py-2 text-right">TS%</th>
                <th className="px-2 py-2 text-right">+/-</th>
                <th className="px-3 py-2 text-right">EFF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hair)]">
              {d.gameLog.map((g) => (
                <tr key={g.gameId}>
                  <td className="sticky-col px-3 py-1.5 font-medium text-[var(--mute)]">{g.fecha}</td>
                  <td className="px-2.5 py-1.5 font-semibold text-[var(--ink)] whitespace-nowrap">
                    {g.condicion === 'Local' ? 'vs' : '@'} {g.rival}
                    {g.titular && (
                      <span className="ml-1.5 rounded bg-[var(--bg-page)] px-1 text-[9px] font-bold text-[var(--mute)]">
                        TIT
                      </span>
                    )}
                  </td>
                  <td className="px-2 py-1.5 text-right">{g.min.toFixed(1)}</td>
                  <td className="px-2 py-1.5 text-right font-bold">{g.pts}</td>
                  <td className="px-2 py-1.5 text-right">{g.reb}</td>
                  <td className="px-2 py-1.5 text-right">{g.ast}</td>
                  <td className="px-2 py-1.5 text-right">{g.tov}</td>
                  <td className="px-2 py-1.5 text-right">{g.rob}</td>
                  <td className="px-2 py-1.5 text-right text-[var(--mute)]">
                    {g.fgm}/{g.fga}
                  </td>
                  <td className="px-2 py-1.5 text-right text-[var(--mute)]">
                    {g.p3m}/{g.p3a}
                  </td>
                  <td className="px-2 py-1.5 text-right text-[var(--mute)]">
                    {g.ftm}/{g.fta}
                  </td>
                  <td className="px-2 py-1.5 text-right">{g.tsPct.toFixed(1)}%</td>
                  <td
                    className={`px-2 py-1.5 text-right font-semibold ${
                      g.plusMinus > 0
                        ? 'text-[#0F766E]'
                        : g.plusMinus < 0
                          ? 'text-[#B91C1C]'
                          : 'text-[var(--mute)]'
                    }`}
                  >
                    {g.plusMinus > 0 ? '+' : ''}
                    {g.plusMinus}
                  </td>
                  <td className="px-3 py-1.5 text-right font-extrabold text-[var(--accent)]">
                    {g.eff}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
