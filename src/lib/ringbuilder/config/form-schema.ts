import { z } from 'zod';
import {
  CARAT_BANDS,
  FINISHES,
  HALOS,
  METALS,
  SETTINGS,
  SHANKS,
  STONE_SHAPES,
  STONE_TYPES,
  type StepId as ThumbnailFolder,
} from './options';

/**
 * A jeweler customizes their configurator by *curating* the master option tree
 * in options.ts — never by building a form from scratch. That keeps every
 * possible answer something the prompt builder already knows how to render.
 */

export const FORM_STEP_IDS = [
  'stone_shape',
  'stone_type',
  'carat',
  'setting',
  'halo',
  'shank',
  'metal_finish',
] as const;

export type FormStepId = (typeof FORM_STEP_IDS)[number];

export const MIN_ENABLED_STEPS = 3;
export const MAX_CUSTOM_QUESTIONS = 3;

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export const CustomQuestionSchema = z
  .object({
    id: z.string().min(1).max(40),
    label: z.string().trim().min(2).max(80),
    type: z.enum(['text', 'select', 'budget_range']),
    required: z.boolean().default(false),
    options: z.array(z.string().trim().min(1).max(60)).max(12).optional(),
    min: z.number().nonnegative().optional(),
    max: z.number().nonnegative().optional(),
    currency: z.string().trim().max(6).optional(),
  })
  .refine((q) => q.type !== 'select' || (q.options?.length ?? 0) >= 2, {
    message: 'A choice question needs at least two options.',
    path: ['options'],
  })
  .refine((q) => q.type !== 'budget_range' || (q.min != null && q.max != null && q.max > q.min), {
    message: 'A budget question needs a range with the higher figure last.',
    path: ['max'],
  });

export type CustomQuestion = z.infer<typeof CustomQuestionSchema>;

export const FormStepSchema = z.object({
  enabled: z.boolean(),
  label: z.string().trim().max(60).optional(),
  /** Subset of master option ids. Empty means every option. */
  enabledOptions: z.array(z.string().max(60)).max(64).default([]),
  optionLabels: z.record(z.string(), z.string().trim().max(60)).optional(),
  /** Used when the step is disabled — the attribute is fixed to this. */
  defaultOption: z.string().max(60).optional(),
});

export type FormStep = z.infer<typeof FormStepSchema>;

export const FormConfigSchema = z.object({
  version: z.literal(1),
  branding: z.object({
    logoUrl: z.string().url().max(500).optional(),
    accentColor: z.string().regex(HEX_COLOR, 'Use a hex colour like #B99860').default('#B99860'),
    headline: z.string().trim().min(2).max(80).default('Design your ring'),
    subtext: z.string().trim().max(160).optional(),
  }),
  steps: z.record(z.enum(FORM_STEP_IDS), FormStepSchema),
  customQuestions: z.array(CustomQuestionSchema).max(MAX_CUSTOM_QUESTIONS).default([]),
  contactFields: z.object({
    requireWhatsapp: z.boolean().default(true),
    requireEmail: z.boolean().default(true),
    consentText: z.string().trim().max(200).optional(),
  }),
});

export type FormConfig = z.infer<typeof FormConfigSchema>;

/* -------------------------------------------------------------------------- */
/* The master option tree, addressed by form step                             */
/* -------------------------------------------------------------------------- */

export interface MasterOption {
  id: string;
  label: string;
  description: string;
}

/** Thumbnail folders keep their original names so existing images still resolve. */
const THUMBNAIL_FOLDER: Record<FormStepId, ThumbnailFolder> = {
  stone_shape: 'shape',
  stone_type: 'stone-type',
  carat: 'carat',
  setting: 'setting',
  halo: 'halo',
  shank: 'shank',
  metal_finish: 'metal',
};

export function thumbnailFolderFor(step: FormStepId): ThumbnailFolder {
  return THUMBNAIL_FOLDER[step];
}

const MASTER: Record<FormStepId, MasterOption[]> = {
  stone_shape: STONE_SHAPES,
  stone_type: STONE_TYPES,
  carat: CARAT_BANDS,
  setting: SETTINGS,
  halo: HALOS,
  shank: SHANKS,
  metal_finish: METALS.map((metal) => ({
    id: metal.id,
    label: metal.label,
    description: metal.description,
  })),
};

export function masterOptions(step: FormStepId): MasterOption[] {
  return MASTER[step];
}

