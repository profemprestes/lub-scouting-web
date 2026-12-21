import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildPlayerLookup,
  calcEfgPct,
  calcEstimatedGamePossessions,
  calcOrbPct,
  classifyArchetype,
  classifyFibaShot,
  compareFecha,
  computePercentile,
  computeShotQuality,
  resolveFullName,
  round,
  runPbpStateMachine,
  sortFechaKey,
} from '@/lib/analytics';
import { parseFibaGameJson } from '@/lib/fiba/parser';
import type { GameRecord, PbpEvent, PlayerGameStat, ZoneBenchmark } from '@/lib/types';

const GOLDEN_BENCHMARK: ZoneBenchmark[] = [
  { zona: 'Aro / Zona Restringida', intentos: 3198, convertidos: 2013, puntos: 4026, frecLigaPct: 32.1, fgLigaPct: 62.9, ppsLiga: 1.26 },
  { zona: 'Pintura No Restringida', intentos: 1736, convertidos: 694, puntos: 1388, frecLigaPct: 17.4, fgLigaPct: 40.0, ppsLiga: 0.8 },
  { zona: 'Media Distancia', intentos: 974, convertidos: 310, puntos: 620, frecLigaPct: 9.8, fgLigaPct: 31.8, ppsLiga: 0.64 },
  { zona: 'Triple Esquina', intentos: 778, convertidos: 270, puntos: 810, frecLigaPct: 7.8, fgLigaPct: 34.7, ppsLiga: 1.04 },
  { zona: 'Triple Frontal / 45°', intentos: 3269, convertidos: 1068, puntos: 3204, frecLigaPct: 32.8, fgLigaPct: 32.7, ppsLiga: 0.98 },
];

