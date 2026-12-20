import type { ArchetypeResult, PlayerSummary } from '@/lib/types';

export interface ArchetypeInput {
  pj: number;
  minTot: number;
  ast40: number;
  uso40: number;
  reb40: number;
  ro40: number;
  rob40: number;
  threePAr: number;
  pctPintura: number;
  pctAsistTotal: number;
  pct3pAsist: number;
  posicion: string;
  deltaDrtg?: number | null;
}

function isBigPosition(pos: string): boolean {
  const p = String(pos ?? '').toUpperCase();
  return p.includes('PF') || p.includes('C') || p === '4' || p === '5' || p.includes('PIVOT') || p.includes('ALA');
}

/**
 * Capa 5: Arquetipos tácticos deterministas en orden estricto de prioridad.
 * Solo evalúa si PJ >= 5 && MIN_tot >= 75.
 */
export function classifyArchetype(input: ArchetypeInput): ArchetypeResult {
  if (input.pj < 5 || input.minTot < 75) {
    return {
      label: 'Muestra en desarrollo',
      description: 'Menos de 5 PJ o 75 minutos acumulados; rol todavía en observación.',
      validSample: false,
    };
  }

  // 1. Creador Primario
  if (input.ast40 >= 5.0 && (input.uso40 >= 16.0 || input.pctAsistTotal <= 45)) {
    return {
      label: 'Creador Primario',
      description: 'Inicia el ataque y genera ventajas con balón; definir cobertura de PnR.',
      validSample: true,
    };
  }

  // 2. Anotador con Balón
  if (input.uso40 >= 18.0 && input.pctAsistTotal <= 50 && input.ast40 < 5.0) {
    return {
      label: 'Anotador con Balón',
      description: 'Finalizador autónomo de alto volumen; cargar ayudas sobre su mano hábil.',
      validSample: true,
    };
  }

  // 3. Stretch Big
  if ((input.reb40 >= 7.0 || isBigPosition(input.posicion)) && input.threePAr >= 30) {
    return {
      label: 'Stretch Big',
      description: 'Abre la cancha desde posiciones interiores; no hundir al defensor en pick-and-pop.',
      validSample: true,
    };
  }

  // 4. Interior Finalizador / Rim Runner
  if (
    input.pctPintura >= 65 &&
    input.threePAr < 15 &&
    (input.reb40 >= 7.5 || input.ro40 >= 2.2)
  ) {
    return {
      label: 'Interior Finalizador / Rim Runner',
      description: 'Vive cerca del aro, continuaciones y rebote ofensivo; bloquear rebote y cortar lob.',
      validSample: true,
    };
  }

  // 5. Tirador Especialista (C&S)
  if (
    input.threePAr >= 50 &&
    (input.pct3pAsist >= 75 || input.pctAsistTotal >= 70)
  ) {
    return {
      label: 'Tirador Especialista (C&S)',
      description: 'Amenaza de catch-and-shoot; evitar ayudas desde su esquina y closeouts cortos.',
      validSample: true,
    };
  }

  // 6. 3&D / Especialista Perimetral
  const strongDef =
    input.rob40 >= 1.5 ||
    (typeof input.deltaDrtg === 'number' && input.deltaDrtg <= -2.0);
  if (input.threePAr >= 35 && strongDef && input.uso40 < 16.0) {
    return {
      label: '3&D / Especialista Perimetral',
      description: 'Aporta espaciado y defensa en el punto de ataque; atacar en closeout si le falta bote.',
      validSample: true,
    };
  }

  // 7. Conector / Rol Híbrido
  return {
    label: 'Conector / Rol Híbrido',
    description: 'Jugador de pegamento y lectura de ventajas secundarias; revisar su zona caliente.',
    validSample: true,
  };
}

/**
 * Encuentra los N perfiles más similares por distancia euclídea estandarizada
 * sobre (PTS/40, REB/40, AST/40, 3PAr, FTr, TS%, TOV%).
 * Omitido por completo si target.pj < 5.
 */
export function findSimilarPlayers(
  target: PlayerSummary,
  pool: PlayerSummary[],
  limit = 4
): Array<{ player: PlayerSummary; similarity: number }> {
  if (target.pj < 5) return [];
  const valid = pool.filter((p) => p.pj >= 5 && p.minTot >= 75);
  if (valid.length < 2) return [];

  const features = (p: PlayerSummary) => [
    p.pts40,
    p.reb40,
    p.ast40,
    p.p3Ar,
    p.ftr,
    p.tsPct,
    p.tovPct,
  ];

  const dims = 7;
  const means = new Array<number>(dims).fill(0);
  const stds = new Array<number>(dims).fill(1);

  for (const p of valid) {
    const f = features(p);
    for (let i = 0; i < dims; i++) means[i] += f[i];
  }
  for (let i = 0; i < dims; i++) means[i] /= valid.length;

  const vars = new Array<number>(dims).fill(0);
  for (const p of valid) {
    const f = features(p);
    for (let i = 0; i < dims; i++) vars[i] += (f[i] - means[i]) ** 2;
  }
  for (let i = 0; i < dims; i++) {
    stds[i] = Math.sqrt(vars[i] / valid.length) || 1;
  }

  const tf = features(target).map((v, i) => (v - means[i]) / stds[i]);

  return valid
    .filter((p) => p.slug !== target.slug)
    .map((p) => {
      const pf = features(p).map((v, i) => (v - means[i]) / stds[i]);
      let sq = 0;
      for (let i = 0; i < dims; i++) sq += (tf[i] - pf[i]) ** 2;
      const dist = Math.sqrt(sq);
      const similarity = Math.max(0, Math.min(99, Math.round(100 / (1 + dist * 0.45))));
      return { player: p, similarity };
    })
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}
