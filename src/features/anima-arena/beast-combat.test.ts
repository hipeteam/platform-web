import { describe, it, expect } from 'vitest';
import { CAMPAIGN_STAGES, stageEncounter } from './data/campaignStages';
import {
  applyCleansableStatuses,
  calculateDamage,
  counterReflectDamage,
  speciesElementBonus,
  createCombatantState,
  ELEMENT_CHART,
  getElementMultiplier,
  acceptEnemyTargetClick,
  pickTauntedLivingIndex,
  resolveSingleEnemyTarget,
  roleShootsPastVanguard,
  resolveBarrierFraction,
  resolveStatusProcChance,
  bindCombatantRuntime,
  shouldEnterBossRage,
  applyBossRageStats,
  isBossRageStage,
  MAX_LIFESTEAL_FRACTION,
} from './services/combatDamageEngine';
import { createStarterBeast, beastInventoryService } from './services/beastInventoryService';
import { BEAST_CATALOG, GROUP_CONFIG, RARITY_CONFIG, P2B_SPECIES_IDS, P3_SPECIES_IDS, P4_SPECIES_IDS, GACHA_RARITY_RATES } from './services/beastCatalog';
import { resolveTeamSynergy } from './services/factionTraits';
import {
  absorbBarrierDamage,
  grantBarrier,
  resolveLifestealForHpDamage,
  tickBarrier,
} from './services/combatBarrier';

