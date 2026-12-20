import { getScoutingRepository } from '@/lib/data/repository';
import { SANCIONES_LUB_26_27 } from '@/lib/analytics';
import { AdminActions } from '@/components/admin/AdminActions';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const repo = getScoutingRepository();
  const bundle = await repo.getBundle();

  return (
    <div className="space-y-5">
      <section className="sheet-card p-5">
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">
          Panel de Administración
        </h1>
        <p className="mt-1 text-xs text-[var(--mute)] tabular-nums">
          Fuente activa: <strong className="uppercase">{repo.getSource()}</strong> · Última carga:{' '}
          {new Date(bundle.loadedAt).toLocaleString('es-UY')}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
          <div className="rounded-lg bg-[var(--bg-subtle)] p-3">
            <div className="text-xl font-extrabold text-[var(--accent)]">
              {bundle.partidos.length}
            </div>
            <div className="text-[11px] font-semibold uppercase text-[var(--mute)]">
              Partidos
            </div>
          </div>
          <div className="rounded-lg bg-[var(--bg-subtle)] p-3">
            <div className="text-xl font-extrabold text-[var(--ink)]">
              {bundle.boxscoreJugadores.length}
            </div>
            <div className="text-[11px] font-semibold uppercase text-[var(--mute)]">
              Boxscore filas
            </div>
          </div>
          <div className="rounded-lg bg-[var(--bg-subtle)] p-3">
            <div className="text-xl font-extrabold text-[var(--ink)]">
              {bundle.shotChartZonas.length}
            </div>
            <div className="text-[11px] font-semibold uppercase text-[var(--mute)]">
              Tiros zonificados
            </div>
          </div>
          <div className="rounded-lg bg-[var(--bg-subtle)] p-3">
            <div className="text-xl font-extrabold text-[var(--ink)]">
              {bundle.pbp.length}
            </div>
            <div className="text-[11px] font-semibold uppercase text-[var(--mute)]">
              Eventos PBP
            </div>
          </div>
        </div>
      </section>

      <AdminActions />

      <section className="sheet-card p-4">
        <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
          Sanciones Administrativas FUBB Activas
        </h2>
        <ul className="mt-2 divide-y divide-[var(--hair)] text-xs">
          {Object.entries(SANCIONES_LUB_26_27).map(([team, pts]) => (
            <li key={team} className="flex justify-between py-2">
              <span className="font-semibold text-[var(--ink)]">{team}</span>
              <span className="font-bold text-amber-700 tabular-nums">{pts} pts</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
