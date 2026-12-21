import Link from 'next/link';
import { getScoutingRepository } from '@/lib/data/repository';
import { getSimulableGames } from '@/lib/analytics/simulator';

export const dynamic = 'force-dynamic';

export default async function SimuladorIndexPage() {
  const repo = getScoutingRepository();
  const bundle = await repo.getBundle();
  const allGames = getSimulableGames(bundle);

  const upcoming = allGames.filter((g) => g.estado !== 'Finalizado');
  const finished = allGames.filter((g) => g.estado === 'Finalizado').slice(0, 12);

  return (
    <div className="space-y-5">
      <section className="hero-surface p-5">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl leading-none">
          Simulador Monte Carlo (1.000 corridas)
        </h1>
        <p className="mt-1.5 text-sm text-[var(--mute)]">
          Elige un partido programado para proyectar escenarios futuros o un partido finalizado para correr un <strong>backtest estricto sin fuga de datos</strong>.
        </p>
      </section>

      {upcoming.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wide text-[#0F766E]">
            Próximos partidos programados ({upcoming.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((g) => (
              <Link
                key={g.id}
                href={`/simulador/${g.id}`}
                className="sheet-card pressable block p-4 border-t-2 border-t-[#0F766E]"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--mute)]">
                  <span>{g.fecha} · {g.resultadoOHora}</span>
                  <span className="rounded bg-[#CCFBF1] px-1.5 py-0.5 text-[10px] font-bold text-[#0F766E]">
                    Futuro
                  </span>
                </div>
                <div className="mt-2 font-display text-xl font-extrabold text-[var(--ink)] leading-tight">
                  {g.local} <span className="text-sm text-[var(--mute)]">vs</span> {g.visitante}
                </div>
                <div className="mt-1 text-[11px] text-[var(--mute)]">{g.sede} · ID {g.id}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wide text-amber-800">
          Partidos finalizados — Backtest sin fuga de datos
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {finished.map((g) => (
            <Link
              key={g.id}
              href={`/simulador/${g.id}`}
              className="sheet-card pressable block p-4"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--mute)]">
                <span>{g.fecha}</span>
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                  Backtest
                </span>
              </div>
              <div className="mt-2 font-display text-xl font-extrabold text-[var(--ink)] leading-tight">
                {g.local} <span className="text-sm text-[var(--mute)]">vs</span> {g.visitante}
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--mute)] tabular-nums">
                <span>Real: <strong className="text-[var(--ink)]">{g.resultadoOHora}</strong></span>
                <span>ID {g.id}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
