import { describe, expect, it } from 'vitest';
import { beastGrowthScale, resolveBeastVisualProgression } from './services/threeModelCache';

describe('beast visual progression', () => {
  it('keeps a base-stage creature free of automatic rarity ornaments', () => {
    expect(resolveBeastVisualProgression(1, 1, 'normal')).toEqual({
      hasStageX: false,
      hasStageY: false,
      hasStageZ: false,
      orbitingAccents: 0,
    });
  });

  it('reveals body changes from level and evolution stage', () => {
    expect(resolveBeastVisualProgression(2, 5, 'normal')).toEqual({
      hasStageX: true,
      hasStageY: true,
      hasStageZ: false,
      orbitingAccents: 0,
    });
    expect(resolveBeastVisualProgression(3, 1, 'normal')).toEqual({
      hasStageX: true,
      hasStageY: true,
      hasStageZ: true,
      orbitingAccents: 2,
    });
  });

  it('reserves the final stage signature for progression or an explicit celestial variant', () => {
    expect(resolveBeastVisualProgression(1, 1, 'shiny').hasStageZ).toBe(false);
    expect(resolveBeastVisualProgression(1, 1, 'celestial').hasStageZ).toBe(true);
    expect(resolveBeastVisualProgression(1, 15, 'normal').hasStageZ).toBe(true);
  });
});

describe('beast growth scale', () => {
  it('grows by level bands and evolution stage', () => {
    expect(beastGrowthScale(1, 1)).toBe(0.72);
    expect(beastGrowthScale(1, 2)).toBe(0.72);
    expect(beastGrowthScale(1, 3)).toBe(0.92);
    expect(beastGrowthScale(1, 5)).toBe(0.92);
    expect(beastGrowthScale(1, 6)).toBe(1.08);
    expect(beastGrowthScale(2, 1)).toBe(1.08);
    expect(beastGrowthScale(1, 16)).toBe(1.28);
    expect(beastGrowthScale(3, 1)).toBe(1.28);
  });
});
