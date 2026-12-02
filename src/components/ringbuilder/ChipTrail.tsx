'use client';

export interface Chip {
  step: number;
  label: string;
}

/** Breadcrumb of the choices made so far; tapping one jumps back to that step. */
export function ChipTrail({ chips, onJump }: { chips: Chip[]; onJump: (step: number) => void }) {
  if (chips.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-1.5">
      {chips.map((chip) => (
        <li key={chip.step}>
          <button
            type="button"
            onClick={() => onJump(chip.step)}
            className="rb-caps rounded-full border border-rb-line bg-white px-3 py-1 text-[0.625rem] text-rb-taupe transition-colors hover:border-rb-gold hover:text-rb-charcoal"
          >
            {chip.label}
          </button>
        </li>
      ))}
    </ul>
  );
}
