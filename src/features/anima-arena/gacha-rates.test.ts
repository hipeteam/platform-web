import { describe, expect, it } from 'vitest';
import { GACHA_BANNER, GACHA_RARITY_RATES, getGachaRarityForRoll } from './services/beastCatalog';

describe('gacha published rates', () => {
  it('sums to 100 percent', () => {
    expect(GACHA_RARITY_RATES.reduce((total, tier) => total + tier.ratePercent, 0)).toBe(100);
  });

  it.each([
    [0, 'Mythic'],
    [2.99, 'Mythic'],
    [3, 'Legendary'],
    [11.99, 'Legendary'],
    [12, 'Epic'],
    [39.99, 'Epic'],
    [40, 'Rare'],
    [74.99, 'Rare'],
    [75, 'Common'],
    [99.99, 'Common'],
  ] as const)('maps a %s%% roll to %s', (roll, expectedRarity) => {
    expect(getGachaRarityForRoll(roll)).toBe(expectedRarity);
  });

  it('documents a hard pity and its conditional UR/SSR split', () => {
    expect(GACHA_BANNER.PITY_TARGET).toBe(40);
    expect(GACHA_BANNER.PITY_MYTHIC_CHANCE_PERCENT).toBe(25);
  });
});
