import { describe, it, expect } from 'vitest';
import type { PlayerBeast } from '../../../types/beast.types';
import { BEAST_CATALOG } from '../../../services/beastCatalog';
import {
  playerBeastToCreature,
  normalizeRoomCode,
  isValidRoomCode,
  clampPercentage,
  computeWinRatePercent,
} from '../pvpUtils';

function makeSampleBeast(overrides: Partial<PlayerBeast> = {}): PlayerBeast {
  return {
    instanceId: 'beast-1',
    speciesId: 'ember_lizard',
    nickname: 'Blaze',
    level: 10,
    xp: 250,
    stars: 3,
    bond: 50,
    currentHp: 120,
    energy: 100,
    equippedSkillIds: [],
    isShiny: false,
    equippedRune: undefined,
    ...overrides,
  };
}

describe('pvpUtils', () => {
  it('maps a valid PlayerBeast to Creature with accurate stats, element, and skills', () => {
    const beast = makeSampleBeast({
      speciesId: 'ember_lizard',
      level: 12,
      stars: 3,
      bond: 60,
      isShiny: true,
      equippedRune: 'fury',
    });
    const creature = playerBeastToCreature(beast);
    const species = BEAST_CATALOG.ember_lizard;

    expect(creature.id).toBe('beast-1');
    expect(creature.species_id).toBe('ember_lizard');
    expect(creature.name).toBe(species.name);
    expect(creature.nickname).toBe('Blaze');
    expect(creature.element).toBe(species.element);
    expect(creature.level).toBe(12);
    expect(creature.stars).toBe(3);
    expect(creature.is_shiny).toBe(true);
    expect(creature.equipped_rune).toBe('fury');
    expect(creature.max_hp).toBeGreaterThan(0);
    expect(creature.attack).toBeGreaterThan(species.baseStats.atk);
    expect(creature.skills.length).toBe(species.skills.length);
  });

  it('handles unknown speciesId gracefully without throwing by falling back to ember_lizard', () => {
    const unknownBeast = makeSampleBeast({
      speciesId: 'non_existent_species_xyz',
      nickname: '',
    });
    const creature = playerBeastToCreature(unknownBeast);

    expect(creature.id).toBe('beast-1');
    expect(creature.species_id).toBe('non_existent_species_xyz');
    expect(creature.name).toBe(BEAST_CATALOG.ember_lizard.name);
    expect(creature.nickname).toBe(BEAST_CATALOG.ember_lizard.name);
    expect(creature.skills.length).toBeGreaterThan(0);
  });

  it('normalizes and validates PvP room codes cleanly', () => {
    expect(normalizeRoomCode('  k9w4b ')).toBe('K9W4B');
    expect(normalizeRoomCode('ab-12_cd!@#')).toBe('AB12CD');
    expect(normalizeRoomCode('a'.repeat(30))).toHaveLength(16);

    expect(isValidRoomCode('k9w4b')).toBe(true);
    expect(isValidRoomCode('  ')).toBe(false);
    expect(isValidRoomCode('A1')).toBe(false);
  });

  it('clamps HP/timer percentages and win rates strictly within [0, 100]', () => {
    expect(clampPercentage(50, 100)).toBe(50);
    expect(clampPercentage(-10, 100)).toBe(0);
    expect(clampPercentage(150, 100)).toBe(100);
    expect(clampPercentage(10, 0)).toBe(0);

    expect(computeWinRatePercent(0, 0)).toBe(0);
    expect(computeWinRatePercent(3, 1)).toBe(75);
    expect(computeWinRatePercent(10, 0)).toBe(100);
  });
});
