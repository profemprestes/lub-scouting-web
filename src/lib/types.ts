export const CANONICAL_TEAMS = [
  'AGUADA',
  'ATENAS',
  'BIGUA',
  'D SPORTING',
  'GOES',
  'HEBRAICA Y MACABI',
  'LARRAÑAGA',
  'MALVIN',
  'NACIONAL',
  'PEÑAROL',
  'UNION ATLETICA',
  'URUNDAY UNIVERSITARIO',
] as const;

export type CanonicalTeam = (typeof CANONICAL_TEAMS)[number];

export type FibaZone =
  | 'Aro / Zona Restringida'
  | 'Pintura No Restringida'
  | 'Media Distancia'
  | 'Triple Esquina'
  | 'Triple Frontal / 45°';

export const FIBA_ZONES: readonly FibaZone[] = [
  'Aro / Zona Restringida',
  'Pintura No Restringida',
  'Media Distancia',
  'Triple Esquina',
  'Triple Frontal / 45°',
] as const;

export interface GameRecord {
  id: number;
  fecha: string;
  fase: string;
  sede: string;
  local: string;
  codLocal: string;
  ptsLocal: number;
  visitante: string;
  codVisitante: string;
  ptsVisitante: number;
  dtLocal: string;
  dtVisitante: string;
  q1Local: number;
  q1Visita: number;
  q2Local: number;
  q2Visita: number;
  q3Local: number;
  q3Visita: number;
  q4Local: number;
  q4Visita: number;
  otLocal: number;
  otVisita: number;
  enOt: boolean;
  cambiosLiderazgo: number;
  empates: number;
  arbitro1: string;
  arbitro2: string;
  arbitro3: string;
  urlPartido: string;
}

export interface TeamGameStat {
  gameId: number;
  fecha: string;
  condicion: 'Local' | 'Visitante';
  equipo: string;
  codigo: string;
  rival: string;
  gano: boolean;
  pts: number;
  ptsRival: number;
  dif: number;
  fgm: number;
  fga: number;
  tcPct: number;
  p2m: number;
  p2a: number;
  p2Pct: number;
  p3m: number;
  p3a: number;
  p3Pct: number;
  ftm: number;
  fta: number;
  tlPct: number;
  ro: number;
  rd: number;
  rebTot: number;
  rebEquipo: number;
  ast: number;
  tov: number;
  rob: number;
  tap: number;
  fp: number;
  fr: number;
  ptsPintura: number;
  ptsTrasPerdida: number;
  pts2daOportunidad: number;
  ptsContraataque: number;
  ptsBanco: number;
  maxVentaja: number;
  maxRacha: number;
  minGanando: number;
  posesionesEst: number;
  efgPct: number;
  tsPct: number;
  tovPct: number;
  orbPct: number;
  drbPct: number;
  ftr: number;
  p3Ar: number;
  astPct: number;
  ortg: number;
  drtg: number;
  netRtg: number;
  eff: number;
}

export interface PlayerGameStat {
  gameId: number;
  fecha: string;
  equipo: string;
  rival: string;
  condicion: 'Local' | 'Visitante';
  jugador: string;
  camiseta: string;
  posicion: string;
  titular: boolean;
  min: number;
  pts: number;
  fgm: number;
  fga: number;
  tcPct: number;
  p2m: number;
  p2a: number;
  p2Pct: number;
  p3m: number;
  p3a: number;
  p3Pct: number;
  ftm: number;
  fta: number;
  tlPct: number;
  ro: number;
  rd: number;
  reb: number;
  ast: number;
  tov: number;
  rob: number;
  tap: number;
  tapRec: number;
  fp: number;
  fr: number;
  ptsPintura: number;
  pts2daOp: number;
  ptsContraataque: number;
  plusMinus: number;
  eff: number;
  efgPct: number;
  tsPct: number;
}

export interface ShotRecord {
  gameId: number;
  fecha: string;
  equipo: string;
  jugador: string;
  camiseta: string;
  periodo: number;
  tipo: '2pt' | '3pt';
  subtipo: string;
  anotado: boolean;
  x: number;
  y: number;
  actionNumber: number;
  jugadorCompleto: string;
  zona: FibaZone;
  distM: number;
  puntosTiro: number;
  defenderTeam?: string;
  isAssisted?: boolean;
  isGarbageTime?: boolean;
}

