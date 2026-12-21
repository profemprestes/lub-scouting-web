import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import type {
  AssistPair,
  DatasetBundle,
  FibaZone,
  GameRecord,
  LineupStat,
  PbpEvent,
  PlayerAssistedSplit,
  PlayerGameStat,
  ShotRecord,
  TeamGameStat,
  TeamPbpTrend,
  ZoneBenchmark,
  ZoneProfile,
} from '@/lib/types';
import { parseMin, round, toNumber } from '@/lib/analytics';

let cachedBundle: DatasetBundle | null = null;
let cachedDir: string | null = null;

export function resolveCsvDataDir(userDir?: string): string {
  const candidates = [
    userDir,
    process.env.CSV_DATA_DIR,
    path.join(process.cwd(), 'docs/referencia/datos/salida_fubb'),
    path.join(process.cwd(), 'data/salida_fubb'),
    path.join(process.cwd(), 'salida_fubb'),
    path.join(process.cwd(), '../analizador_basket/salida_fubb'),
  ].filter((c): c is string => Boolean(c && c.trim()));

  for (const dir of candidates) {
    const resolved = path.resolve(dir);
    if (
      fs.existsSync(resolved) &&
      fs.existsSync(path.join(resolved, 'equipos_por_partido.csv'))
    ) {
      return resolved;
    }
  }
  throw new Error(
    `No se encontró el directorio CSV (salida_fubb). Probados: ${candidates.join(', ')}`
  );
}

function readCsvRows(dir: string, filename: string): Record<string, string>[] {
  const filePath = path.join(dir, filename);
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, 'utf8');
  return parse(raw, {
    columns: true,
    skip_empty_lines: true,
    bom: true,
    trim: true,
    cast: false, // Keep all values as strings so "19.10" or "07" are never corrupted!
  }) as Record<string, string>[];
}

