import type {
  AggregatedMetrics,
  AssistPair,
  DatasetBundle,
  DefensiveZoneProfile,
  LineupStat,
  OnOffImpact,
  PlayerAssistedSplit,
  PlayerGameStat,
  PlayerSummary,
  ShotQualitySummary,
  ShotRecord,
  TeamPbpTrend,
  TeamStandingRow,
  ZoneProfile,
} from '@/lib/types';
import {
  aggregateTeamStats,
  calc3PAr,
  calcEfgPct,
  calcFtr,
  calcTovPctOliver,
  calcTsPct,
  classifyArchetype,
  compareFecha,
  computeDefensiveZonesByTeam,
  computeMatchupZones,
  computePercentile,
  computeRank,
  computeShotQuality,
  findSimilarPlayers,
  playerSlug,
  round,
  runPbpStateMachine,
  SANCIONES_LUB_26_27,
  slugify,
} from '@/lib/analytics';
import type { ZoneMatchupRow } from '@/lib/analytics';

interface ComputedCache {
  key: string;
  standings: TeamStandingRow[];
  teamAggMap: Map<string, AggregatedMetrics>;
  defZonesMap: Map<string, DefensiveZoneProfile[]>;
  offZonesMap: Map<string, ZoneProfile[]>;
  trendsMap: Map<string, TeamPbpTrend>;
  onOffMap: Map<string, OnOffImpact>;
  players: PlayerSummary[];
  playerBySlug: Map<string, PlayerSummary>;
  teamBySlug: Map<string, string>;
  opponentMap: Map<string, DatasetBundle['equiposPorPartido'][number]>;
}

let computedCache: ComputedCache | null = null;

