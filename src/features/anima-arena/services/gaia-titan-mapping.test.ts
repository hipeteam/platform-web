import { describe, it, expect } from 'vitest';
import { resolveBeastModelUrl, hasSuitableBeastModel } from './beastModelCatalog';
import { resolveBeastGlbUrl } from './threeModelCache';
import { resolveBeastThumbnailUrl } from '../components/BeastThumbnail';

describe('Phase 4D-1: Gaia Titan & Gaia Wisp Model Catalog Contract', () => {
  it('correctly maps gaia_titan to gaia-titan.glb', () => {
    const url = resolveBeastModelUrl('gaia_titan');
    expect(url).toBe('/assets/models/beasts/gaia-titan.glb');
    expect(resolveBeastGlbUrl('gaia_titan', 'titan', 3)).toBe('/assets/models/beasts/gaia-titan.glb');
    expect(hasSuitableBeastModel('gaia_titan')).toBe(true);
  });

  it('ensures gaia_wisp retains its valid model mapping without regression', () => {
    const url = resolveBeastModelUrl('gaia_wisp');
    expect(url).toBe('/assets/models/beasts/gaia-titan.glb');
    expect(resolveBeastGlbUrl('gaia_wisp', 'aberrant', 1)).toBe('/assets/models/beasts/gaia-titan.glb');
    expect(hasSuitableBeastModel('gaia_wisp')).toBe(true);
  });

  it('verifies 2D thumbnail resolution for gaia_titan and gaia_wisp', () => {
    expect(resolveBeastThumbnailUrl('gaia_titan')).toBe('/assets/beast-thumbnails/gaia_titan.png');
    expect(resolveBeastThumbnailUrl('gaia_wisp')).toBe('/assets/beast-thumbnails/gaia_wisp.png');
  });
});
