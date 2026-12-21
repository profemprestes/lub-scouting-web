import { NextResponse, type NextRequest } from 'next/server';
import { getScoutingRepository } from '@/lib/data/repository';
import { runChampionshipSimulation } from '@/lib/analytics/championship';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const form = sp.get('form') === 'l5' ? 'l5' : 'sea';
  const homeAdv = sp.has('homeAdv') ? Number(sp.get('homeAdv')) : 2.0;
  const iterations = sp.has('iterations') ? Number(sp.get('iterations')) : 500;
  const seed = sp.has('seed') ? Number(sp.get('seed')) : undefined;

  const repo = getScoutingRepository();
  const bundle = await repo.getBundle();
  const result = runChampionshipSimulation(bundle, {
    form,
    homeAdv: Number.isFinite(homeAdv) ? homeAdv : 2.0,
    iterations: Number.isFinite(iterations) ? iterations : 500,
    seed: seed !== undefined && Number.isFinite(seed) ? seed : undefined,
  });

  return NextResponse.json(result);
}