function getComputed(bundle: DatasetBundle): ComputedCache {
  const key = `${bundle.source}:${bundle.loadedAt}:${bundle.partidos.length}`;
  if (computedCache && computedCache.key === key) {
    return computedCache;
  }

  const opponentMap = new Map<string, DatasetBundle['equiposPorPartido'][number]>();
  for (const r of bundle.equiposPorPartido) {
    opponentMap.set(`${r.gameId}:${r.equipo}`, r);
  }

  const teamRowsMap = new Map<string, DatasetBundle['equiposPorPartido']>();
  for (const r of bundle.equiposPorPartido) {
    let arr = teamRowsMap.get(r.equipo);
    if (!arr) {
      arr = [];
      teamRowsMap.set(r.equipo, arr);
    }
    arr.push(r);
  }

  const teamAggMap = new Map<string, AggregatedMetrics>();
  const teamBySlug = new Map<string, string>();
  const standings: TeamStandingRow[] = [];

  for (const [equipo, rows] of teamRowsMap.entries()) {
    const sorted = [...rows].sort((a, b) => compareFecha(a.fecha, b.fecha) || a.gameId - b.gameId);
    const agg = aggregateTeamStats(sorted, opponentMap);
    teamAggMap.set(equipo, agg);
    const s = slugify(equipo);
    teamBySlug.set(s, equipo);

    const last5 = sorted.slice(-5);
    const l5Agg = aggregateTeamStats(last5, opponentMap);
    const l5Results = last5.map((r) => (r.gano ? ('V' as const) : ('D' as const)));
    const l5Wins = l5Results.filter((x) => x === 'V').length;
    const ptsDeportivos = agg.pg * 2 + agg.pp;
    const sancion = SANCIONES_LUB_26_27[equipo] ?? 0;

    standings.push({
      equipo,
      slug: s,
      pj: agg.pj,
      pg: agg.pg,
      pp: agg.pp,
      ptsDeportivos,
      sancion,
      ptsAjustados: ptsDeportivos + sancion,
      ptsFavor: agg.pj > 0 ? round(agg.pts / agg.pj, 1) : 0,
      ptsContra: agg.pj > 0 ? round(agg.ptsRival / agg.pj, 1) : 0,
      difPts: agg.pj > 0 ? round((agg.pts - agg.ptsRival) / agg.pj, 1) : 0,
      pace: agg.pace,
      ortg: agg.ortg,
      drtg: agg.drtg,
      netRtg: agg.netRtg,
      efgPct: agg.efgPct,
      tsPct: agg.tsPct,
      tovPct: agg.tovPct,
      orbPct: agg.orbPct,
      drbPct: agg.drbPct,
      ftr: agg.ftr,
      p3Ar: agg.p3Ar,
      p3Pct: agg.p3Pct,
      p3a: agg.p3a,
      l5Record: `${l5Wins}-${last5.length - l5Wins}`,
      l5Results,
      l5NetRtg: l5Agg.netRtg,
    });
  }

  standings.sort(
    (a, b) =>
      b.ptsDeportivos - a.ptsDeportivos ||
      b.pg - a.pg ||
      b.netRtg - a.netRtg
  );

  // Game -> teams map for defensive zones
  const gameTeamsMap = new Map<number, { local: string; visitante: string }>();
  for (const g of bundle.partidos) {
    gameTeamsMap.set(g.id, { local: g.local, visitante: g.visitante });
  }

  const defZonesMap = computeDefensiveZonesByTeam(
    bundle.shotChartZonas,
    gameTeamsMap,
    bundle.zonasLigaBenchmark
  );

  const offZonesMap = new Map<string, ZoneProfile[]>();
  for (const z of bundle.zonasPorEquipo) {
    let arr = offZonesMap.get(z.equipo);
    if (!arr) {
      arr = [];
      offZonesMap.set(z.equipo, arr);
    }
    arr.push(z);
  }

  const trendsMap = new Map<string, TeamPbpTrend>();
  for (const t of bundle.tendenciasPbpEquipo) {
    trendsMap.set(t.equipo, t);
  }

  // Run PBP On/Off calculation once and cache
  const pbpOut = runPbpStateMachine(
    bundle.pbp,
    bundle.boxscoreJugadores,
    bundle.partidos
  );
  const onOffMap = new Map<string, OnOffImpact>();
  for (const o of pbpOut.playerOnOff) {
    onOffMap.set(`${o.equipo}||${o.jugador}`, o);
  }

  // Assisted splits lookup
  const assistSplitMap = new Map<string, PlayerAssistedSplit>();
  for (const a of bundle.tirosAsistidosJugador) {
    assistSplitMap.set(`${a.equipo}||${a.jugador}`, a);
  }

  // Player zones lookup
  const playerZonesMap = new Map<string, ZoneProfile[]>();
  for (const z of bundle.zonasPorJugador) {
    if (!z.jugador) continue;
    const k = `${z.equipo}||${z.jugador}`;
    let arr = playerZonesMap.get(k);
    if (!arr) {
      arr = [];
      playerZonesMap.set(k, arr);
    }
    arr.push(z);
  }

  // Aggregate players
  const pRowsMap = new Map<string, PlayerGameStat[]>();
  for (const r of bundle.boxscoreJugadores) {
    const k = `${r.equipo}||${r.jugador}`;
    let arr = pRowsMap.get(k);
    if (!arr) {
      arr = [];
      pRowsMap.set(k, arr);
    }
    arr.push(r);
  }

  const players: PlayerSummary[] = [];
  const playerBySlug = new Map<string, PlayerSummary>();

  for (const [k, rows] of pRowsMap.entries()) {
    const [equipo, jugador] = k.split('||');
    const sorted = [...rows].sort((a, b) => compareFecha(a.fecha, b.fecha) || a.gameId - b.gameId);
    const active = sorted.filter((r) => r.min > 0);
    const sample = active.length > 0 ? active : sorted;
    const pj = sample.length;
    if (pj === 0) continue;

    let titularPj = 0;
    let minTot = 0;
    let ptsTot = 0;
    let rebTot = 0;
    let astTot = 0;
    let tovTot = 0;
    let robTot = 0;
    let tapTot = 0;
    let fpTot = 0;
    let roTot = 0;
    let rdTot = 0;
    let fgm = 0;
    let fga = 0;
    let p2m = 0;
    let p2a = 0;
    let p3m = 0;
    let p3a = 0;
    let ftm = 0;
    let fta = 0;
    let effTot = 0;
    let plusMinusTot = 0;
    let camiseta = '';
    let posicion = '';

    for (const r of sample) {
      if (r.titular) titularPj += 1;
      minTot += r.min;
      ptsTot += r.pts;
      rebTot += r.reb;
      astTot += r.ast;
      tovTot += r.tov;
      robTot += r.rob;
      tapTot += r.tap;
      fpTot += r.fp;
      roTot += r.ro;
      rdTot += r.rd;
      fgm += r.fgm;
      fga += r.fga;
      p2m += r.p2m;
      p2a += r.p2a;
      p3m += r.p3m;
      p3a += r.p3a;
      ftm += r.ftm;
      fta += r.fta;
      effTot += r.eff;
      plusMinusTot += r.plusMinus;
      if (r.camiseta) camiseta = r.camiseta;
      if (r.posicion) posicion = r.posicion;
    }

    const last5 = sample.slice(-5);
    const l5Pj = last5.length;
    const l5MinTot = last5.reduce((a, b) => a + b.min, 0);
    const l5PtsTot = last5.reduce((a, b) => a + b.pts, 0);
    const l5RebTot = last5.reduce((a, b) => a + b.reb, 0);
    const l5AstTot = last5.reduce((a, b) => a + b.ast, 0);
    const l5Fga = last5.reduce((a, b) => a + b.fga, 0);
    const l5Fta = last5.reduce((a, b) => a + b.fta, 0);

    const minPj = minTot / pj;
    const l5MinPj = l5Pj > 0 ? l5MinTot / l5Pj : 0;
    let rotationAlert: PlayerSummary['rotationAlert'] = null;
    if (pj <= 5 && l5MinPj >= 15) rotationAlert = 'new';
    else if (l5Pj >= 3 && l5MinPj - minPj >= 5.0) rotationAlert = 'up';
    else if (l5Pj >= 3 && minPj - l5MinPj >= 5.0) rotationAlert = 'down';

    const per40 = (val: number) => (minTot > 0 ? round((val / minTot) * 40, 1) : 0);
    const pts40 = per40(ptsTot);
    const reb40 = per40(rebTot);
    const ast40 = per40(astTot);
    const ro40 = per40(roTot);
    const rob40 = per40(robTot);
    const tap40 = per40(tapTot);
    const fp40 = per40(fpTot);
    const tov40 = per40(tovTot);
    const uso40 = per40(fga + 0.44 * fta + tovTot);

    const p3Ar = calc3PAr(p3a, fga);
    const ftr = calcFtr(fta, fga);
    const efgPct = calcEfgPct(fgm, p3m, fga);
    const tsPct = calcTsPct(ptsTot, fga, fta);
    const tovPct = calcTovPctOliver(tovTot, fga, fta);

    const aSplit = assistSplitMap.get(k);
    const totConv = (aSplit?.p2Conv ?? 0) + (aSplit?.p3Conv ?? 0);
    const totAsist = (aSplit?.p2Asist ?? 0) + (aSplit?.p3Asist ?? 0);
    const pctAsistTotal = totConv > 0 ? round((totAsist / totConv) * 100, 1) : 0;
    const pct2pAsist = aSplit?.p2AsistPct ?? 0;
    const pct3pAsist = aSplit?.p3AsistPct ?? 0;

    const pZones = playerZonesMap.get(k) ?? [];
    const shotQuality =
      pZones.length > 0
        ? computeShotQuality(pZones, bundle.zonasLigaBenchmark)
        : null;

    const paintFga = pZones
      .filter(
        (z) =>
          z.zona === 'Aro / Zona Restringida' || z.zona === 'Pintura No Restringida'
      )
      .reduce((acc, z) => acc + z.intentos, 0);
    const totZoneFga = pZones.reduce((acc, z) => acc + z.intentos, 0);
    const pctPintura = totZoneFga > 0 ? (paintFga / totZoneFga) * 100 : 0;

    const onOff = onOffMap.get(k) ?? null;

    const archetype = classifyArchetype({
      pj,
      minTot,
      ast40,
      uso40,
      reb40,
      ro40,
      rob40,
      threePAr: p3Ar,
      pctPintura,
      pctAsistTotal,
      pct3pAsist,
      posicion,
      deltaDrtg: onOff && !onOff.lowSample ? onOff.deltaDrtg : null,
    });

    const slug = playerSlug(equipo, jugador);
    const summary: PlayerSummary = {
      slug,
      equipo,
      teamSlug: slugify(equipo),
      jugador,
      camiseta,
      posicion,
      pj,
      titularPj,
      minTot: round(minTot, 1),
      minPj: round(minPj, 1),
      ptsTot,
      ptsPj: round(ptsTot / pj, 1),
      rebTot,
      rebPj: round(rebTot / pj, 1),
      astTot,
      astPj: round(astTot / pj, 1),
      tovTot,
      robTot,
      tapTot,
      fpTot,
      roTot,
      rdTot,
      fgm,
      fga,
      p2m,
      p2a,
      p3m,
      p3a,
      ftm,
      fta,
      effTot,
      effPj: round(effTot / pj, 1),
      plusMinusTot,
      tcPct: fga > 0 ? round((fgm / fga) * 100, 1) : 0,
      p2Pct: p2a > 0 ? round((p2m / p2a) * 100, 1) : 0,
      p3Pct: p3a > 0 ? round((p3m / p3a) * 100, 1) : 0,
      tlPct: fta > 0 ? round((ftm / fta) * 100, 1) : 0,
      efgPct,
      tsPct,
      p3Ar,
      ftr,
      tovPct,
      pts40,
      reb40,
      ast40,
      ro40,
      rob40,
      tap40,
      fp40,
      tov40,
      uso40,
      l5Pj,
      l5MinPj: round(l5MinPj, 1),
      l5PtsPj: l5Pj > 0 ? round(l5PtsTot / l5Pj, 1) : 0,
      l5RebPj: l5Pj > 0 ? round(l5RebTot / l5Pj, 1) : 0,
      l5AstPj: l5Pj > 0 ? round(l5AstTot / l5Pj, 1) : 0,
      l5TsPct: calcTsPct(l5PtsTot, l5Fga, l5Fta),
      rotationAlert,
      pctAsistTotal,
      pct2pAsist,
      pct3pAsist,
      shotQuality,
      onOff,
      archetype,
      validSample: pj >= 5 && minTot >= 75,
      low3pa: p3a < 50,
    };
    players.push(summary);
    playerBySlug.set(slug, summary);
  }

  computedCache = {
    key,
    standings,
    teamAggMap,
    defZonesMap,
    offZonesMap,
    trendsMap,
    onOffMap,
    players,
    playerBySlug,
    teamBySlug,
    opponentMap,
  };
  return computedCache;
}

