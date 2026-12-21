import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadCsvDataset } from '@/lib/csv/loader';
import { runChampionshipSimulation } from '@/lib/analytics/championship';

describe('Full LUB 26/27 Championship Simulator', () => {
  it('simulates Clasificatorio (132), Liguilla (30), Reclasificatorio (30), and Playoffs Bo5/Bo5/Bo7 deterministically', () => {
    const csvDir = path.join(process.cwd(), 'docs/referencia/datos/salida_fubb');
    if (!fs.existsSync(csvDir)) return;
    const bundle = loadCsvDataset(csvDir);

    const r1 = runChampionshipSimulation(bundle, { seed: 777, iterations: 100 });
    const r2 = runChampionshipSimulation(bundle, { seed: 777, iterations: 100 });

    expect(r1.progress.totalClasifGames).toBe(132);
    expect(r1.progress.playedClasifGames + r1.progress.remainingClasifGames).toBe(132);
    expect(r1.progress.liguillaGames).toBe(30);
    expect(r1.progress.reclasifGames).toBe(30);

    expect(r1.sampleRun.clasificatorio.length).toBe(12);
    expect(r1.sampleRun.liguilla.length).toBe(6);
    expect(r1.sampleRun.reclasificatorio.length).toBe(6);
    expect(r1.sampleRun.playoffs.cuartos.length).toBe(4);
    expect(r1.sampleRun.playoffs.semis.length).toBe(2);
    expect(r1.sampleRun.playoffs.final.bestOf).toBe(7);
    expect(r1.sampleRun.playoffs.final.isNeutral).toBe(true);
    expect(r1.sampleRun.playoffs.relegated.length).toBe(2);

    // Determinism
    expect(r1.sampleRun.playoffs.champion).toBe(r2.sampleRun.playoffs.champion);
    expect(r1.probabilities[0].championPct).toBe(r2.probabilities[0].championPct);

    // Probability sum invariants
    const sumChamp = r1.probabilities.reduce((a, b) => a + b.championPct, 0);
    const sumTop6 = r1.probabilities.reduce((a, b) => a + b.top6Pct, 0);
    const sumRel = r1.probabilities.reduce((a, b) => a + b.relegationPct, 0);
    expect(sumChamp).toBeGreaterThan(99);
    expect(sumChamp).toBeLessThan(101);
    expect(sumTop6).toBeGreaterThan(598);
    expect(sumTop6).toBeLessThan(602);
    expect(sumRel).toBeGreaterThan(198);
    expect(sumRel).toBeLessThan(202);
  });
});
