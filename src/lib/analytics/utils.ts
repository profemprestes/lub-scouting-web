import type { PlayerGameStat } from '@/lib/types';

/** Quitas administrativas documentadas por la FUBB en el Clasificatorio LUB 26/27 */
export const SANCIONES_LUB_26_27: Record<string, number> = {
  AGUADA: -2,
  'LARRAÑAGA': -3,
};

/** Convierte 'MM:SS' o número a minutos decimales. */
export function parseMin(v: string | number | null | undefined): number {
  if (v === null || v === undefined) return 0;
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  const s = v.trim();
  if (!s) return 0;
  if (s.includes(':')) {
    const [a, b] = s.split(':', 2);
    const min = Number(a);
    const sec = Number(b);
    if (Number.isFinite(min) && Number.isFinite(sec)) {
      return min + sec / 60;
    }
    return 0;
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

/** Convierte reloj 'MM:SS' de PBP a segundos restantes. */
export function parseClockSec(clock: string | null | undefined): number {
  if (!clock) return 0;
  const s = String(clock).trim();
  const parts = s.split(':');
  if (parts.length >= 2) {
    const m = Number(parts[0]);
    const sec = Number(parts[1]);
    if (Number.isFinite(m) && Number.isFinite(sec)) {
      return m * 60 + sec;
    }
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Ordena fechas DD.MM de temporada hemisferio sur (Oct -> Jun).
 * - Si el mes literal es "1" (1 solo dígito, corrupción histórica de Excel), se interpreta como 10.
 * - Los meses 01..07 suman +12 para quedar después de Diciembre (12).
 */
export function sortFechaKey(fechaStr: string): [number, number] {
  const parts = String(fechaStr ?? '').trim().split('.');
  const d = parts[0] && /^\d+$/.test(parts[0]) ? parseInt(parts[0], 10) : 1;
  let m = 10;
  if (parts.length > 1 && /^\d+$/.test(parts[1])) {
    m = parts[1] === '1' ? 10 : parseInt(parts[1], 10);
  }
  const seasonMonth = m <= 7 ? m + 12 : m;
  return [seasonMonth, d];
}

export function compareFecha(a: string, b: string): number {
  const [ma, da] = sortFechaKey(a);
  const [mb, db] = sortFechaKey(b);
  if (ma !== mb) return ma - mb;
  return da - db;
}

export function slugify(text: string): string {
  return String(text ?? '')
    .toLowerCase()
    .trim()
    .replace(/[áàäâ]/g, 'a')
    .replace(/[éèëê]/g, 'e')
    .replace(/[íìïî]/g, 'i')
    .replace(/[óòöô]/g, 'o')
    .replace(/[úùüû]/g, 'u')
    .replace(/ñ/g, 'n')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function playerSlug(team: string, player: string): string {
  return `${slugify(team)}__${slugify(player)}`;
}

export function normLast(fullName: string): string {
  const parts = String(fullName ?? '')
    .trim()
    .toUpperCase()
    .split(/\s+/);
  return parts.length > 0 ? parts[parts.length - 1] : '';
}

export function normInitial(name: string): string {
  const s = String(name ?? '').trim().toUpperCase();
  return s.length > 0 ? s[0] : '';
}

export function parseCamInt(cam: string | number | null | undefined): number {
  if (cam === null || cam === undefined) return -1;
  let s = String(cam).trim();
  if (s.endsWith('.0')) s = s.slice(0, -2);
  return /^\d+$/.test(s) ? parseInt(s, 10) : -1;
}

export type PlayerLookup = Map<string, string>;

function lookupKey(team: string, middle: string, last: string): string {
  return `${team}||${middle}||${last}`;
}

/**
 * Índice de 3 niveles para resolver nombres abreviados ('J. HUDSON')
 * del PBP / Shot Chart al nombre completo del boxscore ('Ja'heim Hudson'):
 *   1. (equipo, camiseta_int, apellido)
 *   2. (equipo, INI:inicial, apellido)
 *   3. (equipo, -1, apellido)
 */
export function buildPlayerLookup(
  rows: Pick<PlayerGameStat, 'equipo' | 'jugador' | 'camiseta'>[]
): PlayerLookup {
  const lookup: PlayerLookup = new Map();
  for (const r of rows) {
    const tm = String(r.equipo ?? '').trim();
    const full = String(r.jugador ?? '').trim();
    if (!tm || !full) continue;
    const last = normLast(full);
    const ini = normInitial(full);
    const c = parseCamInt(r.camiseta);
    if (c >= 0) {
      lookup.set(lookupKey(tm, String(c), last), full);
    }
    if (ini) {
      lookup.set(lookupKey(tm, `INI:${ini}`, last), full);
    }
    lookup.set(lookupKey(tm, '-1', last), full);
  }
  return lookup;
}

export function resolveFullName(
  team: string,
  pbpPlayer: string | null | undefined,
  cam: string | number | null | undefined,
  lookup: PlayerLookup
): string {
  const raw = String(pbpPlayer ?? '').trim();
  if (!raw) return '';
  const tm = String(team ?? '').trim();
  const last = normLast(raw);
  const ini = normInitial(raw);
  const c = parseCamInt(cam);

  if (c >= 0) {
    const byCam = lookup.get(lookupKey(tm, String(c), last));
    if (byCam) return byCam;
  }
  if (ini) {
    const byIni = lookup.get(lookupKey(tm, `INI:${ini}`, last));
    if (byIni) return byIni;
  }
  const byLast = lookup.get(lookupKey(tm, '-1', last));
  if (byLast) return byLast;
  return raw;
}

export function round(value: number, decimals = 2): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function safeDiv(num: number, den: number, fallback = 0): number {
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return fallback;
  return num / den;
}

export function toNumber(v: unknown, fallback = 0): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : fallback;
  if (v === null || v === undefined) return fallback;
  const s = String(v).trim().replace(',', '.');
  if (!s) return fallback;
  const n = Number(s);
  return Number.isFinite(n) ? n : fallback;
}
