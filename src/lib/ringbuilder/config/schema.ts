import { z } from 'zod';

/**
 * The single most important object in the app.
 *
 * The wizard state, the render cache hash, the prompt builder, the lead record
 * and the share page all key off this shape. Bump `version` (and keep a
 * migration path) if the option vocabulary ever changes in a way that would
 * make an old stored config mean something different.
 */

export const StoneShapeSchema = z.enum([
  'round',
  'oval',
  'cushion',
  'princess',
  'emerald',
  'pear',
  'marquise',
  'radiant',
  'asscher',
  'heart',
]);

export const StoneTypeSchema = z.enum([
  'natural_diamond',
  'lab_diamond',
  'moissanite',
  'blue_sapphire',
  'ruby',
  'green_emerald',
]);

export const CaratBandSchema = z.enum(['0_50', '0_75', '1_00', '1_50', '2_00', '3_00']);

export const SettingStyleSchema = z.enum([
  'prong_4',
  'prong_6',
  'bezel',
  'half_bezel',
  'cathedral',
  'basket',
  'tension',
  'vintage_filigree',
]);

export const ProngStyleSchema = z.enum(['claw', 'rounded', 'flat', 'v_tip', 'double_claw']);

export const HaloSchema = z.enum(['none', 'single', 'double', 'hidden']);

export const ShankStyleSchema = z.enum([
  'plain',
  'pave',
  'micro_pave',
  'channel',
  'twisted',
  'split',
  'knife_edge',
  'three_stone',
]);

export const ShankWidthSchema = z.enum(['thin', 'standard', 'bold']);

export const MetalAlloySchema = z.enum(['gold_14k', 'gold_18k', 'gold_22k', 'platinum']);

export const MetalColorSchema = z.enum(['yellow', 'white', 'rose']);

export const FinishSchema = z.enum(['polished', 'matte', 'brushed', 'hammered']);

export const RingConfigSchema = z
  .object({
    version: z.literal(1),
    stone: z.object({
      shape: StoneShapeSchema,
      type: StoneTypeSchema,
      caratBand: CaratBandSchema,
    }),
    setting: z.object({
      style: SettingStyleSchema,
      prongStyle: ProngStyleSchema.default('rounded'), // advanced option
    }),
    halo: HaloSchema,
    shank: z.object({
      style: ShankStyleSchema,
      widthBand: ShankWidthSchema.default('standard'), // advanced option
    }),
    metal: z.object({
      alloy: MetalAlloySchema,
      color: MetalColorSchema,
    }),
    finish: FinishSchema,
    engraving: z.string().max(20).optional(), // never sent to the image model
  })
  // Platinum is a white metal - there is no yellow or rose platinum.
  .refine((config) => config.metal.alloy !== 'platinum' || config.metal.color === 'white', {
    message: 'Platinum is only available in white.',
    path: ['metal', 'color'],
  })
  // A tension setting holds the stone between the two ends of the band; there is
  // no seat for a surrounding halo.
  .refine((config) => config.setting.style !== 'tension' || config.halo === 'none', {
    message: 'A tension setting cannot carry a halo.',
    path: ['halo'],
  })
  // A bezel wraps the stone in a metal rim - there are no prongs to style.
  .refine(
    (config) =>
      !(config.setting.style === 'bezel' || config.setting.style === 'half_bezel') ||
      config.setting.prongStyle === 'rounded',
    {
      message: 'A bezel setting has no prongs.',
      path: ['setting', 'prongStyle'],
    }
  );

export type RingConfig = z.infer<typeof RingConfigSchema>;

export type StoneShape = z.infer<typeof StoneShapeSchema>;
export type StoneType = z.infer<typeof StoneTypeSchema>;
export type CaratBand = z.infer<typeof CaratBandSchema>;
export type SettingStyle = z.infer<typeof SettingStyleSchema>;
export type ProngStyle = z.infer<typeof ProngStyleSchema>;
export type Halo = z.infer<typeof HaloSchema>;
export type ShankStyle = z.infer<typeof ShankStyleSchema>;
export type ShankWidth = z.infer<typeof ShankWidthSchema>;
export type MetalAlloy = z.infer<typeof MetalAlloySchema>;
export type MetalColor = z.infer<typeof MetalColorSchema>;
export type Finish = z.infer<typeof FinishSchema>;

/**
 * A partially-filled config, which is what the wizard actually holds while the
 * user is still walking through the steps.
 */
export type PartialRingConfig = {
  version: 1;
  stone: Partial<RingConfig['stone']>;
  setting: Partial<RingConfig['setting']>;
  halo?: Halo;
  shank: Partial<RingConfig['shank']>;
  metal: Partial<RingConfig['metal']>;
  finish?: Finish;
  engraving?: string;
};

export const EMPTY_CONFIG: PartialRingConfig = {
  version: 1,
  stone: {},
  setting: { prongStyle: 'rounded' },
  shank: { widthBand: 'standard' },
  metal: {},
};

/** True once every required answer is present and every combination rule holds. */
export function isCompleteConfig(config: PartialRingConfig): config is PartialRingConfig & RingConfig {
  return RingConfigSchema.safeParse(config).success;
}

/**
 * Applies the combination rules that the UI also enforces, so an earlier answer
 * changing can never leave a later answer in an impossible state.
 */
export function reconcileConfig(config: PartialRingConfig): PartialRingConfig {
  const next: PartialRingConfig = {
    ...config,
    stone: { ...config.stone },
    setting: { ...config.setting },
    shank: { ...config.shank },
    metal: { ...config.metal },
  };

  if (next.metal.alloy === 'platinum') {
    next.metal.color = 'white';
  }
  if (next.setting.style === 'tension') {
    next.halo = 'none';
  }
  if (next.setting.style === 'bezel' || next.setting.style === 'half_bezel') {
    next.setting.prongStyle = 'rounded';
  }

  return next;
}
