import { NextResponse } from 'next/server';
import { getScoutingRepository } from '@/lib/data/repository';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const repo = getScoutingRepository();
  const dossier = await repo.getTeamDossier(slug);
  if (!dossier) {
    return NextResponse.json({ error: 'Equipo no encontrado' }, { status: 404 });
  }
  return NextResponse.json(dossier);
}
