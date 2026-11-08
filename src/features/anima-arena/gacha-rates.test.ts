import { describe, expect, it } from 'vitest';
import {
  BEAST_CATALOG,
  DUPLICATE_SHARD_BY_RARITY,
  GACHA_BANNER,
  GACHA_RARITY_RATES,
  getEvolvedSpeciesIds,
  getGachaEligibleSpecies,
  GACHA_VARIANT_RATES,
  getGachaRarityForRoll,
  pickGachaSpecies,
  rollGachaVariant,
  SHARD_SHOP_CATALOG,
  SHARD_SHOP_COST_BY_RARITY,
} from './services/beastCatalog';
import {
  ARENA_SKIN_CATALOG,
  COSMETIC_CATEGORY_RATES,
  COSMETIC_GACHA_BANNER,
  COSMETIC_RARITY_RATES,
  HABITAT_GACHA_CATALOG,
  PEDESTAL_CATALOG,
  rollCosmeticGachaItem,
} from './services/arenaCosmeticsCatalog';

describe('gacha published rates', () => {
  it('sums to 100 percent', () => {
    expect(GACHA_RARITY_RATES.reduce((total, tier) => total + tier.ratePercent, 0)).toBe(100);
  });

  it.each([
    [0, 'Mythic'],
    [0.99, 'Mythic'],
    [1, 'Legendary'],
    [4.99, 'Legendary'],
    [5, 'Epic'],
    [19.99, 'Epic'],
    [20, 'Rare'],
    [59.99, 'Rare'],
    [60, 'Common'],
    [99.99, 'Common'],
  ] as const)('maps a %s%% roll to %s', (roll, expectedRarity) => {
    expect(getGachaRarityForRoll(roll)).toBe(expectedRarity);
  });

  it('publishes variant odds that the pull uses', () => {
    expect(GACHA_VARIANT_RATES.reduce((total, tier) => total + tier.ratePercent, 0)).toBe(100);
    expect(rollGachaVariant('Mythic', 0.99)).toBe('celestial');
    expect(rollGachaVariant('Rare', 0)).toBe('celestial');
    expect(rollGachaVariant('Rare', 0.05)).toBe('shiny');
    expect(rollGachaVariant('Rare', 0.12)).toBe('corrupted');
    expect(rollGachaVariant('Rare', 0.18)).toBe('ancient');
    expect(rollGachaVariant('Rare', 0.24)).toBe('normal');
    expect(rollGachaVariant('Common', 0.999)).toBe('normal');
  });

  it('documents a hard pity and its conditional UR/SSR split', () => {
    expect(GACHA_BANNER.PITY_TARGET).toBe(90);
    expect(GACHA_BANNER.PITY_MYTHIC_CHANCE_PERCENT).toBe(10);
  });

  it('keeps evolved stages out of the gacha pool', () => {
    const evolved = getEvolvedSpeciesIds();
    expect(evolved.has('fox_flame')).toBe(true);
    expect(getGachaEligibleSpecies('Legendary').some((species) => evolved.has(species.id))).toBe(false);
  });

  it('weights featured species inside a rarity without changing banner rates', () => {
    expect(GACHA_BANNER.FEATURED_WEIGHT).toBe(3);
    const pool = getGachaEligibleSpecies('Legendary');
    const featuredId = pool[0]?.id;
    expect(featuredId).toBeTruthy();
    let hits = 0;
    const n = 3000;
    for (let i = 0; i < n; i += 1) {
      const picked = pickGachaSpecies('Legendary', [featuredId], () => (i + 0.5) / n);
      if (picked?.id === featuredId) hits += 1;
    }
    const uniform = 1 / pool.length;
    const featuredShare = GACHA_BANNER.FEATURED_WEIGHT / (pool.length - 1 + GACHA_BANNER.FEATURED_WEIGHT);
    expect(hits / n).toBeGreaterThan(uniform);
    expect(Math.abs(hits / n - featuredShare)).toBeLessThan(0.08);
  });

  it('gives Rare duplicates more shards than Common', () => {
    expect(DUPLICATE_SHARD_BY_RARITY.Rare).toBe(12);
    expect(DUPLICATE_SHARD_BY_RARITY.Common).toBe(6);
    expect(BEAST_CATALOG.ember_lizard).toBeDefined();
  });

  it('keeps Mythic out of shard exchange and prices Legendary/Epic steeply', () => {
    expect(SHARD_SHOP_COST_BY_RARITY.Mythic).toBeNull();
    expect(SHARD_SHOP_CATALOG.some((item) => BEAST_CATALOG[item.speciesId]?.rarity === 'Mythic')).toBe(false);
    expect(SHARD_SHOP_COST_BY_RARITY.Legendary).toBe(720);
    expect(SHARD_SHOP_COST_BY_RARITY.Epic).toBe(240);
    expect(SHARD_SHOP_CATALOG.find((item) => item.speciesId === 'obsidian_lynx')?.shardsCost).toBe(720);
  });

  it('publishes balanced pedestal, arena, and habitat gacha rates summing to 100%', () => {
    expect(COSMETIC_CATEGORY_RATES.reduce((sum, item) => sum + item.ratePercent, 0)).toBe(100);
    expect(COSMETIC_RARITY_RATES.reduce((sum, item) => sum + item.ratePercent, 0)).toBe(100);
    expect(COSMETIC_GACHA_BANNER.BEAST_PULL_BONUS_CHANCE_PERCENT).toBe(35);
    expect(COSMETIC_GACHA_BANNER.BEAST_10X_MIN_BONUS_DROPS).toBe(2);
    expect(Object.keys(PEDESTAL_CATALOG).length).toBeGreaterThanOrEqual(8);
    expect(Object.keys(ARENA_SKIN_CATALOG).length).toBeGreaterThanOrEqual(6);
    expect(Object.keys(HABITAT_GACHA_CATALOG).length).toBe(6);

    const mythicRoll = rollCosmeticGachaItem(() => 0.005);
    expect(mythicRoll.rarity).toBe('Mythic');
    const guaranteedEpicPlus = rollCosmeticGachaItem(() => 0.99, 'Epic');
    expect(['Epic', 'Legendary', 'Mythic']).toContain(guaranteedEpicPlus.rarity);
  });
});
