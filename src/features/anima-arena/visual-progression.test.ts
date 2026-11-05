import { describe, expect, it } from 'vitest';
import { resolveBeastVisualProgression } from './services/threeModelCache';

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
