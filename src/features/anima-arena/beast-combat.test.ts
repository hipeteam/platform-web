import { describe, it, expect } from 'vitest';
import { calculateDamage, createCombatantState, getElementMultiplier } from './services/combatDamageEngine';
import { createStarterBeast, beastInventoryService } from './services/beastInventoryService';
import { BEAST_CATALOG } from './services/beastCatalog';

describe('Beast Arena Combat & Damage Engine v2', () => {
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

  it('correctly distinguishes offensive attacks from pure status/barrier skills', () => {
    const attackerBeast = createStarterBeast('aqua_turtle', 'Squirtle');
    const defenderBeast = createStarterBeast('ember_lizard', 'Charmander');

    const attackerState = createCombatantState(attackerBeast);
    const defenderState = createCombatantState(defenderBeast);

    // Pure status skill: Kim Giáp Hộ Mệnh (power: 0, barrier)
    const barrierSkill = BEAST_CATALOG.aqua_turtle.skills[1];
    const statusResult = calculateDamage(attackerState, defenderState, barrierSkill);

    expect(statusResult.isStatusOnly).toBe(true);
    expect(statusResult.finalDamage).toBe(0);
    expect(statusResult.barrierGranted).toBeGreaterThan(0);
    expect(statusResult.log).toContain('Nhận Khiên Hộ Thể');

    // Offensive skill: Súng Nước Áp Lực (power: 40)
    const attackSkill = BEAST_CATALOG.aqua_turtle.skills[0];
    const attackResult = calculateDamage(attackerState, defenderState, attackSkill);

    expect(attackResult.isStatusOnly).toBe(false);
    expect(attackResult.finalDamage).toBeGreaterThan(0);
    expect(attackResult.elementMultiplier).toBe(1.4);
    expect(attackResult.elementRating).toBe('super_effective');
  });

  it('handles star-up breakthrough, AFK rewards, and 3v3 team management', () => {
    const beasts = beastInventoryService.getBeasts();
    const primary = beasts[0];

    // Give shards for star up
    const res = beastInventoryService.getResources();
    res.shards = 100;
    beastInventoryService.saveResources(res);

    const starRes = beastInventoryService.starUpBeast(primary.instanceId);
    expect(starRes.success).toBe(true);
    expect(starRes.beast?.stars).toBe(2);

    // AFK harvest
    const afkRes = beastInventoryService.collectAfkHabitatRewards();
    expect(afkRes.gold).toBeGreaterThan(0);

    // Team management
    const team = beastInventoryService.getActiveTeam();
    expect(team.length).toBeGreaterThanOrEqual(1);
    expect(team.length).toBeLessThanOrEqual(3);
  });
});
