import type {
  DefensiveZoneProfile,
  FibaZone,
  ShotQualitySummary,
  ShotRecord,
  ZoneBenchmark,
  ZoneProfile,
} from '@/lib/types';
import { FIBA_ZONES } from '@/lib/types';
import { round } from './utils';

export interface MappedShotPoint {
  xf: number;
  yf: number;
  xm: number;
  ym: number;
  distM: number;
}

/**
 * Pliega coordenadas 0..100 a una única media cancha ofensiva FIBA (14m largo × 15m ancho)
 * y calcula la distancia euclídea al centro del aro en (1.575m, 7.5m).
 */
export function foldAndMapToMeters(x: number, y: number): MappedShotPoint {
  const xf = x > 50 ? 100 - x : x;
  const yf = x > 50 ? 100 - y : y;
  const xm = (xf / 50) * 14.0;
  const ym = (yf / 100) * 15.0;
  const distM = Math.hypot(xm - 1.575, ym - 7.5);
  return { xf, yf, xm, ym, distM };
}

/**
 * Clasificación determinista en las 5 zonas FIBA (orden estricto):
 * 1. Si shotType === "3pt" o dist >= 6.65:
 *      xm <= 3.1 && (ym <= 1.5 || ym >= 13.5) -> "Triple Esquina"
 *      resto -> "Triple Frontal / 45°"
 * 2. Si dist <= 1.45 -> "Aro / Zona Restringida"
 * 3. Si xm <= 5.8 && ym >= 5.05 && ym <= 9.95 -> "Pintura No Restringida"
 * 4. Resto -> "Media Distancia"
 */
export function classifyFibaShot(
  x: number,
  y: number,
  shotType: '2pt' | '3pt' | string
): { zone: FibaZone; distM: number; puntosTiro: number } {
  const { xm, ym, distM } = foldAndMapToMeters(x, y);
  const isThree = shotType.toLowerCase() === '3pt' || distM >= 6.65;
  let zone: FibaZone;
  if (isThree) {
    if (xm <= 3.1 && (ym <= 1.5 || ym >= 13.5)) {
      zone = 'Triple Esquina';
    } else {
      zone = 'Triple Frontal / 45°';
    }
  } else if (distM <= 1.45) {
    zone = 'Aro / Zona Restringida';
  } else if (xm <= 5.8 && ym >= 5.05 && ym <= 9.95) {
    zone = 'Pintura No Restringida';
  } else {
    zone = 'Media Distancia';
  }
  const puntosTiro = isThree ? 3 : 2;
  return { zone, distM: round(distM, 1), puntosTiro };
}

/**
 * Capa 3: Calidad de tiro esperada (xFG% / xPPS) y Shot Making 100% auditable
 * contra el benchmark real LUB de las 5 zonas FIBA.
 */