export interface PbpEvent {
  gameId: number;
  periodo: number;
  reloj: string;
  scoreLocal: number;
  scoreVisita: number;
  ventaja: number;
  equipo: string;
  jugador: string;
  camiseta: string;
  accion: string;
  subtipo: string;
  exito: number;
  qualifiers: string;
  actionNumber: number;
}

export interface LineupStat {
  equipo: string;
  quinteto: string;
  min: number;
  ptsFavor: number;
  ptsContra: number;
  plusMinus: number;
  ortg: number;
  drtg: number;
  netRtg: number;
  drbPct: number;
  minClutch: number;
  pmClutch: number;
}

export interface AssistPair {
  equipo: string;
  asistente: string;
  anotador: string;
  asistencias: number;
  pt2: number;
  pt3: number;
}

export interface TeamPbpTrend {
  equipo: string;
  atoPosesiones: number;
  atoPuntos: number;
  atoPpp: number;
  tovTotales: number;
  tovPelotaViva: number;
  tovVivaPct: number;
  clutchMin: number;
  clutchPm: number;
  p2AsistPct: number;
  p3AsistPct: number;
}

export interface PlayerAssistedSplit {
  equipo: string;
  jugador: string;
  p2Conv: number;
  p2Asist: number;
  p2AsistPct: number;
  p3Conv: number;
  p3Asist: number;
  p3AsistPct: number;
  tirosGtExcluidos: number;
}

export interface ZoneBenchmark {
  zona: FibaZone;
  intentos: number;
  convertidos: number;
  puntos: number;
  frecLigaPct: number;
  fgLigaPct: number;
  ppsLiga: number;
}

export interface ZoneProfile {
  equipo: string;
  jugador?: string;
  zona: FibaZone;
  intentos: number;
  convertidos: number;
  puntos: number;
  totalIntentos: number;
  frecLigaPct: number;
  fgLigaPct: number;
  ppsLiga: number;
  frecPct: number;
  fgPct: number;
  pps: number;
  difFgVsLub: number;
}

export interface DefensiveZoneProfile {
  equipo: string;
  zona: FibaZone;
  intentos: number;
  convertidos: number;
  puntos: number;
  totalIntentos: number;
  frecLigaPct: number;
  fgLigaPct: number;
  ppsLiga: number;
  oppFrecPct: number;
  oppFgPct: number;
  oppPps: number;
  difOppFgVsLub: number;
  difOppFrecVsLub: number;
}

export interface ShotQualitySummary {
  attempts: number;
  made: number;
  points: number;
  fgPct: number;
  efgPct: number;
  pps: number;
  xFgPct: number;
  xEfgPct: number;
  xPps: number;
  shotMakingFg: number;
  shotMakingPps: number;
  deltaEfgPct: number;
  pointsOverExpected: number;
  quadrant:
    | 'Élite'
    | 'Buena selección / frío'
    | 'Tiros difíciles / caliente'
    | 'Baja selección y ejecución';
}

export interface OnOffImpact {
  equipo: string;
  jugador: string;
  gamesPlayed: number;
  gamesAbsent: number;
  minOn: number;
  minOff: number;
  possOn: number;
  possOff: number;
  ortgOn: number;
  drtgOn: number;
  netRtgOn: number;
  ortgOff: number;
  drtgOff: number;
  netRtgOff: number;
  deltaOrtg: number;
  deltaDrtg: number;
  deltaNetRtg: number;
  lowSample: boolean;
  starterCollinearityPct: number;
}

export type ArchetypeLabel =
  | 'Creador Primario'
  | 'Anotador con Balón'
  | 'Stretch Big'
  | 'Interior Finalizador / Rim Runner'
  | 'Tirador Especialista (C&S)'
  | '3&D / Especialista Perimetral'
  | 'Conector / Rol Híbrido'
  | 'Muestra en desarrollo';

export interface ArchetypeResult {
  label: ArchetypeLabel;
  description: string;
  validSample: boolean;
}

export interface ScheduledGame {
  id: number;
  fecha: string;
  fase: string;
  local: string;
  visitante: string;
  resultadoOHora: string;
  estado: 'Finalizado' | 'Programado' | string;
  sede: string;
  urlPartido: string;
}

