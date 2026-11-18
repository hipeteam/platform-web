import { describe, it, expect } from 'vitest';
import {
  calculateDamage,
  speciesElementBonus,
  createCombatantState,
  ELEMENT_CHART,
  getElementMultiplier,
  roleShootsPastVanguard,
  pickTauntedLivingIndex,
  resolveSingleEnemyTarget,
  bindCombatantRuntime,
  MAX_LIFESTEAL_FRACTION,
} from './combatDamageEngine';
import {
  absorbBarrierDamage,
  grantBarrier,
  resolveLifestealForHpDamage,
} from './combatBarrier';
import { createStarterBeast } from './beastInventoryService';
import type { BeastElement, BeastSkill } from '../types/beast.types';

describe('Phase 3 Combat Integrity & Mechanics Verification', () => {
  // 1. Damage formula & Boundary Conditions
  describe('Damage Formula & Boundary Conditions', () => {
    it('guarantees damage is non-negative even against absurdly high defense', () => {
      const attacker = createCombatantState(createStarterBeast('ember_lizard', 'Attacker'));
      const highDefDefender = createCombatantState(createStarterBeast('aqua_turtle', 'Defender'));
      highDefDefender.species.baseStats.def = 999999;

      const basicSkill: BeastSkill = {
        id: 'test_atk',
        name: 'Test Attack',
        element: 'fire',
        power: 40,
        energyCost: 0,
        category: 'physical',
        description: 'Test physical strike',
      };

      const result = calculateDamage(attacker, highDefDefender, basicSkill);
      expect(result.finalDamage).toBeGreaterThanOrEqual(1); // Baseline minimum chip damage
      expect(result.rawDamage).toBeGreaterThanOrEqual(0);
    });

    it('applies damage calculation predictably without NaN or negative values', () => {
      const attacker = createCombatantState(createStarterBeast('ember_lizard', 'Attacker'));
      const defender = createCombatantState(createStarterBeast('shade_naga', 'Defender'));
      const neutralSkill: BeastSkill = {
        id: 'neutral_strike',
        name: 'Neutral Strike',
        element: 'fire',
        power: 50,
        energyCost: 0,
        category: 'physical',
        description: 'Neutral test strike',
      };

      const res = calculateDamage(attacker, defender, neutralSkill);
      expect(Number.isFinite(res.finalDamage)).toBe(true);
      expect(res.finalDamage).toBeGreaterThan(0);
      expect(res.defMitigationPercent).toBeGreaterThanOrEqual(0);
      expect(res.defMitigationPercent).toBeLessThan(100);
    });
  });

  // 2. STAB (Same-Type Attack Bonus) & Elemental Parity
  describe('STAB & Elemental Multipliers', () => {
    it('applies 1.15x STAB only when creature element matches skill element', () => {
      expect(speciesElementBonus('fire', 'fire', 50)).toBe(1.15);
      expect(speciesElementBonus('water', 'fire', 50)).toBe(1.0);
      expect(speciesElementBonus('nature', 'wind', 50)).toBe(1.0);
      expect(speciesElementBonus('lightning', 'lightning', 80)).toBe(1.15);
    });

    it('applies 1.4x for super_effective and 0.75x for resisted across the canonical 9-element wheel', () => {
      const chart = ELEMENT_CHART;
      for (const [attackerElem, data] of Object.entries(chart)) {
        for (const targetElem of data.strongAgainst) {
          const mult = getElementMultiplier(attackerElem as BeastElement, targetElem as BeastElement);
          expect(mult.multiplier).toBe(1.4);
          expect(mult.rating).toBe('super_effective');
        }
        for (const targetElem of data.weakAgainst) {
          const mult = getElementMultiplier(attackerElem as BeastElement, targetElem as BeastElement);
          expect(mult.multiplier).toBe(0.75);
          expect(mult.rating).toBe('resisted');
        }
      }
    });
  });

  // 3. Role Passives
  describe('Role-Specific Passive Mechanics', () => {
    it('tank receives -18% incoming damage reduction (tankReduction = 0.82)', () => {
      const attacker = createCombatantState(createStarterBeast('ember_lizard', 'Attacker'));
      
      const tankDef = createCombatantState(createStarterBeast('aqua_turtle', 'Tank'));
      tankDef.species = { ...tankDef.species, role: 'tank', baseStats: { ...tankDef.species.baseStats, def: 50 } };

      const nonTankDef = createCombatantState(createStarterBeast('aqua_turtle', 'NonTank'));
      nonTankDef.species = { ...nonTankDef.species, role: 'fighter', baseStats: { ...nonTankDef.species.baseStats, def: 50 } };

      const skill: BeastSkill = {
        id: 'atk_test',
        name: 'Strike',
        element: 'nature',
        power: 50,
        energyCost: 0,
        category: 'physical',
        description: 'Physical strike',
      };

      const rng = Math.random;
      Math.random = () => 0.5;
      const dmgTank = calculateDamage(attacker, tankDef, skill).finalDamage;
      const dmgNonTank = calculateDamage(attacker, nonTankDef, skill).finalDamage;
      Math.random = rng;

      expect(dmgTank).toBeLessThan(dmgNonTank);
      expect(dmgTank / dmgNonTank).toBeCloseTo(0.82, 1);
    });

    it('assassin and ranged gain vanguard pierce capability', () => {
      expect(roleShootsPastVanguard('assassin')).toBe(true);
      expect(roleShootsPastVanguard('ranged')).toBe(true);
      expect(roleShootsPastVanguard('fighter')).toBe(false);
      expect(roleShootsPastVanguard('tank')).toBe(false);
      expect(roleShootsPastVanguard('controller')).toBe(false);
      expect(roleShootsPastVanguard('support')).toBe(false);
    });

    it('fighter triggers berserk bonus when HP drops below 50%', () => {
      const defender = createCombatantState(createStarterBeast('shade_naga', 'Def'));
      const fighterHealthy = createCombatantState(createStarterBeast('ember_lizard', 'Fighter'));
      fighterHealthy.species.role = 'fighter';
      bindCombatantRuntime(fighterHealthy, { currentHp: 500, maxHp: 500, energy: 0 });

      const fighterInjured = createCombatantState(createStarterBeast('ember_lizard', 'Fighter'));
      fighterInjured.species.role = 'fighter';
      bindCombatantRuntime(fighterInjured, { currentHp: 150, maxHp: 500, energy: 0 }); // 30% HP < 50%

      const skill: BeastSkill = {
        id: 'f_strike',
        name: 'Fighter Strike',
        element: 'fire',
        power: 40,
        energyCost: 0,
        category: 'physical',
        description: 'Fighter strike',
      };

      const rng = Math.random;
      Math.random = () => 0.5;
      const dmgHealthy = calculateDamage(fighterHealthy, defender, skill).finalDamage;
      const dmgInjured = calculateDamage(fighterInjured, defender, skill).finalDamage;
      Math.random = rng;

      expect(dmgInjured).toBeGreaterThan(dmgHealthy);
    });
  });

  // 4. Targeting & Taunt Priority
  describe('Targeting & Taunt Mechanics', () => {
    it('redirects attacks to taunted target if living', () => {
      const line = [
        { isFainted: false, currentHp: 100, tauntTurnsLeft: 0, formationSlot: 0 },
        { isFainted: false, currentHp: 200, tauntTurnsLeft: 2, formationSlot: 1 },
        { isFainted: false, currentHp: 150, tauntTurnsLeft: 0, formationSlot: 4 },
      ];

      const tauntedIdx = pickTauntedLivingIndex(line);
      expect(tauntedIdx).toBe(1);

      // Even if attacker intended to target slot 0, taunt forces slot 1
      const resolved = resolveSingleEnemyTarget('fighter', 0, line);
      expect(resolved).toBe(1);
    });

    it('melee roles are blocked by living vanguard slots [0..3], while assassin/ranged can pierce', () => {
      const line = [
        { isFainted: false, currentHp: 100, tauntTurnsLeft: 0, formationSlot: 0 },
        { isFainted: false, currentHp: 80, tauntTurnsLeft: 0, formationSlot: 4 },
        { isFainted: false, currentHp: 60, tauntTurnsLeft: 0, formationSlot: 5 },
      ];

      // Fighter trying to target backline (slot 4, index 1) is forced to front line (index 0)
      const fighterTarget = resolveSingleEnemyTarget('fighter', 1, line);
      expect(fighterTarget).toBe(0);

      // Assassin CAN target backline directly
      const assassinTarget = resolveSingleEnemyTarget('assassin', 1, line);
      expect(assassinTarget).toBe(1);

      // Ranged CAN target backline directly
      const rangedTarget = resolveSingleEnemyTarget('ranged', 2, line);
      expect(rangedTarget).toBe(2);
    });
  });

  // 5. Barrier & Lifesteal
  describe('Barrier & Lifesteal Systems', () => {
    it('absorbs damage in barrier before reducing HP and respects 25% maxHp cap', () => {
      const barrier = grantBarrier(0, 500, 100, 0, 2);
      expect(barrier.barrierHp).toBe(100);

      // Hit for 60 -> barrier absorbs all, 40 remains
      const hit1 = absorbBarrierDamage(barrier.barrierHp, barrier.barrierTurnsLeft, 60);
      expect(hit1.barrierHp).toBe(40);
      expect(hit1.remainingDamage).toBe(0);

      // Hit for 50 -> barrier broken, 10 bleeds into HP
      const hit2 = absorbBarrierDamage(hit1.barrierHp, hit1.barrierTurnsLeft, 50);
      expect(hit2.barrierHp).toBe(0);
      expect(hit2.remainingDamage).toBe(10);
    });

    it('caps lifesteal healing to 25% of final damage', () => {
      expect(MAX_LIFESTEAL_FRACTION).toBe(0.25);
      const lifestealHeal = resolveLifestealForHpDamage(100, 400, 100);
      expect(lifestealHeal).toBe(25);
    });
  });
});