export function buildHomeOverview(bundle: DatasetBundle) {
  const c = getComputed(bundle);
  const validPlayers = c.players.filter((p) => p.validSample);

  const topEfficiency = [...validPlayers]
    .sort((a, b) => b.effPj - a.effPj)
    .slice(0, 6);

  const topShotMaking = [...validPlayers]
    .filter((p) => (p.shotQuality?.attempts ?? 0) >= 40)
    .sort(
      (a, b) =>
        (b.shotQuality?.shotMakingFg ?? -99) -
        (a.shotQuality?.shotMakingFg ?? -99)
    )
    .slice(0, 6);

  const topOnOff = [...validPlayers]
    .filter((p) => p.onOff && !p.onOff.lowSample)
    .sort(
      (a, b) =>
        (b.onOff?.deltaNetRtg ?? -99) - (a.onOff?.deltaNetRtg ?? -99)
    )
    .slice(0, 6);

  const searchItems = [
    ...c.standings.map((t) => ({
      type: 'team' as const,
      label: t.equipo,
      sub: `${t.pg}-${t.pp} · NetRtg ${t.netRtg > 0 ? '+' : ''}${t.netRtg}`,
      href: `/equipos/${t.slug}`,
    })),
    ...c.players.map((p) => ({
      type: 'player' as const,
      label: p.jugador,
      sub: `${p.equipo} · #${p.camiseta || '-'} · ${p.archetype.label}`,
      href: `/jugadores/${p.slug}`,
    })),
  ];

  return {
    totalGames: bundle.partidos.length,
    totalShots: bundle.shotChartZonas.length,
    totalPbp: bundle.pbp.length,
    source: bundle.source,
    loadedAt: bundle.loadedAt,
    standings: c.standings,
    topEfficiency,
    topShotMaking,
    topOnOff,
    searchItems,
    zonasLigaBenchmark: bundle.zonasLigaBenchmark,
    upcomingGames: (bundle.scheduleGames ?? [])
      .filter((g) => g.estado !== 'Finalizado')
      .slice(0, 3),
  };
}

