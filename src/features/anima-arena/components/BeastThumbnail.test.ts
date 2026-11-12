import { describe, it, expect } from 'vitest';
import { resolveBeastThumbnailUrl } from './BeastThumbnail';
import { BEAST_CATALOG } from '../services/beastCatalog';

describe('Phase 4D-1: BeastThumbnail 2D Static Optimization', () => {
  it('resolves standard thumbnail URL path for species', () => {
    expect(resolveBeastThumbnailUrl('rabbit_moon')).toBe('/assets/beast-thumbnails/rabbit_moon.png');
    expect(resolveBeastThumbnailUrl('gaia_titan')).toBe('/assets/beast-thumbnails/gaia_titan.png');
    expect(resolveBeastThumbnailUrl('phoenix_solar')).toBe('/assets/beast-thumbnails/phoenix_solar.png');
  });

  it('verifies catalog-wide thumbnail resolution consistency across all 122 species', () => {
    const catalogSpecies = Object.keys(BEAST_CATALOG);

    // Exactly 122 species in runtime catalog
    expect(catalogSpecies.length).toBe(122);

    for (const speciesId of catalogSpecies) {
      const url = resolveBeastThumbnailUrl(speciesId);
      expect(url).toBe(`/assets/beast-thumbnails/${speciesId}.png`);
      expect(url.startsWith('/assets/beast-thumbnails/')).toBe(true);
      expect(url.endsWith('.png')).toBe(true);
    }
  });
});