describe('Beast Arena Combat & Damage Engine v3 (5 Groups × 9 Elements)', () => {
  it('caps barriers, expires them after their duration, and only allows lifesteal from HP damage', () => {
    expect(grantBarrier(250, 1000, 300, 1, 2)).toEqual({ barrierHp: 250, barrierTurnsLeft: 2 });
    expect(MAX_LIFESTEAL_FRACTION).toBe(0.25);
    expect(absorbBarrierDamage(200, 2, 150)).toEqual({
      barrierHp: 50,
      barrierTurnsLeft: 2,
      remainingDamage: 0,
    });
    expect(absorbBarrierDamage(200, 2, 250)).toEqual({
      barrierHp: 0,
      barrierTurnsLeft: 0,
      remainingDamage: 50,
    });
    expect(tickBarrier(100, 1)).toEqual({ barrierHp: 0, barrierTurnsLeft: 0 });
    expect(resolveLifestealForHpDamage(100, 200, 0)).toBe(0);
    expect(resolveLifestealForHpDamage(100, 200, 80)).toBe(40);
    expect(resolveLifestealForHpDamage(100, 200, 250)).toBe(100);
  });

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

    const elements = Object.keys(ELEMENT_CHART) as (keyof typeof ELEMENT_CHART)[];
    elements.forEach((element) => {
      expect(ELEMENT_CHART[element].strongAgainst).toHaveLength(2);
      expect(ELEMENT_CHART[element].weakAgainst).toHaveLength(2);
      const beatenBy = elements.filter((attacker) => ELEMENT_CHART[attacker].strongAgainst.includes(element));
      expect(beatenBy).toHaveLength(2);
      ELEMENT_CHART[element].weakAgainst.forEach((target) => {
        const rating = getElementMultiplier(element, target).rating;
        const expected = ELEMENT_CHART[element].strongAgainst.includes(target) ? 'super_effective' : 'resisted';
        expect(rating).toBe(expected);
      });
    });
    expect(getElementMultiplier('light', 'wind').rating).toBe('resisted');
    expect(getElementMultiplier('dark', 'ice').rating).toBe('resisted');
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
    const lifestealResult = calculateDamage(attackerState, defenderState, {
      ...attackSkill,
      effectType: 'lifesteal',
    });

    expect(attackResult.isStatusOnly).toBe(false);
    expect(attackResult.finalDamage).toBeGreaterThan(0);
    expect(attackResult.elementMultiplier).toBe(1.4);
    expect(attackResult.elementRating).toBe('super_effective');
    expect(attackResult.speciesElementBonus).toBe(1.15);
    expect(lifestealResult.lifestealHealed).toBeLessThanOrEqual(
      Math.round(lifestealResult.finalDamage * MAX_LIFESTEAL_FRACTION),
    );
  });

  it('keeps direct healing skills within the reduced single-target and team limits', () => {
    const healingSkills = Object.values(BEAST_CATALOG).flatMap((species) =>
      species.skills.filter((skill) => typeof skill.healPercent === 'number'),
    );

    expect(healingSkills.length).toBeGreaterThan(0);
    for (const skill of healingSkills) {
      const limit = skill.healTarget === 'all_allies' ? 7 : 10;
      expect(skill.healPercent).toBeLessThanOrEqual(limit);
    }
  });

  it('treats a fire dragon and a water dragon as two species, and pays the matching-element bonus only once', () => {
    expect(BEAST_CATALOG.inferno_dragon.archetype).toBe('dragon');
    expect(BEAST_CATALOG.silt_serpent.archetype).toBe('dragon');
    expect(BEAST_CATALOG.inferno_dragon.element).toBe('fire');
    expect(BEAST_CATALOG.silt_serpent.element).toBe('water');
    expect(BEAST_CATALOG.inferno_dragon.id).not.toBe(BEAST_CATALOG.silt_serpent.id);
    expect(speciesElementBonus('water', 'water', 40)).toBe(1.15);
    expect(speciesElementBonus('water', 'ice', 90)).toBe(1);

    const attacker = createCombatantState(createStarterBeast('ember_lizard', 'Fire'));
    const defender = createCombatantState(createStarterBeast('shade_naga', 'Naga'));
    const matching = BEAST_CATALOG.ember_lizard.skills[0];
    const offElement = { ...matching, id: 'off_element_copy', element: 'dark' as const };
    const rng = Math.random;
    Math.random = () => 0.99;
    const onType = calculateDamage(attacker, defender, matching);
    const offType = calculateDamage(attacker, defender, offElement);
    Math.random = rng;

    expect(onType.elementMultiplier).toBe(1);
    expect(offType.elementMultiplier).toBe(1);
    expect(onType.speciesElementBonus).toBe(1.15);
    expect(offType.speciesElementBonus).toBe(1);
    expect(onType.finalDamage).toBeGreaterThan(offType.finalDamage);
    expect(onType.log).toContain('ĐÚNG HỆ');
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
    expect(team.length).toBeLessThanOrEqual(4);
  });

  it('keeps a chosen lineup in the front row and does not add beasts the player left out', () => {
    beastInventoryService.resetForTests();
    const roster = beastInventoryService.getBeasts();
    expect(roster.length).toBeGreaterThanOrEqual(3);
    beastInventoryService.saveActiveTeam([roster[0].instanceId, roster[1].instanceId]);
    const saved = beastInventoryService.getActiveTeam();
    expect(saved.map((beast) => beast.instanceId)).toEqual([roster[0].instanceId, roster[1].instanceId]);
    const slots = beastInventoryService.getActiveTeamSlots();
    expect(slots[0]?.instanceId).toBe(roster[0].instanceId);
    expect(slots[1]?.instanceId).toBe(roster[1].instanceId);
    expect(slots[3]).toBeNull();
    const battle = beastInventoryService.fillTeamForBattle(saved);
    expect(battle).toHaveLength(2);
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

describe('P2b modeled roster', () => {
  it('keeps all modeled P2b species independent without changing gacha rates', () => {
    expect(Object.keys(BEAST_CATALOG).length).toBeGreaterThanOrEqual(50);
    expect(P2B_SPECIES_IDS).toHaveLength(13);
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

    const line = [
      { isFainted: false, currentHp: 40, tauntTurnsLeft: 0, formationSlot: 0 },
      { isFainted: false, currentHp: 30, tauntTurnsLeft: 0, formationSlot: 4 },
      { isFainted: false, currentHp: 20, tauntTurnsLeft: 0, formationSlot: 5 },
    ];
    expect(roleShootsPastVanguard('assassin')).toBe(true);
    expect(roleShootsPastVanguard('ranged')).toBe(true);
    expect(roleShootsPastVanguard('fighter')).toBe(false);
    expect(acceptEnemyTargetClick('fighter', 2, line)).toBe(false);
    expect(acceptEnemyTargetClick('support', 1, line)).toBe(false);
    expect(acceptEnemyTargetClick('controller', 1, line)).toBe(false);
    expect(acceptEnemyTargetClick('tank', 0, line)).toBe(true);
    expect(acceptEnemyTargetClick('assassin', 2, line)).toBe(true);
    expect(acceptEnemyTargetClick('ranged', 1, line)).toBe(true);
    expect(acceptEnemyTargetClick('fighter', 2, [{ ...line[0], isFainted: true, currentHp: 0 }, line[1], line[2]])).toBe(true);
    expect(resolveSingleEnemyTarget('fighter', 2, line)).toBe(0);
    expect(resolveSingleEnemyTarget('tank', 1, line)).toBe(0);
    expect(resolveSingleEnemyTarget('fighter', 1, [
      line[0],
      { ...line[1], formationSlot: 1 },
      line[2],
    ])).toBe(1);
    expect(resolveSingleEnemyTarget('assassin', 2, line)).toBe(2);
    expect(resolveSingleEnemyTarget('ranged', 1, line)).toBe(1);
    expect(resolveSingleEnemyTarget('fighter', 2, [
      { ...line[0], tauntTurnsLeft: 0 },
      { ...line[1], tauntTurnsLeft: 2 },
      line[2],
    ])).toBe(1);
    expect(resolveSingleEnemyTarget('assassin', 0, [
      line[0],
      { ...line[1], tauntTurnsLeft: 1 },
      line[2],
    ])).toBe(1);
    expect(resolveSingleEnemyTarget('support', 2, [
      { ...line[0], isFainted: true, currentHp: 0 },
      line[1],
      line[2],
    ])).toBe(2);
    expect(counterReflectDamage(100)).toBe(25);

    const attacker = createCombatantState(createStarterBeast('ember_lizard', 'Atk'));
    const defender = createCombatantState(createStarterBeast('aqua_turtle', 'Def'));
    defender.markTurnsLeft = 2;
    const rng = Math.random;
    Math.random = () => 0.99;
    const unmarked = calculateDamage(attacker, { ...defender, markTurnsLeft: 0 }, BEAST_CATALOG.ember_lizard.skills[0]);
    const marked = calculateDamage(attacker, defender, BEAST_CATALOG.ember_lizard.skills[0]);
    Math.random = rng;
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

    const sameElement = resolveTeamSynergy([
      { group: 'beast', element: 'fire' },
      { group: 'ancient', element: 'fire' },
      { group: 'arcane', element: 'fire' },
    ]);
    const threeElements = resolveTeamSynergy([
      { group: 'beast', element: 'fire' },
      { group: 'ancient', element: 'water' },
      { group: 'arcane', element: 'nature' },
    ]);
    expect(sameElement.name).toContain('Đồng hệ');
    expect(threeElements.name).toContain('Tam hệ');
    expect(sameElement.atkMult - threeElements.atkMult).toBeGreaterThan(0.05);
    expect(threeElements.hpMult).toBeGreaterThan(sameElement.hpMult);

    expect(BEAST_CATALOG.ember_lizard.group).toBe('beast');
    expect(BEAST_CATALOG.flame_raptor.group).toBe('beast');
    expect(BEAST_CATALOG.inferno_dragon.group).toBe('beast');
    expect(BEAST_CATALOG.fox_flame.group).toBe(BEAST_CATALOG.fox_spirit.group);
    expect(BEAST_CATALOG.leviathan_cannon.group).toBe(BEAST_CATALOG.aqua_turtle.group);
    expect(BEAST_CATALOG.gaia_titan.group).toBe(BEAST_CATALOG.seed_sprout.group);
    expect(BEAST_CATALOG.thunder_monarch.group).toBe(BEAST_CATALOG.spark_rodent.group);
  });
});

describe('P4 roster plus selected unused models', () => {
  it('adds 25 species that unlock new 3v3 cores', () => {
    expect(Object.keys(BEAST_CATALOG)).toHaveLength(122);
    expect(P4_SPECIES_IDS).toHaveLength(29);
    expect(BEAST_CATALOG.aurora_elk.role).toBe('ranged');
    expect(BEAST_CATALOG.aurora_elk.element).toBe('light');
    expect(BEAST_CATALOG.eclipse_stag.role).toBe('tank');
    expect(BEAST_CATALOG.eclipse_stag.element).toBe('lightning');
    expect(BEAST_CATALOG.quartz_golem.role).toBe('ranged');
    expect(BEAST_CATALOG.umbral_ox.role).toBe('tank');
    expect(BEAST_CATALOG.aurora_wyrm.season).toBe('aurora');
    expect(BEAST_CATALOG.eclipse_empress.season).toBe('eclipse');
  });
});

describe('campaign encounter size', () => {
  it('starts with one foe, then two, then a full front line, and puts the boss up front', () => {
    expect(stageEncounter(CAMPAIGN_STAGES[0])).toHaveLength(1);
    expect(stageEncounter(CAMPAIGN_STAGES[1])).toHaveLength(1);
    expect(stageEncounter(CAMPAIGN_STAGES[2]).map((unit) => unit.formationSlot)).toEqual([0, 2]);
    expect(stageEncounter(CAMPAIGN_STAGES[4])).toHaveLength(3);
    const boss = stageEncounter(CAMPAIGN_STAGES.find((stage) => stage.kind === 'boss') || CAMPAIGN_STAGES[7]);
    expect(boss[0]?.formationSlot).toBe(1);
    expect(boss[0]?.visualScale).toBeGreaterThan(1);
    expect(boss[1]?.formationSlot).toBeGreaterThanOrEqual(4);

    const stage4Foes = stageEncounter({
      ...CAMPAIGN_STAGES[6],
      team: [
        ...CAMPAIGN_STAGES[6].team,
        { speciesId: 'fox_spirit', name: 'Linh Hồ', level: 12, stage: 1, rarity: 'Common' },
      ],
    });
    expect(stage4Foes.map((unit) => unit.formationSlot)).toEqual([1, 2, 4, 7]);
  });
});
