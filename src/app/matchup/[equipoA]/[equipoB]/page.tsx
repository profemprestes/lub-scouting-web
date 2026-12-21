import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getScoutingRepository } from '@/lib/data/repository';
import { QuickMatchupSelector } from '@/components/scouting/QuickMatchupSelector';
import { FourFactorsDuel } from '@/components/scouting/FourFactorsDuel';
import { TacticalKeysBox } from '@/components/scouting/TacticalKeysBox';
import { PrintA4Button } from '@/components/scouting/PrintA4Button';
import { ResponsivePairTabs } from '@/components/scouting/ResponsivePairTabs';
import type { ZoneMatchupRow } from '@/lib/analytics';

export const dynamic = 'force-dynamic';

function MatchupZoneTable({
  title,
  accent,
  rows,
}: {
  title: string;
  accent: 'primary' | 'rival';
  rows: ZoneMatchupRow[];
}) {
  const headColor =
    accent === 'rival' ? 'text-[var(--rival)]' : 'text-[var(--accent)]';
  return (
    <div className="sheet-card avoid-break overflow-hidden">
      <div className="border-b border-[var(--hair)] px-4 py-2.5">
        <h3 className={`text-xs font-bold uppercase tracking-wide ${headColor}`}>
          {title}
        </h3>
      </div>
      <table className="w-full border-collapse text-xs">
        <thead className="bg-[var(--bg-subtle)] text-[10px] font-bold uppercase text-[var(--mute)]">
          <tr className="border-b border-[var(--hair)]">
            <th className="px-3 py-2 text-left">Zona</th>
            <th className="px-2 py-2 text-right">Atq FG%</th>
            <th className="px-2 py-2 text-right">Def OPP</th>
            <th className="px-2 py-2 text-right">LUB</th>
            <th className="px-2 py-2 text-right">Ventaja</th>
            <th className="px-3 py-2 text-right">Lectura</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--hair)] tabular-nums">
          {rows.map((z) => (
            <tr key={z.zona} className="hover:bg-[var(--bg-subtle)]">
              <td className="px-3 py-2 font-semibold text-[var(--ink)]">{z.zona}</td>
              <td className="px-2 py-2 text-right">{z.attFgPct.toFixed(1)}%</td>
              <td className="px-2 py-2 text-right">{z.defOppFgPct.toFixed(1)}%</td>
              <td className="px-2 py-2 text-right text-[var(--mute)]">
                {z.fgLigaPct.toFixed(1)}%
              </td>
              <td
                className={`px-2 py-2 text-right font-bold ${
                  z.ventajaZona >= 3
                    ? 'text-[#0F766E]'
                    : z.ventajaZona <= -3
                      ? 'text-[#B91C1C]'
                      : 'text-[var(--ink-2)]'
                }`}
              >
                {z.ventajaZona > 0 ? '+' : ''}
                {z.ventajaZona.toFixed(1)}
              </td>
              <td className="px-3 py-2 text-right">
                {z.tag === 'Foco prioritario' && (
                  <span className="rounded bg-[#CCFBF1] px-1.5 py-0.5 text-[10px] font-bold text-[#0F766E]">
                    Foco
                  </span>
                )}
                {z.tag === 'Zona trampa' && (
                  <span className="rounded bg-[#FEE2E2] px-1.5 py-0.5 text-[10px] font-bold text-[#B91C1C]">
                    Trampa
                  </span>
                )}
                {z.tag === 'Neutro' && (
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                    Neutro
                  </span>
                )}
                {z.tag === 'Baja muestra' && (
                  <span className="rounded border border-dashed border-slate-300 px-1.5 py-0.5 text-[10px] text-slate-500">
                    &lt;20 FGA
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function MatchupPage({
  params,
}: {
  params: Promise<{ equipoA: string; equipoB: string }>;
}) {
  const { equipoA, equipoB } = await params;
  const repo = getScoutingRepository();
  const [matchup, overview] = await Promise.all([
    repo.getMatchupDossier(equipoA, equipoB),
    repo.getHomeOverview(),
  ]);

  if (!matchup) notFound();

  const teamOptions = overview.standings.map((t) => ({
    equipo: t.equipo,
    slug: t.slug,
  }));

  const { teamA, teamB } = matchup;

  return (
    <div className="space-y-4">
      {/* Header Matchup */}
      <section className="hero-surface avoid-break p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[var(--mute)]">
              Dossier pre-partido · Ritmo esperado {matchup.expectedPace.toFixed(1)} posesiones
            </div>
            <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl leading-none">
              <Link
                href={`/equipos/${teamA.slug}`}
                className="text-[var(--accent)] hover:underline"
              >
                {teamA.equipo}
              </Link>
              <span className="mx-2 text-base font-bold text-[var(--mute)]">vs.</span>
              <Link
                href={`/equipos/${teamB.slug}`}
                className="text-[var(--rival)] hover:underline"
              >
                {teamB.equipo}
              </Link>
            </h1>
            <p className="mt-1 text-xs text-[var(--ink-2)] tabular-nums">
              {teamA.equipo}: {teamA.standing.pg}-{teamA.standing.pp} (Net {teamA.season.netRtg > 0 ? '+' : ''}
              {teamA.season.netRtg.toFixed(1)}) · {teamB.equipo}: {teamB.standing.pg}-{teamB.standing.pp} (Net{' '}
              {teamB.season.netRtg > 0 ? '+' : ''}
              {teamB.season.netRtg.toFixed(1)})
            </p>
          </div>
          <PrintA4Button />
        </div>

        <div className="no-print mt-4 border-t border-[var(--hair)] pt-3">
          <QuickMatchupSelector
            teams={teamOptions}
            initialA={teamA.slug}
            initialB={teamB.slug}
          />
        </div>
      </section>

      {/* 3 Claves del Partido */}
      <TacticalKeysBox title="3 Claves del Partido" items={matchup.threeKeys} />

      {/* Duelo de Four Factors + Vías de anotación */}
      <div className="grid gap-4 lg:grid-cols-2">
        <FourFactorsDuel
          nameA={teamA.equipo}
          nameB={teamB.equipo}
          rows={[
            {
              label: 'eFG% (Tiro efectivo)',
              valueA: teamA.season.efgPct,
              valueB: teamB.season.efgPct,
            },
            {
              label: 'TOV% (menor es mejor)',
              valueA: teamA.season.tovPct,
              valueB: teamB.season.tovPct,
              lowerIsBetter: true,
            },
            {
              label: 'ORB% (Reb. ofensivo)',
              valueA: teamA.season.orbPct,
              valueB: teamB.season.orbPct,
            },
            {
              label: 'DRB% (Reb. defensivo)',
              valueA: teamA.season.drbPct,
              valueB: teamB.season.drbPct,
            },
            {
              label: 'FTr (Tasa de libres)',
              valueA: teamA.season.ftr,
              valueB: teamB.season.ftr,
            },
          ]}
        />

        <FourFactorsDuel
          nameA={teamA.equipo}
          nameB={teamB.equipo}
          rows={[
            {
              label: 'ORtg (Ataque)',
              valueA: teamA.season.ortg,
              valueB: teamB.season.ortg,
              unit: '',
            },
            {
              label: 'DRtg (Defensa, menor mejor)',
              valueA: teamA.season.drtg,
              valueB: teamB.season.drtg,
              unit: '',
              lowerIsBetter: true,
            },
            {
              label: 'PTS Pintura / PJ',
              valueA: teamA.season.ptsPintura / Math.max(1, teamA.season.pj),
              valueB: teamB.season.ptsPintura / Math.max(1, teamB.season.pj),
              unit: '',
            },
            {
              label: 'PTS 2da Oportunidad / PJ',
              valueA: teamA.season.pts2daOportunidad / Math.max(1, teamA.season.pj),
              valueB: teamB.season.pts2daOportunidad / Math.max(1, teamB.season.pj),
              unit: '',
            },
            {
              label: 'PTS Contraataque / PJ',
              valueA: teamA.season.ptsContraataque / Math.max(1, teamA.season.pj),
              valueB: teamB.season.ptsContraataque / Math.max(1, teamB.season.pj),
              unit: '',
            },
          ]}
        />
      </div>

      {/* Cruce bidireccional de 5 Zonas FIBA */}
      <ResponsivePairTabs
        leftLabel={`Atq. ${teamA.equipo}`}
        rightLabel={`Atq. ${teamB.equipo}`}
        leftAccent="primary"
        rightAccent="rival"
        leftContent={
          <MatchupZoneTable
            title={`Dónde lastima ${teamA.equipo} a ${teamB.equipo}`}
            accent="primary"
            rows={matchup.zonesAtoB}
          />
        }
        rightContent={
          <MatchupZoneTable
            title={`Dónde lastima ${teamB.equipo} a ${teamA.equipo}`}
            accent="rival"
            rows={matchup.zonesBtoA}
          />
        }
      />

      <div className="no-print flex flex-wrap justify-between gap-2 text-xs font-semibold">
        <Link
          href={`/equipos/${teamA.slug}`}
          className="text-[var(--accent)] hover:underline"
        >
          ← Ficha completa de {teamA.equipo}
        </Link>
        <Link
          href={`/equipos/${teamB.slug}`}
          className="text-[var(--rival)] hover:underline"
        >
          Ficha completa de {teamB.equipo} →
        </Link>
      </div>
    </div>
  );
}
