import { describe, it, expect } from 'vitest';
import type { PlayerBeast } from '../../../types/beast.types';
import { BEAST_CATALOG } from '../../../services/beastCatalog';
import {
  evolutionLine,
  formSlides,
  scaledStats,
  skillMark,
} from '../beastDetailUtils';

function makeBeast(overrides: Partial<PlayerBeast> = {}): PlayerBeast {
  return {
    instanceId: 'b-1',
    speciesId: 'ember_lizard',
    nickname: 'Ember',
    level: 10,
    xp: 100,
    stars: 2,
    bond: 40,
    currentHp: 120,
    energy: 100,
    equippedSkillIds: [],
    isShiny: false,
    equippedRune: undefined,
    ...overrides,
  };
}

describe('beastDetailUtils', () => {
  it('computes full multi-stage evolutionLine from any stage in the chain', () => {
    const fromRoot = evolutionLine('seed_sprout');
    const fromMid = evolutionLine('bloom_beast');
    const fromFinal = evolutionLine('gaia_titan');

    expect(fromRoot).toEqual(['seed_sprout', 'bloom_beast', 'gaia_titan']);
    expect(fromMid).toEqual(fromRoot);
    expect(fromFinal).toEqual(fromRoot);
  });

  it('returns single-element evolutionLine for non-evolving or unknown speciesId', () => {
    expect(evolutionLine('unknown_species_xyz')).toEqual(['unknown_species_xyz']);

    const standalone = Object.values(BEAST_CATALOG).find(
      (s) => !s.evolvesTo && !Object.values(BEAST_CATALOG).some((other) => other.evolvesTo === s.id),
    );
    if (standalone) {
      expect(evolutionLine(standalone.id)).toEqual([standalone.id]);
    }
  });

  it('builds ordered formSlides with stars 1..5 and valid stage/level metadata', () => {
    const slides = formSlides('seed_sprout');
    expect(slides.length).toBeGreaterThanOrEqual(5);
    expect(slides.length % 5).toBe(0);

    const firstFive = slides.slice(0, 5);
    expect(firstFive.map((s) => s.stars)).toEqual([1, 2, 3, 4, 5]);
    expect(firstFive[0]).toMatchObject({ stars: 1, stage: 1, level: 1 });
    expect(firstFive[4]).toMatchObject({ stars: 5, stage: 3, level: 16 });
  });

  it('returns empty formSlides for unknown speciesId without throwing', () => {
    expect(formSlides('non_existent_xyz')).toEqual([]);
  });

  it('computes scaledStats with rune/shiny multipliers and falls back safely for unknown speciesId', () => {
    const base = scaledStats(makeBeast({ equippedRune: undefined, isShiny: false }));
    const furyShiny = scaledStats(makeBeast({ equippedRune: 'fury', isShiny: true }));
    expect(furyShiny.atk).toBeGreaterThan(base.atk);

    const unknownStats = scaledStats(makeBeast({ speciesId: 'unknown_xyz' }));
    expect(unknownStats.hp).toBeGreaterThan(0);
    expect(unknownStats.atk).toBeGreaterThan(0);
  });

  it('maps skillMark accurately for effect types and basic attacks', () => {
    const sampleSkill = BEAST_CATALOG.ember_lizard.skills[0];
    const mark = skillMark(sampleSkill);
    expect(mark.icon.length).toBeGreaterThan(0);
    expect(mark.label.length).toBeGreaterThan(0);
  });
});
