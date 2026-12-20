'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function AdminActions() {
  const router = useRouter();
  const [gameId, setGameId] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRevalidate = async () => {
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch('/api/admin/revalidate', { method: 'POST' });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      setStatus({
        ok: res.ok,
        text: data.message ?? data.error ?? 'Operación completada.',
      });
      router.refresh();
    } catch {
      setStatus({ ok: false, text: 'Error al revalidar caché.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameId.trim()) return;
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch('/api/admin/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId: Number(gameId) }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (res.ok) {
        setStatus({ ok: true, text: `Partido ${gameId} sincronizado correctamente.` });
        setGameId('');
      } else {
        setStatus({ ok: false, text: data.error ?? 'Error en la sincronización.' });
      }
      router.refresh();
    } catch {
      setStatus({ ok: false, text: 'No se pudo conectar con el servidor.' });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  };

  return (
    <div className="space-y-4">
      {status && (
        <div
          role="alert"
          className={`rounded-md px-3 py-2 text-xs font-semibold ${
            status.ok
              ? 'bg-[#CCFBF1] text-[#0F766E]'
              : 'bg-[#FEE2E2] text-[#B91C1C]'
          }`}
        >
          {status.text}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <form onSubmit={handleSync} className="sheet-card p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
            Sincronizar Partido (FIBA LiveStats)
          </h2>
          <p className="text-xs text-[var(--mute)]">
            Descarga e indexa un partido puntual por su <code>ID_Partido</code>.
          </p>
          <div className="flex gap-2">
            <input
              type="number"
              value={gameId}
              onChange={(e) => setGameId(e.target.value)}
              placeholder="Ej. 2919661"
              className="flex-1 rounded-md border border-[var(--hair)] bg-white px-3 py-1.5 text-sm tabular-nums"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-md bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              Sincronizar
            </button>
          </div>
        </form>

        <div className="sheet-card p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
            Caché y Sesión
          </h2>
          <p className="text-xs text-[var(--mute)]">
            Recarga los datos desde la fuente activa y actualiza todas las vistas.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRevalidate}
              disabled={loading}
              className="rounded-md border border-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] cursor-pointer"
            >
              Revalidar caché
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-md border border-[var(--hair)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-2)] hover:bg-slate-100 cursor-pointer"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