export function computeShotQuality(
  zoneRows: Array<{
    zona: FibaZone;
    intentos: number;
    convertidos: number;
    puntos: number;
  }>,
  benchmarks: ZoneBenchmark[]
): ShotQualitySummary {
  const benchMap = new Map<FibaZone, ZoneBenchmark>();
  for (const b of benchmarks) benchMap.set(b.zona, b);

  let attempts = 0;
  let made = 0;
  let points = 0;
  let xMadeSum = 0;
  let xPointsSum = 0;
  let p3Made = 0;

  for (const r of zoneRows) {
    const b = benchMap.get(r.zona);
    if (!b || r.intentos <= 0) continue;
    attempts += r.intentos;
    made += r.convertidos;
    points += r.puntos;
    xMadeSum += r.intentos * (b.fgLigaPct / 100);
    xPointsSum += r.intentos * b.ppsLiga;
    if (r.zona === 'Triple Esquina' || r.zona === 'Triple Frontal / 45°') {
      p3Made += r.convertidos;
    }
  }

  if (attempts === 0) {
    return {
      attempts: 0,
      made: 0,
      points: 0,
      fgPct: 0,
      efgPct: 0,
      pps: 0,
      xFgPct: 0,
      xEfgPct: 0,
      xPps: 0,
      shotMakingFg: 0,
      shotMakingPps: 0,
      deltaEfgPct: 0,
      pointsOverExpected: 0,
      quadrant: 'Baja selección y ejecución',
    };
  }

  const fgPct = (made / attempts) * 100;
  const efgPct = ((made + 0.5 * p3Made) / attempts) * 100;
  const pps = points / attempts;
  const xFgPct = (xMadeSum / attempts) * 100;
  const xPps = xPointsSum / attempts;
  const xEfgPct = (xPps / 2) * 100;
  const shotMakingFg = fgPct - xFgPct;
  const shotMakingPps = pps - xPps;
  const deltaEfgPct = efgPct - xEfgPct;
  const pointsOverExpected = points - xPointsSum;

  const avgLeaguePps =
    benchmarks.length > 0
      ? benchmarks.reduce((acc, b) => acc + b.intentos * b.ppsLiga, 0) /
        Math.max(
          1,
          benchmarks.reduce((acc, b) => acc + b.intentos, 0)
        )
      : 0.99;

  const highQuality = xPps >= avgLeaguePps;
  const highMaking = shotMakingPps >= 0;

  let quadrant: ShotQualitySummary['quadrant'];
  if (highQuality && highMaking) quadrant = 'Élite';
  else if (highQuality && !highMaking) quadrant = 'Buena selección / frío';
  else if (!highQuality && highMaking) quadrant = 'Tiros difíciles / caliente';
  else quadrant = 'Baja selección y ejecución';

  return {
    attempts,
    made,
    points,
    fgPct: round(fgPct, 1),
    efgPct: round(efgPct, 1),
    pps: round(pps, 2),
    xFgPct: round(xFgPct, 1),
    xEfgPct: round(xEfgPct, 1),
    xPps: round(xPps, 2),
    shotMakingFg: round(shotMakingFg, 1),
    shotMakingPps: round(shotMakingPps, 2),
    deltaEfgPct: round(deltaEfgPct, 1),
    pointsOverExpected: round(pointsOverExpected, 1),
    quadrant,
  };
}

/**
 * Capa 1.1: Calcula las 5 zonas defensivas concedidas al rival por equipo.
 * Dif_OPP_FG%_vs_LUB negativo = buena defensa; positivo = zona vulnerable.
 */
export function computeDefensiveZonesByTeam(
  shots: ShotRecord[],
  gameTeamsMap: Map<number, { local: string; visitante: string }>,
  benchmarks: ZoneBenchmark[]
): Map<string, DefensiveZoneProfile[]> {
  const benchMap = new Map<FibaZone, ZoneBenchmark>();
  for (const b of benchmarks) benchMap.set(b.zona, b);

  const counts = new Map<
    string,
    Map<FibaZone, { intentos: number; convertidos: number; puntos: number }>
  >();

  for (const s of shots) {
    const gt = gameTeamsMap.get(s.gameId);
    const defender =
      s.defenderTeam ||
      (gt ? (s.equipo === gt.local ? gt.visitante : gt.local) : '');
    if (!defender) continue;

    let byZone = counts.get(defender);
    if (!byZone) {
      byZone = new Map();
      counts.set(defender, byZone);
    }
    const cur = byZone.get(s.zona) ?? { intentos: 0, convertidos: 0, puntos: 0 };
    cur.intentos += 1;
    if (s.anotado) cur.convertidos += 1;
    cur.puntos += s.anotado ? s.puntosTiro : 0;
    byZone.set(s.zona, cur);
  }

  const out = new Map<string, DefensiveZoneProfile[]>();
  for (const [equipo, byZone] of counts.entries()) {
    let total = 0;
    for (const v of byZone.values()) total += v.intentos;

    const list: DefensiveZoneProfile[] = FIBA_ZONES.map((zona) => {
      const v = byZone.get(zona) ?? { intentos: 0, convertidos: 0, puntos: 0 };
      const b = benchMap.get(zona);
      const frecLigaPct = b?.frecLigaPct ?? 0;
      const fgLigaPct = b?.fgLigaPct ?? 0;
      const ppsLiga = b?.ppsLiga ?? 0;
      const oppFrecPct = total > 0 ? (v.intentos / total) * 100 : 0;
      const oppFgPct = v.intentos > 0 ? (v.convertidos / v.intentos) * 100 : 0;
      const oppPps = v.intentos > 0 ? v.puntos / v.intentos : 0;
      return {
        equipo,
        zona,
        intentos: v.intentos,
        convertidos: v.convertidos,
        puntos: v.puntos,
        totalIntentos: total,
        frecLigaPct,
        fgLigaPct,
        ppsLiga,
        oppFrecPct: round(oppFrecPct, 1),
        oppFgPct: round(oppFgPct, 1),
        oppPps: round(oppPps, 2),
        difOppFgVsLub: round(oppFgPct - fgLigaPct, 1),
        difOppFrecVsLub: round(oppFrecPct - frecLigaPct, 1),
      };
    });
    out.set(equipo, list);
  }
  return out;
}

