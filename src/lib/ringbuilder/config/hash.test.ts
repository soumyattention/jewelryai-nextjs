/**
 * Run with: npm run ringbuilder:test
 *
 * The cache key is the whole economics of the app — a wrong hash either burns
 * money on duplicate renders or serves someone else's ring.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { hashConfig } from './hash';
import { RingConfigSchema, reconcileConfig, type RingConfig } from './schema';

const base: RingConfig = {
  version: 1,
  stone: { shape: 'round', type: 'natural_diamond', caratBand: '1_00' },
  setting: { style: 'prong_6', prongStyle: 'rounded' },
  halo: 'single',
  shank: { style: 'pave', widthBand: 'standard' },
  metal: { alloy: 'gold_18k', color: 'yellow' },
  finish: 'polished',
};

test('key order does not change the hash', () => {
  const reordered = {
    finish: base.finish,
    metal: { color: base.metal.color, alloy: base.metal.alloy },
    shank: { widthBand: base.shank.widthBand, style: base.shank.style },
    halo: base.halo,
    setting: { prongStyle: base.setting.prongStyle, style: base.setting.style },
    stone: { type: base.stone.type, caratBand: base.stone.caratBand, shape: base.stone.shape },
    version: base.version,
  } as RingConfig;

  assert.equal(hashConfig(base), hashConfig(reordered));
});

test('engraving is excluded from the hash', () => {
  assert.equal(hashConfig(base), hashConfig({ ...base, engraving: 'A & B' }));
  assert.equal(hashConfig({ ...base, engraving: 'one' }), hashConfig({ ...base, engraving: 'two' }));
});

test('any rendered attribute changes the hash', () => {
  const variants: RingConfig[] = [
    { ...base, finish: 'matte' },
    { ...base, halo: 'double' },
    { ...base, stone: { ...base.stone, caratBand: '2_00' } },
    { ...base, setting: { ...base.setting, prongStyle: 'claw' } },
    { ...base, shank: { ...base.shank, widthBand: 'bold' } },
    { ...base, metal: { alloy: 'platinum', color: 'white' } },
  ];

  const hashes = new Set([hashConfig(base), ...variants.map(hashConfig)]);
  assert.equal(hashes.size, variants.length + 1);
});

test('the hash is a sha256 hex digest', () => {
  assert.match(hashConfig(base), /^[0-9a-f]{64}$/);
});

test('impossible combinations are rejected', () => {
  assert.equal(RingConfigSchema.safeParse({ ...base, metal: { alloy: 'platinum', color: 'yellow' } }).success, false);
  assert.equal(
    RingConfigSchema.safeParse({ ...base, setting: { style: 'tension', prongStyle: 'rounded' }, halo: 'single' })
      .success,
    false
  );
  assert.equal(
    RingConfigSchema.safeParse({ ...base, setting: { style: 'bezel', prongStyle: 'claw' } }).success,
    false
  );
  assert.equal(RingConfigSchema.safeParse({ ...base, engraving: 'x'.repeat(21) }).success, false);
});

test('reconcile repairs a config the UI would otherwise leave impossible', () => {
  const repaired = reconcileConfig({
    ...base,
    metal: { alloy: 'platinum', color: 'rose' },
    setting: { style: 'tension', prongStyle: 'claw' },
  });

  assert.equal(repaired.metal.color, 'white');
  assert.equal(repaired.halo, 'none');
});
