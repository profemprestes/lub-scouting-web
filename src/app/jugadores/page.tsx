import { getScoutingRepository } from '@/lib/data/repository';
import { PlayerExplorer } from '@/components/scouting/PlayerExplorer';

export const dynamic = 'force-dynamic';

export default async function PlayersDirectoryPage() {
  const repo = getScoutingRepository();
  const { teams, players } = await repo.getPlayersDirectory();

  return (
    <div className="space-y-4">
      <section className="sheet-card p-5">
        <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[var(--accent)]">
          LUB 2026/2027
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[var(--ink)]">
          Explorador de Jugadores
        </h1>
        <p className="mt-1 text-sm text-[var(--mute)]">
          Filtra por equipo o arquetipo táctico, ordena por eficiencia, Shot Making u On/Off y entra a la ficha completa de cada jugador.
        </p>
      </section>

      <PlayerExplorer teams={teams} players={players} />
    </div>
  );
}
