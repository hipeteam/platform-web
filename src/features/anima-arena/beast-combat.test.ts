import { describe, it, expect } from 'vitest';
import {
  applyCleansableStatuses,
  calculateDamage,
  counterReflectDamage,
  createCombatantState,
  getElementMultiplier,
  pickTauntedLivingIndex,
  resolveBarrierFraction,
  resolveStatusProcChance,
  bindCombatantRuntime,
  shouldEnterBossRage,
  applyBossRageStats,
  isBossRageStage,
} from './services/combatDamageEngine';
import { createStarterBeast, beastInventoryService } from './services/beastInventoryService';
import { BEAST_CATALOG, GROUP_CONFIG, ROLE_CONFIG, ELEMENT_CONFIG, RARITY_CONFIG, P2B_SPECIES_IDS, P3_SPECIES_IDS, P4_SPECIES_IDS, GACHA_RARITY_RATES } from './services/beastCatalog';
import { resolveTeamSynergy } from './services/factionTraits';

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

    const lightVsDark = getElementMultiplier('light', 'dark');
    const darkVsLight = getElementMultiplier('dark', 'light');
    expect(lightVsDark.multiplier).toBe(1.4);
    expect(darkVsLight.multiplier).toBe(1.4);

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
    expect(resolveBarrierFraction({ barrierPercent: 0.28 })).toBe(0.28);
    expect(resolveBarrierFraction({ barrierPercent: 28 })).toBe(0.28);
    expect(resolveStatusProcChance({ ...BEAST_CATALOG.phoenix_solar.skills[2], effectChance: 1 }, false)).toBe(0.75);
    expect(resolveStatusProcChance({ ...barrierSkill, effectChance: 1, power: 0 }, false)).toBe(1);

    // Offensive skill: Súng Nước Áp Lực (power: 40)
    const attackSkill = BEAST_CATALOG.aqua_turtle.skills[0];
    const attackResult = calculateDamage(attackerState, defenderState, attackSkill);

    expect(attackResult.isStatusOnly).toBe(false);
    expect(attackResult.finalDamage).toBeGreaterThan(0);
    expect(attackResult.elementMultiplier).toBe(1.4);
    expect(attackResult.elementRating).toBe('super_effective');
  });

  it('uses live HP for passives and enters boss rage under 50%', () => {
    const skill = BEAST_CATALOG.ember_lizard.skills[0];
    const defender = createCombatantState(createStarterBeast('aqua_turtle', 'Def'));
    const low = createCombatantState(createStarterBeast('ember_lizard', 'Atk'));
    const full = createCombatantState(createStarterBeast('ember_lizard', 'Atk'));
    bindCombatantRuntime(low, { currentHp: 80, maxHp: 400, energy: 1 });
    const rng = Math.random;
    Math.random = () => 0.2;
    const lowHit = calculateDamage(low, defender, skill);
    const fullHit = calculateDamage(full, defender, skill);
    Math.random = rng;
    expect(lowHit.finalDamage).toBeGreaterThan(fullHit.finalDamage);

    expect(isBossRageStage('boss')).toBe(true);
    expect(isBossRageStage('normal')).toBe(false);
    expect(shouldEnterBossRage(0.49, 1)).toBe(true);
    expect(shouldEnterBossRage(0.51, 1)).toBe(false);
    const raging = applyBossRageStats({ spd: 100, maxHp: 1000, barrierHp: 0, atkUpTurnsLeft: 0, statusIcons: [] });
    expect(raging.spd).toBe(122);
    expect(raging.barrierHp).toBe(180);
    expect(raging.atkUpTurnsLeft).toBe(3);
  });

  it('verifies 5 Creature Groups taxonomy and that cute creatures have critical combat roles', () => {
    // 5 Groups defined
    expect(GROUP_CONFIG.beast).toBeDefined();
    expect(GROUP_CONFIG.ancient).toBeDefined();
    expect(GROUP_CONFIG.mythic).toBeDefined();
    expect(GROUP_CONFIG.arcane).toBeDefined();
    expect(GROUP_CONFIG.aberrant).toBeDefined();
    expect(GROUP_CONFIG.mythic.label).toBe('Thần tộc');
    expect(GROUP_CONFIG.mythic.label).not.toBe(RARITY_CONFIG.Mythic.label);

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

  it('keeps a 2-beast lineup after deselect and only pads when filling a battle', () => {
    beastInventoryService.resetForTests();
    const roster = beastInventoryService.getBeasts();
    expect(roster.length).toBeGreaterThanOrEqual(3);
    beastInventoryService.saveActiveTeam([roster[0].instanceId, roster[1].instanceId]);
    const saved = beastInventoryService.getActiveTeam();
    expect(saved.map((beast) => beast.instanceId)).toEqual([roster[0].instanceId, roster[1].instanceId]);
    const battle = beastInventoryService.fillTeamForBattle(saved);
    expect(battle).toHaveLength(3);
    expect(beastInventoryService.getActiveTeam()).toHaveLength(2);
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

describe('P2b roster 36 → 50', () => {
  it('adds 14 independent species without changing gacha rates', () => {
    expect(Object.keys(BEAST_CATALOG).length).toBeGreaterThanOrEqual(50);
    expect(P2B_SPECIES_IDS).toHaveLength(14);
    P2B_SPECIES_IDS.forEach((id) => {
      expect(BEAST_CATALOG[id]).toBeDefined();
      expect(BEAST_CATALOG[id].skills).toHaveLength(3);
    });
    expect(GACHA_RARITY_RATES.map((tier) => [tier.rarity, tier.ratePercent])).toEqual([
      ['Mythic', 1],
      ['Legendary', 4],
      ['Epic', 15],
      ['Rare', 40],
      ['Common', 40],
    ]);
  });

  it('covers wind/lightning ranged, nature cleanse, light taunt, ice assassin, earth counter', () => {
    expect(BEAST_CATALOG.gale_falcon.role).toBe('ranged');
    expect(BEAST_CATALOG.zephyr_lynx.role).toBe('assassin');
    expect(BEAST_CATALOG.zephyr_lynx.element).toBe('wind');
    expect(BEAST_CATALOG.volt_osprey.element).toBe('lightning');
    expect(BEAST_CATALOG.dew_moth.skills.some((skill) => skill.effectType === 'cleanse')).toBe(true);
    expect(BEAST_CATALOG.halo_bison.skills.some((skill) => skill.effectType === 'taunt')).toBe(true);
    expect(BEAST_CATALOG.rime_weasel.role).toBe('assassin');
    expect(BEAST_CATALOG.granite_boar.skills.some((skill) => skill.effectType === 'counter')).toBe(true);
  });

  it('runs cleanse, taunt targeting, mark bonus, and counter reflect', () => {
    const cleansed = applyCleansableStatuses({
      isStunned: true,
      freezeTurnsLeft: 1,
      burnTurnsLeft: 2,
      defBreakTurnsLeft: 2,
      markTurnsLeft: 2,
    });
    expect(cleansed.isStunned).toBe(false);
    expect(cleansed.markTurnsLeft).toBe(0);

    expect(pickTauntedLivingIndex([
      { isFainted: false, currentHp: 10, tauntTurnsLeft: 0 },
      { isFainted: false, currentHp: 20, tauntTurnsLeft: 2 },
    ])).toBe(1);
    expect(counterReflectDamage(100)).toBe(25);

    const attacker = createCombatantState(createStarterBeast('ember_lizard', 'Atk'));
    const defender = createCombatantState(createStarterBeast('aqua_turtle', 'Def'));
    defender.markTurnsLeft = 2;
    const unmarked = calculateDamage(attacker, { ...defender, markTurnsLeft: 0 }, BEAST_CATALOG.ember_lizard.skills[0]);
    const marked = calculateDamage(attacker, defender, BEAST_CATALOG.ember_lizard.skills[0]);
    expect(marked.finalDamage).toBeGreaterThan(unmarked.finalDamage);
  });
});

describe('P3 roster 50 → 75 and faction 2/3', () => {
  it('adds 25 seasonal species without changing gacha rates', () => {
    expect(Object.keys(BEAST_CATALOG).length).toBeGreaterThanOrEqual(75);
    expect(P3_SPECIES_IDS).toHaveLength(25);
    P3_SPECIES_IDS.forEach((id) => {
      expect(BEAST_CATALOG[id]?.season).toBeTruthy();
      expect(BEAST_CATALOG[id].skills).toHaveLength(3);
    });
    expect(BEAST_CATALOG.marsh_leviathan.season).toBe('marsh');
    expect(BEAST_CATALOG.caldera_tyrant.season).toBe('caldera');
    expect(BEAST_CATALOG.tempest_hydra.season).toBe('storm');
    expect(GACHA_RARITY_RATES.reduce((sum, tier) => sum + tier.ratePercent, 0)).toBe(100);
  });

  it('gives a soft 2-stack then a stronger 3-stack of the same faction', () => {
    const two = resolveTeamSynergy([
      { group: 'beast', element: 'fire' },
      { group: 'beast', element: 'water' },
      { group: 'ancient', element: 'earth' },
    ]);
    const three = resolveTeamSynergy([
      { group: 'beast', element: 'fire' },
      { group: 'beast', element: 'water' },
      { group: 'beast', element: 'nature' },
    ]);
    expect(two.factionTier).toBe(2);
    expect(three.factionTier).toBe(3);
    expect(three.atkMult).toBeGreaterThan(two.atkMult);
    expect(three.hpMult).toBeGreaterThan(two.hpMult);
    expect(three.atkMult).toBeLessThan(1.25);
  });
});

describe('P4 roster 75 → 100', () => {
  it('adds 25 species that unlock new 3v3 cores', () => {
    expect(Object.keys(BEAST_CATALOG)).toHaveLength(100);
    expect(P4_SPECIES_IDS).toHaveLength(25);
    expect(BEAST_CATALOG.aurora_elk.role).toBe('ranged');
    expect(BEAST_CATALOG.aurora_elk.element).toBe('light');
    expect(BEAST_CATALOG.eclipse_stag.role).toBe('tank');
    expect(BEAST_CATALOG.eclipse_stag.element).toBe('wind');
    expect(BEAST_CATALOG.quartz_golem.role).toBe('ranged');
    expect(BEAST_CATALOG.umbral_ox.role).toBe('tank');
    expect(BEAST_CATALOG.aurora_wyrm.season).toBe('aurora');
    expect(BEAST_CATALOG.eclipse_empress.season).toBe('eclipse');
  });
});
