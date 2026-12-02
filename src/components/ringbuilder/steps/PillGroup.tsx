'use client';

/** Compact selector used inside the "More options" expanders. */
export function PillGroup<T extends string>({
  legend,
  options,
  value,
  onSelect,
}: {
  legend: string;
  options: { id: T; label: string; description?: string }[];
  value: T | undefined;
  onSelect: (id: T) => void;
}) {
  return (
    <fieldset>
      <legend className="rb-caps mb-3 text-rb-taupe">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = value === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelect(option.id)}
              aria-pressed={selected}
              title={option.description}
              className={`rb-caps rounded-full border px-4 py-2 text-[0.625rem] transition-colors ${
                selected
                  ? 'border-rb-gold bg-white text-rb-charcoal shadow-[inset_0_0_0_1px_#B99860]'
                  : 'border-rb-line bg-white text-rb-taupe hover:border-rb-gold hover:text-rb-charcoal'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
