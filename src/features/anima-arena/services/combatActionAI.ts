import type { BeastSkill } from '../types/beast.types';
import { MAX_BARRIER_HP_FRACTION } from './combatBarrier';

export interface CombatActionUnit {
  currentHp: number;
  maxHp: number;
  barrierHp: number;
  atkUpTurnsLeft: number;
  tauntTurnsLeft: number;
  counterTurnsLeft: number;
  isFainted: boolean;
  isStunned: boolean;
  freezeTurnsLeft: number;
  burnTurnsLeft: number;
  defBreakTurnsLeft: number;
  markTurnsLeft: number;
}

function isLiving(unit: CombatActionUnit | undefined): unit is CombatActionUnit {
  return Boolean(unit && !unit.isFainted && unit.currentHp > 0);
}

function resolveHealTargets(
  skill: BeastSkill,
  allies: CombatActionUnit[],
  actorIndex: number,
): CombatActionUnit[] {
  if (!skill.healPercent) return [];
  const living = allies.filter(isLiving);
  if (skill.healTarget === 'self') {
    const actor = allies[actorIndex];
    return isLiving(actor) ? [actor] : [];
  }
  if (skill.healTarget === 'lowest_hp_ally') {
    const lowest = living
      .filter((unit) => unit.currentHp < unit.maxHp)
      .sort((a, b) => a.currentHp / a.maxHp - b.currentHp / b.maxHp)[0];
    return lowest ? [lowest] : [];
  }
  return living;
}

export function isCombatSkillUseful(
  skill: BeastSkill,
  allies: CombatActionUnit[],
  enemies: CombatActionUnit[],
  actorIndex: number,
): boolean {
  if (skill.power > 0) return enemies.some(isLiving);
  if (!allies.some(isLiving)) return false;

  if (skill.healPercent) {
    const targets = resolveHealTargets(skill, allies, actorIndex);
    if (targets.some((unit) => {
      const rawHeal = Math.round((unit.maxHp * skill.healPercent!) / 100);
      return unit.maxHp - unit.currentHp >= Math.max(1, Math.round(rawHeal * 0.25));
    })) {
      return true;
    }
  }

  if (skill.effectType === 'barrier') {
    const amount = skill.barrierPercent
      ? skill.barrierPercent > 1
        ? skill.barrierPercent / 100
        : skill.barrierPercent
      : 0.28;
    return allies.some((unit) =>
      isLiving(unit) && unit.barrierHp < unit.maxHp * MAX_BARRIER_HP_FRACTION && amount > 0,
    );
  }
  if (skill.effectType === 'atk_up') {
    return allies.some((unit) => isLiving(unit) && unit.atkUpTurnsLeft <= 1);
  }
  if (skill.effectType === 'cleanse') {
    return allies.some((unit) =>
      isLiving(unit) &&
      (unit.isStunned || unit.freezeTurnsLeft > 0 || unit.burnTurnsLeft > 0 || unit.defBreakTurnsLeft > 0 || unit.markTurnsLeft > 0),
    );
  }
  if (skill.effectType === 'taunt') {
    return enemies.some(isLiving) && allies[actorIndex]?.tauntTurnsLeft <= 1;
  }
  if (skill.effectType === 'counter') {
    return enemies.some(isLiving) && allies[actorIndex]?.counterTurnsLeft <= 1;
  }
  return false;
}

export function chooseUsefulCombatSkill(
  skills: BeastSkill[],
  allies: CombatActionUnit[],
  enemies: CombatActionUnit[],
  actorIndex: number,
): BeastSkill | undefined {
  return [...skills]
    .reverse()
    .find((skill) => isCombatSkillUseful(skill, allies, enemies, actorIndex));
}

export const COMBAT_TEMPO_START_ROUND = 8;
export const COMBAT_TEMPO_DAMAGE_PER_ROUND = 0.08;
export const COMBAT_TEMPO_MAX_BONUS = 0.4;

export function resolveAiOpponentStars(
  playerTeam: Array<{ stars: number }>,
  templateStars: number,
): number {
  const averagePlayerStars =
    playerTeam.length > 0
      ? playerTeam.reduce((total, unit) => total + unit.stars, 0) / playerTeam.length
      : templateStars;
  return Math.max(1, Math.min(5, Math.max(templateStars, Math.round(averagePlayerStars))));
}

export function resolveCombatTempoMultiplier(roundNumber: number): number {
  const elapsedRounds = Math.max(0, Math.floor(roundNumber) - COMBAT_TEMPO_START_ROUND + 1);
  return 1 + Math.min(COMBAT_TEMPO_MAX_BONUS, elapsedRounds * COMBAT_TEMPO_DAMAGE_PER_ROUND);
}
