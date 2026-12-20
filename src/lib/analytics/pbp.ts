import type {
  AssistPair,
  GameRecord,
  LineupStat,
  OnOffImpact,
  PbpEvent,
  PlayerAssistedSplit,
  PlayerGameStat,
  TeamPbpTrend,
} from '@/lib/types';
import {
  buildPlayerLookup,
  parseClockSec,
  resolveFullName,
  round,
} from './utils';

export function isGarbageTime(period: number, lead: number): boolean {
  return period === 4 && Math.abs(lead) > 20;
}

export function isClutch(period: number, clockSec: number, lead: number): boolean {
  return period >= 4 && clockSec <= 300 && Math.abs(lead) <= 5;
}

export function isEndPossession(accion: string, subtipo: string): boolean {
  if (accion === '2pt' || accion === '3pt' || accion === 'turnover') return true;
  if (accion === 'freethrow' && /(1of1|2of2|3of3)/.test(subtipo)) return true;
  return false;
}

interface LineupAcc {
  equipo: string;
  quinteto: string;
  sec: number;
  rawPoss: number;
  ptsFavor: number;
  ptsContra: number;
  rd: number;
  oppRo: number;
  clutchSec: number;
  clutchPm: number;
}

interface OnOffAcc {
  segOn: number;
  segOff: number;
  rawPossOn: number;
  rawPossOff: number;
  ptsFOn: number;
  ptsCOn: number;
  ptsFOff: number;
  ptsCOff: number;
  gamesPlayed: Set<number>;
  starterSharedSec: number;
}

interface TeamTrendAcc {
  atoPosesiones: number;
  atoPuntos: number;
  tovTotales: number;
  tovPelotaViva: number;
  clutchSec: number;
  clutchPm: number;
  p2Conv: number;
  p2Asist: number;
  p3Conv: number;
  p3Asist: number;
}

interface PlayerSplitAcc {
  p2Conv: number;
  p2Asist: number;
  p3Conv: number;
  p3Asist: number;
  gtExcluidos: number;
}

export interface PbpAnalyticsOutput {
  lineups: LineupStat[];
  assistPairs: AssistPair[];
  teamTrends: TeamPbpTrend[];
  playerAssistedSplits: PlayerAssistedSplit[];
  playerOnOff: OnOffImpact[];
}

/**
 * Máquina de estados PBP con paridad exacta a `02_analitica_pbp.py`:
 * - Ordena eventos por (gameId, actionNumber) ascendente.
 * - Al cambiar de período reinicia prevSec (600s reg / 300s OT) y resetea atoActive.
 * - Excluye garbage time (Q4 |ventaja| > 20) en quintetos, On/Off y splits de asistencia.
 * - Pérdida de pelota viva: turnover seguido inmediatamente por steal.
 * - Posesiones de quinteto: +1 a ambos en cada endPoss, dividido entre 2 al exportar.
 */