export interface TeamDossier {
  equipo: string;
  slug: string;
  standing: TeamStandingRow;
  season: AggregatedMetrics;
  last5: AggregatedMetrics;
  wins: AggregatedMetrics;
  losses: AggregatedMetrics;
  home: AggregatedMetrics;
  away: AggregatedMetrics;
  vsTop: AggregatedMetrics;
  vsBottom: AggregatedMetrics;
  trend: TeamPbpTrend | null;
  offZones: ZoneProfile[];
  defZones: DefensiveZoneProfile[];
  shotQuality: ShotQualitySummary;
  lineups: LineupStat[];
  roster: PlayerSummary[];
  assistPairs: AssistPair[];
  percentiles: {
    ortg: { pct: number; rank: number };
    drtg: { pct: number; rank: number };
    netRtg: { pct: number; rank: number };
    efgPct: { pct: number; rank: number };
    tovPct: { pct: number; rank: number };
    orbPct: { pct: number; rank: number };
    drbPct: { pct: number; rank: number };
    ftr: { pct: number; rank: number };
    atoPpp: { pct: number; rank: number };
  };
  totalTeams: number;
  l5NetSeries: number[];
  l5OrtgSeries: number[];
  l5DrtgSeries: number[];
  tacticalKeys: string[];
  strengths: string[];
  vulnerabilities: string[];
  trendAlert: string | null;
  biggestVdGap: { label: string; gap: number } | null;
  recentGames: Array<{
    gameId: number;
    fecha: string;
    rival: string;
    condicion: 'Local' | 'Visitante';
    gano: boolean;
    pts: number;
    ptsRival: number;
    netRtg: number;
    efgPct: number;
  }>;
}

export function getPlayersDirectory(bundle: DatasetBundle) {
  const c = getComputed(bundle);
  return {
    teams: c.standings.map((s) => ({ equipo: s.equipo, slug: s.slug })),
    players: [...c.players].sort((a, b) => b.effPj - a.effPj),
  };
}

