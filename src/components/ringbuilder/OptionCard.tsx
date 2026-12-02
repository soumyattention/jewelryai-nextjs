'use client';

import { DiamondMark } from './ShapeGlyph';
import { OptionThumb } from './OptionThumb';

export function OptionCard({
  label,
  description,
  thumbnailSrc,
  optionId,
  selected,
  confirming,
  onSelect,
}: {
  label: string;
  description?: string;
  thumbnailSrc: string;
  optionId: string;
  selected: boolean;
  confirming?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      data-selected={selected}
      aria-pressed={selected}
      className={`rb-card group relative flex w-full flex-col text-left ${confirming ? 'rb-confirming' : ''}`}
    >
      {selected && (
        <span className="absolute right-2 top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-white text-rb-gold shadow-[0_0_0_1px_rgba(185,152,96,0.5)]">
          <DiamondMark filled className="h-2.5 w-2.5" />
        </span>
      )}
      <OptionThumb
        src={thumbnailSrc}
        label={label}
        optionId={optionId}
        className="aspect-square w-full"
      />
      <span className="flex flex-1 flex-col gap-1 px-3 py-3">
        <span className="rb-caps text-rb-charcoal">{label}</span>
        {description && <span className="text-xs leading-snug text-rb-taupe">{description}</span>}
      </span>
    </button>
  );
}
