'use client';

import { useState } from 'react';
import type { ResolvedForm } from '@/lib/ringbuilder/config/resolve';
import { OptionThumb } from '../OptionThumb';
import { DiamondMark } from '../ShapeGlyph';

/**
 * A three-step taste of the real configurator, in the hero. It runs on the same
 * resolved form the live product uses, so what a visitor plays with here is
 * exactly what their customers would get — it just ends in a sign-up rather
 * than a render.
 */
export function MiniConfigurator({ form }: { form: ResolvedForm }) {
  const steps = form.steps.slice(0, 3);
  const [index, setIndex] = useState(0);
  const [choices, setChoices] = useState<Record<string, string>>({});

  const step = steps[index];
  const done = index >= steps.length;

  return (
    <div className="border border-rb-line bg-white">
      <div className="flex items-center gap-2 border-b border-rb-line px-4 py-3">
        {steps.map((entry, i) => (
          <DiamondMark
            key={entry.id}
            filled={i < index || done}
            className={`h-2.5 w-2.5 ${i <= index || done ? 'text-rb-gold' : 'text-rb-line'}`}
          />
        ))}
        <span className="rb-caps ml-auto text-rb-taupe">
          {done ? 'Ready' : `${index + 1} of ${steps.length}`}
        </span>
      </div>

      {done ? (
        <div className="space-y-4 p-6 text-center">
          <p className="rb-display text-2xl text-rb-charcoal">That is the first three steps.</p>
          <p className="text-sm text-rb-taupe">
            Your customers finish the rest, leave their number, and get a photorealistic render. You get the lead.
          </p>
          <a
            href="/login"
            className="inline-block bg-rb-charcoal px-6 py-3 text-sm font-medium text-rb-ivory transition-colors hover:bg-[#2a2a2e]"
          >
            Create your free link
          </a>
          <button
            type="button"
            onClick={() => {
              setIndex(0);
              setChoices({});
            }}
            className="block w-full text-xs text-rb-taupe underline underline-offset-4"
          >
            Start again
          </button>
        </div>
      ) : (
        <div className="p-4">
          <p className="rb-caps mb-3 text-rb-taupe">{step!.eyebrow}</p>
          <div className="grid grid-cols-3 gap-2">
            {step!.options.slice(0, 6).map((option) => {
              const selected = choices[step!.id] === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setChoices((current) => ({ ...current, [step!.id]: option.id }));
                    setTimeout(() => setIndex((value) => value + 1), 250);
                  }}
                  data-selected={selected}
                  className="rb-card flex flex-col"
                >
                  <OptionThumb
                    src={option.thumbnailUrl}
                    label={option.label}
                    optionId={option.id}
                    className="aspect-square w-full"
                  />
                  <span className="rb-caps px-1 py-1.5 text-[0.5625rem] leading-tight text-rb-charcoal">
                    {option.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
