import { NextResponse, type NextRequest } from 'next/server';
import { getScoutingRepository } from '@/lib/data/repository';
import { runMonteCarloSimulation } from '@/lib/analytics/simulator';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ partidoId: string }> }
) {
  const { partidoId } = await context.params;
  const id = Number(partidoId);
  if (!Number.isFinite(id) || id <= 0) {
    return NextResponse.json({ error: 'partidoId inválido' }, { status: 400 });
  }

  const sp = request.nextUrl.searchParams;
  const form = sp.get('form') === 'l5' ? 'l5' : 'sea';
  const homeAdv = sp.has('homeAdv') ? Number(sp.get('homeAdv')) : 2.0;
  const paceOverride = sp.has('pace') ? Number(sp.get('pace')) : undefined;
  const adjHome = sp.has('adjHome') ? Number(sp.get('adjHome')) : 0;
  const adjAway = sp.has('adjAway') ? Number(sp.get('adjAway')) : 0;
  const seed = sp.has('seed') ? Number(sp.get('seed')) : undefined;

  const repo = getScoutingRepository();
  const bundle = await repo.getBundle();
  const result = runMonteCarloSimulation(bundle, {
    gameId: id,
    form,
    homeAdv: Number.isFinite(homeAdv) ? homeAdv : 2.0,
    paceOverride:
      paceOverride !== undefined && Number.isFinite(paceOverride)
        ? paceOverride
        : undefined,
    adjHome: Number.isFinite(adjHome) ? adjHome : 0,
    adjAway: Number.isFinite(adjAway) ? adjAway : 0,
    seed: seed !== undefined && Number.isFinite(seed) ? seed : undefined,
    iterations: 1000,
  });

  if (!result) {
    return NextResponse.json({ error: 'Partido no encontrado' }, { status: 404 });
  }
  return NextResponse.json(result);
}
