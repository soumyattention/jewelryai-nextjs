import {
  CARAT_BANDS,
  FINISHES,
  HALOS,
  METALS,
  PRONG_STYLES,
  SETTINGS,
  SHANKS,
  SHANK_WIDTHS,
  STONE_SHAPES,
  STONE_TYPES,
  thumbnailPath,
} from '../config/options';
import type { RingConfig } from '../config/schema';

const REFERENCE_PREFIX =
  'Use the attached reference images strictly for the geometry of the stone shape, setting structure, and shank pattern respectively. Combine them into one coherent ring. ';

function fragment<T extends { id: string; promptFragment: string }>(list: T[], id: string): string {
  const found = list.find((entry) => entry.id === id);
  if (!found) throw new Error(`Unknown option id: ${id}`);
  return found.promptFragment;
}

/** "yellow 18k gold" / "platinum" - platinum has no colour variants to name. */
export function metalPhrase(config: RingConfig): string {
  const metal = METALS.find(
    (entry) => entry.alloy === config.metal.alloy && entry.color === config.metal.color
  );
  return metal ? metal.promptFragment : 'platinum';
}

/** The exact wording of the render prompt. Changing it changes every future render. */
export function buildPrompt(config: RingConfig): string {
  const carat = fragment(CARAT_BANDS, config.stone.caratBand);
  const shape = fragment(STONE_SHAPES, config.stone.shape);
  const stoneType = fragment(STONE_TYPES, config.stone.type);
  const prongStyle = fragment(PRONG_STYLES, config.setting.prongStyle);
  const width = fragment(SHANK_WIDTHS, config.shank.widthBand);

  const setting = fragment(SETTINGS, config.setting.style).replace('{prongStyle}', prongStyle);
  const halo = fragment(HALOS, config.halo);
  const shank = fragment(SHANKS, config.shank.style).replace('{width}', width);
  const finish = fragment(FINISHES, config.finish);

  return (
    `Ultra-detailed macro product photograph of a single ${metalPhrase(config)} engagement ring. ` +
    `Center stone: ${carat} carat ${shape} cut ${stoneType}, ${setting}, ${halo}, ${shank}, ${finish} finish. ` +
    'Three-quarter hero angle, ring standing upright on a seamless warm ivory surface, soft diffused studio key light ' +
    'from upper left with gentle fill, shallow depth of field, subtle film grain. Natural facet reflections and ' +
    'realistic metal luster only — absolutely no artificial sparkle, star glints, lens flares, or added light rays. ' +
    'The exact prong count, stone shape, and shank pattern described must be rendered precisely. ' +
    'Photorealistic luxury jewelry editorial style.'
  );
}

/** Prompt used when reference thumbnails are attached to the request. */
export function buildPromptWithReferences(config: RingConfig): string {
  return REFERENCE_PREFIX + buildPrompt(config);
}

/**
 * Public paths of the thumbnails a multi-image provider should receive as
 * geometry references — stone shape, setting structure, shank pattern, in that
 * order, matching the wording of the reference prefix.
 */
export function referenceThumbnailPaths(config: RingConfig): string[] {
  return [
    thumbnailPath('shape', config.stone.shape),
    thumbnailPath('setting', config.setting.style),
    thumbnailPath('shank', config.shank.style),
  ];
}
