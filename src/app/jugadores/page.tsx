import { getScoutingRepository } from '@/lib/data/repository';
import { PlayerExplorer } from '@/components/scouting/PlayerExplorer';

export const dynamic = 'force-dynamic';

export default async function PlayersDirectoryPage() {
  const repo = getScoutingRepository();
  const { teams, players } = await repo.getPlayersDirectory();

  return (
    <div className="space-y-4">
      <section className="hero-surface p-5">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl leading-none">
          Explorador de Jugadores
        </h1>
        <p className="mt-1.5 text-sm text-[var(--mute)]">
          Filtra por equipo o arquetipo táctico, ordena por eficiencia, Shot Making u On/Off y entra a la ficha completa de cada jugador.
        </p>
      </section>

      <PlayerExplorer teams={teams} players={players} />
    </div>
  );
}
