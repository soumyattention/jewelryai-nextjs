import { METALS, thumbnailPath } from './options';
import {
  FORM_STEP_IDS,
  STEP_FALLBACK,
  STEP_TITLES,
  enabledOptionsFor,
  thumbnailFolderFor,
  type FormConfig,
  type FormStepId,
} from './form-schema';
import { EMPTY_CONFIG, reconcileConfig, type PartialRingConfig, type RingConfig } from './schema';

/**
 * Everything the wizard needs to render one jeweler's configurator, with
 * curation, label overrides and custom thumbnails already applied. The wizard
 * itself knows nothing about FormConfig.
 */

export interface ResolvedOption {
  id: string;
  label: string;
  description: string;
  thumbnailUrl: string;
}

export interface ResolvedStep {
  id: FormStepId;
  eyebrow: string;
  title: string;
  options: ResolvedOption[];
  /** Steps with sub-choices or free text need an explicit Continue. */
  autoAdvance: boolean;
}

/** The jeweler behind a public form, as far as an anonymous visitor may see. */
export interface PublicJeweler {
  slug: string;
  businessName: string;
  whatsapp: string | null;
  logoUrl: string | null;
}

export interface ResolvedForm {
  jeweler: PublicJeweler | null;
  branding: FormConfig['branding'];
  steps: ResolvedStep[];
  customQuestions: FormConfig['customQuestions'];
  contactFields: FormConfig['contactFields'];
  /** Fixed answers for every step the jeweler switched off. */
  fixed: PartialRingConfig;
  formConfigVersion: number;
}

/** Steps that carry an expander or a text input, so they cannot auto-advance. */
const MANUAL_STEPS = new Set<FormStepId>(['setting', 'shank', 'metal_finish']);

export type AssetMap = Record<string, string>; // `${stepId}:${optionId}` -> url

export function assetKey(stepId: string, optionId: string): string {
  return `${stepId}:${optionId}`;
}

export function resolveForm(params: {
  formConfig: FormConfig;
  assets?: AssetMap;
  jeweler?: PublicJeweler | null;
  version?: number;
}): ResolvedForm {
  const { formConfig, assets = {}, jeweler = null, version = 1 } = params;

  const steps: ResolvedStep[] = FORM_STEP_IDS.filter((id) => formConfig.steps[id]?.enabled).map((id) => {
    const step = formConfig.steps[id]!;
    const folder = thumbnailFolderFor(id);

    return {
      id,
      eyebrow: step.label?.trim() || STEP_TITLES[id].eyebrow,
      title: step.label?.trim() || STEP_TITLES[id].title,
      autoAdvance: !MANUAL_STEPS.has(id),
      options: enabledOptionsFor(formConfig, id).map((option) => ({
        id: option.id,
        label: step.optionLabels?.[option.id]?.trim() || option.label,
        description: option.description,
        thumbnailUrl: assets[assetKey(id, option.id)] ?? thumbnailPath(folder, option.id),
      })),
    };
  });

  return {
    jeweler,
    branding: formConfig.branding,
    steps,
    customQuestions: formConfig.customQuestions,
    contactFields: formConfig.contactFields,
    fixed: fixedAnswers(formConfig),
    formConfigVersion: version,
  };
}

/**
 * A disabled step still has to produce a complete RingConfig — the render must
 * be valid whether the customer chose the metal or the jeweler fixed it.
 */
export function fixedAnswers(formConfig: FormConfig): PartialRingConfig {
  let config: PartialRingConfig = { ...EMPTY_CONFIG, stone: {}, setting: { prongStyle: 'rounded' }, shank: { widthBand: 'standard' }, metal: {} };

  for (const id of FORM_STEP_IDS) {
    const step = formConfig.steps[id];
    if (step?.enabled) continue;
    config = applyOption(config, id, step?.defaultOption ?? STEP_FALLBACK[id]);
  }

  // A disabled metal step still needs a finish; polished is the house default.
  if (!formConfig.steps.metal_finish?.enabled) {
    config.finish = config.finish ?? 'polished';
  }

  return reconcileConfig(config);
}

