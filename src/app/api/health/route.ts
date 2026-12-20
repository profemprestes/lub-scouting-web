import { NextResponse } from 'next/server';
import { getScoutingRepository } from '@/lib/data/repository';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const repo = getScoutingRepository();
    const bundle = await repo.getBundle();
    return NextResponse.json({
      status: 'ok',
      source: repo.getSource(),
      games: bundle.partidos.length,
      shots: bundle.shotChartZonas.length,
      pbp: bundle.pbp.length,
      loadedAt: bundle.loadedAt,
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: 'error',
        message: err instanceof Error ? err.message : 'Error desconocido',
      },
      { status: 500 }
    );
  }
}
