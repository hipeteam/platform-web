import { describe, expect, it } from 'vitest';
import type { BeastSkill } from '../types/beast.types';
import {
  chooseUsefulCombatSkill,
  isCombatSkillUseful,
  resolveAiOpponentStars,
  resolveCombatTempoMultiplier,
  type CombatActionUnit,
} from './combatActionAI';

function unit(overrides: Partial<CombatActionUnit> = {}): CombatActionUnit {
  return {
    currentHp: 100,
    maxHp: 100,
    barrierHp: 40,
    atkUpTurnsLeft: 0,
    tauntTurnsLeft: 0,
    counterTurnsLeft: 0,
    isFainted: false,
    isStunned: false,
    freezeTurnsLeft: 0,
    burnTurnsLeft: 0,
    defBreakTurnsLeft: 0,
    markTurnsLeft: 0,
    ...overrides,
  };
}

const enemy = unit();
const heal: BeastSkill = {
  id: 'heal',
  name: 'Heal',
  element: 'nature',
  power: 0,
  energyCost: 1,
  category: 'status',
  description: 'Heal a wounded ally.',
  healPercent: 25,
  healTarget: 'lowest_hp_ally',
};
const barrier: BeastSkill = {
  id: 'barrier',
  name: 'Barrier',
  element: 'earth',
  power: 0,
  energyCost: 1,
  category: 'status',
  description: 'Protect the team.',
  effectType: 'barrier',
  barrierPercent: 0.25,
};
const cleanse: BeastSkill = {
  id: 'cleanse',
  name: 'Cleanse',
  element: 'water',
  power: 0,
  energyCost: 1,
  category: 'status',
  description: 'Remove statuses.',
  effectType: 'cleanse',
};
const attack: BeastSkill = {
  id: 'attack',
  name: 'Attack',
  element: 'fire',
  power: 80,
  energyCost: 1,
  category: 'physical',
  description: 'Deal damage.',
};

describe('combat action selection', () => {
  it('skips healing, shields, and cleansing when the team is already healthy and protected', () => {
    const allies = [unit(), unit()];
    expect(isCombatSkillUseful(heal, allies, [enemy], 0)).toBe(false);
    expect(isCombatSkillUseful(barrier, allies, [enemy], 0)).toBe(false);
    expect(isCombatSkillUseful(cleanse, allies, [enemy], 0)).toBe(false);
    expect(chooseUsefulCombatSkill([heal, barrier, cleanse, attack], allies, [enemy], 0)).toBe(attack);
  });

  it('uses support skills only when they have an eligible target', () => {
    expect(isCombatSkillUseful(heal, [unit({ currentHp: 50 })], [enemy], 0)).toBe(true);
    expect(isCombatSkillUseful(barrier, [unit({ barrierHp: 0 })], [enemy], 0)).toBe(true);
    expect(isCombatSkillUseful(cleanse, [unit({ burnTurnsLeft: 1 })], [enemy], 0)).toBe(true);
  });

  it('matches AI stars to the player team while preserving a higher challenge baseline', () => {
    expect(resolveAiOpponentStars([{ stars: 2 }, { stars: 3 }, { stars: 2 }, { stars: 3 }], 1)).toBe(3);
    expect(resolveAiOpponentStars([{ stars: 1 }, { stars: 1 }], 4)).toBe(4);
    expect(resolveAiOpponentStars([], 2)).toBe(2);
  });

  it('ramps damage after round eight and caps the late-fight bonus', () => {
    expect(resolveCombatTempoMultiplier(1)).toBe(1);
    expect(resolveCombatTempoMultiplier(7)).toBe(1);
    expect(resolveCombatTempoMultiplier(8)).toBe(1.08);
    expect(resolveCombatTempoMultiplier(20)).toBe(1.4);
  });
});
