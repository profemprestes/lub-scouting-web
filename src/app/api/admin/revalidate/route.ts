import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getScoutingRepository } from '@/lib/data/repository';

export async function POST() {
  const repo = getScoutingRepository();
  repo.invalidate();
  revalidatePath('/');
  revalidatePath('/equipos/[slug]', 'page');
  revalidatePath('/matchup/[equipoA]/[equipoB]', 'page');
  revalidatePath('/jugadores/[slug]', 'page');
  return NextResponse.json({ ok: true, message: 'Caché invalidada y rutas revalidadas.' });
}
