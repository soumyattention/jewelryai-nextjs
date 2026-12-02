import { createHash } from 'crypto';
import type { RingConfig } from './schema';

/**
 * Deterministic canonical form of a config.
 *
 * `engraving` is deliberately excluded: it is shown on the summary and stored on
 * the lead, but it never reaches the image model, so two configs that differ
 * only by engraving must share a render.
 */
export function canonicalizeConfig(config: RingConfig): string {
  const canonical = {
    version: config.version,
    finish: config.finish,
    halo: config.halo,
    metal: { alloy: config.metal.alloy, color: config.metal.color },
    setting: { prongStyle: config.setting.prongStyle, style: config.setting.style },
    shank: { style: config.shank.style, widthBand: config.shank.widthBand },
    stone: { caratBand: config.stone.caratBand, shape: config.stone.shape, type: config.stone.type },
  };

  return stableStringify(canonical);
}

/** sha256 hex of the canonical config - the render cache key. */
export function hashConfig(config: RingConfig): string {
  return createHash('sha256').update(canonicalizeConfig(config)).digest('hex');
}

/** JSON.stringify with object keys sorted at every depth. */
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? 'null';
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }

  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`);

  return `{${entries.join(',')}}`;
}