export function loadCsvDataset(customDir?: string): DatasetBundle {
  const dir = resolveCsvDataDir(customDir);
  if (cachedBundle && cachedDir === dir) {
    return cachedBundle;
  }

  const partidos: GameRecord[] = readCsvRows(dir, 'partidos.csv').map((r) => ({
    id: toNumber(r.ID_Partido),
    fecha: r.Fecha ?? '',
    fase: r.Fase ?? '',
    sede: r.Sede ?? '',
    local: r.Local ?? '',
    codLocal: r.Cod_Local ?? '',
    ptsLocal: toNumber(r.PTS_Local),
    visitante: r.Visitante ?? '',
    codVisitante: r.Cod_Visitante ?? '',
    ptsVisitante: toNumber(r.PTS_Visitante),
    dtLocal: r.DT_Local ?? '',
    dtVisitante: r.DT_Visitante ?? '',
    q1Local: toNumber(r.Q1_Local),
    q1Visita: toNumber(r.Q1_Visita),
    q2Local: toNumber(r.Q2_Local),
    q2Visita: toNumber(r.Q2_Visita),
    q3Local: toNumber(r.Q3_Local),
    q3Visita: toNumber(r.Q3_Visita),
    q4Local: toNumber(r.Q4_Local),
    q4Visita: toNumber(r.Q4_Visita),
    otLocal: toNumber(r.OT_Local),
    otVisita: toNumber(r.OT_Visita),
    enOt: toNumber(r.En_OT) === 1 || r.En_OT?.toLowerCase() === 'true',
    cambiosLiderazgo: toNumber(r.Cambios_Liderazgo),
    empates: toNumber(r.Empates),
    arbitro1: r.Arbitro_1 ?? '',
    arbitro2: r.Arbitro_2 ?? '',
    arbitro3: r.Arbitro_3 ?? '',
    urlPartido: r.URL_Partido ?? '',
  }));

  const equiposPorPartido: TeamGameStat[] = readCsvRows(
    dir,
    'equipos_por_partido.csv'
  ).map((r) => ({
    gameId: toNumber(r.ID_Partido),
    fecha: r.Fecha ?? '',
    condicion: r.Condicion === 'Local' ? 'Local' : 'Visitante',
    equipo: r.Equipo ?? '',
    codigo: r.Codigo ?? '',
    rival: r.Rival ?? '',
    gano: toNumber(r.Gano) === 1 || r.Gano?.toLowerCase() === 'true',
    pts: toNumber(r.PTS),
    ptsRival: toNumber(r.PTS_Rival),
    dif: toNumber(r.Dif),
    fgm: toNumber(r.FGM),
    fga: toNumber(r.FGA),
    tcPct: toNumber(r['TC%']),
    p2m: toNumber(r['2PM']),
    p2a: toNumber(r['2PA']),
    p2Pct: toNumber(r['2P%']),
    p3m: toNumber(r['3PM']),
    p3a: toNumber(r['3PA']),
    p3Pct: toNumber(r['3P%']),
    ftm: toNumber(r.FTM),
    fta: toNumber(r.FTA),
    tlPct: toNumber(r['TL%']),
    ro: toNumber(r.RO),
    rd: toNumber(r.RD),
    rebTot: toNumber(r.REB_Tot),
    rebEquipo: toNumber(r.REB_Equipo),
    ast: toNumber(r.AST),
    tov: toNumber(r.TOV),
    rob: toNumber(r.ROB),
    tap: toNumber(r.TAP),
    fp: toNumber(r.FP),
    fr: toNumber(r.FR),
    ptsPintura: toNumber(r.PTS_Pintura),
    ptsTrasPerdida: toNumber(r.PTS_Tras_Perdida),
    pts2daOportunidad: toNumber(r.PTS_2da_Oportunidad),
    ptsContraataque: toNumber(r.PTS_Contraataque),
    ptsBanco: toNumber(r.PTS_Banco),
    maxVentaja: toNumber(r.Max_Ventaja),
    maxRacha: toNumber(r.Max_Racha),
    minGanando: toNumber(r.Min_Ganando),
    posesionesEst: toNumber(r.Posesiones_Est),
    efgPct: toNumber(r['eFG%']),
    tsPct: toNumber(r['TS%']),
    tovPct: toNumber(r['TOV%']),
    orbPct: toNumber(r['ORB%']),
    drbPct: toNumber(r['DRB%']),
    ftr: toNumber(r.FTr),
    p3Ar: toNumber(r['3PAr']),
    astPct: toNumber(r['AST%']),
    ortg: toNumber(r.ORtg),
    drtg: toNumber(r.DRtg),
    netRtg: toNumber(r.NetRtg),
    eff: toNumber(r.EFF),
  }));

  const boxscoreJugadores: PlayerGameStat[] = readCsvRows(
    dir,
    'boxscore_jugadores.csv'
  ).map((r) => ({
    gameId: toNumber(r.ID_Partido),
    fecha: r.Fecha ?? '',
    equipo: r.Equipo ?? '',
    rival: r.Rival ?? '',
    condicion: r.Condicion === 'Local' ? 'Local' : 'Visitante',
    jugador: r.Jugador ?? '',
    camiseta: r.Camiseta ?? '',
    posicion: r.Posicion ?? '',
    titular: toNumber(r.Titular) === 1,
    min: round(parseMin(r.MIN), 2),
    pts: toNumber(r.PTS),
    fgm: toNumber(r.FGM),
    fga: toNumber(r.FGA),
    tcPct: toNumber(r['TC%']),
    p2m: toNumber(r['2PM']),
    p2a: toNumber(r['2PA']),
    p2Pct: toNumber(r['2P%']),
    p3m: toNumber(r['3PM']),
    p3a: toNumber(r['3PA']),
    p3Pct: toNumber(r['3P%']),
    ftm: toNumber(r.FTM),
    fta: toNumber(r.FTA),
    tlPct: toNumber(r['TL%']),
    ro: toNumber(r.RO),
    rd: toNumber(r.RD),
    reb: toNumber(r.REB),
    ast: toNumber(r.AST),
    tov: toNumber(r.TOV),
    rob: toNumber(r.ROB),
    tap: toNumber(r.TAP),
    tapRec: toNumber(r.TAP_Rec),
    fp: toNumber(r.FP),
    fr: toNumber(r.FR),
    ptsPintura: toNumber(r.PTS_Pintura),
    pts2daOp: toNumber(r.PTS_2da_Op),
    ptsContraataque: toNumber(r.PTS_Contraataque),
    plusMinus: toNumber(r.PlusMinus),
    eff: toNumber(r.EFF),
    efgPct: toNumber(r['eFG%']),
    tsPct: toNumber(r['TS%']),
  }));

  const gameTeamsMap = new Map<number, { local: string; visitante: string }>();
  for (const g of partidos) {
    gameTeamsMap.set(g.id, { local: g.local, visitante: g.visitante });
  }

  const shotChartZonas: ShotRecord[] = readCsvRows(
    dir,
    'shot_chart_zonas.csv'
  ).map((r) => {
    const gameId = toNumber(r.ID_Partido);
    const equipo = r.Equipo ?? '';
    const gt = gameTeamsMap.get(gameId);
    const defenderTeam = gt
      ? equipo === gt.local
        ? gt.visitante
        : gt.local
      : undefined;
    return {
      gameId,
      fecha: r.Fecha ?? '',
      equipo,
      jugador: r.Jugador ?? '',
      camiseta: r.Camiseta ?? '',
      periodo: toNumber(r.Periodo, 1),
      tipo: r.Tipo === '3pt' ? '3pt' : '2pt',
      subtipo: r.Subtipo ?? '',
      anotado: toNumber(r.Anotado) === 1,
      x: toNumber(r.X),
      y: toNumber(r.Y),
      actionNumber: toNumber(r.ActionNumber),
      jugadorCompleto: r.Jugador_Completo ?? r.Jugador ?? '',
      zona: (r.Zona ?? 'Media Distancia') as FibaZone,
      distM: toNumber(r.Dist_M),
      puntosTiro: toNumber(r.Puntos_Tiro, r.Tipo === '3pt' ? 3 : 2),
      defenderTeam,
    };
  });

  const pbp: PbpEvent[] = readCsvRows(dir, 'pbp.csv').map((r) => ({
    gameId: toNumber(r.ID_Partido),
    periodo: toNumber(r.Periodo, 1),
    reloj: r.Reloj ?? '00:00',
    scoreLocal: toNumber(r.Score_Local),
    scoreVisita: toNumber(r.Score_Visita),
    ventaja: toNumber(r.Ventaja),
    equipo: r.Equipo ?? '',
    jugador: r.Jugador ?? '',
    camiseta: r.Camiseta ?? '',
    accion: r.Accion ?? '',
    subtipo: r.Subtipo ?? '',
    exito: toNumber(r.Exito),
    qualifiers: r.Qualifiers ?? '',
    actionNumber: toNumber(r.ActionNumber),
  }));

  const quintetos: LineupStat[] = readCsvRows(dir, 'quintetos.csv').map((r) => ({
    equipo: r.Equipo ?? '',
    quinteto: r.Quinteto ?? '',
    min: toNumber(r.MIN),
    ptsFavor: toNumber(r.PTS_Favor),
    ptsContra: toNumber(r.PTS_Contra),
    plusMinus: toNumber(r.PlusMinus),
    ortg: toNumber(r.ORtg),
    drtg: toNumber(r.DRtg),
    netRtg: toNumber(r.NetRtg),
    drbPct: toNumber(r['DRB%']),
    minClutch: toNumber(r.MIN_Clutch),
    pmClutch: toNumber(r.PM_Clutch),
  }));

  const conexionesAsistencias: AssistPair[] = readCsvRows(
    dir,
    'conexiones_asistencias.csv'
  ).map((r) => ({
    equipo: r.Equipo ?? '',
    asistente: r.Asistente ?? '',
    anotador: r.Anotador ?? '',
    asistencias: toNumber(r.Asistencias),
    pt2: toNumber(r['2PT']),
    pt3: toNumber(r['3PT']),
  }));

  const tendenciasPbpEquipo: TeamPbpTrend[] = readCsvRows(
    dir,
    'tendencias_pbp_equipo.csv'
  ).map((r) => ({
    equipo: r.Equipo ?? '',
    atoPosesiones: toNumber(r.ATO_Posesiones),
    atoPuntos: toNumber(r.ATO_Puntos),
    atoPpp: toNumber(r.ATO_PPP),
    tovTotales: toNumber(r.TOV_Totales),
    tovPelotaViva: toNumber(r.TOV_Pelota_Viva),
    tovVivaPct: toNumber(r['TOV_Viva%']),
    clutchMin: toNumber(r.Clutch_MIN),
    clutchPm: toNumber(r.Clutch_PM),
    p2AsistPct: toNumber(r['2P_Asist%']),
    p3AsistPct: toNumber(r['3P_Asist%']),
  }));

  const tirosAsistidosJugador: PlayerAssistedSplit[] = readCsvRows(
    dir,
    'tiros_asistidos_jugador.csv'
  ).map((r) => ({
    equipo: r.Equipo ?? '',
    jugador: r.Jugador ?? '',
    p2Conv: toNumber(r['2P_Conv']),
    p2Asist: toNumber(r['2P_Asist']),
    p2AsistPct: toNumber(r['2P_Asist%']),
    p3Conv: toNumber(r['3P_Conv']),
    p3Asist: toNumber(r['3P_Asist']),
    p3AsistPct: toNumber(r['3P_Asist%']),
    tirosGtExcluidos: toNumber(r.Tiros_GT_Excluidos),
  }));

  const zonasLigaBenchmark: ZoneBenchmark[] = readCsvRows(
    dir,
    'zonas_liga_benchmark.csv'
  ).map((r) => ({
    zona: r.Zona as FibaZone,
    intentos: toNumber(r.Intentos),
    convertidos: toNumber(r.Convertidos),
    puntos: toNumber(r.Puntos),
    frecLigaPct: toNumber(r['Frec_Liga%']),
    fgLigaPct: toNumber(r['FG_Liga%']),
    ppsLiga: toNumber(r.PPS_Liga),
  }));

  const zonasPorEquipo: ZoneProfile[] = readCsvRows(
    dir,
    'zonas_por_equipo.csv'
  ).map((r) => ({
    equipo: r.Equipo ?? '',
    zona: r.Zona as FibaZone,
    intentos: toNumber(r.Intentos),
    convertidos: toNumber(r.Convertidos),
    puntos: toNumber(r.Puntos),
    totalIntentos: toNumber(r.Tot_Equipo),
    frecLigaPct: toNumber(r['Frec_Liga%']),
    fgLigaPct: toNumber(r['FG_Liga%']),
    ppsLiga: toNumber(r.PPS_Liga),
    frecPct: toNumber(r['Frec%']),
    fgPct: toNumber(r['FG%']),
    pps: toNumber(r.PPS),
    difFgVsLub: toNumber(r['Dif_FG%_vs_LUB']),
  }));

  const zonasPorJugador: ZoneProfile[] = readCsvRows(
    dir,
    'zonas_por_jugador.csv'
  ).map((r) => ({
    equipo: r.Equipo ?? '',
    jugador: r.Jugador ?? '',
    zona: r.Zona as FibaZone,
    intentos: toNumber(r.Intentos),
    convertidos: toNumber(r.Convertidos),
    puntos: toNumber(r.Puntos),
    totalIntentos: toNumber(r.Tot_Jugador),
    frecLigaPct: toNumber(r['Frec_Liga%']),
    fgLigaPct: toNumber(r['FG_Liga%']),
    ppsLiga: toNumber(r.PPS_Liga),
    frecPct: toNumber(r['Frec%']),
    fgPct: toNumber(r['FG%']),
    pps: toNumber(r.PPS),
    difFgVsLub: toNumber(r['Dif_FG%_vs_LUB']),
  }));

  // Load optional schedule master CSV (partidos_lub_26_27.csv) from parent folder
  const schedulePath = path.resolve(dir, '..', 'partidos_lub_26_27.csv');
  const scheduleGames = fs.existsSync(schedulePath)
    ? (
        parse(fs.readFileSync(schedulePath, 'utf8'), {
          columns: true,
          skip_empty_lines: true,
          bom: true,
          trim: true,
          cast: false,
        }) as Record<string, string>[]
      ).map((r) => ({
        id: toNumber(r.ID_Partido),
        fecha: r.Fecha ?? '',
        fase: r.Fase ?? '',
        local: r.Local ?? '',
        visitante: r.Visitante ?? '',
        resultadoOHora: r.Resultado_o_Hora ?? '',
        estado: r.Estado ?? '',
        sede: r.Sede ?? '',
        urlPartido: r.URL_Partido ?? '',
      }))
    : [];

  cachedBundle = {
    partidos,
    scheduleGames,
    equiposPorPartido,
    boxscoreJugadores,
    shotChartZonas,
    pbp,
    quintetos,
    conexionesAsistencias,
    tendenciasPbpEquipo,
    tirosAsistidosJugador,
    zonasLigaBenchmark,
    zonasPorEquipo,
    zonasPorJugador,
    loadedAt: new Date().toISOString(),
    source: 'csv',
  };
  cachedDir = dir;
  return cachedBundle;
}

export function invalidateCsvCache(): void {
  cachedBundle = null;
  cachedDir = null;
}
