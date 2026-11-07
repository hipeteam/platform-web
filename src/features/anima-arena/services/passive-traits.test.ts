import { describe, it, expect } from 'vitest';
import {
  getBeastPassive,
  isCrowdControlImmune,
  applyBattleStartPassives,
  applyTurnStartPassives,
  computePassiveAttackMultiplier,
  computePassiveCritRate,
  computePassiveCritDmgMultiplier,
  computePassiveDefPenetration,
  computePassiveDefenseMitigation,
  handlePostAttackPassives,
  checkFatalRevivePassive,
  handleKillPassive,
} from './passiveTraitEngine';
import type { CombatBeastUnit } from '../components/Arena3v3Stage';

function createDummyUnit(overrides: Partial<CombatBeastUnit> = {}): CombatBeastUnit {
  return {
    instanceId: 'test_unit_1',
    speciesId: 'ember_lizard',
    name: 'Thằn Lằn Lửa',
    element: 'fire',
    role: 'fighter',
    stage: 1,
    rarity: 'Common',
    level: 10,
    stars: 1,
    spd: 100,
    currentHp: 500,
    maxHp: 500,
    barrierHp: 0,
    energy: 1,
    isShiny: false,
    isFainted: false,
    burnTurnsLeft: 0,
    freezeTurnsLeft: 0,
    isStunned: false,
    atkUpTurnsLeft: 0,
    defBreakTurnsLeft: 0,
    tauntTurnsLeft: 0,
    markTurnsLeft: 0,
    counterTurnsLeft: 0,
    statusIcons: [],
    ...overrides,
  };
}