describe('LUB 26/27 Analytics Engine (Golden Fixtures)', () => {
  it('reproduces game 2919661 (BIGUA 92 - 86 HEBRAICA Y MACABI) exact Oliver formulas', () => {
    const poss = calcEstimatedGamePossessions(
      { fgm: 32, fga: 73, fta: 22, ro: 15, tov: 6, oppRd: 25 },
      { fgm: 33, fga: 77, fta: 17, ro: 17, tov: 5, oppRd: 29 }
    );
    expect(poss).toBe(72.15);
    const ortg = round((92 / poss) * 100, 2);
    const drtg = round((86 / poss) * 100, 2);
    expect(ortg).toBe(127.51);
    expect(drtg).toBe(119.2);
    expect(round(ortg - drtg, 2)).toBe(8.31);
    expect(calcEfgPct(32, 7, 73)).toBe(48.63);
    expect(calcOrbPct(15, 25)).toBe(37.5);
  });

  it('classifies the 5 FIBA zones accurately including golden shot and x > 50 folding', () => {
    // Golden shot: Tipo="3pt", X=33.240001678467, Y=60.889999389648 -> Triple Frontal / 45°, 7.9m
    const golden = classifyFibaShot(33.240001678467, 60.889999389648, '3pt');
    expect(golden.zone).toBe('Triple Frontal / 45°');
    expect(golden.distM).toBe(7.9);
    expect(golden.puntosTiro).toBe(3);

    // Folding symmetry: x > 50
    const folded = classifyFibaShot(100 - 33.240001678467, 100 - 60.889999389648, '3pt');
    expect(folded.zone).toBe('Triple Frontal / 45°');
    expect(folded.distM).toBe(7.9);

    // Corner 3s (left and right)
    expect(classifyFibaShot(5, 3, '3pt').zone).toBe('Triple Esquina');
    expect(classifyFibaShot(5, 97, '3pt').zone).toBe('Triple Esquina');

    // Restricted area / rim
    expect(classifyFibaShot(6, 50, '2pt').zone).toBe('Aro / Zona Restringida');

    // Non-restricted paint
    expect(classifyFibaShot(14, 50, '2pt').zone).toBe('Pintura No Restringida');

    // Mid-range
    expect(classifyFibaShot(18, 20, '2pt').zone).toBe('Media Distancia');
  });

  it('sorts DD.MM southern hemisphere dates correctly and repairs Excel "19.1" corruption', () => {
    expect(sortFechaKey('19.10')).toEqual([10, 19]);
    expect(sortFechaKey('19.1')).toEqual([10, 19]);
    expect(sortFechaKey('05.02')).toEqual([14, 5]);
    expect(compareFecha('19.10', '15.12')).toBeLessThan(0);
    expect(compareFecha('15.12', '05.02')).toBeLessThan(0);
    expect(compareFecha('19.10', '05.02')).toBeLessThan(0);
  });

  it('resolves abbreviated names via 3-tier lookup (jersey+last -> initial+last -> last)', () => {
    const lookup = buildPlayerLookup([
      { equipo: 'BIGUA', jugador: 'Thiago Rodriguez', camiseta: '7' },
      { equipo: 'BIGUA', jugador: 'Mateo Rodriguez', camiseta: '12' },
      { equipo: 'AGUADA', jugador: "Ja'heim Hudson", camiseta: '2' },
    ]);
    expect(resolveFullName('BIGUA', 'T. RODRIGUEZ', '7', lookup)).toBe('Thiago Rodriguez');
    expect(resolveFullName('BIGUA', 'M. RODRIGUEZ', '', lookup)).toBe('Mateo Rodriguez');
    expect(resolveFullName('AGUADA', 'J. HUDSON', '', lookup)).toBe("Ja'heim Hudson");
  });

  it('computes Shot Quality (xFG%, xPPS, Shot Making) against real LUB benchmark', () => {
    const sq = computeShotQuality(
      [
        { zona: 'Aro / Zona Restringida', intentos: 50, convertidos: 35, puntos: 70 },
        { zona: 'Triple Esquina', intentos: 50, convertidos: 20, puntos: 60 },
      ],
      GOLDEN_BENCHMARK
    );
    expect(sq.attempts).toBe(100);
    expect(sq.fgPct).toBe(55.0);
    expect(sq.xFgPct).toBe(48.8);
    expect(sq.xPps).toBe(1.15);
    expect(sq.shotMakingFg).toBe(6.2);
    expect(sq.quadrant).toBe('Élite');
  });

  it('enforces deterministic archetype priority order and PJ < 5 guard', () => {
    const low = classifyArchetype({
      pj: 3, minTot: 60, ast40: 8, uso40: 22, reb40: 4, ro40: 1, rob40: 1,
      threePAr: 30, pctPintura: 40, pctAsistTotal: 30, pct3pAsist: 50, posicion: 'PG',
    });
    expect(low.label).toBe('Muestra en desarrollo');
    expect(low.validSample).toBe(false);

    const creator = classifyArchetype({
      pj: 10, minTot: 250, ast40: 6.5, uso40: 20, reb40: 4, ro40: 0.5, rob40: 1.2,
      threePAr: 35, pctPintura: 30, pctAsistTotal: 35, pct3pAsist: 60, posicion: 'PG',
    });
    expect(creator.label).toBe('Creador Primario');

    const rimRunner = classifyArchetype({
      pj: 10, minTot: 200, ast40: 1.2, uso40: 14, reb40: 9.5, ro40: 3.1, rob40: 0.6,
      threePAr: 2, pctPintura: 80, pctAsistTotal: 75, pct3pAsist: 0, posicion: 'C',
    });
    expect(rimRunner.label).toBe('Interior Finalizador / Rim Runner');
  });

  it('inverts percentile polarity for DRtg/TOV% so teal (P80+) is always good', () => {
    const pop = [100, 105, 110, 115, 120];
    expect(computePercentile(100, pop, true)).toBe(99); // Lowest DRtg = best
    expect(computePercentile(120, pop, true)).toBe(0);  // Highest DRtg = worst
    expect(computePercentile(120, pop, false)).toBe(99); // Highest ORtg = best
  });

  it('handles PBP state machine: live-ball turnover, ATO period reset, and garbage time exclusion', () => {
    const game: GameRecord = {
      id: 1, fecha: '19.10', fase: '', sede: '', local: 'A', codLocal: 'A', ptsLocal: 2,
      visitante: 'B', codVisitante: 'B', ptsVisitante: 0, dtLocal: '', dtVisitante: '',
      q1Local: 0, q1Visita: 0, q2Local: 0, q2Visita: 0, q3Local: 0, q3Visita: 0,
      q4Local: 0, q4Visita: 0, otLocal: 0, otVisita: 0, enOt: false,
      cambiosLiderazgo: 0, empates: 0, arbitro1: '', arbitro2: '', arbitro3: '', urlPartido: '',
    };
    const mkPlayer = (equipo: string, jugador: string, cam: string): PlayerGameStat => ({
      gameId: 1, fecha: '19.10', equipo, rival: equipo === 'A' ? 'B' : 'A',
      condicion: equipo === 'A' ? 'Local' : 'Visitante',
      jugador, camiseta: cam, posicion: '', titular: true, min: 40, pts: 0,
      fgm: 0, fga: 0, tcPct: 0, p2m: 0, p2a: 0, p2Pct: 0, p3m: 0, p3a: 0, p3Pct: 0,
      ftm: 0, fta: 0, tlPct: 0, ro: 0, rd: 0, reb: 0, ast: 0, tov: 0, rob: 0, tap: 0,
      tapRec: 0, fp: 0, fr: 0, ptsPintura: 0, pts2daOp: 0, ptsContraataque: 0,
      plusMinus: 0, eff: 0, efgPct: 0, tsPct: 0,
    });
    const box = [
      ...['A1', 'A2', 'A3', 'A4', 'A5'].map((n, i) => mkPlayer('A', n, String(i + 1))),
      ...['B1', 'B2', 'B3', 'B4', 'B5'].map((n, i) => mkPlayer('B', n, String(i + 1))),
    ];
    const pbp: PbpEvent[] = [
      // Reverse order on purpose to verify ascending sort
      { gameId: 1, periodo: 4, reloj: '01:00', scoreLocal: 90, scoreVisita: 60, ventaja: 30, equipo: 'A', jugador: 'A1', camiseta: '1', accion: '2pt', subtipo: 'layup', exito: 1, qualifiers: '', actionNumber: 40 }, // garbage time!
      { gameId: 1, periodo: 2, reloj: '09:40', scoreLocal: 2, scoreVisita: 0, ventaja: 2, equipo: 'A', jugador: 'A1', camiseta: '1', accion: '2pt', subtipo: 'layup', exito: 1, qualifiers: '', actionNumber: 30 }, // ATO must be reset on period 2!
      { gameId: 1, periodo: 1, reloj: '05:00', scoreLocal: 0, scoreVisita: 0, ventaja: 0, equipo: 'A', jugador: '', camiseta: '', accion: 'timeout', subtipo: 'full', exito: 1, qualifiers: '', actionNumber: 20 },
      { gameId: 1, periodo: 1, reloj: '06:00', scoreLocal: 0, scoreVisita: 0, ventaja: 0, equipo: 'B', jugador: 'B1', camiseta: '1', accion: 'steal', subtipo: '', exito: 1, qualifiers: '', actionNumber: 11 },
      { gameId: 1, periodo: 1, reloj: '06:00', scoreLocal: 0, scoreVisita: 0, ventaja: 0, equipo: 'A', jugador: 'A1', camiseta: '1', accion: 'turnover', subtipo: 'badpass', exito: 1, qualifiers: '', actionNumber: 10 },
    ];
    const out = runPbpStateMachine(pbp, box, [game]);
    const trendA = out.teamTrends.find((t) => t.equipo === 'A')!;
    expect(trendA.tovTotales).toBe(1);
    expect(trendA.tovPelotaViva).toBe(1);
    expect(trendA.atoPosesiones).toBe(0); // Reset on period change!
    const splitA1 = out.playerAssistedSplits.find((s) => s.jugador === 'A1')!;
    expect(splitA1.tirosGtExcluidos).toBe(1);
  });

  it('parses the real FIBA LiveStats sample JSON (2919661.json) if present', () => {
    const samplePath = path.join(
      process.cwd(),
      'docs/referencia/datos/raw_json_muestra/2919661.json'
    );
    if (!fs.existsSync(samplePath)) return;
    const raw = JSON.parse(fs.readFileSync(samplePath, 'utf8'));
    const parsed = parseFibaGameJson(raw, { gameId: 2919661, fecha: '19.10' });
    expect(parsed.game.local).toBe('BIGUA');
    expect(parsed.game.visitante).toBe('HEBRAICA Y MACABI');
    expect(parsed.game.ptsLocal).toBe(92);
    expect(parsed.game.ptsVisitante).toBe(86);
    expect(parsed.teamStats[0].posesionesEst).toBe(72.15);
    expect(parsed.teamStats[0].ortg).toBe(127.51);
    // Verify PBP sorted ascending by actionNumber
    for (let i = 1; i < parsed.pbp.length; i++) {
      expect(parsed.pbp[i].actionNumber).toBeGreaterThanOrEqual(
        parsed.pbp[i - 1].actionNumber
      );
    }
  });
});

