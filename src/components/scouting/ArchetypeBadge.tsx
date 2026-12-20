import type { ArchetypeResult } from '@/lib/types';

interface ArchetypeBadgeProps {
  archetype: ArchetypeResult;
  compact?: boolean;
}

const ARCHETYPE_CLASSES: Record<string, string> = {
  'Creador Primario': 'bg-[#EFF6FF] text-[#0F3578] border-[#BFDBFE]',
  'Anotador con Balón': 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
  'Stretch Big': 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]',
  'Interior Finalizador / Rim Runner': 'bg-[#CCFBF1] text-[#0F766E] border-[#99F6E4]',
  'Tirador Especialista (C&S)': 'bg-[#EDE9FE] text-[#5B21B6] border-[#DDD6FE]',
  '3&D / Especialista Perimetral': 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
  'Conector / Rol Híbrido': 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]',
  'Muestra en desarrollo': 'bg-slate-50 text-slate-500 border-slate-200 border-dashed',
};

export function ArchetypeBadge({ archetype, compact = false }: ArchetypeBadgeProps) {
  const cls =
    ARCHETYPE_CLASSES[archetype.label] ?? ARCHETYPE_CLASSES['Conector / Rol Híbrido'];
  return (
    <span
      title={archetype.description}
      className={`inline-flex items-center rounded-full border font-semibold whitespace-nowrap ${cls} ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      {archetype.label}
    </span>
  );
}
