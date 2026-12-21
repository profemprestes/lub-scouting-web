import type { DatasetBundle, TeamGameStat } from '@/lib/types';
import { aggregateTeamStats } from './formulas';
import { createSeededRng } from './simulator';
import { compareFecha, round, SANCIONES_LUB_26_27, slugify } from './utils';

function randNormal(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

function stdDev(arr: number[], fallback: number): number {
  if (arr.length < 2) return fallback;
  const m = arr.reduce((a, b) => a + b, 0) / arr.length;
  const v = arr.reduce((acc, x) => acc + (x - m) ** 2, 0) / (arr.length - 1);
  return Math.sqrt(v) || fallback;
}

export interface ChampionshipParams {
  form?: 'sea' | 'l5';
  homeAdv?: number;
  iterations?: number;
  seed?: number;
}

export interface TeamStandingSim {
  pos: number;
  equipo: string;
  slug: string;
  pj: number;
  pg: number;
  pp: number;
  sancion: number;
  ptsCarry: number;
  ptsFase: number;
  ptsTotal: number;
  ptsFavor: number;
  ptsContra: number;
  dif: number;
  zone: 'liguilla' | 'reclasificatorio' | 'playoffs' | 'permanencia' | 'descenso';
}

export interface SimulatedGameScore {
  local: string;
  visitante: string;
  ptsLocal: number;
  ptsVisitante: number;
  ot: boolean;
  isNeutral: boolean;
}

export interface PlayoffSeries {
  id: string;
  round: 'cuartos' | 'semis' | 'final';
  bestOf: 5 | 7;
  teamA: string;
  seedA: number;
  teamB: string;
  seedB: number;
  winsA: number;
  winsB: number;
  winner: string;
  winnerSeed: number;
  isNeutral: boolean;
  venueNote?: string;
  games: SimulatedGameScore[];
}

export interface TeamChampionshipProb {
  equipo: string;
  slug: string;
  top6Pct: number;
  playoffsPct: number;
  semisPct: number;
  finalPct: number;
  championPct: number;
  relegationPct: number;
  avgClasifPts: number;
  avgFinalPts: number;
  ortg: number;
  drtg: number;
  netRtg: number;
}

export interface ChampionshipResult {
  params: {
    form: 'sea' | 'l5';
    homeAdv: number;
    iterations: number;
    seed: number;
  };
  progress: {
    totalClasifGames: number;
    playedClasifGames: number;
    remainingClasifGames: number;
    liguillaGames: number;
    reclasifGames: number;
  };
  probabilities: TeamChampionshipProb[];
  sampleRun: {
    clasificatorio: TeamStandingSim[];
    liguilla: TeamStandingSim[];
    reclasificatorio: TeamStandingSim[];
    playoffs: {
      cuartos: PlayoffSeries[];
      semis: PlayoffSeries[];
      final: PlayoffSeries;
      champion: string;
      runnerUp: string;
      relegated: string[];
    };
  };
}

interface TeamModel {
  equipo: string;
  slug: string;
  ortg: number;
  drtg: number;
  netRtg: number;
  pace: number;
  ortgSd: number;
  paceSd: number;
  sancion: number;
}

interface MutableRecord {
  equipo: string;
  slug: string;
  pj: number;
  pg: number;
  pp: number;
  pf: number;
  pc: number;
  sancion: number;
  ptsCarry: number;
  ptsFase: number;
}

function makeRecord(equipo: string, sancion: number, ptsCarry = 0): MutableRecord {
  return {
    equipo,
    slug: slugify(equipo),
    pj: 0,
    pg: 0,
    pp: 0,
    pf: 0,
    pc: 0,
    sancion,
    ptsCarry,
    ptsFase: 0,
  };
}

function applyGameResult(
  map: Map<string, MutableRecord>,
  local: string,
  visitante: string,
  ptsLocal: number,
  ptsVisitante: number
) {
  const h = map.get(local);
  const a = map.get(visitante);
  if (!h || !a) return;
  h.pj += 1;
  a.pj += 1;
  h.pf += ptsLocal;
  h.pc += ptsVisitante;
  a.pf += ptsVisitante;
  a.pc += ptsLocal;
  if (ptsLocal > ptsVisitante) {
    h.pg += 1;
    h.ptsFase += 2;
    a.pp += 1;
    a.ptsFase += 1;
  } else {
    a.pg += 1;
    a.ptsFase += 2;
    h.pp += 1;
    h.ptsFase += 1;
  }
}

function sortStandings(
  map: Map<string, MutableRecord>,
  phase: 'clasif' | 'liguilla' | 'reclasif'
): TeamStandingSim[] {
  const list = Array.from(map.values()).map((r) => ({
    ...r,
    ptsTotal:
      phase === 'clasif'
        ? r.ptsFase + r.sancion
        : r.ptsCarry + r.ptsFase,
    dif: r.pf - r.pc,
  }));

  list.sort(
    (a, b) =>
      b.ptsTotal - a.ptsTotal || b.pg - a.pg || b.dif - a.dif || b.pf - a.pf
  );

  return list.map((r, i) => {
    const pos = phase === 'reclasif' ? i + 7 : i + 1;
    let zone: TeamStandingSim['zone'];
    if (phase === 'clasif') zone = pos <= 6 ? 'liguilla' : 'reclasificatorio';
    else if (phase === 'liguilla') zone = 'playoffs';
    else if (pos <= 8) zone = 'playoffs';
    else if (pos >= 11) zone = 'descenso';
    else zone = 'permanencia';

    return {
      pos,
      equipo: r.equipo,
      slug: r.slug,
      pj: r.pj,
      pg: r.pg,
      pp: r.pp,
      sancion: phase === 'clasif' ? r.sancion : 0,
      ptsCarry: r.ptsCarry,
      ptsFase: r.ptsFase,
      ptsTotal: r.ptsTotal,
      ptsFavor: r.pf,
      ptsContra: r.pc,
      dif: r.dif,
      zone,
    };
  });
}

function buildDoubleRoundRobin(teams: string[]): Array<[string, string]> {
  const pairs: Array<[string, string]> = [];
  for (let i = 0; i < teams.length; i++) {
    for (let j = 0; j < teams.length; j++) {
      if (i !== j) pairs.push([teams[i], teams[j]]);
    }
  }
  return pairs;
}

export function runChampionshipSimulation(
  bundle: DatasetBundle,
  input: ChampionshipParams = {}
): ChampionshipResult {
  const form = input.form ?? 'sea';
  const homeAdv = input.homeAdv ?? 2.0;
  const iterations = Math.max(50, Math.min(2000, Math.round(input.iterations ?? 500)));
  const seed = input.seed ?? 202627;

  const opponentMap = new Map<string, TeamGameStat>();
  for (const r of bundle.equiposPorPartido) {
    opponentMap.set(`${r.gameId}:${r.equipo}`, r);
  }

  const teamNames = Array.from(
    new Set(bundle.equiposPorPartido.map((r) => r.equipo))
  ).sort();

  const leagueAgg = aggregateTeamStats(bundle.equiposPorPartido, opponentMap);
  const leagueOrtg = leagueAgg.ortg || 105;

  const models = new Map<string, TeamModel>();
  for (const equipo of teamNames) {
    const all = bundle.equiposPorPartido
      .filter((r) => r.equipo === equipo)
      .sort((a, b) => compareFecha(a.fecha, b.fecha) || a.gameId - b.gameId);
    const slice = form === 'l5' && all.length >= 3 ? all.slice(-5) : all;
    const agg = aggregateTeamStats(slice, opponentMap);
    models.set(equipo, {
      equipo,
      slug: slugify(equipo),
      ortg: agg.ortg,
      drtg: agg.drtg,
      netRtg: agg.netRtg,
      pace: agg.pace || 74,
      ortgSd: Math.max(7.5, Math.min(14.5, stdDev(slice.map((r) => r.ortg), 10.5))),
      paceSd: Math.max(2.5, Math.min(6.5, stdDev(slice.map((r) => r.posesionesEst), 4.0))),
      sancion: SANCIONES_LUB_26_27[equipo] ?? 0,
    });
  }

  const simulateMatch = (
    rng: () => number,
    local: string,
    visitante: string,
    isNeutral = false
  ): SimulatedGameScore => {
    const hm = models.get(local)!;
    const am = models.get(visitante)!;
    const pace = Math.max(
      58,
      Math.min(
        90,
        0.5 * (hm.pace + am.pace) + randNormal(rng) * (0.5 * (hm.paceSd + am.paceSd))
      )
    );
    const advPts = isNeutral ? 0 : homeAdv;
    const advPer100 = (advPts / Math.max(50, pace)) * 100;
    const expH = hm.ortg + (am.drtg - leagueOrtg) + advPer100 / 2;
    const expA = am.ortg + (hm.drtg - leagueOrtg) - advPer100 / 2;
    const hOrtg = Math.max(72, expH + randNormal(rng) * hm.ortgSd);
    const aOrtg = Math.max(72, expA + randNormal(rng) * am.ortgSd);
    let ptsLocal = Math.max(50, Math.round((hOrtg / 100) * pace));
    let ptsVisitante = Math.max(50, Math.round((aOrtg / 100) * pace));
    let ot = false;
    let guard = 0;
    while (ptsLocal === ptsVisitante && guard < 3) {
      ot = true;
      guard += 1;
      const otPoss = pace * 0.125;
      ptsLocal += Math.max(2, Math.round((hOrtg / 100) * otPoss + randNormal(rng) * 2.2));
      ptsVisitante += Math.max(2, Math.round((aOrtg / 100) * otPoss + randNormal(rng) * 2.2));
    }
    if (ptsLocal === ptsVisitante) ptsLocal += 1;
    return { local, visitante, ptsLocal, ptsVisitante, ot, isNeutral };
  };

  const simulateSeries = (
    rng: () => number,
    id: string,
    roundName: PlayoffSeries['round'],
    bestOf: 5 | 7,
    teamA: string,
    seedA: number,
    teamB: string,
    seedB: number,
    isNeutral = false
  ): PlayoffSeries => {
    const needed = Math.ceil(bestOf / 2);
    // Higher seed (lower number) gets home-court advantage in non-neutral rounds
    const [hiTeam, hiSeed, loTeam, loSeed] =
      seedA < seedB ? [teamA, seedA, teamB, seedB] : [teamB, seedB, teamA, seedA];
    // 2-2-1 pattern for Bo5
    const homePattern = [true, true, false, false, true, false, true];
    let winsHi = 0;
    let winsLo = 0;
    const games: SimulatedGameScore[] = [];

    for (let g = 0; g < bestOf && winsHi < needed && winsLo < needed; g++) {
      const hiIsHome = homePattern[g] ?? true;
      const local = hiIsHome ? hiTeam : loTeam;
      const visit = hiIsHome ? loTeam : hiTeam;
      const score = simulateMatch(rng, local, visit, isNeutral);
      games.push(score);
      const localWon = score.ptsLocal > score.ptsVisitante;
      const hiWon = (hiIsHome && localWon) || (!hiIsHome && !localWon);
      if (hiWon) winsHi += 1;
      else winsLo += 1;
    }

    const winner = winsHi > winsLo ? hiTeam : loTeam;
    const winnerSeed = winsHi > winsLo ? hiSeed : loSeed;

    return {
      id,
      round: roundName,
      bestOf,
      teamA: hiTeam,
      seedA: hiSeed,
      teamB: loTeam,
      seedB: loSeed,
      winsA: winsHi,
      winsB: winsLo,
      winner,
      winnerSeed,
      isNeutral,
      venueNote: isNeutral ? 'Antel Arena / escenario neutral' : undefined,
      games,
    };
  };

  // Identify already-played Clasificatorio games and remaining pairs
  const playedKeys = new Set<string>();
  const playedGames = bundle.partidos;
  for (const g of playedGames) {
    playedKeys.add(`${g.local}||${g.visitante}`);
  }
  const allClasifPairs = buildDoubleRoundRobin(teamNames);
  const remainingClasifPairs = allClasifPairs.filter(
    ([h, a]) => !playedKeys.has(`${h}||${a}`)
  );

  // Accumulators for Monte Carlo probabilities
  const statsAcc = new Map<
    string,
    {
      top6: number;
      playoffs: number;
      semis: number;
      final: number;
      champion: number;
      relegation: number;
      clasifPtsSum: number;
      finalPtsSum: number;
    }
  >();
  for (const t of teamNames) {
    statsAcc.set(t, {
      top6: 0,
      playoffs: 0,
      semis: 0,
      final: 0,
      champion: 0,
      relegation: 0,
      clasifPtsSum: 0,
      finalPtsSum: 0,
    });
  }

  const rng = createSeededRng(seed);
  let sampleRun: ChampionshipResult['sampleRun'] | null = null;

  for (let it = 0; it < iterations; it++) {
    // 1. Clasificatorio (22 fechas)
    const clasifMap = new Map<string, MutableRecord>();
    for (const t of teamNames) {
      clasifMap.set(t, makeRecord(t, models.get(t)!.sancion));
    }
    for (const g of playedGames) {
      applyGameResult(clasifMap, g.local, g.visitante, g.ptsLocal, g.ptsVisitante);
    }
    for (const [h, a] of remainingClasifPairs) {
      const s = simulateMatch(rng, h, a, false);
      applyGameResult(clasifMap, h, a, s.ptsLocal, s.ptsVisitante);
    }
    const clasifTable = sortStandings(clasifMap, 'clasif');
    const top6 = clasifTable.slice(0, 6);
    const bot6 = clasifTable.slice(6, 12);

    // 2. Liguilla / Rueda por el título (Top 6, arrastrando puntaje del Clasificatorio)
    const ligMap = new Map<string, MutableRecord>();
    for (const row of top6) {
      ligMap.set(row.equipo, makeRecord(row.equipo, 0, row.ptsTotal));
    }
    for (const [h, a] of buildDoubleRoundRobin(top6.map((r) => r.equipo))) {
      const s = simulateMatch(rng, h, a, false);
      applyGameResult(ligMap, h, a, s.ptsLocal, s.ptsVisitante);
    }
    const ligTable = sortStandings(ligMap, 'liguilla');

    // 3. Reclasificatorio (Últimos 6, arrastrando puntaje del Clasificatorio)
    const recMap = new Map<string, MutableRecord>();
    for (const row of bot6) {
      recMap.set(row.equipo, makeRecord(row.equipo, 0, row.ptsTotal));
    }
    for (const [h, a] of buildDoubleRoundRobin(bot6.map((r) => r.equipo))) {
      const s = simulateMatch(rng, h, a, false);
      applyGameResult(recMap, h, a, s.ptsLocal, s.ptsVisitante);
    }
    const recTable = sortStandings(recMap, 'reclasif');

    // 4. Playoffs: Cuartos (Bo5), Semis (Bo5), Final (Bo7 neutral Antel Arena)
    const seeds = [...ligTable.slice(0, 6), ...recTable.slice(0, 2)];
    const qf1 = simulateSeries(rng, 'QF1', 'cuartos', 5, seeds[0].equipo, 1, seeds[7].equipo, 8);
    const qf2 = simulateSeries(rng, 'QF2', 'cuartos', 5, seeds[3].equipo, 4, seeds[4].equipo, 5);
    const qf3 = simulateSeries(rng, 'QF3', 'cuartos', 5, seeds[1].equipo, 2, seeds[6].equipo, 7);
    const qf4 = simulateSeries(rng, 'QF4', 'cuartos', 5, seeds[2].equipo, 3, seeds[5].equipo, 6);

    const sf1 = simulateSeries(rng, 'SF1', 'semis', 5, qf1.winner, qf1.winnerSeed, qf2.winner, qf2.winnerSeed);
    const sf2 = simulateSeries(rng, 'SF2', 'semis', 5, qf3.winner, qf3.winnerSeed, qf4.winner, qf4.winnerSeed);

    const fin = simulateSeries(rng, 'FIN', 'final', 7, sf1.winner, sf1.winnerSeed, sf2.winner, sf2.winnerSeed, true);
    const runnerUp = fin.winner === fin.teamA ? fin.teamB : fin.teamA;
    const relegated = recTable.slice(4, 6).map((r) => r.equipo);

    // Record probabilities
    for (const r of clasifTable) statsAcc.get(r.equipo)!.clasifPtsSum += r.ptsTotal;
    for (const r of top6) statsAcc.get(r.equipo)!.top6 += 1;
    for (const r of ligTable) statsAcc.get(r.equipo)!.finalPtsSum += r.ptsTotal;
    for (const r of recTable) statsAcc.get(r.equipo)!.finalPtsSum += r.ptsTotal;
    for (const r of seeds) statsAcc.get(r.equipo)!.playoffs += 1;
    for (const q of [qf1, qf2, qf3, qf4]) statsAcc.get(q.winner)!.semis += 1;
    statsAcc.get(fin.teamA)!.final += 1;
    statsAcc.get(fin.teamB)!.final += 1;
    statsAcc.get(fin.winner)!.champion += 1;
    for (const rel of relegated) statsAcc.get(rel)!.relegation += 1;

    if (it === 0) {
      sampleRun = {
        clasificatorio: clasifTable,
        liguilla: ligTable,
        reclasificatorio: recTable,
        playoffs: {
          cuartos: [qf1, qf2, qf3, qf4],
          semis: [sf1, sf2],
          final: fin,
          champion: fin.winner,
          runnerUp,
          relegated,
        },
      };
    }
  }

  const probabilities: TeamChampionshipProb[] = teamNames
    .map((t) => {
      const m = models.get(t)!;
      const a = statsAcc.get(t)!;
      return {
        equipo: t,
        slug: m.slug,
        top6Pct: round((a.top6 / iterations) * 100, 1),
        playoffsPct: round((a.playoffs / iterations) * 100, 1),
        semisPct: round((a.semis / iterations) * 100, 1),
        finalPct: round((a.final / iterations) * 100, 1),
        championPct: round((a.champion / iterations) * 100, 1),
        relegationPct: round((a.relegation / iterations) * 100, 1),
        avgClasifPts: round(a.clasifPtsSum / iterations, 1),
        avgFinalPts: round(a.finalPtsSum / iterations, 1),
        ortg: round(m.ortg, 1),
        drtg: round(m.drtg, 1),
        netRtg: round(m.netRtg, 1),
      };
    })
    .sort((a, b) => b.championPct - a.championPct || b.playoffsPct - a.playoffsPct);

  return {
    params: { form, homeAdv, iterations, seed },
    progress: {
      totalClasifGames: allClasifPairs.length,
      playedClasifGames: playedGames.length,
      remainingClasifGames: remainingClasifPairs.length,
      liguillaGames: 30,
      reclasifGames: 30,
    },
    probabilities,
    sampleRun: sampleRun!,
  };
}
