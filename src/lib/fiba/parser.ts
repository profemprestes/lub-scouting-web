import type {
  GameRecord,
  PbpEvent,
  PlayerGameStat,
  ShotRecord,
  TeamGameStat,
} from '@/lib/types';
import {
  buildPlayerLookup,
  calc3PAr,
  calcDrbPct,
  calcEfgPct,
  calcEff,
  calcEstimatedGamePossessions,
  calcFtr,
  calcOrbPct,
  calcTsPct,
  classifyFibaShot,
  parseMin,
  resolveFullName,
  round,
  toNumber,
} from '@/lib/analytics';

interface RawPlayer {
  firstName?: string;
  familyName?: string;
  name?: string;
  shirtNumber?: string | number;
  playingPosition?: string;
  starter?: number | boolean;
  sMinutes?: string;
  sPoints?: number;
  sFieldGoalsMade?: number;
  sFieldGoalsAttempted?: number;
  sTwoPointersMade?: number;
  sTwoPointersAttempted?: number;
  sThreePointersMade?: number;
  sThreePointersAttempted?: number;
  sFreeThrowsMade?: number;
  sFreeThrowsAttempted?: number;
  sReboundsOffensive?: number;
  sReboundsDefensive?: number;
  sReboundsTotal?: number;
  sAssists?: number;
  sTurnovers?: number;
  sSteals?: number;
  sBlocks?: number;
  sBlocksReceived?: number;
  sFoulsPersonal?: number;
  sFoulsOn?: number;
  sPointsInThePaint?: number;
  sPointsSecondChance?: number;
  sPointsFastBreak?: number;
  sPlusMinusPoints?: number;
  eff_1?: number;
}

interface RawShot {
  r?: number;
  x?: number;
  y?: number;
  per?: number;
  actionType?: string;
  subType?: string;
  actionNumber?: number;
  player?: string;
  shirtNumber?: string | number;
}

interface RawTeam {
  name?: string;
  code?: string;
  coach?: string;
  score?: number;
  p1_score?: number;
  p2_score?: number;
  p3_score?: number;
  p4_score?: number;
  p5_score?: number;
  tot_sFieldGoalsMade?: number;
  tot_sFieldGoalsAttempted?: number;
  tot_sTwoPointersMade?: number;
  tot_sTwoPointersAttempted?: number;
  tot_sThreePointersMade?: number;
  tot_sThreePointersAttempted?: number;
  tot_sFreeThrowsMade?: number;
  tot_sFreeThrowsAttempted?: number;
  tot_sReboundsOffensive?: number;
  tot_sReboundsDefensive?: number;
  tot_sReboundsTotal?: number;
  tot_sReboundsTeam?: number;
  tot_sAssists?: number;
  tot_sTurnovers?: number;
  tot_sSteals?: number;
  tot_sBlocks?: number;
  tot_sFoulsPersonal?: number;
  tot_sFoulsOn?: number;
  tot_sPointsInThePaint?: number;
  tot_sPointsFromTurnovers?: number;
  tot_sPointsSecondChance?: number;
  tot_sPointsFastBreak?: number;
  tot_sBenchPoints?: number;
  tot_sBiggestLead?: number;
  tot_sBiggestScoringRun?: number;
  tot_sTimeLeading?: number;
  tot_sLeadChanges?: number;
  tot_sTimesScoresLevel?: number;
  tot_eff_1?: number;
  pl?: Record<string, RawPlayer>;
  shot?: RawShot[];
}

interface RawPbp {
  gt?: string;
  s1?: string | number;
  s2?: string | number;
  lead?: number;
  tno?: number;
  period?: number;
  player?: string;
  shirtNumber?: string | number;
  actionType?: string;
  subType?: string;
  success?: number;
  qualifier?: string[];
  actionNumber?: number;
}

interface RawFibaData {
  inOT?: number;
  tm?: { '1'?: RawTeam; '2'?: RawTeam };
  pbp?: RawPbp[];
  officials?: {
    referee1?: { name?: string };
    referee2?: { name?: string };
    referee3?: { name?: string };
  };
}

/**
 * Desenvuelve tanto el JSON directo de FIBA LiveStats (`data.tm`)
 * como wrappers `{ api_responses: [{ url: "...data.json", data: { tm: ... } }] }`.
 */
export function unwrapFibaPayload(payload: unknown): RawFibaData {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Payload JSON de FIBA LiveStats inválido');
  }
  const obj = payload as Record<string, unknown>;
  if ('tm' in obj && obj.tm) {
    return obj as RawFibaData;
  }
  if (Array.isArray(obj.api_responses)) {
    const match = obj.api_responses.find(
      (r): r is { url?: string; data?: RawFibaData } =>
        Boolean(
          r &&
            typeof r === 'object' &&
            'data' in r &&
            (r as { data?: RawFibaData }).data?.tm
        )
    );
    if (match?.data) return match.data;
  }
  throw new Error('No se encontró la estructura tm["1"|"2"] en el JSON FIBA');
}

