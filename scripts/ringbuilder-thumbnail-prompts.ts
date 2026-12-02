/**
 * Walks the /ringbuilder option manifest and writes one fully-written image
 * prompt per option, so every thumbnail in the wizard is generated in the same
 * locked style.
 *
 *   npm run ringbuilder:thumbnail-prompts
 *
 * Output: scripts/thumbnail-prompts.json
 * Each entry names the exact file the generated image must be saved as.
 */
import { writeFileSync } from 'fs';
import path from 'path';
import {
  CARAT_BANDS,
  FINISHES,
  HALOS,
  PRONG_STYLES,
  SETTINGS,
  SHANKS,
  SHANK_WIDTHS,
  STONE_SHAPES,
  STONE_TYPES,
  thumbnailPath,
  type OptionEntry,
  type StepId,
} from '../src/lib/ringbuilder/config/options';

interface PromptEntry {
  step: StepId;
  optionId: string;
  label: string;
  /** Where the generated image must be saved for the wizard to pick it up. */
  file: string;
  prompt: string;
}

/** The locked style. Every non-carat thumbnail uses exactly this wording. */
function standardPrompt(subject: string): string {
  return (
    `Macro product photograph of ${subject}, single engagement ring element, centered, ` +
    'soft diffused studio lighting from upper left, neutral warm ivory seamless background, ' +
    'shallow depth of field, natural facet reflections only, no artificial sparkle or star glints, ' +
    'photorealistic, 1:1'
  );
}

/**
 * The carat step is the one exception: identical hand, pose and framing across
 * all six sizes is the entire point of the step, so only the carat changes.
 */
function caratPrompt(carats: string): string {
  return (
    `${carats} carat round brilliant diamond ring worn on an elegant hand, fingers relaxed, ` +
    'macro photograph, identical hand and pose and framing across all sizes, neutral ivory background'
  );
}

function entriesFor(step: StepId, options: OptionEntry[]): PromptEntry[] {
  return options.map((option) => ({
    step,
    optionId: option.id,
    label: option.label,
    file: `public${thumbnailPath(step, option.id)}`,
    prompt: standardPrompt(option.thumbnailSubject),
  }));
}

const entries: PromptEntry[] = [
  ...entriesFor('shape', STONE_SHAPES),
  ...entriesFor('stone-type', STONE_TYPES),
  ...CARAT_BANDS.map((option) => ({
    step: 'carat' as StepId,
    optionId: option.id,
    label: option.label,
    file: `public${thumbnailPath('carat', option.id)}`,
    prompt: caratPrompt(option.thumbnailSubject.replace(' carat', '')),
  })),
  ...entriesFor('setting', SETTINGS),
  ...entriesFor('prong-style', PRONG_STYLES),
  ...entriesFor('halo', HALOS),
  ...entriesFor('shank', SHANKS),
  ...entriesFor('shank-width', SHANK_WIDTHS),
  ...entriesFor('finish', FINISHES),
];

const outputPath = path.join(process.cwd(), 'scripts', 'thumbnail-prompts.json');
writeFileSync(
  outputPath,
  `${JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      note: 'Save each generated image as the "file" path, 1:1, then convert to .webp.',
      count: entries.length,
      entries,
    },
    null,
    2
  )}\n`
);

console.log(`Wrote ${entries.length} thumbnail prompts to ${outputPath}`);
