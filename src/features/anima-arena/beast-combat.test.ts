import { describe, it, expect } from 'vitest';
import { calculateDamage, createCombatantState, getElementMultiplier } from './services/combatDamageEngine';
import { createStarterBeast, beastInventoryService } from './services/beastInventoryService';
import { BEAST_CATALOG, GROUP_CONFIG, ROLE_CONFIG, ELEMENT_CONFIG } from './services/beastCatalog';

describe('Beast Arena Combat & Damage Engine v3 (5 Groups × 9 Elements)', () => {
  it('correctly calculates elemental advantage across the 9 elements chart', () => {
    // Fire vs Nature & Ice
    const fireVsNature = getElementMultiplier('fire', 'nature');
    expect(fireVsNature.multiplier).toBe(1.4);
    expect(fireVsNature.rating).toBe('super_effective');

    const fireVsIce = getElementMultiplier('fire', 'ice');
    expect(fireVsIce.multiplier).toBe(1.4);
    expect(fireVsIce.rating).toBe('super_effective');

    // Wind vs Earth
    const windVsEarth = getElementMultiplier('wind', 'earth');
    expect(windVsEarth.multiplier).toBe(1.4);
    expect(windVsEarth.rating).toBe('super_effective');

    // Ice vs Wind
    const iceVsWind = getElementMultiplier('ice', 'wind');
    expect(iceVsWind.multiplier).toBe(1.4);
    expect(iceVsWind.rating).toBe('super_effective');

    // Lightning vs Water
    const lightningVsWater = getElementMultiplier('lightning', 'water');
    expect(lightningVsWater.multiplier).toBe(1.4);
    expect(lightningVsWater.rating).toBe('super_effective');

    // Resisted checks
    const fireVsWater = getElementMultiplier('fire', 'water');
    expect(fireVsWater.multiplier).toBe(0.75);
    expect(fireVsWater.rating).toBe('resisted');

    const windVsIce = getElementMultiplier('wind', 'ice');
    expect(windVsIce.multiplier).toBe(0.75);
    expect(windVsIce.rating).toBe('resisted');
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

  it('verifies 5 Creature Groups taxonomy and that cute creatures have critical combat roles', () => {
    // 5 Groups defined
    expect(GROUP_CONFIG.beast).toBeDefined();
    expect(GROUP_CONFIG.ancient).toBeDefined();
    expect(GROUP_CONFIG.mythic).toBeDefined();
    expect(GROUP_CONFIG.arcane).toBeDefined();
    expect(GROUP_CONFIG.aberrant).toBeDefined();

    // Cute Rabbit is Beast group, Support role with heal/barrier
    const rabbit = BEAST_CATALOG.rabbit_moon;
    expect(rabbit.group).toBe('beast');
    expect(rabbit.role).toBe('support');
    expect(rabbit.archetype).toBe('rabbit');
    expect(rabbit.skills.some((s) => s.category === 'status')).toBe(true);

    // Cute Slime is Arcane group, Controller role
    const slime = BEAST_CATALOG.slime_hydro;
    expect(slime.group).toBe('arcane');
    expect(slime.role).toBe('controller');
    expect(slime.archetype).toBe('slime');

    // Ancient Raptor is Ancient group, Fighter/Assassin role
    const raptor = BEAST_CATALOG.raptor_ancient;
    expect(raptor.group).toBe('ancient');
    expect(raptor.role).toBe('fighter');
    expect(raptor.archetype).toBe('raptor');

    // Void Emperor is Aberrant group
    const voidGod = BEAST_CATALOG.void_emperor;
    expect(voidGod.group).toBe('aberrant');
    expect(voidGod.archetype).toBe('aberrant');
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

    // AFK harvest (simulate 2 hours of elapsed time)
    beastInventoryService.setLastAfkTimeForTests(Date.now() - 7200 * 1000);
    const afkRes = beastInventoryService.collectAfkHabitatRewards();
    expect(afkRes.gold).toBeGreaterThan(0);

    // Team management
    const team = beastInventoryService.getActiveTeam();
    expect(team.length).toBeGreaterThanOrEqual(1);
    expect(team.length).toBeLessThanOrEqual(3);
  });

  it('guarantees Anti-One-Shot protection for healthy units', () => {
    const attackerBeast = createStarterBeast('ember_lizard', 'Dragon');
    const defenderBeast = createStarterBeast('rabbit_moon', 'Bunny');
    attackerBeast.level = 50; // Super high level
    defenderBeast.level = 1;

    const attackerState = createCombatantState(attackerBeast);
    const defenderState = createCombatantState(defenderBeast);

    // Super devastating ultimate skill
    const nukeSkill = {
      id: 'super_nuke',
      name: 'Super Nuke',
      element: 'fire' as const,
      power: 200,
      energyCost: 3,
      category: 'special' as const,
      description: 'Massive blast',
    };

    const result = calculateDamage(attackerState, defenderState, nukeSkill);
    // Even against an overwhelming attack, a healthy unit does not die in 1 hit (damage <= 72% maxHp)
    expect(result.finalDamage).toBeLessThanOrEqual(Math.round(defenderState.maxHp * 0.72));
    expect(result.log).toContain('Chống 1-Shot sống sót');
  });

  it('handles progressive EXP accumulation and automatic leveling curve', () => {
    const beasts = beastInventoryService.getBeasts();
    const testBeast = beasts[0];
    const initialLevel = testBeast.level;

    // Grant a big chunk of EXP
    const expResult = beastInventoryService.addExpToBeast(testBeast.instanceId, 300);
    expect(expResult.success).toBe(true);
    expect(expResult.levelsGained).toBeGreaterThan(0);
    expect(expResult.beast?.level).toBeGreaterThan(initialLevel);
  });
});
