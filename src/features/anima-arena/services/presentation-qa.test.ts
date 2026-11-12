import { describe, it, expect } from 'vitest';
import { BEAST_CATALOG } from './beastCatalog';
import { resolveCreaturePresentation, resolveEffectivePresentation, getCreaturePresentationInfo } from './creaturePresentationResolver';
import { hasSuitableBeastModel, resolveBeastModelUrl } from './beastModelCatalog';
import { resolveBeastThumbnailUrl } from '../components/BeastThumbnail';

describe('Phase 4E: Visual QA & Presentation Integration Verification', () => {
  it('validates presentation policy and effective rendering across all 122 runtime species', () => {
    const speciesList = Object.values(BEAST_CATALOG);
    expect(speciesList.length).toBe(122);

    let policy3d = 0;
    let policy25d = 0;
    let policy2d = 0;

    let effective3d = 0;
    let effective25d = 0;
    let effective2d = 0;

    let modelsAvailable = 0;
    let modelsMissing = 0;

    const evolutionTargets = new Set<string>();
    speciesList.forEach((s) => {
      if (s.evolvesTo) evolutionTargets.add(s.evolvesTo);
    });

    const matrixReport: Array<{
      id: string;
      rarity: string;
      policy: string;
      effective: string;
      hasModel: boolean;
      isTarget: boolean;
    }> = [];

    for (const species of speciesList) {
      const id = species.id;
      const policy = resolveCreaturePresentation(id);
      const effective = resolveEffectivePresentation(id);
      const hasModel = hasSuitableBeastModel(id);
      const isTarget = evolutionTargets.has(id);

      if (policy === '3d') policy3d++;
      else if (policy === '2.5d') policy25d++;
      else if (policy === '2d') policy2d++;

      if (effective === '3d') effective3d++;
      else if (effective === '2.5d') effective25d++;
      else if (effective === '2d') effective2d++;

      if (hasModel) modelsAvailable++;
      else modelsMissing++;

      matrixReport.push({
        id,
        rarity: species.rarity,
        policy,
        effective,
        hasModel,
        isTarget,
      });
    }

    // Target Policy breakdown
    expect(policy3d).toBe(103);
    expect(policy25d).toBe(3);
    expect(policy2d).toBe(16);

    // Effective Runtime breakdown:
    // 98 species have usable 3D models (97 baseline + gaia_titan fixed in 4D-1)
    // 5 species with 3D policy safely fall back to 2D (marsh_leviathan, leviathan_cannon, thunder_monarch, tempest_hydra, fen_crocodile)
    expect(effective3d).toBe(98);
    expect(effective25d).toBe(3);
    expect(effective2d).toBe(21); // 16 policy 2D + 5 missing 3D models

    expect(modelsAvailable).toBe(98);
    expect(modelsMissing).toBe(24);
  });

  describe('Special Species Visual QA Contracts', () => {
    it('verifies gaia_titan resolves to 3D model with 3D policy and 3D effective rendering', () => {
      const info = getCreaturePresentationInfo('gaia_titan');
      expect(info.policy).toBe('3d');
      expect(info.effective).toBe('3d');
      expect(info.hasModel).toBe(true);
      expect(info.modelUrl).toBe('/assets/models/beasts/gaia-titan.glb');
      expect(info.thumbnailUrl).toBe('/assets/beast-thumbnails/gaia_titan.png');
    });

    it('verifies marsh_leviathan policy is 3D but safely falls back to 2D without physical model', () => {
      const info = getCreaturePresentationInfo('marsh_leviathan');
      expect(info.policy).toBe('3d');
      expect(info.effective).toBe('2d');
      expect(info.hasModel).toBe(false);
      expect(info.modelUrl).toBeNull();
      expect(info.thumbnailUrl).toBe('/assets/beast-thumbnails/marsh_leviathan.png');
    });

    it('verifies leviathan_cannon safely falls back to 2D while preserving evolution target role', () => {
      const info = getCreaturePresentationInfo('leviathan_cannon');
      expect(info.policy).toBe('3d');
      expect(info.effective).toBe('2d');
      expect(info.hasModel).toBe(false);
      expect(info.modelUrl).toBeNull();
      expect(BEAST_CATALOG.tidal_tortoise.evolvesTo).toBe('leviathan_cannon');
    });

    it('verifies thunder_monarch safely falls back to 2D while preserving evolution target role', () => {
      const info = getCreaturePresentationInfo('thunder_monarch');
      expect(info.policy).toBe('3d');
      expect(info.effective).toBe('2d');
      expect(info.hasModel).toBe(false);
      expect(info.modelUrl).toBeNull();
      expect(BEAST_CATALOG.spark_rodent.evolvesTo).toBe('thunder_monarch');
    });

    it('verifies tempest_hydra safely falls back to 2D presentation without crashing', () => {
      const info = getCreaturePresentationInfo('tempest_hydra');
      expect(info.policy).toBe('3d');
      expect(info.effective).toBe('2d');
      expect(info.hasModel).toBe(false);
      expect(info.modelUrl).toBeNull();
      expect(info.thumbnailUrl).toBe('/assets/beast-thumbnails/tempest_hydra.png');
    });
  });

  describe('Thumbnail Safety & Graceful Degradation', () => {
    it('generates consistent thumbnail URLs for all 122 species', () => {
      for (const id of Object.keys(BEAST_CATALOG)) {
        const url = resolveBeastThumbnailUrl(id);
        expect(url).toBe(`/assets/beast-thumbnails/${id}.png`);
      }
    });

    it('safely handles unknown species IDs without exceptions', () => {
      expect(resolveCreaturePresentation('unknown_alien')).toBe('2d');
      expect(resolveEffectivePresentation('unknown_alien')).toBe('2d');
      expect(resolveBeastThumbnailUrl('unknown_alien')).toBe('/assets/beast-thumbnails/unknown_alien.png');
    });
  });
});
