'use client';

import { useState, type ReactNode } from 'react';

interface ResponsiveTabsProps {
  leftLabel: string;
  rightLabel: string;
  leftContent: ReactNode;
  rightContent: ReactNode;
  leftAccent?: 'primary' | 'rival' | 'elite';
  rightAccent?: 'primary' | 'rival' | 'elite';
}

const ACCENT_ACTIVE = {
  primary: 'bg-[var(--accent)] text-white shadow-xs',
  rival: 'bg-[var(--rival)] text-white shadow-xs',
  elite: 'bg-[#0F766E] text-white shadow-xs',
};

/**
 * Muestra pestañas compactas en celular/tablet (< lg) para reducir scroll vertical,
 * y renderiza ambos paneles lado a lado en desktop (lg+) y al imprimir en A4.
 */
export function ResponsivePairTabs({
  leftLabel,
  rightLabel,
  leftContent,
  rightContent,
  leftAccent = 'primary',
  rightAccent = 'elite',
}: ResponsiveTabsProps) {
  const [active, setActive] = useState<'left' | 'right'>('left');

  return (
    <section className="space-y-3">
      {/* Selector solo en móvil/tablet */}
      <div
        role="tablist"
        aria-label="Alternar vistas"
        className="no-print grid grid-cols-2 gap-1 rounded-xl border border-[var(--hair)] bg-white p-1 shadow-xs lg:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={active === 'left'}
          onClick={() => setActive('left')}
          className={`min-h-[44px] rounded-lg px-3 text-xs font-bold transition-all cursor-pointer ${
            active === 'left'
              ? ACCENT_ACTIVE[leftAccent]
              : 'text-[var(--ink-2)] hover:bg-[var(--bg-subtle)]'
          }`}
        >
          {leftLabel}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={active === 'right'}
          onClick={() => setActive('right')}
          className={`min-h-[44px] rounded-lg px-3 text-xs font-bold transition-all cursor-pointer ${
            active === 'right'
              ? ACCENT_ACTIVE[rightAccent]
              : 'text-[var(--ink-2)] hover:bg-[var(--bg-subtle)]'
          }`}
        >
          {rightLabel}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 print:grid-cols-2">
        <div className={`${active === 'left' ? 'block' : 'hidden'} lg:block print:block`}>
          {leftContent}
        </div>
        <div className={`${active === 'right' ? 'block' : 'hidden'} lg:block print:block`}>
          {rightContent}
        </div>
      </div>
    </section>
  );
}
