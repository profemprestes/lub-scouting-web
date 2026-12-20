'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';

export interface SearchItem {
  type: 'team' | 'player';
  label: string;
  sub: string;
  href: string;
}

export function InstantSearch({ items }: { items: SearchItem[] }) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return items
      .filter(
        (i) =>
          i.label.toLowerCase().includes(q) || i.sub.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [query, items]);

  return (
    <div className="relative w-full">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar equipo o jugador..."
        className="min-h-[44px] w-full rounded-lg border border-[var(--hair)] bg-white px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:border-[var(--accent)] focus:outline-none"
        aria-label="Buscar equipo o jugador"
      />
      {results.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1 overflow-hidden rounded-lg border border-[var(--hair)] bg-white shadow-lg">
          {results.map((r) => (
            <Link
              key={`${r.type}-${r.href}`}
              href={r.href}
              onClick={() => setQuery('')}
              className="flex items-center justify-between gap-2 border-b border-[var(--hair)] px-3 py-2 text-sm last:border-b-0 hover:bg-[var(--bg-subtle)]"
            >
              <div>
                <div className="font-semibold text-[var(--ink)]">{r.label}</div>
                <div className="text-[11px] text-[var(--mute)]">{r.sub}</div>
              </div>
              <span className="rounded bg-[var(--bg-page)] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--ink-2)]">
                {r.type === 'team' ? 'Equipo' : 'Jugador'}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
