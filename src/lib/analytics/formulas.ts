import type { AggregatedMetrics, TeamGameStat } from '@/lib/types';
import { round, safeDiv } from './utils';

export interface OliverBoxInput {
  fgm: number;
  fga: number;
  fta: number;
  ro: number;
  tov: number;
  oppRd: number;
}

/**
 * Posesiones estimadas por equipo según Dean Oliver:
 * Poss = FGA + 0.44 * FTA - 1.07 * (ORB / (ORB + DRB_opp)) * (FGA - FGM) + TOV
 */
export function calcTeamPossessions(t: OliverBoxInput): number {
  const orbDen = t.ro + t.oppRd;
  const orbFactor = orbDen > 0 ? t.ro / orbDen : 0;
  return t.fga + 0.44 * t.fta - 1.07 * orbFactor * (t.fga - t.fgm) + t.tov;
}

export function calcEstimatedGamePossessions(
  home: OliverBoxInput,
  away: OliverBoxInput
): number {
  return round(0.5 * (calcTeamPossessions(home) + calcTeamPossessions(away)), 2);
}

export function calcEfgPct(fgm: number, p3m: number, fga: number): number {
  return fga > 0 ? round(((fgm + 0.5 * p3m) / fga) * 100, 2) : 0;
}

export function calcTsPct(pts: number, fga: number, fta: number): number {
  const den = 2 * (fga + 0.44 * fta);
  return den > 0 ? round((pts / den) * 100, 2) : 0;
}

export function calcTovPctOliver(tov: number, fga: number, fta: number): number {
  const den = fga + 0.44 * fta + tov;
  return den > 0 ? round((tov / den) * 100, 2) : 0;
}

export function calcOrbPct(ro: number, oppRd: number): number {
  const den = ro + oppRd;
  return den > 0 ? round((ro / den) * 100, 2) : 0;
}

export function calcDrbPct(rd: number, oppRo: number): number {
  const den = rd + oppRo;
  return den > 0 ? round((rd / den) * 100, 2) : 0;
}

export function calcFtr(fta: number, fga: number): number {
  return fga > 0 ? round((fta / fga) * 100, 2) : 0;
}

export function calc3PAr(p3a: number, fga: number): number {
  return fga > 0 ? round((p3a / fga) * 100, 2) : 0;
}

export function calcEff(stats: {
  pts: number;
  reb: number;
  ast: number;
  rob: number;
  tap: number;
  fga: number;
  fgm: number;
  fta: number;
  ftm: number;
  tov: number;
}): number {
  return (
    stats.pts +
    stats.reb +
    stats.ast +
    stats.rob +
    stats.tap -
    (stats.fga - stats.fgm + (stats.fta - stats.ftm) + stats.tov)
  );
}

/**
 * Agrega múltiples partidos de un equipo sumando SIEMPRE numeradores y denominadores
 * antes de dividir (nunca promedia porcentajes partido a partido).
 */