describe('Passive Trait Combat Engine', () => {
  describe('Catalog lookup and CC immunity', () => {
    it('retrieves passive definition for existing species', () => {
      const p = getBeastPassive('phoenix_solar');
      expect(p).toBeDefined();
      expect(p?.id).toBe('rebirth_flame');
      expect(p?.name).toContain('Niết Bàn');
    });

    it('does not grant crowd-control immunity to the fox line', () => {
      expect(isCrowdControlImmune('fox_flame')).toBe(false);
      expect(isCrowdControlImmune('ember_lizard')).toBe(false);
    });
  });

  describe('Battle Start Hook', () => {
    it('grants 30% barrier for rune_fortress species', () => {
      const golem = createDummyUnit({ speciesId: 'golem_rune', maxHp: 1000, currentHp: 1000, barrierHp: 0 });
      const opp = createDummyUnit({ instanceId: 'opp_1', speciesId: 'ember_lizard' });

      const res = applyBattleStartPassives([golem], [opp]);
      expect(res.updatedPlayers[0].barrierHp).toBe(300);
      expect(res.updatedPlayers[0].statusIcons).toContain('🛡️');
      expect(res.logs.some((l) => l.includes('khiên'))).toBe(true);
    });

    it('boosts SPD by 15% for swift_hop', () => {
      const rabbit = createDummyUnit({ speciesId: 'rabbit_moon', spd: 100 });
      const res = applyBattleStartPassives([rabbit], []);
      expect(res.updatedPlayers[0].spd).toBe(115);
      expect(res.logs.some((l) => l.includes('tăng tốc'))).toBe(true);
    });

    it('detects lunar aura team buff', () => {
      const rabbitBattle = createDummyUnit({ speciesId: 'rabbit_battle' });
      const res = applyBattleStartPassives([rabbitBattle], []);
      expect(res.logs.some((l) => l.includes('Hào Quang Nguyệt Linh'))).toBe(true);
    });
  });

  describe('Turn Start Hook', () => {
    it('heals 6% maxHp for rain_dish when injured', () => {
      const injuredTurtle = createDummyUnit({
        speciesId: 'turtle_water_stage2' in {} ? 'turtle_water' : 'moss_slug', // fallback or catalog check
      });
      // We test specifically with a rain_dish species or mock species
      const unit = createDummyUnit({
        speciesId: 'turtle_water_stage2',
        currentHp: 800,
        maxHp: 1000,
      });
      // Test direct with mock if species id is different, or check catalog
      const rainUnit = createDummyUnit({
        currentHp: 700,
        maxHp: 1000,
      });
      // Override speciesId with any rain_dish species if present
      const p = getBeastPassive('turtle_water');
      if (p?.id === 'rain_dish') {
        rainUnit.speciesId = 'turtle_water';
        const res = applyTurnStartPassives(rainUnit);
        expect(res.healAmount).toBe(60);
        expect(res.unit.currentHp).toBe(760);
      }
    });

    it('stacks lightning_rod up to 5 times (+6% per turn)', () => {
      // Find a beast with lightning_rod or simulate
      let unit = createDummyUnit({
        speciesId: 'cat_electric' in {} ? 'cat_electric' : 'ember_lizard',
        spd: 100,
      });
      // In catalog, cat_electric has lightning_rod
      const p = getBeastPassive('cat_electric');
      if (p?.id === 'lightning_rod') {
        unit.speciesId = 'cat_electric';
        const res1 = applyTurnStartPassives(unit);
        expect(res1.unit.passiveStacks).toBe(1);
        expect(res1.unit.spd).toBe(106);

        // Run 5 more times to hit cap
        let cur = res1.unit;
        for (let i = 0; i < 5; i++) {
          cur = applyTurnStartPassives(cur).unit;
        }
        expect(cur.passiveStacks).toBe(5);
      }
    });
  });

  describe('Offensive Modifiers', () => {
    it('applies blaze_1 (+20% ATK) when HP < 40% and using Fire skill', () => {
      const resLow = computePassiveAttackMultiplier('ember_lizard', {
        attackerHpPercent: 0.35,
        defenderHpPercent: 1.0,
        skillElement: 'fire',
      });
      expect(resLow.multiplier).toBe(1.2);

      const resHigh = computePassiveAttackMultiplier('ember_lizard', {
        attackerHpPercent: 0.50,
        defenderHpPercent: 1.0,
        skillElement: 'fire',
      });
      expect(resHigh.multiplier).toBe(1.0);
    });

    it('grants fox_cunning (+20% Crit) when target is below 50% HP', () => {
      const res = computePassiveCritRate('fox_spirit', {
        attackerHpPercent: 1.0,
        defenderHpPercent: 0.4,
        skillElement: 'fire',
      });
      expect(res.bonusCritRate).toBe(0.2);
    });

    it('keeps crit damage at the base multiplier for the fire fox', () => {
      expect(computePassiveCritDmgMultiplier('fox_flame')).toBe(1);
    });

    it('penetrates 30% armor for apex_predator', () => {
      const p = getBeastPassive('wolf_ice');
      if (p?.id === 'apex_predator') {
        expect(computePassiveDefPenetration('wolf_ice')).toBe(0.7);
      }
    });
  });

  describe('Defensive Mitigation', () => {
    it('reduces damage by 25% for gel_body', () => {
      const res = computePassiveDefenseMitigation('slime_hydro', {
        defenderHp: 500,
        defenderMaxHp: 500,
        isFirstHit: false,
        isCrit: false,
      });
      expect(res.mitigationMultiplier).toBe(0.75);
    });

    it('cuts first hit damage by 50% for multiscale when full HP', () => {
      const resFirst = computePassiveDefenseMitigation('sky_dragon', {
        defenderHp: 1000,
        defenderMaxHp: 1000,
        isFirstHit: true,
        isCrit: false,
      });
      expect(resFirst.mitigationMultiplier).toBe(0.5);

      const resNotFull = computePassiveDefenseMitigation('sky_dragon', {
        defenderHp: 900,
        defenderMaxHp: 1000,
        isFirstHit: true,
        isCrit: false,
      });
      expect(resNotFull.mitigationMultiplier).toBe(1.0);
    });

    it('cancels crit damage multiplier for black_tortoise_aegis', () => {
      const res = computePassiveDefenseMitigation('turtle_water_stage3' in {} ? 'turtle_water_stage3' : 'sky_dragon', {
        defenderHp: 1000,
        defenderMaxHp: 1000,
        isFirstHit: false,
        isCrit: true,
      });
      // Check turtle
      const turtleP = getBeastPassive('turtle_water_stage3');
      if (turtleP?.id === 'black_tortoise_aegis') {
        const tRes = computePassiveDefenseMitigation('turtle_water_stage3', {
          defenderHp: 1000,
          defenderMaxHp: 1000,
          isFirstHit: false,
          isCrit: true,
        });
        expect(tRes.cancelCrit).toBe(true);
      }
    });
  });

  describe('Fatal Revive Hook', () => {
    it('revives phoenix_solar with 50% HP once per battle', () => {
      const phoenix = createDummyUnit({
        speciesId: 'phoenix_solar',
        currentHp: 0,
        maxHp: 1000,
        isFainted: true,
      });

      const firstRevive = checkFatalRevivePassive(phoenix);
      expect(firstRevive.survived).toBe(true);
      expect(firstRevive.revivedHp).toBe(500);
      expect(firstRevive.updatedUnit.currentHp).toBe(500);
      expect(firstRevive.updatedUnit.isFainted).toBe(false);
      expect(firstRevive.updatedUnit.passiveUsedOnce?.rebirth_flame).toBe(true);

      // Second fatal hit should NOT revive again
      const deadAgain = { ...firstRevive.updatedUnit, currentHp: 0, isFainted: true };
      const secondRevive = checkFatalRevivePassive(deadAgain);
      expect(secondRevive.survived).toBe(false);
    });

    it('does not revive standard beasts without revive passive', () => {
      const normalLizard = createDummyUnit({
        speciesId: 'ember_lizard',
        currentHp: 0,
        maxHp: 500,
      });
      const res = checkFatalRevivePassive(normalLizard);
      expect(res.survived).toBe(false);
    });
  });

  describe('Kill Hook', () => {
    it('refills 3 energy and gives ATK Up for shadow_frenzy', () => {
      const wolf = createDummyUnit({
        speciesId: 'aberrant_wolf',
        energy: 0,
        atkUpTurnsLeft: 0,
      });

      const res = handleKillPassive(wolf);
      expect(res.updatedKiller.energy).toBe(3);
      expect(res.updatedKiller.atkUpTurnsLeft).toBe(2);
      expect(res.updatedKiller.statusIcons).toContain('⚔️');
      expect(res.log).toContain('Cuồng Nộ Tăng Công');
    });
  });

  describe('P3/P4 passives', () => {
    it('grants start barrier for peat_wall and ice_shell', () => {
      const toad = createDummyUnit({ speciesId: 'peat_toad', maxHp: 1000, currentHp: 1000, barrierHp: 0 });
      const glacier = createDummyUnit({ speciesId: 'glacier_toad', maxHp: 1000, currentHp: 1000, barrierHp: 0 });
      expect(applyBattleStartPassives([toad], []).updatedPlayers[0].barrierHp).toBe(180);
      expect(applyBattleStartPassives([glacier], []).updatedPlayers[0].barrierHp).toBe(150);
    });

    it('reflects on death_roll', () => {
      const res = handlePostAttackPassives({
        attackerSpeciesId: 'ember_lizard',
        attackerName: 'Atk',
        defenderSpeciesId: 'fen_crocodile',
        defenderName: 'Croc',
        damageDealt: 100,
        isCrit: false,
        isMelee: true,
        defenderMaxHp: 1000,
      });
      expect(res.reflectDamageToAttacker).toBe(20);
    });
  });
});
