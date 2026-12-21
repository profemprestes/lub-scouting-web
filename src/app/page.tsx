import Link from 'next/link';
import { getScoutingRepository } from '@/lib/data/repository';
import { QuickMatchupSelector } from '@/components/scouting/QuickMatchupSelector';
import { InstantSearch } from '@/components/scouting/InstantSearch';
import { ArchetypeBadge } from '@/components/scouting/ArchetypeBadge';
import { OrtgDrtgScatterSvg } from '@/components/scouting/OrtgDrtgScatterSvg';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const repo = getScoutingRepository();
  const data = await repo.getHomeOverview();
  const teamOptions = data.standings.map((t) => ({
    equipo: t.equipo,
    slug: t.slug,
  }));

  return (
    <div className="space-y-5">
      {/* Header Ejecutivo */}
      <section className="hero-surface p-4 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl leading-none">
              Panorama LUB 2026/2027
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-[var(--mute)] tabular-nums">
              {data.totalGames} partidos analizados · {data.totalShots.toLocaleString('es-UY')} tiros zonificados · {data.totalPbp.toLocaleString('es-UY')} eventos jugada a jugada
            </p>
          </div>
          <div className="w-full lg:w-80">
            <InstantSearch items={data.searchItems} />
          </div>
        </div>

        <div className="mt-4 border-t border-[var(--hair)] pt-4">
          <div className="mb-2 text-xs font-semibold text-[var(--ink-2)]">
            Matchup pre-partido
          </div>
          <QuickMatchupSelector teams={teamOptions} />
        </div>
      </section>

      {/* Tabla de Posiciones (Tarjetas en móvil, Tabla sticky en tablet/desktop) */}
      <section className="sheet-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hair)] px-4 py-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
            Tabla de Posiciones y Eficiencia
          </h2>
          <span className="hidden sm:inline text-[11px] text-[var(--mute)]">
            Ordenada por récord deportivo · Clic en un equipo para ver su ficha
          </span>
        </div>

        {/* Vista Tarjetas solo en móvil (< md) */}
        <div className="divide-y divide-[var(--hair)] md:hidden">
          {data.standings.map((row, idx) => (
            <Link
              key={row.slug}
              href={`/equipos/${row.slug}`}
              className="block p-3.5 active:bg-[var(--bg-subtle)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--bg-page)] text-xs font-extrabold tabular-nums text-[var(--ink-2)]">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-extrabold text-[var(--ink)]">
                      {row.equipo}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--mute)] tabular-nums">
                      <span className="font-semibold text-[var(--ink-2)]">
                        {row.pg}-{row.pp}
                      </span>
                      <span>·</span>
                      <span>{row.ptsDeportivos} pts</span>
                      {row.sancion !== 0 && (
                        <span className="rounded bg-amber-100 px-1 py-0 text-[10px] font-bold text-amber-800">
                          {row.sancion} ({row.ptsAjustados})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div
                    className={`text-sm font-extrabold tabular-nums ${
                      row.netRtg > 0
                        ? 'text-[#0F766E]'
                        : row.netRtg < 0
                          ? 'text-[#B91C1C]'
                          : 'text-[var(--mute)]'
                    }`}
                  >
                    {row.netRtg > 0 ? '+' : ''}
                    {row.netRtg.toFixed(1)}
                  </div>
                  <div className="text-[10px] font-semibold uppercase text-[var(--mute)]">
                    NetRtg
                  </div>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] tabular-nums">
                <div className="flex items-center gap-3 text-[var(--ink-2)]">
                  <span>
                    O <strong className="text-[var(--ink)]">{row.ortg.toFixed(1)}</strong>
                  </span>
                  <span>
                    D <strong className="text-[var(--ink)]">{row.drtg.toFixed(1)}</strong>
                  </span>
                  <span>
                    eFG <strong className="text-[var(--ink)]">{row.efgPct.toFixed(1)}%</strong>
                  </span>
                </div>
                <div className="inline-flex gap-0.5">
                  {row.l5Results.map((res, i) => (
                    <span
                      key={i}
                      className={`inline-flex h-4 w-4 items-center justify-center rounded text-[9px] font-bold ${
                        res === 'V'
                          ? 'bg-[#CCFBF1] text-[#0F766E]'
                          : 'bg-[#FEE2E2] text-[#B91C1C]'
                      }`}
                    >
                      {res}
                    </span>
                  ))}
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Vista Tabla en tablet y desktop (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead className="bg-[var(--bg-subtle)] text-[11px] font-bold uppercase tracking-wide text-[var(--mute)]">
              <tr className="border-b border-[var(--hair)]">
                <th className="sticky-col px-3 py-2.5 text-center w-10">#</th>
                <th className="px-3 py-2.5">Equipo</th>
                <th className="px-2.5 py-2.5 text-right">PJ</th>
                <th className="px-2.5 py-2.5 text-right">PG-PP</th>
                <th className="px-2.5 py-2.5 text-right">PTS*</th>
                <th className="px-2.5 py-2.5 text-right">Pace</th>
                <th className="px-2.5 py-2.5 text-right">ORtg</th>
                <th className="px-2.5 py-2.5 text-right">DRtg</th>
                <th className="px-2.5 py-2.5 text-right">NetRtg</th>
                <th className="px-2.5 py-2.5 text-right">eFG%</th>
                <th className="px-2.5 py-2.5 text-right">L5</th>
                <th className="px-3 py-2.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hair)]">
              {data.standings.map((row, idx) => (
                <tr key={row.slug}>
                  <td className="sticky-col px-3 py-2.5 text-center font-bold tabular-nums text-[var(--mute)]">
                    {idx + 1}
                  </td>
                  <td className="px-3 py-2.5 font-bold text-[var(--ink)] whitespace-nowrap">
                    <Link
                      href={`/equipos/${row.slug}`}
                      className="hover:text-[var(--accent)] hover:underline"
                    >
                      {row.equipo}
                    </Link>
                    {row.sancion !== 0 && (
                      <span
                        title="Quita administrativa FUBB"
                        className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 tabular-nums"
                      >
                        {row.sancion} pts
                      </span>
                    )}
                  </td>
                  <td className="px-2.5 py-2.5 text-right tabular-nums text-[var(--ink-2)]">
                    {row.pj}
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-semibold tabular-nums">
                    {row.pg}-{row.pp}
                  </td>
                  <td className="px-2.5 py-2.5 text-right tabular-nums">
                    <span className="font-bold text-[var(--ink)]">
                      {row.ptsDeportivos}
                    </span>
                    {row.sancion !== 0 && (
                      <span className="ml-1 text-[10px] text-amber-700">
                        ({row.ptsAjustados})
                      </span>
                    )}
                  </td>
                  <td className="px-2.5 py-2.5 text-right tabular-nums text-[var(--ink-2)]">
                    {row.pace.toFixed(1)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right tabular-nums text-[var(--ink-2)]">
                    {row.ortg.toFixed(1)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right tabular-nums text-[var(--ink-2)]">
                    {row.drtg.toFixed(1)}
                  </td>
                  <td
                    className={`px-2.5 py-2.5 text-right font-bold tabular-nums ${
                      row.netRtg > 0
                        ? 'text-[#0F766E]'
                        : row.netRtg < 0
                          ? 'text-[#B91C1C]'
                          : 'text-[var(--mute)]'
                    }`}
                  >
                    {row.netRtg > 0 ? '+' : ''}
                    {row.netRtg.toFixed(1)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right tabular-nums text-[var(--ink-2)]">
                    {row.efgPct.toFixed(1)}%
                  </td>
                  <td className="px-2.5 py-2.5 text-right">
                    <div className="inline-flex gap-0.5">
                      {row.l5Results.map((res, i) => (
                        <span
                          key={i}
                          className={`inline-flex h-4 w-4 items-center justify-center rounded text-[9px] font-bold ${
                            res === 'V'
                              ? 'bg-[#CCFBF1] text-[#0F766E]'
                              : 'bg-[#FEE2E2] text-[#B91C1C]'
                          }`}
                        >
                          {res}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">
                    <Link
                      href={`/equipos/${row.slug}`}
                      className="rounded-md border border-[var(--hair)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
                    >
                      Ficha
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[var(--hair)] bg-[var(--bg-subtle)] px-4 py-2 text-[11px] text-[var(--mute)]">
          * <strong>Sanciones administrativas FUBB:</strong> récord deportivo y puntaje ajustado entre paréntesis (<strong>AGUADA -2</strong>, <strong>LARRAÑAGA -3</strong>).
        </div>
      </section>

      {/* Líderes de la Liga */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
            Líderes LUB 26/27
          </h2>
          <Link
            href="/jugadores"
            className="text-xs font-bold text-[var(--accent)] hover:underline"
          >
            Ver todos los jugadores →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="sheet-card overflow-hidden">
            <div className="border-b border-[var(--hair)] px-4 py-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
                Top Valoración (EFF / PJ)
              </h3>
              <p className="text-[11px] text-[var(--mute)]">Muestra mínima: 5 PJ · 75 MIN</p>
            </div>
            <ul className="divide-y divide-[var(--hair)]">
              {data.topEfficiency.map((p, i) => (
                <li key={p.slug}>
                  <Link
                    href={`/jugadores/${p.slug}`}
                    className="flex items-center justify-between gap-2 px-4 py-2.5 hover:bg-[var(--bg-subtle)] active:bg-[var(--bg-page)]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[var(--mute)] tabular-nums">
                          {i + 1}.
                        </span>
                        <span className="truncate text-sm font-semibold text-[var(--ink)]">
                          {p.jugador}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--mute)]">
                        <span>{p.equipo}</span>
                        <ArchetypeBadge archetype={p.archetype} compact />
                      </div>
                    </div>
                    <span className="text-sm font-extrabold tabular-nums text-[var(--accent)] shrink-0">
                      {p.effPj.toFixed(1)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="sheet-card overflow-hidden">
            <div className="border-b border-[var(--hair)] px-4 py-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
                Top Shot Making (ΔFG% vs xFG%)
              </h3>
              <p className="text-[11px] text-[var(--mute)]">Mínimo 40 tiros zonificados</p>
            </div>
            <ul className="divide-y divide-[var(--hair)]">
              {data.topShotMaking.map((p, i) => (
                <li key={p.slug}>
                  <Link
                    href={`/jugadores/${p.slug}`}
                    className="flex items-center justify-between gap-2 px-4 py-2.5 hover:bg-[var(--bg-subtle)] active:bg-[var(--bg-page)]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[var(--mute)] tabular-nums">
                          {i + 1}.
                        </span>
                        <span className="truncate text-sm font-semibold text-[var(--ink)]">
                          {p.jugador}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--mute)] tabular-nums">
                        {p.equipo} · {p.shotQuality?.fgPct.toFixed(1)}% vs esp. {p.shotQuality?.xFgPct.toFixed(1)}%
                      </div>
                    </div>
                    <span className="text-sm font-extrabold tabular-nums text-[#0F766E] shrink-0">
                      +{(p.shotQuality?.shotMakingFg ?? 0).toFixed(1)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="sheet-card overflow-hidden md:col-span-2 lg:col-span-1">
            <div className="border-b border-[var(--hair)] px-4 py-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
                Impacto On/Off (ΔNetRtg sin GT)
              </h3>
              <p className="text-[11px] text-[var(--mute)]">Mínimo 100 pos. On y 100 pos. Off</p>
            </div>
            <ul className="divide-y divide-[var(--hair)]">
              {data.topOnOff.map((p, i) => (
                <li key={p.slug}>
                  <Link
                    href={`/jugadores/${p.slug}`}
                    className="flex items-center justify-between gap-2 px-4 py-2.5 hover:bg-[var(--bg-subtle)] active:bg-[var(--bg-page)]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[var(--mute)] tabular-nums">
                          {i + 1}.
                        </span>
                        <span className="truncate text-sm font-semibold text-[var(--ink)]">
                          {p.jugador}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--mute)] tabular-nums">
                        {p.equipo} · On {p.onOff?.possOn.toFixed(0)} / Off {p.onOff?.possOff.toFixed(0)} pos.
                      </div>
                    </div>
                    <span
                      className={`text-sm font-extrabold tabular-nums shrink-0 ${
                        (p.onOff?.deltaNetRtg ?? 0) >= 0 ? 'text-[#0F766E]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {(p.onOff?.deltaNetRtg ?? 0) > 0 ? '+' : ''}
                      {(p.onOff?.deltaNetRtg ?? 0).toFixed(1)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Mapa de Eficiencia ORtg vs DRtg + Benchmark 5 Zonas */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <OrtgDrtgScatterSvg teams={data.standings} />
        </div>

        <div className="sheet-card p-4 space-y-2.5">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
              Benchmark 5 Zonas FIBA (LUB)
            </h2>
            <p className="text-[11px] text-[var(--mute)]">
              Referencia de liga por frecuencia, acierto y puntos por tiro
            </p>
          </div>
          <div className="space-y-2">
            {data.zonasLigaBenchmark.map((z) => (
              <div
                key={z.zona}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--hair)] bg-[var(--bg-subtle)] px-3 py-2 text-xs tabular-nums"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[var(--ink)]">{z.zona}</div>
                  <div className="text-[10px] text-[var(--mute)]">
                    {z.intentos.toLocaleString('es-UY')} int. · {z.frecLigaPct.toFixed(1)}% frec.
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-extrabold text-[var(--accent)]">{z.fgLigaPct.toFixed(1)}%</div>
                  <div className="text-[10px] text-[var(--mute)]">{z.ppsLiga.toFixed(2)} PPS</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Próximos Partidos -> Acceso directo al Simulador Monte Carlo */}
      {data.upcomingGames.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
              Próximos Partidos · Simulador Monte Carlo
            </h2>
            <Link
              href="/simulador"
              className="text-xs font-bold text-[var(--accent)] hover:underline"
            >
              Ver todos y Backtest →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.upcomingGames.map((g) => (
              <Link
                key={g.id}
                href={`/simulador/${g.id}`}
                className="sheet-card pressable block p-4 border-t-2 border-t-[#0F766E]"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--mute)]">
                  <span>{g.fecha} · {g.resultadoOHora}</span>
                  <span className="rounded bg-[#CCFBF1] px-1.5 py-0.5 text-[10px] font-bold text-[#0F766E]">
                    Simular
                  </span>
                </div>
                <div className="mt-1.5 font-display text-xl font-extrabold text-[var(--ink)] leading-tight">
                  {g.local} <span className="text-sm text-[var(--mute)]">vs</span> {g.visitante}
                </div>
                <div className="mt-1 text-[11px] text-[var(--mute)]">{g.sede}</div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
