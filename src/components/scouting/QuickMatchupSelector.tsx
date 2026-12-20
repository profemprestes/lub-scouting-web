'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface TeamOption {
  equipo: string;
  slug: string;
}

export function QuickMatchupSelector({
  teams,
  initialA,
  initialB,
  compact = false,
}: {
  teams: TeamOption[];
  initialA?: string;
  initialB?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [teamA, setTeamA] = useState(initialA ?? teams[0]?.slug ?? '');
  const [teamB, setTeamB] = useState(
    initialB ?? teams[1]?.slug ?? teams[0]?.slug ?? ''
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamA || !teamB) return;
    router.push(`/matchup/${teamA}/${teamB}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center ${compact ? '' : 'w-full'}`}
    >
      <div className="flex flex-1 items-center gap-2">
        <select
          value={teamA}
          onChange={(e) => setTeamA(e.target.value)}
          className="min-h-[44px] flex-1 min-w-0 rounded-lg border border-[var(--hair)] bg-white px-3 py-2 text-sm font-semibold text-[var(--accent)]"
          aria-label="Equipo A"
        >
          {teams.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.equipo}
            </option>
          ))}
        </select>
        <span className="text-xs font-bold uppercase text-[var(--mute)]">vs</span>
        <select
          value={teamB}
          onChange={(e) => setTeamB(e.target.value)}
          className="min-h-[44px] flex-1 min-w-0 rounded-lg border border-[var(--hair)] bg-white px-3 py-2 text-sm font-semibold text-[var(--rival)]"
          aria-label="Equipo B"
        >
          {teams.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.equipo}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        className="min-h-[44px] w-full sm:w-auto rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-bold text-white shadow-xs hover:opacity-95 active:scale-[0.99] transition cursor-pointer"
      >
        Analizar Matchup
      </button>
    </form>
  );
}