export function buildTeamDossier(
  bundle: DatasetBundle,
  slugOrName: string
): TeamDossier | null {
  const c = getComputed(bundle);
  const equipo =
    c.teamBySlug.get(slugify(slugOrName)) ??
    c.standings.find((s) => s.equipo.toUpperCase() === slugOrName.toUpperCase())
      ?.equipo;
  if (!equipo) return null;

  const standing = c.standings.find((s) => s.equipo === equipo)!;
  const rows = bundle.equiposPorPartido
    .filter((r) => r.equipo === equipo)
    .sort((a, b) => compareFecha(a.fecha, b.fecha) || a.gameId - b.gameId);

  const season = c.teamAggMap.get(equipo)!;
  const last5Rows = rows.slice(-5);
  const last5 = aggregateTeamStats(last5Rows, c.opponentMap);
  const wins = aggregateTeamStats(
    rows.filter((r) => r.gano),
    c.opponentMap
  );
  const losses = aggregateTeamStats(
    rows.filter((r) => !r.gano),
    c.opponentMap
  );
  const home = aggregateTeamStats(
    rows.filter((r) => r.condicion === 'Local'),
    c.opponentMap
  );
  const away = aggregateTeamStats(
    rows.filter((r) => r.condicion === 'Visitante'),
    c.opponentMap
  );

  const half = Math.ceil(c.standings.length / 2);
  const topSet = new Set(c.standings.slice(0, half).map((s) => s.equipo));
  const vsTop = aggregateTeamStats(
    rows.filter((r) => topSet.has(r.rival)),
    c.opponentMap
  );
  const vsBottom = aggregateTeamStats(
    rows.filter((r) => !topSet.has(r.rival)),
    c.opponentMap
  );

  const trend = c.trendsMap.get(equipo) ?? null;
  const offZones = c.offZonesMap.get(equipo) ?? [];
  const defZones = c.defZonesMap.get(equipo) ?? [];
  const shotQuality = computeShotQuality(offZones, bundle.zonasLigaBenchmark);

  const lineups = bundle.quintetos
    .filter((q) => q.equipo === equipo)
    .sort((a, b) => b.min - a.min)
    .slice(0, 8);

  const roster = c.players
    .filter((p) => p.equipo === equipo)
    .sort((a, b) => b.minTot - a.minTot);

  const assistPairs = bundle.conexionesAsistencias
    .filter((a) => a.equipo === equipo)
    .sort((a, b) => b.asistencias - a.asistencias)
    .slice(0, 8);

  const allStandings = c.standings;
  const totalTeams = allStandings.length;
  const allAto = allStandings.map((s) => c.trendsMap.get(s.equipo)?.atoPpp ?? 0);

  const percentiles = {
    ortg: {
      pct: computePercentile(season.ortg, allStandings.map((s) => s.ortg), false),
      rank: computeRank(season.ortg, allStandings.map((s) => s.ortg), false),
    },
    drtg: {
      pct: computePercentile(season.drtg, allStandings.map((s) => s.drtg), true),
      rank: computeRank(season.drtg, allStandings.map((s) => s.drtg), true),
    },
    netRtg: {
      pct: computePercentile(season.netRtg, allStandings.map((s) => s.netRtg), false),
      rank: computeRank(season.netRtg, allStandings.map((s) => s.netRtg), false),
    },
    efgPct: {
      pct: computePercentile(season.efgPct, allStandings.map((s) => s.efgPct), false),
      rank: computeRank(season.efgPct, allStandings.map((s) => s.efgPct), false),
    },
    tovPct: {
      pct: computePercentile(season.tovPct, allStandings.map((s) => s.tovPct), true),
      rank: computeRank(season.tovPct, allStandings.map((s) => s.tovPct), true),
    },
    orbPct: {
      pct: computePercentile(season.orbPct, allStandings.map((s) => s.orbPct), false),
      rank: computeRank(season.orbPct, allStandings.map((s) => s.orbPct), false),
    },
    drbPct: {
      pct: computePercentile(season.drbPct, allStandings.map((s) => s.drbPct), false),
      rank: computeRank(season.drbPct, allStandings.map((s) => s.drbPct), false),
    },
    ftr: {
      pct: computePercentile(season.ftr, allStandings.map((s) => s.ftr), false),
      rank: computeRank(season.ftr, allStandings.map((s) => s.ftr), false),
    },
    atoPpp: {
      pct: computePercentile(trend?.atoPpp ?? 0, allAto, false),
      rank: computeRank(trend?.atoPpp ?? 0, allAto, false),
    },
  };

  // Tactical keys (30 seconds)
  const validOff = offZones.filter((z) => z.intentos >= 20);
  const hotZone = [...validOff].sort((a, b) => b.difFgVsLub - a.difFgVsLub)[0];
  const coldZone = [...validOff].sort((a, b) => a.difFgVsLub - b.difFgVsLub)[0];
  const tacticalKeys: string[] = [];

  if (hotZone) {
    tacticalKeys.push(
      `Zona ofensiva fuerte: ${hotZone.zona} (${hotZone.fgPct.toFixed(1)}% · ${hotZone.difFgVsLub > 0 ? '+' : ''}${hotZone.difFgVsLub.toFixed(1)} pp vs LUB, ${hotZone.frecPct.toFixed(0)}% frec.).`
    );
  }
  if (coldZone) {
    tacticalKeys.push(
      `Zona a conceder / cuidar: ${coldZone.zona} (${coldZone.fgPct.toFixed(1)}% · ${coldZone.difFgVsLub > 0 ? '+' : ''}${coldZone.difFgVsLub.toFixed(1)} pp vs LUB).`
    );
  }
  if (assistPairs[0]) {
    tacticalKeys.push(
      `Conexión principal: ${assistPairs[0].asistente} → ${assistPairs[0].anotador} (${assistPairs[0].asistencias} asist.: ${assistPairs[0].pt2} de 2PT / ${assistPairs[0].pt3} de 3PT).`
    );
  }
  if (trend && trend.atoPosesiones >= 10) {
    tacticalKeys.push(
      `Tras tiempo muerto (ATO): ${trend.atoPpp.toFixed(2)} PPP (${trend.atoPosesiones} pos.) · ${trend.tovVivaPct.toFixed(1)}% de sus pérdidas son pelota viva.`
    );
  }

  const strengths: string[] = [];
  const vulnerabilities: string[] = [];
  if (percentiles.ortg.pct >= 65)
    strengths.push(`Ataque top: ORtg ${season.ortg.toFixed(1)} (#${percentiles.ortg.rank} LUB).`);
  if (percentiles.drtg.pct >= 65)
    strengths.push(`Defensa sólida: DRtg ${season.drtg.toFixed(1)} (#${percentiles.drtg.rank} LUB).`);
  if (percentiles.orbPct.pct >= 65)
    strengths.push(`Dominio en rebote ofensivo: ORB% ${season.orbPct.toFixed(1)}%.`);
  if (percentiles.efgPct.pct >= 65)
    strengths.push(`Eficiencia de tiro: eFG% ${season.efgPct.toFixed(1)}%.`);
  if (percentiles.tovPct.pct >= 65)
    strengths.push(`Buen cuidado del balón: TOV% ${season.tovPct.toFixed(1)}%.`);

  if (percentiles.ortg.pct <= 35)
    vulnerabilities.push(`Producción ofensiva baja: ORtg ${season.ortg.toFixed(1)} (#${percentiles.ortg.rank}).`);
  if (percentiles.drtg.pct <= 35)
    vulnerabilities.push(`Defensa permeable: DRtg ${season.drtg.toFixed(1)} (#${percentiles.drtg.rank}).`);
  if (percentiles.tovPct.pct <= 35)
    vulnerabilities.push(`Pérdidas elevadas: TOV% ${season.tovPct.toFixed(1)}% (${trend?.tovVivaPct.toFixed(1) ?? 0}% pelota viva).`);
  if (percentiles.drbPct.pct <= 35)
    vulnerabilities.push(`Cierre de tablero defensivo: DRB% ${season.drbPct.toFixed(1)}%.`);
  if (percentiles.ftr.pct <= 35)
    vulnerabilities.push(`Baja generación de libres: FTr ${season.ftr.toFixed(1)}%.`);

  if (strengths.length === 0) {
    strengths.push(`Perfil equilibrado con Shot Making de ${shotQuality.shotMakingFg > 0 ? '+' : ''}${shotQuality.shotMakingFg.toFixed(1)} pp.`);
  }
  if (vulnerabilities.length === 0) {
    vulnerabilities.push(`Sin focos críticos en percentiles bajos; vigilar ${coldZone?.zona ?? 'rebote defensivo'}.`);
  }

  const deltaNetL5 = last5.netRtg - season.netRtg;
  const deltaPaceL5 = last5.pace - season.pace;
  let trendAlert: string | null = null;
  if (last5.pj >= 3 && Math.abs(deltaNetL5) >= 4.0) {
    trendAlert = `Tendencia L5: NetRtg ${deltaNetL5 > 0 ? '+' : ''}${deltaNetL5.toFixed(1)} vs temporada`;
  } else if (last5.pj >= 3 && Math.abs(deltaPaceL5) >= 3.0) {
    trendAlert = `Cambio de ritmo L5: Pace ${deltaPaceL5 > 0 ? '+' : ''}${deltaPaceL5.toFixed(1)}`;
  }

  // Biggest V vs D gap among Four Factors
  let biggestVdGap: TeamDossier['biggestVdGap'] = null;
  if (wins.pj >= 1 && losses.pj >= 1) {
    const gaps = [
      { label: 'eFG%', gap: round(wins.efgPct - losses.efgPct, 1) },
      { label: 'TOV%', gap: round(losses.tovPct - wins.tovPct, 1) },
      { label: 'ORB%', gap: round(wins.orbPct - losses.orbPct, 1) },
      { label: 'FTr', gap: round(wins.ftr - losses.ftr, 1) },
    ];
    biggestVdGap = gaps.sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))[0];
  }

  return {
    equipo,
    slug: standing.slug,
    standing,
    season,
    last5,
    wins,
    losses,
    home,
    away,
    vsTop,
    vsBottom,
    trend,
    offZones,
    defZones,
    shotQuality,
    lineups,
    roster,
    assistPairs,
    percentiles,
    totalTeams,
    l5NetSeries: last5Rows.map((r) => r.netRtg),
    l5OrtgSeries: last5Rows.map((r) => r.ortg),
    l5DrtgSeries: last5Rows.map((r) => r.drtg),
    tacticalKeys,
    strengths,
    vulnerabilities,
    trendAlert,
    biggestVdGap,
    recentGames: [...rows]
      .slice(-6)
      .reverse()
      .map((r) => ({
        gameId: r.gameId,
        fecha: r.fecha,
        rival: r.rival,
        condicion: r.condicion,
        gano: r.gano,
        pts: r.pts,
        ptsRival: r.ptsRival,
        netRtg: r.netRtg,
        efgPct: r.efgPct,
      })),
  };
}