export function runPbpStateMachine(
  pbpEvents: PbpEvent[],
  boxscorePlayers: PlayerGameStat[],
  games: GameRecord[]
): PbpAnalyticsOutput {
  const gameMap = new Map<number, GameRecord>();
  for (const g of games) gameMap.set(g.id, g);

  const lookup = buildPlayerLookup(boxscorePlayers);

  // Group boxscore by gameId
  const boxByGame = new Map<number, PlayerGameStat[]>();
  for (const row of boxscorePlayers) {
    let arr = boxByGame.get(row.gameId);
    if (!arr) {
      arr = [];
      boxByGame.set(row.gameId, arr);
    }
    arr.push(row);
  }

  // Group PBP by gameId and sort asc by actionNumber
  const pbpByGame = new Map<number, PbpEvent[]>();
  for (const ev of pbpEvents) {
    let arr = pbpByGame.get(ev.gameId);
    if (!arr) {
      arr = [];
      pbpByGame.set(ev.gameId, arr);
    }
    arr.push(ev);
  }

  const lineupsMap = new Map<string, LineupAcc>();
  const assistMap = new Map<string, AssistPair>();
  const trendsMap = new Map<string, TeamTrendAcc>();
  const splitsMap = new Map<string, PlayerSplitAcc>();
  const onOffMap = new Map<string, OnOffAcc>();

  const getTrend = (tm: string): TeamTrendAcc => {
    let t = trendsMap.get(tm);
    if (!t) {
      t = {
        atoPosesiones: 0,
        atoPuntos: 0,
        tovTotales: 0,
        tovPelotaViva: 0,
        clutchSec: 0,
        clutchPm: 0,
        p2Conv: 0,
        p2Asist: 0,
        p3Conv: 0,
        p3Asist: 0,
      };
      trendsMap.set(tm, t);
    }
    return t;
  };

  const getSplit = (tm: string, pl: string): PlayerSplitAcc => {
    const k = `${tm}||${pl}`;
    let s = splitsMap.get(k);
    if (!s) {
      s = { p2Conv: 0, p2Asist: 0, p3Conv: 0, p3Asist: 0, gtExcluidos: 0 };
      splitsMap.set(k, s);
    }
    return s;
  };

  const getOnOff = (tm: string, pl: string): OnOffAcc => {
    const k = `${tm}||${pl}`;
    let o = onOffMap.get(k);
    if (!o) {
      o = {
        segOn: 0,
        segOff: 0,
        rawPossOn: 0,
        rawPossOff: 0,
        ptsFOn: 0,
        ptsCOn: 0,
        ptsFOff: 0,
        ptsCOff: 0,
        gamesPlayed: new Set(),
        starterSharedSec: 0,
      };
      onOffMap.set(k, o);
    }
    return o;
  };

  for (const [gameId, evs] of pbpByGame.entries()) {
    const game = gameMap.get(gameId);
    const box = boxByGame.get(gameId) ?? [];
    if (!game) continue;

    evs.sort((a, b) => a.actionNumber - b.actionNumber);

    const local = game.local;
    const visit = game.visitante;

    const starters: Record<'local' | 'visit', Set<string>> = {
      local: new Set(),
      visit: new Set(),
    };
    const onCourt: Record<'local' | 'visit', Set<string>> = {
      local: new Set(),
      visit: new Set(),
    };
    const activeRoster: Record<'local' | 'visit', string[]> = {
      local: [],
      visit: [],
    };

    for (const row of box) {
      if (row.min > 0) {
        const oo = getOnOff(row.equipo, row.jugador);
        oo.gamesPlayed.add(gameId);
        if (row.equipo === local) activeRoster.local.push(row.jugador);
        else if (row.equipo === visit) activeRoster.visit.push(row.jugador);
      }
      if (row.titular) {
        if (row.equipo === local) {
          starters.local.add(row.jugador);
          onCourt.local.add(row.jugador);
        } else if (row.equipo === visit) {
          starters.visit.add(row.jugador);
          onCourt.visit.add(row.jugador);
        }
      }
    }

    let prevPeriod = 0;
    let prevSec = 600;
    const atoActive: Record<'local' | 'visit', boolean> = {
      local: false,
      visit: false,
    };

    for (let i = 0; i < evs.length; i++) {
      const ev = evs[i];
      const period = ev.periodo || 1;
      const sec = parseClockSec(ev.reloj);
      const lead = ev.ventaja || 0;

      if (period !== prevPeriod) {
        prevPeriod = period;
        prevSec = period > 4 ? 300 : 600;
        atoActive.local = false;
        atoActive.visit = false;
      }

      const dt = Math.max(0, prevSec - sec);
      prevSec = sec;

      const gt = isGarbageTime(period, lead);
      const clutch = isClutch(period, sec, lead);
      const tm = ev.equipo;
      const side: 'local' | 'visit' | null =
        tm === local ? 'local' : tm === visit ? 'visit' : null;

      // Accumulate time
      if (!gt && dt > 0) {
        for (const s of ['local', 'visit'] as const) {
          const teamName = s === 'local' ? local : visit;
          if (onCourt[s].size === 5) {
            const key = `${teamName}||${Array.from(onCourt[s]).sort().join(' | ')}`;
            let acc = lineupsMap.get(key);
            if (!acc) {
              acc = {
                equipo: teamName,
                quinteto: Array.from(onCourt[s]).sort().join(' | '),
                sec: 0,
                rawPoss: 0,
                ptsFavor: 0,
                ptsContra: 0,
                rd: 0,
                oppRo: 0,
                clutchSec: 0,
                clutchPm: 0,
              };
              lineupsMap.set(key, acc);
            }
            acc.sec += dt;
            if (clutch) acc.clutchSec += dt;

            // On/Off time & starter collinearity
            let startersOn = 0;
            for (const st of starters[s]) {
              if (onCourt[s].has(st)) startersOn += 1;
            }
            for (const pl of activeRoster[s]) {
              const oo = getOnOff(teamName, pl);
              if (onCourt[s].has(pl)) {
                oo.segOn += dt;
                if (startersOn >= 4) oo.starterSharedSec += dt;
              } else {
                oo.segOff += dt;
              }
            }
          }
          if (clutch) {
            getTrend(teamName).clutchSec += dt;
          }
        }
      }

      // Substitutions
      if (ev.accion === 'substitution' && side) {
        const full = resolveFullName(tm, ev.jugador, ev.camiseta, lookup);
        if (full) {
          if (ev.subtipo === 'out') onCourt[side].delete(full);
          else if (ev.subtipo === 'in') onCourt[side].add(full);
        }
        continue;
      }

      // Timeouts (ATO)
      if (ev.accion === 'timeout' && side) {
        atoActive[side] = true;
        continue;
      }

      // Turnovers & live-ball turnovers
      if (ev.accion === 'turnover' && tm) {
        const t = getTrend(tm);
        t.tovTotales += 1;
        if (evs[i + 1]?.accion === 'steal') {
          t.tovPelotaViva += 1;
        }
      }

      // Points scored by this event
      let ptsScored = 0;
      if (ev.accion === '2pt' && ev.exito === 1) ptsScored = 2;
      else if (ev.accion === '3pt' && ev.exito === 1) ptsScored = 3;
      else if (ev.accion === 'freethrow' && ev.exito === 1) ptsScored = 1;

      if (ptsScored > 0 && side) {
        const oppSide: 'local' | 'visit' = side === 'local' ? 'visit' : 'local';
        const oppName = oppSide === 'local' ? local : visit;

        if (!gt) {
          if (onCourt[side].size === 5) {
            const k = `${tm}||${Array.from(onCourt[side]).sort().join(' | ')}`;
            const acc = lineupsMap.get(k);
            if (acc) {
              acc.ptsFavor += ptsScored;
              if (clutch) acc.clutchPm += ptsScored;
            }
            for (const pl of activeRoster[side]) {
              const oo = getOnOff(tm, pl);
              if (onCourt[side].has(pl)) oo.ptsFOn += ptsScored;
              else oo.ptsFOff += ptsScored;
            }
          }
          if (onCourt[oppSide].size === 5) {
            const kOpp = `${oppName}||${Array.from(onCourt[oppSide]).sort().join(' | ')}`;
            const accOpp = lineupsMap.get(kOpp);
            if (accOpp) {
              accOpp.ptsContra += ptsScored;
              if (clutch) accOpp.clutchPm -= ptsScored;
            }
            for (const pl of activeRoster[oppSide]) {
              const oo = getOnOff(oppName, pl);
              if (onCourt[oppSide].has(pl)) oo.ptsCOn += ptsScored;
              else oo.ptsCOff += ptsScored;
            }
          }
        }
        if (clutch) {
          getTrend(tm).clutchPm += ptsScored;
          getTrend(oppName).clutchPm -= ptsScored;
        }
      }

      // Rebounds for lineup DRB%
      if (!gt && ev.accion === 'rebound' && side) {
        const oppSide: 'local' | 'visit' = side === 'local' ? 'visit' : 'local';
        const oppName = oppSide === 'local' ? local : visit;
        if (ev.subtipo === 'defensive' && onCourt[side].size === 5) {
          const acc = lineupsMap.get(`${tm}||${Array.from(onCourt[side]).sort().join(' | ')}`);
          if (acc) acc.rd += 1;
        } else if (ev.subtipo === 'offensive' && onCourt[oppSide].size === 5) {
          const accOpp = lineupsMap.get(
            `${oppName}||${Array.from(onCourt[oppSide]).sort().join(' | ')}`
          );
          if (accOpp) accOpp.oppRo += 1;
        }
      }

      // Assisted vs unassisted shots
      if ((ev.accion === '2pt' || ev.accion === '3pt') && ev.exito === 1 && tm) {
        const scorer = resolveFullName(tm, ev.jugador, ev.camiseta, lookup);
        const split = scorer ? getSplit(tm, scorer) : null;
        if (gt) {
          if (split) split.gtExcluidos += 1;
        } else {
          const next = evs[i + 1];
          const isAssisted = Boolean(next && next.accion === 'assist' && next.equipo === tm);
          const trend = getTrend(tm);
          if (ev.accion === '2pt') {
            trend.p2Conv += 1;
            if (isAssisted) trend.p2Asist += 1;
            if (split) {
              split.p2Conv += 1;
              if (isAssisted) split.p2Asist += 1;
            }
          } else {
            trend.p3Conv += 1;
            if (isAssisted) trend.p3Asist += 1;
            if (split) {
              split.p3Conv += 1;
              if (isAssisted) split.p3Asist += 1;
            }
          }
          if (isAssisted && next && scorer) {
            const passer = resolveFullName(tm, next.jugador, next.camiseta, lookup);
            if (passer && passer !== scorer) {
              const pairKey = `${tm}||${passer}||${scorer}`;
              let pair = assistMap.get(pairKey);
              if (!pair) {
                pair = {
                  equipo: tm,
                  asistente: passer,
                  anotador: scorer,
                  asistencias: 0,
                  pt2: 0,
                  pt3: 0,
                };
                assistMap.set(pairKey, pair);
              }
              pair.asistencias += 1;
              if (ev.accion === '2pt') pair.pt2 += 1;
              else pair.pt3 += 1;
            }
          }
        }
      }

      // End of possession -> ATO & lineup poss (+1 to both, divided by 2 on export)
      if (isEndPossession(ev.accion, ev.subtipo)) {
        if (side && atoActive[side]) {
          const trend = getTrend(tm);
          trend.atoPosesiones += 1;
          trend.atoPuntos += ptsScored;
          atoActive[side] = false;
        }
        if (!gt) {
          for (const s of ['local', 'visit'] as const) {
            const teamName = s === 'local' ? local : visit;
            if (onCourt[s].size === 5) {
              const k = `${teamName}||${Array.from(onCourt[s]).sort().join(' | ')}`;
              const acc = lineupsMap.get(k);
              if (acc) acc.rawPoss += 1;
              for (const pl of activeRoster[s]) {
                const oo = getOnOff(teamName, pl);
                if (onCourt[s].has(pl)) oo.rawPossOn += 1;
                else oo.rawPossOff += 1;
              }
            }
          }
        }
      }
    }
  }

  const lineups: LineupStat[] = Array.from(lineupsMap.values()).map((a) => {
    const poss = Math.max(1.0, a.rawPoss / 2.0);
    const ortg = round((a.ptsFavor / poss) * 100, 1);
    const drtg = round((a.ptsContra / poss) * 100, 1);
    const drbDen = a.rd + a.oppRo;
    return {
      equipo: a.equipo,
      quinteto: a.quinteto,
      min: round(a.sec / 60, 1),
      ptsFavor: a.ptsFavor,
      ptsContra: a.ptsContra,
      plusMinus: a.ptsFavor - a.ptsContra,
      ortg,
      drtg,
      netRtg: round(ortg - drtg, 1),
      drbPct: drbDen > 0 ? round((a.rd / drbDen) * 100, 1) : 0,
      minClutch: round(a.clutchSec / 60, 1),
      pmClutch: a.clutchPm,
    };
  });

  const assistPairs = Array.from(assistMap.values()).sort(
    (a, b) => b.asistencias - a.asistencias
  );

  const teamTrends: TeamPbpTrend[] = Array.from(trendsMap.entries()).map(
    ([equipo, t]) => ({
      equipo,
      atoPosesiones: t.atoPosesiones,
      atoPuntos: t.atoPuntos,
      atoPpp: t.atoPosesiones > 0 ? round(t.atoPuntos / t.atoPosesiones, 2) : 0,
      tovTotales: t.tovTotales,
      tovPelotaViva: t.tovPelotaViva,
      tovVivaPct: t.tovTotales > 0 ? round((t.tovPelotaViva / t.tovTotales) * 100, 1) : 0,
      clutchMin: round(t.clutchSec / 60, 1),
      clutchPm: t.clutchPm,
      p2AsistPct: t.p2Conv > 0 ? round((t.p2Asist / t.p2Conv) * 100, 1) : 0,
      p3AsistPct: t.p3Conv > 0 ? round((t.p3Asist / t.p3Conv) * 100, 1) : 0,
    })
  );

  const playerAssistedSplits: PlayerAssistedSplit[] = Array.from(
    splitsMap.entries()
  ).map(([k, s]) => {
    const [equipo, jugador] = k.split('||');
    return {
      equipo,
      jugador,
      p2Conv: s.p2Conv,
      p2Asist: s.p2Asist,
      p2AsistPct: s.p2Conv > 0 ? round((s.p2Asist / s.p2Conv) * 100, 1) : 0,
      p3Conv: s.p3Conv,
      p3Asist: s.p3Asist,
      p3AsistPct: s.p3Conv > 0 ? round((s.p3Asist / s.p3Conv) * 100, 1) : 0,
      tirosGtExcluidos: s.gtExcluidos,
    };
  });

  // Count games per team for gamesAbsent
  const teamGameCount = new Map<string, number>();
  for (const g of games) {
    teamGameCount.set(g.local, (teamGameCount.get(g.local) ?? 0) + 1);
    teamGameCount.set(g.visitante, (teamGameCount.get(g.visitante) ?? 0) + 1);
  }

  const playerOnOff: OnOffImpact[] = Array.from(onOffMap.entries()).map(
    ([k, o]) => {
      const [equipo, jugador] = k.split('||');
      const possOn = o.rawPossOn / 2.0;
      const possOff = o.rawPossOff / 2.0;
      const ortgOn = possOn > 0 ? (o.ptsFOn / possOn) * 100 : 0;
      const drtgOn = possOn > 0 ? (o.ptsCOn / possOn) * 100 : 0;
      const ortgOff = possOff > 0 ? (o.ptsFOff / possOff) * 100 : 0;
      const drtgOff = possOff > 0 ? (o.ptsCOff / possOff) * 100 : 0;
      const netOn = ortgOn - drtgOn;
      const netOff = ortgOff - drtgOff;
      const gamesPlayed = o.gamesPlayed.size;
      const totalTeamGames = teamGameCount.get(equipo) ?? gamesPlayed;
      return {
        equipo,
        jugador,
        gamesPlayed,
        gamesAbsent: Math.max(0, totalTeamGames - gamesPlayed),
        minOn: round(o.segOn / 60, 1),
        minOff: round(o.segOff / 60, 1),
        possOn: round(possOn, 1),
        possOff: round(possOff, 1),
        ortgOn: round(ortgOn, 1),
        drtgOn: round(drtgOn, 1),
        netRtgOn: round(netOn, 1),
        ortgOff: round(ortgOff, 1),
        drtgOff: round(drtgOff, 1),
        netRtgOff: round(netOff, 1),
        deltaOrtg: round(ortgOn - ortgOff, 1),
        deltaDrtg: round(drtgOn - drtgOff, 1),
        deltaNetRtg: round(netOn - netOff, 1),
        lowSample: possOn < 100 || possOff < 100,
        starterCollinearityPct:
          o.segOn > 0 ? round((o.starterSharedSec / o.segOn) * 100, 1) : 0,
      };
    }
  );

  return {
    lineups,
    assistPairs,
    teamTrends,
    playerAssistedSplits,
    playerOnOff,
  };
}