/** Writes one curated option id into the RingConfig it stands for. */
export function applyOption(
  config: PartialRingConfig,
  step: FormStepId,
  optionId: string
): PartialRingConfig {
  const next: PartialRingConfig = {
    ...config,
    stone: { ...config.stone },
    setting: { ...config.setting },
    shank: { ...config.shank },
    metal: { ...config.metal },
  };

  switch (step) {
    case 'stone_shape':
      next.stone.shape = optionId as RingConfig['stone']['shape'];
      break;
    case 'stone_type':
      next.stone.type = optionId as RingConfig['stone']['type'];
      break;
    case 'carat':
      next.stone.caratBand = optionId as RingConfig['stone']['caratBand'];
      break;
    case 'setting':
      next.setting.style = optionId as RingConfig['setting']['style'];
      break;
    case 'halo':
      next.halo = optionId as RingConfig['halo'];
      break;
    case 'shank':
      next.shank.style = optionId as RingConfig['shank']['style'];
      break;
    case 'metal_finish': {
      const metal = METALS.find((entry) => entry.id === optionId);
      if (metal) {
        next.metal = { alloy: metal.alloy, color: metal.color };
      }
      break;
    }
  }

  return reconcileConfig(next);
}

/** The curated option id currently selected for a step, for highlighting cards. */
export function selectedOptionFor(config: PartialRingConfig, step: FormStepId): string | undefined {
  switch (step) {
    case 'stone_shape':
      return config.stone.shape;
    case 'stone_type':
      return config.stone.type;
    case 'carat':
      return config.stone.caratBand;
    case 'setting':
      return config.setting.style;
    case 'halo':
      return config.halo;
    case 'shank':
      return config.shank.style;
    case 'metal_finish':
      return config.metal.alloy && config.metal.color
        ? `${config.metal.alloy}__${config.metal.color}`
        : undefined;
  }
}

/* -------------------------------------------------------------------------- */
/* Server-side tamper check                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Rejects a config containing anything the jeweler switched off. The wizard
 * already prevents it; this is the check that matters, because the request can
 * be crafted by hand.
 */
export function validateConfigAgainstForm(config: RingConfig, formConfig: FormConfig): string[] {
  const errors: string[] = [];

  for (const id of FORM_STEP_IDS) {
    const step = formConfig.steps[id];
    const chosen = selectedOptionFor(config as PartialRingConfig, id);
    if (!chosen) continue;

    if (!step?.enabled) {
      const fixedTo = step?.defaultOption ?? STEP_FALLBACK[id];
      if (chosen !== fixedTo) {
        errors.push(`${STEP_TITLES[id].eyebrow} is fixed on this form.`);
      }
      continue;
    }

    const allowed = enabledOptionsFor(formConfig, id).map((option) => option.id);
    if (!allowed.includes(chosen)) {
      errors.push(`${STEP_TITLES[id].eyebrow}: "${chosen}" is not offered on this form.`);
    }
  }

  return errors;
}

/** Answers to the jeweler's own questions, validated against their definitions. */
export function validateCustomAnswers(
  answers: Record<string, string>,
  formConfig: FormConfig
): { errors: string[]; cleaned: Record<string, string> } {
  const errors: string[] = [];
  const cleaned: Record<string, string> = {};

  for (const question of formConfig.customQuestions) {
    const raw = (answers[question.id] ?? '').trim();

    if (!raw) {
      if (question.required) errors.push(`${question.label} is required.`);
      continue;
    }

    if (question.type === 'select' && !(question.options ?? []).includes(raw)) {
      errors.push(`${question.label}: "${raw}" is not one of the choices.`);
      continue;
    }

    cleaned[question.id] = raw.slice(0, 200);
  }

  return { errors, cleaned };
}
