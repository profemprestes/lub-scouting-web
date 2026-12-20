interface TacticalKeysBoxProps {
  title?: string;
  items: string[];
  accent?: 'primary' | 'rival';
}

export function TacticalKeysBox({
  title = 'Claves tácticas en 30 segundos',
  items,
  accent = 'primary',
}: TacticalKeysBoxProps) {
  if (!items || items.length === 0) return null;
  const borderColor = accent === 'rival' ? 'border-l-[var(--rival)]' : 'border-l-[var(--accent)]';
  const softBg = accent === 'rival' ? 'bg-[var(--rival-soft)]' : 'bg-[var(--accent-soft)]';
  const titleColor = accent === 'rival' ? 'text-[var(--rival)]' : 'text-[var(--accent)]';

  return (
    <section
      className={`avoid-break rounded-lg border border-[var(--hair)] border-l-4 ${borderColor} ${softBg} p-4`}
    >
      <h2 className={`text-xs font-bold uppercase tracking-wider ${titleColor}`}>
        {title}
      </h2>
      <ul className="mt-2 space-y-1.5 text-sm leading-snug text-[var(--ink)]">
        {items.map((item, idx) => (
          <li key={idx} className="flex gap-2">
            <span className={`font-bold ${titleColor}`}>•</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
