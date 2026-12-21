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

const PILL_COLORS = {
  primary: 'var(--accent)',
  rival: 'var(--rival)',
  elite: '#0F766E',
};

/**
 * Pestañas compactas con indicador deslizante acelerado por GPU (transform: translateX)
 * en móvil/tablet (< lg), y vista lado a lado en desktop (lg+) e impresión A4.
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
  const pillColor = active === 'left' ? PILL_COLORS[leftAccent] : PILL_COLORS[rightAccent];

  return (
    <section className="space-y-3">
      {/* Selector con indicador deslizante solo en móvil/tablet */}
      <div
        role="tablist"
        aria-label="Alternar vistas"
        className="no-print relative grid grid-cols-2 rounded-xl border border-[var(--hair)] bg-white p-1 shadow-xs lg:hidden"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg shadow-xs"
          style={{
            backgroundColor: pillColor,
            transform: active === 'right' ? 'translateX(100%)' : 'translateX(0%)',
            transition:
              'transform 220ms cubic-bezier(0.23, 1, 0.32, 1), background-color 180ms ease',
          }}
        />
        <button
          type="button"
          role="tab"
          aria-selected={active === 'left'}
          onClick={() => setActive('left')}
          className={`pressable relative z-10 min-h-[44px] rounded-lg px-3 text-xs font-bold cursor-pointer ${
            active === 'left' ? 'text-white' : 'text-[var(--ink-2)]'
          }`}
        >
          {leftLabel}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={active === 'right'}
          onClick={() => setActive('right')}
          className={`pressable relative z-10 min-h-[44px] rounded-lg px-3 text-xs font-bold cursor-pointer ${
            active === 'right' ? 'text-white' : 'text-[var(--ink-2)]'
          }`}
        >
          {rightLabel}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 print:grid-cols-2">
        <div
          key={active === 'left' ? 'l-on' : 'l-off'}
          className={`${active === 'left' ? 'block panel-reveal lg:animate-none' : 'hidden'} lg:block print:block`}
        >
          {leftContent}
        </div>
        <div
          key={active === 'right' ? 'r-on' : 'r-off'}
          className={`${active === 'right' ? 'block panel-reveal lg:animate-none' : 'hidden'} lg:block print:block`}
        >
          {rightContent}
        </div>
      </div>
    </section>
  );
}