export interface ZoneMatchupRow {
  zona: FibaZone;
  attFrecPct: number;
  attFgPct: number;
  attAttempts: number;
  defOppFrecPct: number;
  defOppFgPct: number;
  defAttempts: number;
  fgLigaPct: number;
  frecLigaPct: number;
  ventajaZona: number;
  presionVolumen: number;
  tag: 'Foco prioritario' | 'Zona trampa' | 'Neutro' | 'Baja muestra';
}

/**
 * Capa 1.2: Cruce direccional Ataque A vs Defensa B sobre las 5 zonas FIBA.
 */
export function computeMatchupZones(
  offenseZones: ZoneProfile[],
  defenseZones: DefensiveZoneProfile[]
): ZoneMatchupRow[] {
  const offMap = new Map<FibaZone, ZoneProfile>();
  for (const o of offenseZones) offMap.set(o.zona, o);
  const defMap = new Map<FibaZone, DefensiveZoneProfile>();
  for (const d of defenseZones) defMap.set(d.zona, d);

  return FIBA_ZONES.map((zona) => {
    const o = offMap.get(zona);
    const d = defMap.get(zona);
    const fgLigaPct = o?.fgLigaPct ?? d?.fgLigaPct ?? 0;
    const frecLigaPct = o?.frecLigaPct ?? d?.frecLigaPct ?? 0;
    const attFgPct = o?.fgPct ?? 0;
    const attFrecPct = o?.frecPct ?? 0;
    const attAttempts = o?.intentos ?? 0;
    const defOppFgPct = d?.oppFgPct ?? 0;
    const defOppFrecPct = d?.oppFrecPct ?? 0;
    const defAttempts = d?.intentos ?? 0;

    const ventajaZona = round(
      attFgPct - fgLigaPct + (defOppFgPct - fgLigaPct),
      1
    );
    const presionVolumen = round(
      attFrecPct - frecLigaPct + (defOppFrecPct - frecLigaPct),
      1
    );

    let tag: ZoneMatchupRow['tag'] = 'Neutro';
    if (attAttempts < 20 || defAttempts < 20) {
      tag = 'Baja muestra';
    } else if (ventajaZona >= 3.0) {
      tag = 'Foco prioritario';
    } else if (ventajaZona <= -3.0) {
      tag = 'Zona trampa';
    }

    return {
      zona,
      attFrecPct,
      attFgPct,
      attAttempts,
      defOppFrecPct,
      defOppFgPct,
      defAttempts,
      fgLigaPct,
      frecLigaPct,
      ventajaZona,
      presionVolumen,
      tag,
    };
  });
}