export interface ParsedFibaGame {
  game: GameRecord;
  teamStats: TeamGameStat[];
  playerStats: PlayerGameStat[];
  shots: ShotRecord[];
  pbp: PbpEvent[];
}

/**
 * Parsea un partido de FIBA LiveStats (`data.json`) respetando:
 * - Ordenamiento inverso -> ascendente de `data.pbp` por `actionNumber`.
 * - Conversión segura de `s1` y `s2` (strings) a números.
 * - Cálculo de posesiones Oliver y Four Factors.
 * - Clasificación de tiros en las 5 zonas FIBA.
 */
export function parseFibaGameJson(
  payload: unknown,
  meta: {
    gameId: number;
    fecha?: string;
    fase?: string;
    sede?: string;
    urlPartido?: string;
  }
): ParsedFibaGame {
  const data = unwrapFibaPayload(payload);
  const t1 = data.tm?.['1'];
  const t2 = data.tm?.['2'];
  if (!t1 || !t2) {
    throw new Error('Faltan datos de equipo tm["1"] o tm["2"]');
  }

  const local = String(t1.name ?? '').trim();
  const visit = String(t2.name ?? '').trim();
  const fecha = meta.fecha ?? '';
  const ptsLocal = toNumber(t1.score);
  const ptsVisit = toNumber(t2.score);

  const game: GameRecord = {
    id: meta.gameId,
    fecha,
    fase: meta.fase ?? 'Clasificatorio LUB 26/27',
    sede: meta.sede ?? '',
    local,
    codLocal: String(t1.code ?? ''),
    ptsLocal,
    visitante: visit,
    codVisitante: String(t2.code ?? ''),
    ptsVisitante: ptsVisit,
    dtLocal: String(t1.coach ?? ''),
    dtVisitante: String(t2.coach ?? ''),
    q1Local: toNumber(t1.p1_score),
    q1Visita: toNumber(t2.p1_score),
    q2Local: toNumber(t1.p2_score),
    q2Visita: toNumber(t2.p2_score),
    q3Local: toNumber(t1.p3_score),
    q3Visita: toNumber(t2.p3_score),
    q4Local: toNumber(t1.p4_score),
    q4Visita: toNumber(t2.p4_score),
    otLocal: toNumber(t1.p5_score),
    otVisita: toNumber(t2.p5_score),
    enOt: Boolean(data.inOT) || toNumber(t1.p5_score) > 0 || toNumber(t2.p5_score) > 0,
    cambiosLiderazgo: toNumber(t1.tot_sLeadChanges),
    empates: toNumber(t1.tot_sTimesScoresLevel),
    arbitro1: String(data.officials?.referee1?.name ?? ''),
    arbitro2: String(data.officials?.referee2?.name ?? ''),
    arbitro3: String(data.officials?.referee3?.name ?? ''),
    urlPartido: meta.urlPartido ?? `https://www.fubb.org.uy/partido/${meta.gameId}`,
  };

  const estPoss = calcEstimatedGamePossessions(
    {
      fgm: toNumber(t1.tot_sFieldGoalsMade),
      fga: toNumber(t1.tot_sFieldGoalsAttempted),
      fta: toNumber(t1.tot_sFreeThrowsAttempted),
      ro: toNumber(t1.tot_sReboundsOffensive),
      tov: toNumber(t1.tot_sTurnovers),
      oppRd: toNumber(t2.tot_sReboundsDefensive),
    },
    {
      fgm: toNumber(t2.tot_sFieldGoalsMade),
      fga: toNumber(t2.tot_sFieldGoalsAttempted),
      fta: toNumber(t2.tot_sFreeThrowsAttempted),
      ro: toNumber(t2.tot_sReboundsOffensive),
      tov: toNumber(t2.tot_sTurnovers),
      oppRd: toNumber(t1.tot_sReboundsDefensive),
    }
  );

  const buildTeamStat = (
    tm: RawTeam,
    opp: RawTeam,
    condicion: 'Local' | 'Visitante'
  ): TeamGameStat => {
    const pts = toNumber(tm.score);
    const ptsRival = toNumber(opp.score);
    const fgm = toNumber(tm.tot_sFieldGoalsMade);
    const fga = toNumber(tm.tot_sFieldGoalsAttempted);
    const p2m = toNumber(tm.tot_sTwoPointersMade);
    const p2a = toNumber(tm.tot_sTwoPointersAttempted);
    const p3m = toNumber(tm.tot_sThreePointersMade);
    const p3a = toNumber(tm.tot_sThreePointersAttempted);
    const ftm = toNumber(tm.tot_sFreeThrowsMade);
    const fta = toNumber(tm.tot_sFreeThrowsAttempted);
    const ro = toNumber(tm.tot_sReboundsOffensive);
    const rd = toNumber(tm.tot_sReboundsDefensive);
    const oppRo = toNumber(opp.tot_sReboundsOffensive);
    const oppRd = toNumber(opp.tot_sReboundsDefensive);
    const tov = toNumber(tm.tot_sTurnovers);
    const ast = toNumber(tm.tot_sAssists);
    const ortg = estPoss > 0 ? round((pts / estPoss) * 100, 2) : 0;
    const drtg = estPoss > 0 ? round((ptsRival / estPoss) * 100, 2) : 0;
    const rebTot = toNumber(tm.tot_sReboundsTotal);
    const rob = toNumber(tm.tot_sSteals);
    const tap = toNumber(tm.tot_sBlocks);

    return {
      gameId: meta.gameId,
      fecha,
      condicion,
      equipo: String(tm.name ?? '').trim(),
      codigo: String(tm.code ?? ''),
      rival: String(opp.name ?? '').trim(),
      gano: pts > ptsRival,
      pts,
      ptsRival,
      dif: pts - ptsRival,
      fgm,
      fga,
      tcPct: fga > 0 ? round((fgm / fga) * 100, 2) : 0,
      p2m,
      p2a,
      p2Pct: p2a > 0 ? round((p2m / p2a) * 100, 2) : 0,
      p3m,
      p3a,
      p3Pct: p3a > 0 ? round((p3m / p3a) * 100, 2) : 0,
      ftm,
      fta,
      tlPct: fta > 0 ? round((ftm / fta) * 100, 2) : 0,
      ro,
      rd,
      rebTot,
      rebEquipo: toNumber(tm.tot_sReboundsTeam),
      ast,
      tov,
      rob,
      tap,
      fp: toNumber(tm.tot_sFoulsPersonal),
      fr: toNumber(tm.tot_sFoulsOn),
      ptsPintura: toNumber(tm.tot_sPointsInThePaint),
      ptsTrasPerdida: toNumber(tm.tot_sPointsFromTurnovers),
      pts2daOportunidad: toNumber(tm.tot_sPointsSecondChance),
      ptsContraataque: toNumber(tm.tot_sPointsFastBreak),
      ptsBanco: toNumber(tm.tot_sBenchPoints),
      maxVentaja: toNumber(tm.tot_sBiggestLead),
      maxRacha: toNumber(tm.tot_sBiggestScoringRun),
      minGanando: toNumber(tm.tot_sTimeLeading),
      posesionesEst: estPoss,
      efgPct: calcEfgPct(fgm, p3m, fga),
      tsPct: calcTsPct(pts, fga, fta),
      tovPct: estPoss > 0 ? round((tov / estPoss) * 100, 2) : 0,
      orbPct: calcOrbPct(ro, oppRd),
      drbPct: calcDrbPct(rd, oppRo),
      ftr: calcFtr(fta, fga),
      p3Ar: calc3PAr(p3a, fga),
      astPct: fgm > 0 ? round((ast / fgm) * 100, 2) : 0,
      ortg,
      drtg,
      netRtg: round(ortg - drtg, 2),
      eff:
        tm.tot_eff_1 !== undefined
          ? toNumber(tm.tot_eff_1)
          : calcEff({ pts, reb: rebTot, ast, rob, tap, fga, fgm, fta, ftm, tov }),
    };
  };

  const teamStats = [
    buildTeamStat(t1, t2, 'Local'),
    buildTeamStat(t2, t1, 'Visitante'),
  ];

  const playerStats: PlayerGameStat[] = [];
  const pushPlayers = (
    tm: RawTeam,
    opp: RawTeam,
    condicion: 'Local' | 'Visitante'
  ) => {
    const equipo = String(tm.name ?? '').trim();
    const rival = String(opp.name ?? '').trim();
    for (const pl of Object.values(tm.pl ?? {})) {
      const full = `${pl.firstName ?? ''} ${pl.familyName ?? ''}`.trim() || String(pl.name ?? '').trim();
      if (!full) continue;
      const fgm = toNumber(pl.sFieldGoalsMade);
      const fga = toNumber(pl.sFieldGoalsAttempted);
      const p3m = toNumber(pl.sThreePointersMade);
      const p3a = toNumber(pl.sThreePointersAttempted);
      const p2m =
        pl.sTwoPointersMade !== undefined ? toNumber(pl.sTwoPointersMade) : fgm - p3m;
      const p2a =
        pl.sTwoPointersAttempted !== undefined
          ? toNumber(pl.sTwoPointersAttempted)
          : fga - p3a;
      const ftm = toNumber(pl.sFreeThrowsMade);
      const fta = toNumber(pl.sFreeThrowsAttempted);
      const ro = toNumber(pl.sReboundsOffensive);
      const rd = toNumber(pl.sReboundsDefensive);
      const reb = pl.sReboundsTotal !== undefined ? toNumber(pl.sReboundsTotal) : ro + rd;
      const pts = toNumber(pl.sPoints);
      const ast = toNumber(pl.sAssists);
      const tov = toNumber(pl.sTurnovers);
      const rob = toNumber(pl.sSteals);
      const tap = toNumber(pl.sBlocks);

      playerStats.push({
        gameId: meta.gameId,
        fecha,
        equipo,
        rival,
        condicion,
        jugador: full,
        camiseta: String(pl.shirtNumber ?? ''),
        posicion: String(pl.playingPosition ?? ''),
        titular: Boolean(pl.starter),
        min: round(parseMin(pl.sMinutes), 2),
        pts,
        fgm,
        fga,
        tcPct: fga > 0 ? round((fgm / fga) * 100, 1) : 0,
        p2m,
        p2a,
        p2Pct: p2a > 0 ? round((p2m / p2a) * 100, 1) : 0,
        p3m,
        p3a,
        p3Pct: p3a > 0 ? round((p3m / p3a) * 100, 1) : 0,
        ftm,
        fta,
        tlPct: fta > 0 ? round((ftm / fta) * 100, 1) : 0,
        ro,
        rd,
        reb,
        ast,
        tov,
        rob,
        tap,
        tapRec: toNumber(pl.sBlocksReceived),
        fp: toNumber(pl.sFoulsPersonal),
        fr: toNumber(pl.sFoulsOn),
        ptsPintura: toNumber(pl.sPointsInThePaint),
        pts2daOp: toNumber(pl.sPointsSecondChance),
        ptsContraataque: toNumber(pl.sPointsFastBreak),
        plusMinus: toNumber(pl.sPlusMinusPoints),
        eff:
          pl.eff_1 !== undefined
            ? toNumber(pl.eff_1)
            : calcEff({ pts, reb, ast, rob, tap, fga, fgm, fta, ftm, tov }),
        efgPct: calcEfgPct(fgm, p3m, fga),
        tsPct: calcTsPct(pts, fga, fta),
      });
    }
  };
  pushPlayers(t1, t2, 'Local');
  pushPlayers(t2, t1, 'Visitante');

  const lookup = buildPlayerLookup(playerStats);

  const shots: ShotRecord[] = [];
  const pushShots = (tm: RawTeam, opp: RawTeam) => {
    const equipo = String(tm.name ?? '').trim();
    const defenderTeam = String(opp.name ?? '').trim();
    for (const s of tm.shot ?? []) {
      const x = toNumber(s.x);
      const y = toNumber(s.y);
      const tipo = s.actionType === '3pt' ? '3pt' : '2pt';
      const { zone, distM, puntosTiro } = classifyFibaShot(x, y, tipo);
      const playerShort = String(s.player ?? '');
      const camiseta = String(s.shirtNumber ?? '');
      const jugadorCompleto = resolveFullName(equipo, playerShort, camiseta, lookup);
      shots.push({
        gameId: meta.gameId,
        fecha,
        equipo,
        jugador: playerShort,
        camiseta,
        periodo: toNumber(s.per, 1),
        tipo,
        subtipo: String(s.subType ?? ''),
        anotado: toNumber(s.r) === 1,
        x,
        y,
        actionNumber: toNumber(s.actionNumber),
        jugadorCompleto,
        zona: zone,
        distM,
        puntosTiro,
        defenderTeam,
      });
    }
  };
  pushShots(t1, t2);
  pushShots(t2, t1);

  // IMPORTANT: FIBA LiveStats `data.pbp` arrives in REVERSE chronological order!
  // Always sort ascending by actionNumber.
  const pbp: PbpEvent[] = (data.pbp ?? [])
    .map((ev) => {
      const tno = toNumber(ev.tno);
      const equipo = tno === 1 ? local : tno === 2 ? visit : '';
      return {
        gameId: meta.gameId,
        periodo: toNumber(ev.period, 1),
        reloj: String(ev.gt ?? '00:00'),
        scoreLocal: toNumber(ev.s1),
        scoreVisita: toNumber(ev.s2),
        ventaja: toNumber(ev.lead),
        equipo,
        jugador: String(ev.player ?? ''),
        camiseta: String(ev.shirtNumber ?? ''),
        accion: String(ev.actionType ?? ''),
        subtipo: String(ev.subType ?? ''),
        exito: toNumber(ev.success),
        qualifiers: Array.isArray(ev.qualifier) ? ev.qualifier.join('|') : '',
        actionNumber: toNumber(ev.actionNumber),
      };
    })
    .sort((a, b) => a.actionNumber - b.actionNumber);

  return { game, teamStats, playerStats, shots, pbp };
}
