'use client';

import type { ResolvedOption } from '@/lib/ringbuilder/config/resolve';
import { OptionCard } from '../OptionCard';

export function ChoiceGrid({
  options,
  value,
  confirmingId,
  columns,
  onSelect,
}: {
  options: ResolvedOption[];
  value: string | undefined;
  confirmingId?: string | null;
  /** Tailwind grid classes — 2-up on mobile, 3-5-up on desktop per step. */
  columns: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className={`grid gap-3 ${columns}`}>
      {options.map((option) => (
        <OptionCard
          key={option.id}
          label={option.label}
          description={option.description}
          optionId={option.id}
          thumbnailSrc={option.thumbnailUrl}
          selected={value === option.id}
          confirming={confirmingId === option.id}
          onSelect={() => onSelect(option.id)}
        />
      ))}
    </div>
  );
}

/** Column counts tuned per option count so no grid ever looks sparse. */
export function columnsFor(count: number): string {
  if (count <= 4) return 'grid-cols-2 sm:grid-cols-4';
  if (count <= 6) return 'grid-cols-2 sm:grid-cols-3';
  if (count <= 8) return 'grid-cols-2 sm:grid-cols-4';
  return 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5';
}