export function aggregateTeamStats(
  rows: TeamGameStat[],
  opponentMap?: Map<string, TeamGameStat>
): AggregatedMetrics {
  let pg = 0;
  let pp = 0;
  let pts = 0;
  let ptsRival = 0;
  let fgm = 0;
  let fga = 0;
  let p2m = 0;
  let p2a = 0;
  let p3m = 0;
  let p3a = 0;
  let ftm = 0;
  let fta = 0;
  let ro = 0;
  let rd = 0;
  let oppRo = 0;
  let oppRd = 0;
  let oppFgm = 0;
  let oppFga = 0;
  let oppP3m = 0;
  let oppFta = 0;
  let oppTov = 0;
  let ast = 0;
  let tov = 0;
  let rob = 0;
  let tap = 0;
  let fp = 0;
  let fr = 0;
  let poss = 0;
  let ptsPintura = 0;
  let ptsTrasPerdida = 0;
  let pts2daOportunidad = 0;
  let ptsContraataque = 0;
  let ptsBanco = 0;
  let effSum = 0;

  for (const r of rows) {
    if (r.gano) pg += 1;
    else pp += 1;
    pts += r.pts;
    ptsRival += r.ptsRival;
    fgm += r.fgm;
    fga += r.fga;
    p2m += r.p2m;
    p2a += r.p2a;
    p3m += r.p3m;
    p3a += r.p3a;
    ftm += r.ftm;
    fta += r.fta;
    ro += r.ro;
    rd += r.rd;
    ast += r.ast;
    tov += r.tov;
    rob += r.rob;
    tap += r.tap;
    fp += r.fp;
    fr += r.fr;
    poss += r.posesionesEst;
    ptsPintura += r.ptsPintura;
    ptsTrasPerdida += r.ptsTrasPerdida;
    pts2daOportunidad += r.pts2daOportunidad;
    ptsContraataque += r.ptsContraataque;
    ptsBanco += r.ptsBanco;
    effSum += r.eff;

    const opp = opponentMap?.get(`${r.gameId}:${r.rival}`);
    if (opp) {
      oppRo += opp.ro;
      oppRd += opp.rd;
      oppFgm += opp.fgm;
      oppFga += opp.fga;
      oppP3m += opp.p3m;
      oppFta += opp.fta;
      oppTov += opp.tov;
    } else {
      // Derive oppRd / oppRo from orbPct / drbPct when opponent row wasn't supplied
      if (r.orbPct > 0 && r.ro > 0) {
        oppRd += Math.max(0, r.ro * (100 / r.orbPct - 1));
      }
      if (r.drbPct > 0 && r.rd > 0) {
        oppRo += Math.max(0, r.rd * (100 / r.drbPct - 1));
      }
    }
  }

  const pj = rows.length;
  const ortg = poss > 0 ? round((pts / poss) * 100, 2) : 0;
  const drtg = poss > 0 ? round((ptsRival / poss) * 100, 2) : 0;

  return {
    pj,
    pg,
    pp,
    pts,
    ptsRival,
    fgm,
    fga,
    p2m,
    p2a,
    p3m,
    p3a,
    ftm,
    fta,
    ro,
    rd,
    oppRo,
    oppRd,
    ast,
    tov,
    rob,
    tap,
    fp,
    fr,
    poss: round(poss, 2),
    pace: pj > 0 ? round(poss / pj, 1) : 0,
    ptsPintura,
    ptsTrasPerdida,
    pts2daOportunidad,
    ptsContraataque,
    ptsBanco,
    tcPct: round(safeDiv(fgm, fga) * 100, 1),
    p2Pct: round(safeDiv(p2m, p2a) * 100, 1),
    p3Pct: round(safeDiv(p3m, p3a) * 100, 1),
    tlPct: round(safeDiv(ftm, fta) * 100, 1),
    efgPct: calcEfgPct(fgm, p3m, fga),
    tsPct: calcTsPct(pts, fga, fta),
    tovPct: poss > 0 ? round((tov / poss) * 100, 2) : 0,
    tovPctOliver: calcTovPctOliver(tov, fga, fta),
    orbPct: calcOrbPct(ro, oppRd),
    drbPct: calcDrbPct(rd, oppRo),
    ftr: calcFtr(fta, fga),
    p3Ar: calc3PAr(p3a, fga),
    astPct: fgm > 0 ? round((ast / fgm) * 100, 1) : 0,
    ortg,
    drtg,
    netRtg: round(ortg - drtg, 2),
    eff: pj > 0 ? round(effSum / pj, 1) : 0,
    oppEfgPct: calcEfgPct(oppFgm, oppP3m, oppFga),
    oppTovPct: poss > 0 ? round((oppTov / poss) * 100, 2) : 0,
    oppFtr: calcFtr(oppFta, oppFga),
    oppOrbPct: calcOrbPct(oppRo, rd),
  };
}

/**
 * Calcula percentil 0–99 dentro de una población.
 * Si lowerIsBetter=true (DRtg, TOV%, OPP_eFG%, FP/40), invierte la polaridad
 * para que P80–P99 (teal) sea SIEMPRE bueno.
 */
export function computePercentile(
  value: number,
  population: number[],
  lowerIsBetter = false
): number {
  const valid = population.filter((x) => Number.isFinite(x));
  if (valid.length <= 1) return 50;
  let below = 0;
  let equal = 0;
  for (const x of valid) {
    if (x < value) below += 1;
    else if (x === value) equal += 1;
  }
  const raw = ((below + 0.5 * (equal - 1)) / (valid.length - 1)) * 99;
  const clamped = Math.max(0, Math.min(99, Math.round(raw)));
  return lowerIsBetter ? 99 - clamped : clamped;
}

export function computeRank(
  value: number,
  population: number[],
  lowerIsBetter = false
): number {
  const valid = population.filter((x) => Number.isFinite(x));
  if (valid.length === 0) return 1;
  const better = valid.filter((x) => (lowerIsBetter ? x < value : x > value)).length;
  return better + 1;
}

export function getPercentileTier(
  pct: number
): 'elite' | 'good' | 'mid' | 'low' | 'poor' {
  if (pct >= 80) return 'elite';
  if (pct >= 60) return 'good';
  if (pct >= 40) return 'mid';
  if (pct >= 20) return 'low';
  return 'poor';
}