export const STEP_TITLES: Record<FormStepId, { eyebrow: string; title: string }> = {
  stone_shape: { eyebrow: 'Stone shape', title: 'Start with the shape of your stone' },
  stone_type: { eyebrow: 'Stone', title: 'Which stone will it be' },
  carat: { eyebrow: 'Size', title: 'How large should it look on the hand' },
  setting: { eyebrow: 'Setting', title: 'How the stone is held' },
  halo: { eyebrow: 'Halo', title: 'A halo around the stone' },
  shank: { eyebrow: 'Band', title: 'The band that carries it' },
  metal_finish: { eyebrow: 'Metal and finish', title: 'Metal, finish, and an engraving' },
};

/** Sensible fixed values for a step the jeweler has switched off. */
export const STEP_FALLBACK: Record<FormStepId, string> = {
  stone_shape: 'round',
  stone_type: 'natural_diamond',
  carat: '1_00',
  setting: 'prong_6',
  halo: 'none',
  shank: 'plain',
  metal_finish: 'gold_18k__yellow',
};

/**
 * The form every new jeweler starts with: every step on, every option on, so
 * their link works the moment they finish onboarding.
 */
export function defaultFormConfig(overrides?: {
  headline?: string;
  subtext?: string;
  accentColor?: string;
  logoUrl?: string;
}): FormConfig {
  const steps = {} as Record<FormStepId, FormStep>;
  for (const id of FORM_STEP_IDS) {
    steps[id] = { enabled: true, enabledOptions: [], defaultOption: STEP_FALLBACK[id] };
  }

  return {
    version: 1,
    branding: {
      accentColor: overrides?.accentColor ?? '#B99860',
      headline: overrides?.headline ?? 'Design your ring',
      subtext: overrides?.subtext,
      logoUrl: overrides?.logoUrl,
    },
    steps,
    customQuestions: [],
    contactFields: { requireWhatsapp: true, requireEmail: true },
  };
}

/* -------------------------------------------------------------------------- */
/* Publish-time validation                                                    */
/* -------------------------------------------------------------------------- */

export interface FormIssue {
  path: string;
  message: string;
}

/**
 * Rules the Zod schema cannot express on its own. Returned as a list so the
 * builder can show every problem at once rather than one at a time.
 */
export function validateFormConfig(config: FormConfig): FormIssue[] {
  const issues: FormIssue[] = [];
  const enabled = FORM_STEP_IDS.filter((id) => config.steps[id]?.enabled);

  if (enabled.length < MIN_ENABLED_STEPS) {
    issues.push({
      path: 'steps',
      message: `Keep at least ${MIN_ENABLED_STEPS} steps switched on — a form with fewer stops feeling like a design tool.`,
    });
  }

  for (const id of FORM_STEP_IDS) {
    const step = config.steps[id];
    if (!step) continue;

    const master = masterOptions(id);
    const valid = new Set(master.map((option) => option.id));
    const unknown = step.enabledOptions.filter((option) => !valid.has(option));
    if (unknown.length > 0) {
      issues.push({ path: `steps.${id}.enabledOptions`, message: `Unknown options: ${unknown.join(', ')}` });
    }

    if (step.enabled && step.enabledOptions.length === 0 && master.length === 0) {
      issues.push({ path: `steps.${id}`, message: 'This step has no options to show.' });
    }

    if (!step.enabled) {
      const fallback = step.defaultOption ?? STEP_FALLBACK[id];
      if (!valid.has(fallback)) {
        issues.push({
          path: `steps.${id}.defaultOption`,
          message: `${STEP_TITLES[id].eyebrow} is switched off, so it needs a valid fixed choice.`,
        });
      }
    }
  }

  const ids = new Set<string>();
  for (const question of config.customQuestions) {
    if (ids.has(question.id)) {
      issues.push({ path: `customQuestions.${question.id}`, message: 'Two questions share an id.' });
    }
    ids.add(question.id);
  }

  return issues;
}

/** The options actually shown for a step, after curation. */
export function enabledOptionsFor(config: FormConfig, step: FormStepId): MasterOption[] {
  const master = masterOptions(step);
  const chosen = config.steps[step]?.enabledOptions ?? [];
  if (chosen.length === 0) return master;
  const allowed = new Set(chosen);
  const curated = master.filter((option) => allowed.has(option.id));
  // Never render an empty grid, even if a config slipped through validation.
  return curated.length > 0 ? curated : master;
}

/** Finish is a sub-choice of the metal step rather than a curated step of its own. */
export const FINISH_OPTIONS = FINISHES;
