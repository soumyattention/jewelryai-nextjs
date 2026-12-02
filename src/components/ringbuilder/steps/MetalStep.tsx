'use client';

import { FINISHES } from '@/lib/ringbuilder/config/options';
import type { Finish } from '@/lib/ringbuilder/config/schema';
import type { ResolvedOption } from '@/lib/ringbuilder/config/resolve';
import { METALS } from '@/lib/ringbuilder/config/options';
import { thumbnailPath } from '@/lib/ringbuilder/config/options';
import { DiamondMark } from '../ShapeGlyph';
import { ChoiceGrid } from './ChoiceGrid';

const FINISH_OPTIONS: ResolvedOption[] = FINISHES.map((finish) => ({
  id: finish.id,
  label: finish.label,
  description: finish.description,
  thumbnailUrl: thumbnailPath('finish', finish.id),
}));

/**
 * Metal is a swatch grid rather than photographs — a colour reads better as
 * colour. Finish and engraving live here too, because they are decisions about
 * the same surface.
 */
export function MetalStep({
  options,
  selectedId,
  finish,
  engraving,
  onMetal,
  onFinish,
  onEngraving,
}: {
  options: ResolvedOption[];
  selectedId: string | undefined;
  finish: Finish | undefined;
  engraving: string;
  onMetal: (optionId: string) => void;
  onFinish: (finish: Finish) => void;
  onEngraving: (value: string) => void;
}) {
  const isPlatinum = selectedId?.startsWith('platinum');

  return (
    <div className="space-y-8">
      <div>
        <h3 className="rb-caps mb-3 text-rb-taupe">Metal</h3>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {options.map((option) => {
            const metal = METALS.find((entry) => entry.id === option.id);
            const selected = selectedId === option.id;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onMetal(option.id)}
                data-selected={selected}
                aria-pressed={selected}
                title={option.description}
                className="rb-card relative flex flex-col items-center gap-2 px-2 py-4"
              >
                {selected && (
                  <span className="absolute right-2 top-2 text-rb-gold">
                    <DiamondMark filled className="h-2.5 w-2.5" />
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className="h-10 w-10 rounded-full border"
                  style={{
                    backgroundColor: metal?.swatch.base ?? '#C9C9CE',
                    borderColor: metal?.swatch.highlight ?? '#EFEFF2',
                  }}
                />
                <span className="rb-caps text-center leading-tight text-rb-charcoal">{option.label}</span>
              </button>
            );
          })}
        </div>
        {isPlatinum && (
          <p className="mt-3 text-xs text-rb-taupe">Platinum is naturally white, so there is no colour to choose.</p>
        )}
      </div>

      <div>
        <h3 className="rb-caps mb-3 text-rb-taupe">Finish</h3>
        <ChoiceGrid
          options={FINISH_OPTIONS}
          value={finish}
          columns="grid-cols-2 sm:grid-cols-4"
          onSelect={(id) => onFinish(id as Finish)}
        />
      </div>

      <div>
        <label htmlFor="rb-engraving" className="rb-caps mb-2 block text-rb-taupe">
          Engraving <span className="normal-case tracking-normal">(optional)</span>
        </label>
        <input
          id="rb-engraving"
          type="text"
          maxLength={20}
          value={engraving}
          onChange={(event) => onEngraving(event.target.value)}
          placeholder="A date, a name, a word"
          className="w-full max-w-sm border border-rb-line bg-white px-3 py-2.5 text-sm text-rb-charcoal placeholder:text-rb-taupe/70 focus:border-rb-gold focus:outline-none"
        />
        <p className="mt-2 text-xs text-rb-taupe">
          {engraving.length}/20 characters. Shown on your summary — engraving is applied by your jeweler, not in the
          render.
        </p>
      </div>
    </div>
  );
}
