import { describe, it, expect } from 'vitest';
import { calculateDamage, createCombatantState, getElementMultiplier } from './services/combatDamageEngine';
import { createStarterBeast, beastInventoryService } from './services/beastInventoryService';
import { BEAST_CATALOG } from './services/beastCatalog';

describe('Beast Arena Combat & Damage Engine', () => {
  it('correctly calculates elemental advantage (Fire vs Nature = 1.4x, Fire vs Water = 0.75x)', () => {
    const fireVsNature = getElementMultiplier('fire', 'nature');
    expect(fireVsNature.multiplier).toBe(1.4);
    expect(fireVsNature.rating).toBe('super_effective');

    const fireVsWater = getElementMultiplier('fire', 'water');
    expect(fireVsWater.multiplier).toBe(0.75);
    expect(fireVsWater.rating).toBe('resisted');

    const fireVsFire = getElementMultiplier('fire', 'fire');
    expect(fireVsFire.multiplier).toBe(1.0);
    expect(fireVsFire.rating).toBe('neutral');
  });

  it('correctly computes RPG defense mitigation and damage output', () => {
    const attackerBeast = createStarterBeast('ember_lizard', 'Charmander');
    const defenderBeast = createStarterBeast('seed_sprout', 'Bulbasaur');

    const attackerState = createCombatantState(attackerBeast);
    const defenderState = createCombatantState(defenderBeast);

    const skill = BEAST_CATALOG.ember_lizard.skills[1]; // Hơi Thở Tro Tàn (power 70, fire)

    const result = calculateDamage(attackerState, defenderState, skill);

    expect(result.finalDamage).toBeGreaterThan(0);
    expect(result.elementMultiplier).toBe(1.4);
    expect(result.elementRating).toBe('super_effective');
    expect(result.defMitigationPercent).toBeGreaterThan(0);
    expect(result.log).toContain('Charmander sử dụng [Hơi Thở Tro Tàn]');
    expect(result.log).toContain('KHẮC HỆ (x1.4)');
  });

  it('handles training, feeding, and evolution flow in inventory service', () => {
    const beast = createStarterBeast('ember_lizard', 'Tiểu Hỏa Tích');
    beast.level = 16; // Ready to evolve

    beastInventoryService.saveBeasts([beast]);

    const evolveRes = beastInventoryService.evolveBeast(beast.instanceId);
    expect(evolveRes.success).toBe(true);
    expect(evolveRes.beast?.speciesId).toBe('flame_raptor');
    expect(evolveRes.beast?.nickname).toBe('Hỏa Khủng Long');
  });
});