export interface MatchupDossier {
  teamA: TeamDossier;
  teamB: TeamDossier;
  expectedPace: number;
  zonesAtoB: ZoneMatchupRow[];
  zonesBtoA: ZoneMatchupRow[];
  threeKeys: string[];
}

export function buildMatchupDossier(
  bundle: DatasetBundle,
  slugA: string,
  slugB: string
): MatchupDossier | null {
  const teamA = buildTeamDossier(bundle, slugA);
  const teamB = buildTeamDossier(bundle, slugB);
  if (!teamA || !teamB) return null;

  const expectedPace = round(0.5 * (teamA.season.pace + teamB.season.pace), 1);
  const zonesAtoB = computeMatchupZones(teamA.offZones, teamB.defZones);
  const zonesBtoA = computeMatchupZones(teamB.offZones, teamA.defZones);

  const bestA = [...zonesAtoB]
    .filter((z) => z.tag !== 'Baja muestra')
    .sort((a, b) => b.ventajaZona - a.ventajaZona)[0];
  const bestB = [...zonesBtoA]
    .filter((z) => z.tag !== 'Baja muestra')
    .sort((a, b) => b.ventajaZona - a.ventajaZona)[0];

  const threeKeys: string[] = [];
  if (bestA) {
    threeKeys.push(
      `Dónde lastima ${teamA.equipo}: ${bestA.zona} (ventaja ${bestA.ventajaZona > 0 ? '+' : ''}${bestA.ventajaZona.toFixed(1)} pp; ataca ${bestA.attFgPct.toFixed(1)}% vs defensa rival ${bestA.defOppFgPct.toFixed(1)}%).`
    );
  }
  if (bestB) {
    threeKeys.push(
      `Dónde lastima ${teamB.equipo}: ${bestB.zona} (ventaja ${bestB.ventajaZona > 0 ? '+' : ''}${bestB.ventajaZona.toFixed(1)} pp; ataca ${bestB.attFgPct.toFixed(1)}% vs defensa rival ${bestB.defOppFgPct.toFixed(1)}%).`
    );
  }
  const paceDiff = Math.abs(teamA.season.pace - teamB.season.pace);
  threeKeys.push(
    `Ritmo esperado: ${expectedPace.toFixed(1)} posesiones (${teamA.equipo} ${teamA.season.pace.toFixed(1)} vs ${teamB.equipo} ${teamB.season.pace.toFixed(1)}${paceDiff >= 3 ? ' — choque marcado de ritmo' : ''}).`
  );

  return {
    teamA,
    teamB,
    expectedPace,
    zonesAtoB,
    zonesBtoA,
    threeKeys,
  };
}

