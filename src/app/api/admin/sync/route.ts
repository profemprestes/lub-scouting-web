import { NextResponse } from 'next/server';
import { z } from 'zod';
import { syncGameToPostgres } from '@/lib/fiba/sync';

const syncSchema = z.object({
  gameId: z.coerce.number().int().positive(),
  fecha: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = syncSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'ID_Partido inválido' },
        { status: 400 }
      );
    }
    if (!process.env.DATABASE_URL) {
      return NextResponse.json(
        {
          error:
            'DATABASE_URL no está configurada. En modo CSV, actualizá los archivos en salida_fubb/ y usá Revalidar caché.',
        },
        { status: 400 }
      );
    }
    const game = await syncGameToPostgres(parsed.data.gameId, {
      fecha: parsed.data.fecha,
    });
    return NextResponse.json({ ok: true, game });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al sincronizar' },
      { status: 500 }
    );
  }
}
