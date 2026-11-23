import { describe, expect, it } from 'vitest';
import type { BeastSkill } from '../../../types/beast.types';
import type { CombatBeastUnit } from '../../Arena3v3Stage';
import {
  buildInteractionPrompt,
  computeStatusIcons,
  isLivingAt,
  markActiveActor,
  resolveBotTargetIndex,
  resolveHealTargetIndices,
  resolveSkillStyle,
  resolveSupportTargetIndices,
} from '../beastArenaUtils';

function makeUnit(overrides: Partial<CombatBeastUnit> = {}): CombatBeastUnit {
  return {
    instanceId: 'u1',
    speciesId: 'ember_lizard',
    name: 'Hỏa Tích',
    group: 'ancient',
    element: 'fire',
    role: 'fighter',
    stage: 1,
    rarity: 'Common',
    level: 5,
    stars: 1,
    spd: 50,
    atb: 0,
    currentHp: 100,
    maxHp: 100,
    barrierHp: 0,
    barrierTurnsLeft: 0,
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
    formationSlot: 0,
    ...overrides,
  };
}

const HEAL_SKILL: BeastSkill = {
  id: 'heal_low',
  name: 'Hồi phục',
  description: 'Heal lowest HP ally',
  element: 'nature',
  category: 'status',
  power: 0,
  energyCost: 1,
  healPercent: 25,
  healTarget: 'lowest_hp_ally',
};

describe('beastArenaUtils', () => {
  it('isLivingAt checks bounds, fainted flag, and positive HP', () => {
    const units = [makeUnit({ currentHp: 50 }), makeUnit({ currentHp: 0, isFainted: true })];
    expect(isLivingAt(units, 0)).toBe(true);
    expect(isLivingAt(units, 1)).toBe(false);
    expect(isLivingAt(units, 5)).toBe(false);
  });

  it('resolveHealTargetIndices picks lowest HP ratio living ally', () => {
    const units = [
      makeUnit({ instanceId: 'a', currentHp: 90, maxHp: 100 }),
      makeUnit({ instanceId: 'b', currentHp: 20, maxHp: 100 }),
      makeUnit({ instanceId: 'c', currentHp: 0, isFainted: true }),
    ];
    expect(resolveHealTargetIndices(HEAL_SKILL, units, 0)).toEqual([1]);
  });

  it('resolveSupportTargetIndices includes all living allies for barrier skills', () => {
    const units = [makeUnit(), makeUnit({ isFainted: true, currentHp: 0 }), makeUnit()];
    const barrierSkill: BeastSkill = { ...HEAL_SKILL, healPercent: undefined, effectType: 'barrier' };
    expect(resolveSupportTargetIndices(barrierSkill, units, 0)).toEqual([0, 2]);
  });

  it('computeStatusIcons lists icons for active buffs and debuffs', () => {
    const u = makeUnit({ barrierHp: 30, burnTurnsLeft: 2, isStunned: true });
    expect(computeStatusIcons(u)).toEqual(['🛡️', '🔥', '⚡']);
  });

  it('markActiveActor sets ATB 100 only on the active actor', () => {
    const p = [makeUnit(), makeUnit()];
    const o = [makeUnit()];
    markActiveActor(p, o, { side: 'player', index: 1 });
    expect(p.map((u) => u.atb)).toEqual([0, 100]);
    expect(o.map((u) => u.atb)).toEqual([0]);
  });

  it('resolveSkillStyle maps support, AoE, control, physical, and special skills', () => {
    expect(resolveSkillStyle(HEAL_SKILL)).toBe('shield_pillar');
    expect(resolveSkillStyle({ ...HEAL_SKILL, power: 80, targeting: 'all_enemies' })).toBe('meteor_aoe');
    expect(resolveSkillStyle({ ...HEAL_SKILL, power: 60, effectType: 'stun' })).toBe('control_prison');
    expect(resolveSkillStyle({ ...HEAL_SKILL, power: 60, category: 'physical' })).toBe('melee_dash');
    expect(resolveSkillStyle({ ...HEAL_SKILL, power: 80, category: 'special', energyCost: 2 })).toBe('beam_stream');
  });

  it('resolveBotTargetIndex prioritizes taunted target over assassin lowest-HP targeting', () => {
    const assassin = makeUnit({ role: 'assassin' });
    const players = [
      makeUnit({ instanceId: 'p0', currentHp: 80, maxHp: 100, tauntTurnsLeft: 2, formationSlot: 0 }),
      makeUnit({ instanceId: 'p1', currentHp: 10, maxHp: 100, formationSlot: 4 }),
    ];
    expect(resolveBotTargetIndex(assassin, players)).toBe(0);
  });

  it('buildInteractionPrompt returns expected phase and turn prompts', () => {
    expect(
      buildInteractionPrompt({
        fightHud: false, matchPhase: 'ready', battleOutcome: 'ongoing',
        staminaMessage: '', isTurnLocked: false, activeSide: 'player', isAuto: false,
      }).tone,
    ).toBe('info');
    expect(
      buildInteractionPrompt({
        fightHud: true, matchPhase: 'fighting', battleOutcome: 'victory',
        staminaMessage: '', isTurnLocked: false, activeSide: 'player', isAuto: false,
      }).tone,
    ).toBe('success');
  });
});