export interface PlayerDossier {
  player: PlayerSummary;
  teamSlug: string;
  zones: ZoneProfile[];
  shots: ShotRecord[];
  games: Array<{ id: number; fecha: string; rival: string; condicion: string }>;
  gameLog: PlayerGameStat[];
  tacticalKeys: string[];
  totalValidPlayers: number;
  whoAssists: AssistPair[];
  assistsTo: AssistPair[];
  similarPlayers: Array<{ player: PlayerSummary; similarity: number }>;
  percentiles: {
    efgPct: number;
    tsPct: number;
    p3Ar: number;
    ftr: number;
    tovPct: number;
    ast40: number;
    reb40: number;
    pts40: number;
  };
  seasonHighs: {
    pts: number;
    reb: number;
    ast: number;
    eff: number;
  };
  swot: {
    strengths: string[];
    opportunities: string[];
    weaknesses: string[];
    threats: string[];
  };
}

export function buildPlayerDossier(
  bundle: DatasetBundle,
  slug: string
): PlayerDossier | null {
  const c = getComputed(bundle);
  const player = c.playerBySlug.get(slug);
  if (!player) return null;

  const validPool = c.players.filter((p) => p.validSample);
  const zones = bundle.zonasPorJugador.filter(
    (z) => z.equipo === player.equipo && z.jugador === player.jugador
  );

  const shots = bundle.shotChartZonas.filter(
    (s) =>
      s.equipo === player.equipo &&
      s.jugadorCompleto.toLowerCase() === player.jugador.toLowerCase()
  );

  const gameRows = bundle.boxscoreJugadores
    .filter((r) => r.equipo === player.equipo && r.jugador === player.jugador)
    .sort((a, b) => compareFecha(b.fecha, a.fecha) || b.gameId - a.gameId);

  const games = gameRows.map((g) => ({
    id: g.gameId,
    fecha: g.fecha,
    rival: g.rival,
    condicion: g.condicion,
  }));

  const whoAssists = bundle.conexionesAsistencias
    .filter((a) => a.equipo === player.equipo && a.anotador === player.jugador)
    .sort((a, b) => b.asistencias - a.asistencias)
    .slice(0, 5);

  const assistsTo = bundle.conexionesAsistencias
    .filter((a) => a.equipo === player.equipo && a.asistente === player.jugador)
    .sort((a, b) => b.asistencias - a.asistencias)
    .slice(0, 5);

  const similarPlayers = findSimilarPlayers(player, c.players, 4);

  const percentiles = {
    efgPct: computePercentile(player.efgPct, validPool.map((p) => p.efgPct), false),
    tsPct: computePercentile(player.tsPct, validPool.map((p) => p.tsPct), false),
    p3Ar: computePercentile(player.p3Ar, validPool.map((p) => p.p3Ar), false),
    ftr: computePercentile(player.ftr, validPool.map((p) => p.ftr), false),
    tovPct: computePercentile(player.tovPct, validPool.map((p) => p.tovPct), true),
    ast40: computePercentile(player.ast40, validPool.map((p) => p.ast40), false),
    reb40: computePercentile(player.reb40, validPool.map((p) => p.reb40), false),
    pts40: computePercentile(player.pts40, validPool.map((p) => p.pts40), false),
  };

  const seasonHighs = {
    pts: gameRows.reduce((m, g) => Math.max(m, g.pts), 0),
    reb: gameRows.reduce((m, g) => Math.max(m, g.reb), 0),
    ast: gameRows.reduce((m, g) => Math.max(m, g.ast), 0),
    eff: gameRows.reduce((m, g) => Math.max(m, g.eff), 0),
  };

  const validZones = zones.filter((z) => z.intentos >= 15);
  const hotZone = [...validZones].sort((a, b) => b.difFgVsLub - a.difFgVsLub)[0];
  const coldZone = [...validZones].sort((a, b) => a.difFgVsLub - b.difFgVsLub)[0];

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const opportunities: string[] = [];
  const threats: string[] = [];

  if (percentiles.tsPct >= 70)
    strengths.push(`Eficiencia real elevada: TS% ${player.tsPct.toFixed(1)}% (P${percentiles.tsPct}).`);
  if (hotZone)
    strengths.push(`Zona fuerte: ${hotZone.zona} (${hotZone.fgPct.toFixed(1)}%, ${hotZone.difFgVsLub > 0 ? '+' : ''}${hotZone.difFgVsLub.toFixed(1)} pp).`);
  if (player.onOff && !player.onOff.lowSample && player.onOff.deltaNetRtg >= 3)
    strengths.push(`Impacto On/Off positivo: ΔNet ${player.onOff.deltaNetRtg > 0 ? '+' : ''}${player.onOff.deltaNetRtg.toFixed(1)}.`);
  if (strengths.length === 0)
    strengths.push(`Producción de ${player.pts40.toFixed(1)} PTS/40 y ${player.effPj.toFixed(1)} EFF/PJ.`);

  if (percentiles.tovPct <= 30)
    weaknesses.push(`Riesgo de pérdidas: TOV% ${player.tovPct.toFixed(1)}% (P${percentiles.tovPct}).`);
  if (coldZone)
    weaknesses.push(`Zona fría: ${coldZone.zona} (${coldZone.fgPct.toFixed(1)}%, ${coldZone.difFgVsLub.toFixed(1)} pp).`);
  if (weaknesses.length === 0)
    weaknesses.push(`Mantener consistencia de selección (${player.shotQuality?.quadrant ?? 'en evaluación'}).`);

  if (player.shotQuality && player.shotQuality.shotMakingFg < -2 && player.shotQuality.xPps >= 0.98)
    opportunities.push('Buena selección de tiro por debajo de lo esperado: candidato a regresión positiva.');
  if (whoAssists[0])
    opportunities.push(`Potenciar conexión con ${whoAssists[0].asistente} (${whoAssists[0].asistencias} asist.).`);
  if (opportunities.length === 0)
    opportunities.push(`Aumentar volumen en ${hotZone?.zona ?? 'zonas de alto valor (aro/esquinas)'}.`);

  if (player.low3pa)
    threats.push(`Muestra reducida en triples (${player.p3a} 3PA): cautela ante regresiones.`);
  if (player.onOff && player.onOff.starterCollinearityPct > 75)
    threats.push(`Alta colinealidad (${player.onOff.starterCollinearityPct.toFixed(0)}% junto a titulares).`);
  if (threats.length === 0)
    threats.push('Vigilancia sobre defensa en ayudas y carga de faltas.');

  const tacticalKeys: string[] = [];
  tacticalKeys.push(
    `Rol táctico: ${player.archetype.label} — ${player.archetype.description}`
  );
  if (player.shotQuality && player.shotQuality.attempts >= 15) {
    tacticalKeys.push(
      `Perfil de tiro (${player.shotQuality.quadrant}): ${player.shotQuality.fgPct.toFixed(1)}% real vs ${player.shotQuality.xFgPct.toFixed(1)}% esperado (${player.shotQuality.shotMakingFg > 0 ? '+' : ''}${player.shotQuality.shotMakingFg.toFixed(1)} pp · ${player.shotQuality.pointsOverExpected > 0 ? '+' : ''}${player.shotQuality.pointsOverExpected.toFixed(1)} pts sobre lo esperado).`
    );
  }
  if (hotZone) {
    tacticalKeys.push(
      `Zona caliente: ${hotZone.zona} (${hotZone.fgPct.toFixed(1)}% en ${hotZone.intentos} int., ${hotZone.difFgVsLub > 0 ? '+' : ''}${hotZone.difFgVsLub.toFixed(1)} pp vs LUB).`
    );
  }
  if (coldZone && coldZone.zona !== hotZone?.zona) {
    tacticalKeys.push(
      `Zona fría: ${coldZone.zona} (${coldZone.fgPct.toFixed(1)}% en ${coldZone.intentos} int., ${coldZone.difFgVsLub > 0 ? '+' : ''}${coldZone.difFgVsLub.toFixed(1)} pp vs LUB).`
    );
  }
  if (whoAssists[0]) {
    tacticalKeys.push(
      `Socio principal: recibe ${whoAssists[0].asistencias} asistencias de ${whoAssists[0].asistente} (${whoAssists[0].pt2} de 2PT / ${whoAssists[0].pt3} de 3PT).`
    );
  } else if (assistsTo[0]) {
    tacticalKeys.push(
      `Conexión ofensiva: genera ${assistsTo[0].asistencias} asistencias hacia ${assistsTo[0].anotador}.`
    );
  }

  return {
    player,
    teamSlug: player.teamSlug,
    zones,
    shots,
    games,
    gameLog: gameRows,
    tacticalKeys,
    totalValidPlayers: validPool.length,
    whoAssists,
    assistsTo,
    similarPlayers,
    percentiles,
    seasonHighs,
    swot: { strengths, opportunities, weaknesses, threats },
  };
}