import { runMonteCarloSimulation } from '@/lib/analytics/simulator';
import { loadCsvDataset } from '@/lib/csv/loader';

describe('Monte Carlo Simulator (1,000 runs & strict no-leakage backtest)', () => {
  it('is deterministic with fixed seed and runs strict no-leakage backtest on 2919731', () => {
    const csvDir = path.join(process.cwd(), 'docs/referencia/datos/salida_fubb');
    if (!fs.existsSync(csvDir)) return;
    const bundle = loadCsvDataset(csvDir);

    const r1 = runMonteCarloSimulation(bundle, {
      gameId: 2919731,
      seed: 4242,
      iterations: 1000,
    });
    const r2 = runMonteCarloSimulation(bundle, {
      gameId: 2919731,
      seed: 4242,
      iterations: 1000,
    });
    expect(r1).not.toBeNull();
    expect(r2).not.toBeNull();
    expect(r1!.mode).toBe('backtest');
    expect(r1!.excludedGamesCount).toBeGreaterThan(0);
    expect(r1!.runs.length).toBe(1000);
    expect(r1!.summary.homeMeanPts).toBe(r2!.summary.homeMeanPts);
    expect(r1!.summary.homeWinPct).toBe(r2!.summary.homeWinPct);
    expect(r1!.realGame?.ptsLocal).toBe(76);
    expect(r1!.realGame?.ptsVisitante).toBe(96);
    expect(r1!.homePlayers.length).toBe(8);
    expect(r1!.awayPlayers.length).toBe(8);
    expect(r1!.homePlayers[0].minProj).toBeGreaterThan(0);
  });

  it('simulates future scheduled game 2919707 (HEBRAICA Y MACABI vs PEÑAROL)', () => {
    const csvDir = path.join(process.cwd(), 'docs/referencia/datos/salida_fubb');
    if (!fs.existsSync(csvDir)) return;
    const bundle = loadCsvDataset(csvDir);

    const res = runMonteCarloSimulation(bundle, {
      gameId: 2919707,
      seed: 99,
      iterations: 1000,
    });
    expect(res).not.toBeNull();
    expect(res!.mode).toBe('future');
    expect(res!.homeTeam).toBe('HEBRAICA Y MACABI');
    expect(res!.awayTeam).toBe('PEÑAROL');
    expect(res!.excludedGamesCount).toBe(0);
    expect(res!.realGame).toBeNull();
    expect(res!.homePlayers.length).toBe(8);
    expect(res!.awayPlayers.length).toBe(8);
    expect(res!.homePlayers[0].ptsMean).toBeGreaterThan(0);
  });
});

