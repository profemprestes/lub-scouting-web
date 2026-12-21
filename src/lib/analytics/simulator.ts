import type {
  DatasetBundle,
  GameRecord,
  PlayerGameStat,
  ScheduledGame,
  TeamGameStat,
} from '@/lib/types';
import { aggregateTeamStats } from './formulas';
import { compareFecha, round } from './utils';

/** PRNG determinista Mulberry32 con semilla entera. */
export function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Variable normal estándar N(0, 1) usando Box-Muller. */
function randNormal(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stdDev(arr: number[], fallback: number): number {
  if (arr.length < 2) return fallback;
  const m = mean(arr);
  const v = arr.reduce((acc, x) => acc + (x - m) ** 2, 0) / (arr.length - 1);
  return Math.sqrt(v) || fallback;
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const next = sorted[base + 1];
  return next !== undefined ? sorted[base] + rest * (next - sorted[base]) : sorted[base];
}

export interface SimulationParams {
  gameId: number;
  form?: 'sea' | 'l5';
  homeAdv?: number;
  paceOverride?: number;
  adjHome?: number;
  adjAway?: number;
  seed?: number;
  iterations?: number;
}

export interface PlayerSimSummary {
  jugador: string;
  equipo: string;
  camiseta: string;
  pjPrevios: number;
  minProj: number;
  ptsMean: number;
  ptsMedian: number;
  ptsP10: number;
  ptsP90: number;
  ptsMin: number;
  ptsMax: number;
  rebMean: number;
  astMean: number;
  p3mMean: number;
  tovMean: number;
  effMean: number;
  ptsHistogram: Array<{ bucket: string; start: number; count: number }>;
  realPts?: number;
  realReb?: number;
  realAst?: number;
  realP3m?: number;
  realTov?: number;
  realEff?: number;
}

export interface SingleSimRun {
  sim: number;
  homePts: number;
  awayPts: number;
  margin: number; // home - away
  total: number;
  ot: boolean;
  pace: number;
  qHome: [number, number, number, number];
  qAway: [number, number, number, number];
}

export interface SimulationResult {
  gameId: number;
  fecha: string;
  sede: string;
  fase: string;
  homeTeam: string;
  awayTeam: string;
  mode: 'future' | 'backtest';
  priorGamesUsed: number;
  excludedGamesCount: number;
  params: {
    form: 'sea' | 'l5';
    homeAdv: number;
    paceBase: number;
    adjHome: number;
    adjAway: number;
    seed: number;
    iterations: number;
  };
  summary: {
    homeWinPct: number;
    awayWinPct: number;
    homeMeanPts: number;
    awayMeanPts: number;
    spreadMean: number; // home - away
    totalMean: number;
    totalP10: number;
    totalP90: number;
    closeGamesPct: number; // |margin| <= 5
    blowoutPct: number; // |margin| >= 15
    otPct: number;
    qHomeAvg: [number, number, number, number];
    qAwayAvg: [number, number, number, number];
  };
  teamProjected: {
    home: { ortg: number; drtg: number; efgPct: number; tovPct: number; orbPct: number; ftr: number };
    away: { ortg: number; drtg: number; efgPct: number; tovPct: number; orbPct: number; ftr: number };
  };
  marginHistogram: Array<{ label: string; start: number; count: number; isHomeWin: boolean }>;
  homePlayers: PlayerSimSummary[];
  awayPlayers: PlayerSimSummary[];
  runs: SingleSimRun[];
  realGame: {
    ptsLocal: number;
    ptsVisitante: number;
    margin: number;
    total: number;
    enOt: boolean;
    qLocal: [number, number, number, number];
    qVisitante: [number, number, number, number];
    winnerCorrect: boolean;
    marginError: number;
    totalError: number;
  } | null;
}

export function getSimulableGames(bundle: DatasetBundle): ScheduledGame[] {
  const fromSchedule = bundle.scheduleGames ?? [];
  if (fromSchedule.length > 0) {
    return [...fromSchedule].sort(
      (a, b) => compareFecha(b.fecha, a.fecha) || b.id - a.id
    );
  }
  return [...bundle.partidos]
    .sort((a, b) => compareFecha(b.fecha, a.fecha) || b.id - a.id)
    .map((g) => ({
      id: g.id,
      fecha: g.fecha,
      fase: g.fase,
      local: g.local,
      visitante: g.visitante,
      resultadoOHora: `${g.ptsLocal}:${g.ptsVisitante}`,
      estado: 'Finalizado',
      sede: g.sede,
      urlPartido: g.urlPartido,
    }));
}

export function runMonteCarloSimulation(
  bundle: DatasetBundle,
  input: SimulationParams
): SimulationResult | null {
  const iterations = Math.max(100, Math.min(5000, Math.round(input.iterations ?? 1000)));
  const form = input.form ?? 'sea';
  const homeAdv = input.homeAdv ?? 2.0;
  const adjHome = input.adjHome ?? 0;
  const adjAway = input.adjAway ?? 0;
  const seed = input.seed ?? input.gameId * 31 + 2026;

  // Locate target game (finished or scheduled)
  const existingGame: GameRecord | undefined = bundle.partidos.find(
    (g) => g.id === input.gameId
  );
  const scheduled: ScheduledGame | undefined = (bundle.scheduleGames ?? []).find(
    (g) => g.id === input.gameId
  );

  const target = existingGame
    ? {
        id: existingGame.id,
        fecha: existingGame.fecha,
        sede: existingGame.sede,
        fase: existingGame.fase,
        local: existingGame.local,
        visitante: existingGame.visitante,
        mode: 'backtest' as const,
      }
    : scheduled
      ? {
          id: scheduled.id,
          fecha: scheduled.fecha,
          sede: scheduled.sede,
          fase: scheduled.fase,
          local: scheduled.local,
          visitante: scheduled.visitante,
          mode: 'future' as const,
        }
      : null;

  if (!target) return null;

  // STRICT NO-LEAKAGE FILTER:
  // If backtest mode, exclude target game AND all games on the same date or later.
  const allowedGames =
    target.mode === 'backtest'
      ? bundle.partidos.filter(
          (g) => g.id !== target.id && compareFecha(g.fecha, target.fecha) < 0
        )
      : bundle.partidos;

  const excludedGamesCount = bundle.partidos.length - allowedGames.length;
  const allowedIds = new Set(allowedGames.map((g) => g.id));

  const teamRows = bundle.equiposPorPartido.filter((r) => allowedIds.has(r.gameId));
  const opponentMap = new Map<string, TeamGameStat>();
  for (const r of teamRows) {
    opponentMap.set(`${r.gameId}:${r.equipo}`, r);
  }

  // Fallback to all rows if backtest happens on very first day of season
  const effRows = teamRows.length >= 4 ? teamRows : bundle.equiposPorPartido;
  const leagueAgg = aggregateTeamStats(effRows, opponentMap);
  const leagueOrtg = leagueAgg.ortg || 105;

  const getTeamProfile = (team: string) => {
    const all = effRows
      .filter((r) => r.equipo === team)
      .sort((a, b) => compareFecha(a.fecha, b.fecha) || a.gameId - b.gameId);
    const slice = form === 'l5' && all.length >= 3 ? all.slice(-5) : all;
    const agg = aggregateTeamStats(slice.length > 0 ? slice : effRows.slice(0, 2), opponentMap);
    const ortgSd = stdDev(slice.map((r) => r.ortg), 10.5);
    const paceSd = stdDev(slice.map((r) => r.posesionesEst), 4.2);
    return { agg, ortgSd: Math.max(7.5, Math.min(15, ortgSd)), paceSd: Math.max(2.5, Math.min(7, paceSd)) };
  };

  const homeProf = getTeamProfile(target.local);
  const awayProf = getTeamProfile(target.visitante);

  const paceBase =
    input.paceOverride !== undefined && Number.isFinite(input.paceOverride)
      ? input.paceOverride
      : round(0.5 * (homeProf.agg.pace + awayProf.agg.pace), 1);

  const homeAdvPtsPer100 = (homeAdv / Math.max(50, paceBase)) * 100;
  const expectedHomeOrtg =
    homeProf.agg.ortg + (awayProf.agg.drtg - leagueOrtg) + homeAdvPtsPer100 / 2 + adjHome;
  const expectedAwayOrtg =
    awayProf.agg.ortg + (homeProf.agg.drtg - leagueOrtg) - homeAdvPtsPer100 / 2 + adjAway;

  const rng = createSeededRng(seed);
  const runs: SingleSimRun[] = [];
  const totals: number[] = [];
  let homeWins = 0;
  let closeGames = 0;
  let blowouts = 0;
  let otGames = 0;
  const qHomeSum: [number, number, number, number] = [0, 0, 0, 0];
  const qAwaySum: [number, number, number, number] = [0, 0, 0, 0];

  for (let i = 0; i < iterations; i++) {
    const simPace = Math.max(
      58,
      Math.min(92, paceBase + randNormal(rng) * (0.5 * (homeProf.paceSd + awayProf.paceSd)))
    );

    const hOrtg = Math.max(72, expectedHomeOrtg + randNormal(rng) * homeProf.ortgSd);
    const aOrtg = Math.max(72, expectedAwayOrtg + randNormal(rng) * awayProf.ortgSd);

    let homePts = Math.max(48, Math.round((hOrtg / 100) * simPace));
    let awayPts = Math.max(48, Math.round((aOrtg / 100) * simPace));

    // Quarter splits
    const splitQuarters = (pts: number): [number, number, number, number] => {
      const weights = [0.25, 0.25, 0.25, 0.25].map(
        (w) => Math.max(0.15, w + randNormal(rng) * 0.04)
      );
      const sumW = weights.reduce((a, b) => a + b, 0);
      const q0 = Math.round((weights[0] / sumW) * pts);
      const q1 = Math.round((weights[1] / sumW) * pts);
      const q2 = Math.round((weights[2] / sumW) * pts);
      const q3 = Math.max(0, pts - q0 - q1 - q2);
      return [q0, q1, q2, q3];
    };

    const qHome = splitQuarters(homePts);
    const qAway = splitQuarters(awayPts);
    let ot = false;
    let otGuard = 0;
    while (homePts === awayPts && otGuard < 3) {
      ot = true;
      otGuard += 1;
      const otPoss = simPace * 0.125;
      homePts += Math.max(2, Math.round((hOrtg / 100) * otPoss + randNormal(rng) * 2.2));
      awayPts += Math.max(2, Math.round((aOrtg / 100) * otPoss + randNormal(rng) * 2.2));
    }
    if (homePts === awayPts) {
      homePts += 1;
    }

    const margin = homePts - awayPts;
    const total = homePts + awayPts;
    if (margin > 0) homeWins += 1;
    if (Math.abs(margin) <= 5) closeGames += 1;
    if (Math.abs(margin) >= 15) blowouts += 1;
    if (ot) otGames += 1;

    totals.push(total);
    for (let q = 0; q < 4; q++) {
      qHomeSum[q] += qHome[q];
      qAwaySum[q] += qAway[q];
    }

    runs.push({
      sim: i + 1,
      homePts,
      awayPts,
      margin,
      total,
      ot,
      pace: round(simPace, 1),
      qHome,
      qAway,
    });
  }

  totals.sort((a, b) => a - b);

  // Margin histogram (5-pt buckets from -30 to +30)
  const bucketDefs: Array<{ label: string; start: number; end: number }> = [
    { label: '≤-21', start: -999, end: -21 },
    { label: '-20/-11', start: -20, end: -11 },
    { label: '-10/-6', start: -10, end: -6 },
    { label: '-5/-1', start: -5, end: -1 },
    { label: '+1/+5', start: 1, end: 5 },
    { label: '+6/+10', start: 6, end: 10 },
    { label: '+11/+20', start: 11, end: 20 },
    { label: '≥+21', start: 21, end: 999 },
  ];

  const marginHistogram = bucketDefs.map((b) => ({
    label: b.label,
    start: b.start,
    count: runs.filter((r) => r.margin >= b.start && r.margin <= b.end).length,
    isHomeWin: b.start > 0,
  }));

  // Simulate top 8 players per team from prior games only
  const priorPlayerRows = bundle.boxscoreJugadores.filter((r) =>
    effRows.some((t) => t.gameId === r.gameId)
  );
  const realPlayerMap = new Map<string, PlayerGameStat>();
  if (existingGame) {
    for (const r of bundle.boxscoreJugadores) {
      if (r.gameId === existingGame.id) {
        realPlayerMap.set(`${r.equipo}||${r.jugador}`, r);
      }
    }
  }

  const simulateTeamPlayers = (
    team: string,
    teamRunsPts: number[],
    baseTeamPts: number
  ): PlayerSimSummary[] => {
    const byPlayer = new Map<string, PlayerGameStat[]>();
    for (const r of priorPlayerRows) {
      if (r.equipo !== team || r.min <= 0) continue;
      let arr = byPlayer.get(r.jugador);
      if (!arr) {
        arr = [];
        byPlayer.set(r.jugador, arr);
      }
      arr.push(r);
    }

    const candidates = Array.from(byPlayer.entries())
      .filter(([, rows]) => rows.length >= 2)
      .map(([jugador, rows]) => ({
        jugador,
        rows: rows.sort((a, b) => compareFecha(a.fecha, b.fecha) || a.gameId - b.gameId),
        minAvg: mean(rows.map((r) => r.min)),
      }))
      .sort((a, b) => b.minAvg - a.minAvg)
      .slice(0, 8);

    return candidates.map(({ jugador, rows, minAvg }) => {
      const sample = form === 'l5' && rows.length >= 3 ? rows.slice(-5) : rows;
      const ptsMu = mean(sample.map((r) => r.pts));
      const ptsSd = Math.max(2.2, stdDev(sample.map((r) => r.pts), ptsMu * 0.42 + 2));
      const rebMu = mean(sample.map((r) => r.reb));
      const rebSd = Math.max(1.2, stdDev(sample.map((r) => r.reb), 2.0));
      const astMu = mean(sample.map((r) => r.ast));
      const astSd = Math.max(1.0, stdDev(sample.map((r) => r.ast), 1.6));
      const p3Mu = mean(sample.map((r) => r.p3m));
      const p3Sd = Math.max(0.7, stdDev(sample.map((r) => r.p3m), 1.0));
      const tovMu = mean(sample.map((r) => r.tov));
      const tovSd = Math.max(0.8, stdDev(sample.map((r) => r.tov), 1.1));
      const effMu = mean(sample.map((r) => r.eff));
      const effSd = Math.max(3.5, stdDev(sample.map((r) => r.eff), 5.5));

      const simPts: number[] = [];
      let rebSum = 0;
      let astSum = 0;
      let p3Sum = 0;
      let tovSum = 0;
      let effSum = 0;

      for (let i = 0; i < iterations; i++) {
        const teamScale = baseTeamPts > 0 ? teamRunsPts[i] / baseTeamPts : 1;
        const pVal = Math.max(0, Math.round(ptsMu * (0.65 + 0.35 * teamScale) + randNormal(rng) * ptsSd));
        simPts.push(pVal);
        rebSum += Math.max(0, Math.round(rebMu + randNormal(rng) * rebSd));
        astSum += Math.max(0, Math.round(astMu + randNormal(rng) * astSd));
        p3Sum += Math.max(0, Math.round(p3Mu + randNormal(rng) * p3Sd));
        tovSum += Math.max(0, Math.round(tovMu + randNormal(rng) * tovSd));
        effSum += Math.round(effMu + randNormal(rng) * effSd);
      }

      const sortedPts = [...simPts].sort((a, b) => a - b);
      const ptsBuckets = [0, 5, 10, 15, 20, 25, 30].map((start) => ({
        bucket: start === 30 ? '30+' : `${start}-${start + 4}`,
        start,
        count: simPts.filter((v) => (start === 30 ? v >= 30 : v >= start && v < start + 5)).length,
      }));

      const real = realPlayerMap.get(`${team}||${jugador}`);
      return {
        jugador,
        equipo: team,
        camiseta: rows[rows.length - 1]?.camiseta ?? '',
        pjPrevios: rows.length,
        minProj: round(minAvg, 1),
        ptsMean: round(mean(simPts), 1),
        ptsMedian: round(quantile(sortedPts, 0.5), 1),
        ptsP10: round(quantile(sortedPts, 0.1), 0),
        ptsP90: round(quantile(sortedPts, 0.9), 0),
        ptsMin: sortedPts[0] ?? 0,
        ptsMax: sortedPts[sortedPts.length - 1] ?? 0,
        rebMean: round(rebSum / iterations, 1),
        astMean: round(astSum / iterations, 1),
        p3mMean: round(p3Sum / iterations, 1),
        tovMean: round(tovSum / iterations, 1),
        effMean: round(effSum / iterations, 1),
        ptsHistogram: ptsBuckets,
        realPts: real?.pts,
        realReb: real?.reb,
        realAst: real?.ast,
        realP3m: real?.p3m,
        realTov: real?.tov,
        realEff: real?.eff,
      };
    });
  };

  const homeMeanPts = round(mean(runs.map((r) => r.homePts)), 1);
  const awayMeanPts = round(mean(runs.map((r) => r.awayPts)), 1);
  const spreadMean = round(homeMeanPts - awayMeanPts, 1);
  const totalMean = round(homeMeanPts + awayMeanPts, 1);

  const homePlayers = simulateTeamPlayers(
    target.local,
    runs.map((r) => r.homePts),
    homeMeanPts
  );
  const awayPlayers = simulateTeamPlayers(
    target.visitante,
    runs.map((r) => r.awayPts),
    awayMeanPts
  );

  const realGame = existingGame
    ? {
        ptsLocal: existingGame.ptsLocal,
        ptsVisitante: existingGame.ptsVisitante,
        margin: existingGame.ptsLocal - existingGame.ptsVisitante,
        total: existingGame.ptsLocal + existingGame.ptsVisitante,
        enOt: existingGame.enOt,
        qLocal: [
          existingGame.q1Local,
          existingGame.q2Local,
          existingGame.q3Local,
          existingGame.q4Local,
        ] as [number, number, number, number],
        qVisitante: [
          existingGame.q1Visita,
          existingGame.q2Visita,
          existingGame.q3Visita,
          existingGame.q4Visita,
        ] as [number, number, number, number],
        winnerCorrect:
          (spreadMean >= 0 && existingGame.ptsLocal > existingGame.ptsVisitante) ||
          (spreadMean < 0 && existingGame.ptsLocal < existingGame.ptsVisitante),
        marginError: round(
          existingGame.ptsLocal - existingGame.ptsVisitante - spreadMean,
          1
        ),
        totalError: round(
          existingGame.ptsLocal + existingGame.ptsVisitante - totalMean,
          1
        ),
      }
    : null;

  return {
    gameId: target.id,
    fecha: target.fecha,
    sede: target.sede,
    fase: target.fase,
    homeTeam: target.local,
    awayTeam: target.visitante,
    mode: target.mode,
    priorGamesUsed: allowedGames.length,
    excludedGamesCount,
    params: {
      form,
      homeAdv,
      paceBase,
      adjHome,
      adjAway,
      seed,
      iterations,
    },
    summary: {
      homeWinPct: round((homeWins / iterations) * 100, 1),
      awayWinPct: round(((iterations - homeWins) / iterations) * 100, 1),
      homeMeanPts,
      awayMeanPts,
      spreadMean,
      totalMean,
      totalP10: round(quantile(totals, 0.1), 0),
      totalP90: round(quantile(totals, 0.9), 0),
      closeGamesPct: round((closeGames / iterations) * 100, 1),
      blowoutPct: round((blowouts / iterations) * 100, 1),
      otPct: round((otGames / iterations) * 100, 1),
      qHomeAvg: qHomeSum.map((v) => round(v / iterations, 1)) as [number, number, number, number],
      qAwayAvg: qAwaySum.map((v) => round(v / iterations, 1)) as [number, number, number, number],
    },
    teamProjected: {
      home: {
        ortg: round(expectedHomeOrtg, 1),
        drtg: round(homeProf.agg.drtg, 1),
        efgPct: homeProf.agg.efgPct,
        tovPct: homeProf.agg.tovPct,
        orbPct: homeProf.agg.orbPct,
        ftr: homeProf.agg.ftr,
      },
      away: {
        ortg: round(expectedAwayOrtg, 1),
        drtg: round(awayProf.agg.drtg, 1),
        efgPct: awayProf.agg.efgPct,
        tovPct: awayProf.agg.tovPct,
        orbPct: awayProf.agg.orbPct,
        ftr: awayProf.agg.ftr,
      },
    },
    marginHistogram,
    homePlayers,
    awayPlayers,
    runs,
    realGame,
  };
}
