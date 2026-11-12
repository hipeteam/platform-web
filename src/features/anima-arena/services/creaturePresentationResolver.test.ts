import { describe, it, expect } from 'vitest';
import {
  resolveCreaturePresentation,
  resolveEffectivePresentation,
  getCreaturePresentationInfo,
  TARGET_2D_SPECIES,
  TARGET_2_5D_SPECIES,
} from './creaturePresentationResolver';
import { BEAST_CATALOG } from './beastCatalog';
import { hasSuitableBeastModel, resolveBeastModelUrl } from './beastModelCatalog';

describe('Phase 4D-2: Creature Presentation Resolver Contract', () => {
  it('resolves known 3D species deterministically to 3d', () => {
    expect(resolveCreaturePresentation('ember_lizard')).toBe('3d');
    expect(resolveCreaturePresentation('aqua_turtle')).toBe('3d');
    expect(resolveCreaturePresentation('seed_sprout')).toBe('3d');
    expect(resolveCreaturePresentation('gaia_titan')).toBe('3d');
    expect(resolveCreaturePresentation('phoenix_solar')).toBe('3d');
    expect(resolveCreaturePresentation('rex_primordial')).toBe('3d');
  });

  it('resolves designated 2.5D species deterministically to 2.5d', () => {
    expect(resolveCreaturePresentation('eclipse_empress')).toBe('2.5d');
    expect(resolveCreaturePresentation('coral_manta')).toBe('2.5d');
    expect(resolveCreaturePresentation('spark_rodent')).toBe('2.5d');
  });

  it('resolves designated 2D species deterministically to 2d', () => {
    for (const speciesId of TARGET_2D_SPECIES) {
      expect(resolveCreaturePresentation(speciesId)).toBe('2d');
    }
  });

  it('does not throw on unknown/invalid species and returns 2d fallback', () => {
    expect(() => resolveCreaturePresentation('nonexistent_creature')).not.toThrow();
    expect(resolveCreaturePresentation('nonexistent_creature')).toBe('2d');
    expect(resolveCreaturePresentation('')).toBe('2d');
    // @ts-expect-error testing invalid input runtime safety
    expect(resolveCreaturePresentation(null)).toBe('2d');
    // @ts-expect-error testing invalid input runtime safety
    expect(resolveCreaturePresentation(undefined)).toBe('2d');
  });

  it('covers all 122 runtime species with exactly 3d, 2.5d, or 2d', () => {
    const speciesList = Object.keys(BEAST_CATALOG);
    expect(speciesList.length).toBe(122);

    let count3d = 0;
    let count25d = 0;
    let count2d = 0;

    for (const speciesId of speciesList) {
      const presentation = resolveCreaturePresentation(speciesId);
      expect(['3d', '2.5d', '2d']).toContain(presentation);
      if (presentation === '3d') count3d++;
      else if (presentation === '2.5d') count25d++;
      else if (presentation === '2d') count2d++;
    }

    expect(count3d).toBe(103);
    expect(count25d).toBe(3);
    expect(count2d).toBe(16);
    expect(count3d + count25d + count2d).toBe(122);
  });

  it('strictly distinguishes presentation policy from model availability', () => {
    // marsh_leviathan: policy is 3d, but physical asset is missing
    const marshPolicy = resolveCreaturePresentation('marsh_leviathan');
    const marshHasModel = hasSuitableBeastModel('marsh_leviathan');
    const marshEffective = resolveEffectivePresentation('marsh_leviathan');

    expect(marshPolicy).toBe('3d');
    expect(marshHasModel).toBe(false);
    expect(marshEffective).toBe('2d'); // Graceful fallback
    expect(resolveBeastModelUrl('marsh_leviathan')).toBeNull();

    // gaia_titan: policy is 3d, and model is mapped (fixed in Phase 4D-1)
    const gaiaPolicy = resolveCreaturePresentation('gaia_titan');
    const gaiaHasModel = hasSuitableBeastModel('gaia_titan');
    const gaiaEffective = resolveEffectivePresentation('gaia_titan');

    expect(gaiaPolicy).toBe('3d');
    expect(gaiaHasModel).toBe(true);
    expect(gaiaEffective).toBe('3d');
    expect(resolveBeastModelUrl('gaia_titan')).toBe('/assets/models/beasts/gaia-titan.glb');
  });

  it('provides complete presentation info without modifying catalog data or requiring PlayerBeast', () => {
    const info = getCreaturePresentationInfo('gaia_titan');
    expect(info).toEqual({
      speciesId: 'gaia_titan',
      policy: '3d',
      effective: '3d',
      hasModel: true,
      modelUrl: '/assets/models/beasts/gaia-titan.glb',
      thumbnailUrl: '/assets/beast-thumbnails/gaia_titan.png',
    });

    // Catalog integrity: BEAST_CATALOG.gaia_titan is unchanged
    expect(BEAST_CATALOG.gaia_titan.id).toBe('gaia_titan');
    expect(BEAST_CATALOG.gaia_titan.element).toBe('nature');
  });
});