export interface DatasetBundle {
  partidos: GameRecord[];
  scheduleGames?: ScheduledGame[];
  equiposPorPartido: TeamGameStat[];
  boxscoreJugadores: PlayerGameStat[];
  shotChartZonas: ShotRecord[];
  pbp: PbpEvent[];
  quintetos: LineupStat[];
  conexionesAsistencias: AssistPair[];
  tendenciasPbpEquipo: TeamPbpTrend[];
  tirosAsistidosJugador: PlayerAssistedSplit[];
  zonasLigaBenchmark: ZoneBenchmark[];
  zonasPorEquipo: ZoneProfile[];
  zonasPorJugador: ZoneProfile[];
  loadedAt: string;
  source: 'csv' | 'postgres';
}

export interface TeamStandingRow {
  equipo: string;
  slug: string;
  pj: number;
  pg: number;
  pp: number;
  ptsDeportivos: number;
  sancion: number;
  ptsAjustados: number;
  ptsFavor: number;
  ptsContra: number;
  difPts: number;
  pace: number;
  ortg: number;
  drtg: number;
  netRtg: number;
  efgPct: number;
  tsPct: number;
  tovPct: number;
  orbPct: number;
  drbPct: number;
  ftr: number;
  p3Ar: number;
  p3Pct: number;
  p3a: number;
  l5Record: string;
  l5Results: ('V' | 'D')[];
  l5NetRtg: number;
}

export interface AggregatedMetrics {
  pj: number;
  pg: number;
  pp: number;
  pts: number;
  ptsRival: number;
  fgm: number;
  fga: number;
  p2m: number;
  p2a: number;
  p3m: number;
  p3a: number;
  ftm: number;
  fta: number;
  ro: number;
  rd: number;
  oppRo: number;
  oppRd: number;
  ast: number;
  tov: number;
  rob: number;
  tap: number;
  fp: number;
  fr: number;
  poss: number;
  pace: number;
  ptsPintura: number;
  ptsTrasPerdida: number;
  pts2daOportunidad: number;
  ptsContraataque: number;
  ptsBanco: number;
  tcPct: number;
  p2Pct: number;
  p3Pct: number;
  tlPct: number;
  efgPct: number;
  tsPct: number;
  tovPct: number;
  tovPctOliver: number;
  orbPct: number;
  drbPct: number;
  ftr: number;
  p3Ar: number;
  astPct: number;
  ortg: number;
  drtg: number;
  netRtg: number;
  eff: number;
  oppEfgPct: number;
  oppTovPct: number;
  oppFtr: number;
  oppOrbPct: number;
}

export interface PlayerSummary {
  slug: string;
  equipo: string;
  teamSlug: string;
  jugador: string;
  camiseta: string;
  posicion: string;
  pj: number;
  titularPj: number;
  minTot: number;
  minPj: number;
  ptsTot: number;
  ptsPj: number;
  rebTot: number;
  rebPj: number;
  astTot: number;
  astPj: number;
  tovTot: number;
  robTot: number;
  tapTot: number;
  fpTot: number;
  roTot: number;
  rdTot: number;
  fgm: number;
  fga: number;
  p2m: number;
  p2a: number;
  p3m: number;
  p3a: number;
  ftm: number;
  fta: number;
  effTot: number;
  effPj: number;
  plusMinusTot: number;
  // Weighted shooting
  tcPct: number;
  p2Pct: number;
  p3Pct: number;
  tlPct: number;
  efgPct: number;
  tsPct: number;
  p3Ar: number;
  ftr: number;
  tovPct: number;
  // Per-40
  pts40: number;
  reb40: number;
  ast40: number;
  ro40: number;
  rob40: number;
  tap40: number;
  fp40: number;
  tov40: number;
  uso40: number;
  // Context & L5
  l5Pj: number;
  l5MinPj: number;
  l5PtsPj: number;
  l5RebPj: number;
  l5AstPj: number;
  l5TsPct: number;
  rotationAlert: 'up' | 'down' | 'new' | null;
  // Assists & Shots
  pctAsistTotal: number;
  pct2pAsist: number;
  pct3pAsist: number;
  shotQuality: ShotQualitySummary | null;
  onOff: OnOffImpact | null;
  archetype: ArchetypeResult;
  validSample: boolean;
  low3pa: boolean;
}
