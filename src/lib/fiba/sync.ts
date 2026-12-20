import { getDb } from '@/db';
import {
  games,
  pbpEvents,
  playerGameStats,
  shots,
  syncLogs,
  teamGameStats,
} from '@/db/schema';
import { sortFechaKey } from '@/lib/analytics';
import { eq } from 'drizzle-orm';
import { parseFibaGameJson } from './parser';

const FIBA_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (compatible; LUBScoutingWeb/1.0; +https://www.fubb.org.uy/)',
  Accept: 'application/json',
  Referer: 'https://www.fubb.org.uy/',
};

export async function fetchFibaGameJson(gameId: number): Promise<unknown> {
  const url = `https://fibalivestats.dcd.shared.geniussports.com/data/${gameId}/data.json`;
  const res = await fetch(url, { headers: FIBA_HEADERS, cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`FIBA LiveStats HTTP ${res.status} para partido ${gameId}`);
  }
  return res.json();
}

export async function fetchCompetitionGameIds(
  competitionId = process.env.FIBA_COMPETITION_ID || '48785'
): Promise<number[]> {
  const url = `https://fibalivestats.dcd.shared.geniussports.com/data/competition/${competitionId}.json`;
  const res = await fetch(url, { headers: FIBA_HEADERS, cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Error al consultar competición ${competitionId}: HTTP ${res.status}`);
  }
  const data = (await res.json()) as Record<string, unknown>;
  const matches = Array.isArray(data.matches) ? data.matches : [];
  const ids: number[] = [];
  for (const m of matches) {
    if (m && typeof m === 'object' && 'id' in m) {
      const id = Number((m as { id?: unknown }).id);
      if (Number.isFinite(id) && id > 0) ids.push(id);
    }
  }
  return Array.from(new Set(ids));
}

/**
 * Sincronización idempotente de un partido en PostgreSQL.
 * Reemplaza sus filas dentro de una transacción sin duplicar tiros ni eventos PBP.
 */
export async function syncGameToPostgres(
  gameId: number,
  options?: { fecha?: string; fase?: string; sede?: string; rawPayload?: unknown }
) {
  const payload = options?.rawPayload ?? (await fetchFibaGameJson(gameId));
  const parsed = parseFibaGameJson(payload, {
    gameId,
    fecha: options?.fecha,
    fase: options?.fase,
    sede: options?.sede,
  });

  const [m, d] = sortFechaKey(parsed.game.fecha);
  const seasonSortKey = m * 100 + d;

  const db = getDb();
  await db.transaction(async (tx) => {
    await tx
      .insert(games)
      .values({
        id: parsed.game.id,
        fecha: parsed.game.fecha,
        seasonSortKey,
        fase: parsed.game.fase,
        sede: parsed.game.sede,
        homeTeam: parsed.game.local,
        homeCode: parsed.game.codLocal,
        homeScore: parsed.game.ptsLocal,
        awayTeam: parsed.game.visitante,
        awayCode: parsed.game.codVisitante,
        awayScore: parsed.game.ptsVisitante,
        homeCoach: parsed.game.dtLocal,
        awayCoach: parsed.game.dtVisitante,
        q1Home: parsed.game.q1Local,
        q1Away: parsed.game.q1Visita,
        q2Home: parsed.game.q2Local,
        q2Away: parsed.game.q2Visita,
        q3Home: parsed.game.q3Local,
        q3Away: parsed.game.q3Visita,
        q4Home: parsed.game.q4Local,
        q4Away: parsed.game.q4Visita,
        otHome: parsed.game.otLocal,
        otAway: parsed.game.otVisita,
        isOt: parsed.game.enOt,
        leadChanges: parsed.game.cambiosLiderazgo,
        ties: parsed.game.empates,
        referee1: parsed.game.arbitro1,
        referee2: parsed.game.arbitro2,
        referee3: parsed.game.arbitro3,
        sourceUrl: parsed.game.urlPartido,
        rawJson: payload,
        syncedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: games.id,
        set: {
          homeScore: parsed.game.ptsLocal,
          awayScore: parsed.game.ptsVisitante,
          rawJson: payload,
          syncedAt: new Date(),
        },
      });

    await tx.delete(teamGameStats).where(eq(teamGameStats.gameId, gameId));
    await tx.delete(playerGameStats).where(eq(playerGameStats.gameId, gameId));
    await tx.delete(shots).where(eq(shots.gameId, gameId));
    await tx.delete(pbpEvents).where(eq(pbpEvents.gameId, gameId));

    if (parsed.teamStats.length > 0) {
      await tx.insert(teamGameStats).values(
        parsed.teamStats.map((t) => ({
          gameId: t.gameId,
          fecha: t.fecha,
          team: t.equipo,
          code: t.codigo,
          opponent: t.rival,
          isHome: t.condicion === 'Local',
          won: t.gano,
          pts: t.pts,
          ptsRival: t.ptsRival,
          fgm: t.fgm,
          fga: t.fga,
          p2m: t.p2m,
          p2a: t.p2a,
          p3m: t.p3m,
          p3a: t.p3a,
          ftm: t.ftm,
          fta: t.fta,
          ro: t.ro,
          rd: t.rd,
          rebTot: t.rebTot,
          rebTeam: t.rebEquipo,
          ast: t.ast,
          tov: t.tov,
          stl: t.rob,
          blk: t.tap,
          pf: t.fp,
          pfr: t.fr,
          ptsPaint: t.ptsPintura,
          ptsOffTov: t.ptsTrasPerdida,
          ptsSecondChance: t.pts2daOportunidad,
          ptsFastbreak: t.ptsContraataque,
          ptsBench: t.ptsBanco,
          maxLead: t.maxVentaja,
          maxRun: t.maxRacha,
          minLeading: t.minGanando,
          estPossessions: t.posesionesEst,
          efgPct: t.efgPct,
          tsPct: t.tsPct,
          ortg: t.ortg,
          drtg: t.drtg,
          eff: t.eff,
        }))
      );
    }

    if (parsed.playerStats.length > 0) {
      await tx.insert(playerGameStats).values(
        parsed.playerStats.map((p) => ({
          gameId: p.gameId,
          fecha: p.fecha,
          team: p.equipo,
          opponent: p.rival,
          isHome: p.condicion === 'Local',
          playerName: p.jugador,
          jersey: p.camiseta,
          position: p.posicion,
          isStarter: p.titular,
          minutesDec: p.min,
          pts: p.pts,
          fgm: p.fgm,
          fga: p.fga,
          p2m: p.p2m,
          p2a: p.p2a,
          p3m: p.p3m,
          p3a: p.p3a,
          ftm: p.ftm,
          fta: p.fta,
          orb: p.ro,
          drb: p.rd,
          reb: p.reb,
          ast: p.ast,
          tov: p.tov,
          stl: p.rob,
          blk: p.tap,
          blkRec: p.tapRec,
          pf: p.fp,
          pfr: p.fr,
          plusMinus: p.plusMinus,
          eff: p.eff,
          efgPct: p.efgPct,
          tsPct: p.tsPct,
        }))
      );
    }

    if (parsed.shots.length > 0) {
      await tx.insert(shots).values(
        parsed.shots.map((s) => ({
          gameId: s.gameId,
          actionNumber: s.actionNumber,
          fecha: s.fecha,
          team: s.equipo,
          defenderTeam: s.defenderTeam ?? '',
          playerShort: s.jugador,
          playerFull: s.jugadorCompleto,
          jersey: s.camiseta,
          period: s.periodo,
          shotType: s.tipo,
          subtype: s.subtipo,
          made: s.anotado,
          x: s.x,
          y: s.y,
          zone: s.zona,
          distM: s.distM,
          shotPoints: s.puntosTiro,
        }))
      );
    }

    if (parsed.pbp.length > 0) {
      await tx.insert(pbpEvents).values(
        parsed.pbp.map((e) => ({
          gameId: e.gameId,
          actionNumber: e.actionNumber,
          period: e.periodo,
          clock: e.reloj,
          scoreHome: e.scoreLocal,
          scoreAway: e.scoreVisita,
          lead: e.ventaja,
          team: e.equipo,
          playerShort: e.jugador,
          jersey: e.camiseta,
          action: e.accion,
          subtype: e.subtipo,
          success: e.exito,
          qualifiers: e.qualifiers,
        }))
      );
    }

    await tx.insert(syncLogs).values({
      source: 'fiba-live',
      status: 'ok',
      gamesProcessed: 1,
      message: `Partido ${gameId} (${parsed.game.local} ${parsed.game.ptsLocal}-${parsed.game.ptsVisitante} ${parsed.game.visitante})`,
    });
  });

  return parsed.game;
}
