import type { BeastElement, BeastSkill, CreatureGroup } from '../../types/beast.types';
import { BEAST_CATALOG } from '../../services/beastCatalog';
import { resolveTeamSynergy } from '../../services/factionTraits';
import {
  bindCombatantRuntime,
  calculateDamage,
  counterReflectDamage,
  createCombatantState,
  pickTauntedLivingIndex,
  resolveSingleEnemyTarget,
} from '../../services/combatDamageEngine';
import { absorbBarrierDamage, resolveLifestealForHpDamage } from '../../services/combatBarrier';
import {
  checkFatalRevivePassive,
  handleKillPassive,
  handlePostAttackPassives,
} from '../../services/passiveTraitEngine';
import { combatAudio } from '../../services/combatAudio';
import type { SideActor } from '../../services/sideTurn';
import type { CombatBeastUnit } from '../Arena3v3Stage';

export const MAX_BATTLE_DURATION_MS = 9 * 60 * 1000;

export type CombatSkillStyle =
  | 'melee_dash'
  | 'beam_stream'
  | 'meteor_aoe'
  | 'shield_pillar'
  | 'control_prison';

export interface CombatVfxTargetGroup {
  side: 'player' | 'opp';
  indices: number[];
  kind: 'attack' | 'heal' | 'support';
}

export interface CombatFloatingText {
  targetSide: 'player' | 'opp';
  targetIdx: number;
  text: string;
  subText?: string;
  color?: string;
  isCrit?: boolean;
  id: number;
}

export interface CombatActiveVfx {
  type: BeastElement;
  fromSide: 'player' | 'opp';
  fromIdx: number;
  toIdx: number;
  isAoe?: boolean;
  isHeal?: boolean;
  skillStyle?: CombatSkillStyle;
  targetGroups?: CombatVfxTargetGroup[];
  durationMs?: number;
  id: number;
}

export interface BattleRewardSummary {
  gold: number;
  gems: number;
  firstClear: boolean;
  exp?: number;
  dailyGems?: number;
  dailyGemLimitReached?: boolean;
}

export interface InteractionPrompt {
  title: string;
  detail: string;
  tone: 'info' | 'success' | 'danger' | 'warning' | 'neutral';
}

export function playCombatSfx(
  type: 'attack' | 'hit' | 'ult' | 'buff' | 'victory' | 'defeat' | 'revive' | 'shield',
  enabled: boolean,
  element?: BeastElement,
): void {
  if (!enabled) return;
  if (element && (type === 'attack' || type === 'ult')) {
    combatAudio.playElementSkill(element, type === 'ult' ? 'special' : 'physical', type === 'ult');
    return;
  }
  if (type === 'attack') combatAudio.playElementSkill('fire', 'physical', false);
  else if (type === 'hit') combatAudio.playImpact(false);
  else if (type === 'ult') combatAudio.playElementSkill('fire', 'special', true);
  else if (type === 'buff') combatAudio.playBuff();
  else if (type === 'shield') combatAudio.playShield();
  else if (type === 'revive') combatAudio.playRevive();
  else if (type === 'victory') combatAudio.playVictory();
  else if (type === 'defeat') combatAudio.playDefeat();
}

export function getSquadSynergyMultiplier(units: Array<{ group?: CreatureGroup; element: string }>): number {
  return resolveTeamSynergy(units).atkMult;
}

export function isLivingAt(units: CombatBeastUnit[], index: number): boolean {
  const unit = units[index];
  return Boolean(unit && !unit.isFainted && unit.currentHp > 0);
}

export function resolveHealTargetIndices(
  skill: BeastSkill,
  units: CombatBeastUnit[],
  actorIndex: number,
): number[] {
  const living = units
    .map((unit, index) => ({ unit, index }))
    .filter(({ unit }) => !unit.isFainted && unit.currentHp > 0);
  if (!skill.healPercent) return [];
  if (skill.healTarget === 'self') {
    return living.some(({ index }) => index === actorIndex) ? [actorIndex] : [];
  }
  if (skill.healTarget === 'lowest_hp_ally') {
    const missing = living.filter(({ unit }) => unit.currentHp < unit.maxHp);
    const lowest = missing.sort((a, b) => a.unit.currentHp / a.unit.maxHp - b.unit.currentHp / b.unit.maxHp)[0];
    return lowest ? [lowest.index] : [];
  }
  return living.map(({ index }) => index);
}

export function resolveSupportTargetIndices(
  skill: BeastSkill,
  units: CombatBeastUnit[],
  actorIndex: number,
): number[] {
  const livingIndices = units.flatMap((unit, index) => (!unit.isFainted && unit.currentHp > 0 ? [index] : []));
  const targets = new Set<number>();
  if (skill.effectType === 'barrier' || skill.effectType === 'atk_up' || skill.effectType === 'cleanse') {
    livingIndices.forEach((index) => targets.add(index));
  }
  if (skill.effectType === 'taunt' || skill.effectType === 'counter') targets.add(actorIndex);
  resolveHealTargetIndices(skill, units, actorIndex).forEach((index) => targets.add(index));
  if (targets.size === 0 && isLivingAt(units, actorIndex)) targets.add(actorIndex);
  return [...targets];
}

export function markActiveActor(
  players: CombatBeastUnit[],
  opps: CombatBeastUnit[],
  actor: SideActor | null,
): void {
  players.forEach((unit, index) => {
    unit.atb = actor?.side === 'player' && actor.index === index ? 100 : 0;
  });
  opps.forEach((unit, index) => {
    unit.atb = actor?.side === 'opp' && actor.index === index ? 100 : 0;
  });
}

export function computeStatusIcons(u: CombatBeastUnit): string[] {
  const icons: string[] = [];
  if (u.barrierHp > 0) icons.push('🛡️');
  if (u.atkUpTurnsLeft > 0) icons.push('⚔️');
  if (u.defBreakTurnsLeft > 0) icons.push('💔');
  if (u.burnTurnsLeft > 0) icons.push('🔥');
  if (u.freezeTurnsLeft > 0) icons.push('❄️');
  if (u.isStunned) icons.push('⚡');
  if (u.tauntTurnsLeft > 0) icons.push('🪵');
  if (u.markTurnsLeft > 0) icons.push('🎯');
  if (u.counterTurnsLeft > 0) icons.push('↩️');
  return icons;
}

export function resolveSkillStyle(skill: BeastSkill, forceAoe = false): CombatSkillStyle {
  if (skill.power === 0) return 'shield_pillar';
  if (forceAoe || skill.targeting === 'all_enemies') return 'meteor_aoe';
  if (skill.effectType === 'freeze' || skill.effectType === 'stun') return 'control_prison';
  return skill.category === 'physical' || skill.energyCost === 0 ? 'melee_dash' : 'beam_stream';
}

export function resolveBotTargetIndex(bot: CombatBeastUnit, playerUnits: CombatBeastUnit[]): number {
  const livingIndices = playerUnits
    .map((u, i) => (!u.isFainted && u.currentHp > 0 ? i : -1))
    .filter((i) => i !== -1);
  if (livingIndices.length === 0) return -1;

  let targetIdx = livingIndices[0];
  const taunted = pickTauntedLivingIndex(playerUnits);
  const defBroken = livingIndices.find((i) => playerUnits[i].defBreakTurnsLeft > 0);

  if (bot.role === 'assassin') {
    targetIdx = livingIndices.reduce(
      (lowest, i) =>
        playerUnits[i].currentHp / playerUnits[i].maxHp < playerUnits[lowest].currentHp / playerUnits[lowest].maxHp
          ? i
          : lowest,
      livingIndices[0],
    );
  } else if (bot.role === 'ranged' && defBroken !== undefined) {
    targetIdx = defBroken;
  } else if (bot.role === 'controller') {
    const nonDisabled = livingIndices.filter((i) => !playerUnits[i].isStunned && playerUnits[i].freezeTurnsLeft === 0);
    const pool = nonDisabled.length > 0 ? nonDisabled : livingIndices;
    targetIdx = pool.reduce((highest, i) => {
      const spA = BEAST_CATALOG[playerUnits[i].speciesId]?.baseStats.atk || 0;
      const spB = BEAST_CATALOG[playerUnits[highest].speciesId]?.baseStats.atk || 0;
      return spA > spB ? i : highest;
    }, pool[0]);
  }

  targetIdx = resolveSingleEnemyTarget(bot.role, targetIdx, playerUnits);
  return taunted !== -1 ? taunted : targetIdx;
}

export function buildInteractionPrompt(params: {
  fightHud: boolean;
  matchPhase: 'ready' | 'fighting' | 'finished';
  battleOutcome: 'ongoing' | 'victory' | 'defeat' | 'timeout';
  staminaMessage: string;
  isTurnLocked: boolean;
  activeSide: 'player' | 'opp';
  isAuto: boolean;
  activeUnitName?: string;
  selectedOppName?: string;
}): InteractionPrompt {
  const { fightHud, matchPhase, battleOutcome, staminaMessage, isTurnLocked, activeSide, isAuto, activeUnitName, selectedOppName } = params;
  if (!fightHud && matchPhase === 'ready' && battleOutcome === 'ongoing') {
    return { title: 'Sẵn sàng', detail: staminaMessage || 'Kiểm tra đội hình, thể lực và nhấn Vào trận.', tone: 'info' };
  }
  if (battleOutcome === 'victory') {
    return { title: 'Chiến thắng', detail: 'Chọn hành động tiếp theo ở bảng kết quả.', tone: 'success' };
  }
  if (battleOutcome === 'defeat' || battleOutcome === 'timeout') {
    return { title: battleOutcome === 'timeout' ? 'Hết thời gian' : 'Thất bại', detail: 'Xem kết quả: thử lại hoặc về bản đồ.', tone: 'danger' };
  }
  if (isTurnLocked || (fightHud && activeSide === 'player' && isAuto)) {
    return {
      title: isAuto ? 'Tự động' : 'Đang xử lý',
      detail: isAuto ? 'Đội bạn đang tự hành động. Tắt Tự đánh để điều khiển.' : 'Đang giải quyết kỹ năng, vui lòng chờ.',
      tone: 'neutral',
    };
  }
  if (fightHud && activeSide === 'opp') {
    return { title: 'Lượt đối thủ', detail: 'Quan sát mục tiêu, HP và hiệu ứng.', tone: 'warning' };
  }
  if (fightHud && activeSide === 'player') {
    return {
      title: 'Lượt của bạn',
      detail: selectedOppName
        ? `Chọn kỹ năng cho ${activeUnitName || 'thú'} · Mục tiêu: ${selectedOppName}`
        : 'Chọn mục tiêu rồi dùng kỹ năng.',
      tone: 'success',
    };
  }
  return { title: 'Trận đấu', detail: '', tone: 'neutral' };
}

export function resolveOffensiveHitOnTarget(params: {
  attacker: CombatBeastUnit;
  defender: CombatBeastUnit;
  attackerAllies: CombatBeastUnit[];
  defenderAllies: CombatBeastUnit[];
  skill: BeastSkill;
  atkMultiplier: number;
  attackerBond: number;
  defenderBond: number;
}): {
  updatedDefender: CombatBeastUnit;
  damageDealt: number;
  finalDamage: number;
  lifestealHealed: number;
  isCrit: boolean;
  elementRating: string;
  speciesElementBonus: number;
  statusAppliedType?: string;
  logs: string[];
} {
  const { attacker, defender, attackerAllies, defenderAllies, skill, atkMultiplier, attackerBond, defenderBond } = params;
  const enemy = { ...defender };
  const logs: string[] = [];

  const attackerState = createCombatantState({
    instanceId: attacker.instanceId, speciesId: attacker.speciesId, nickname: attacker.name,
    level: attacker.level, xp: 0, stars: attacker.stars, isShiny: attacker.isShiny,
    bond: attackerBond, currentHp: attacker.currentHp, energy: attacker.energy,
    equippedSkillIds: [], equippedRune: attacker.equippedRune,
  });
  bindCombatantRuntime(attackerState, attacker);
  attackerState.atkMultiplier = atkMultiplier;
  attackerState.hasAncientAlly = attackerAllies.some((u) => !u.isFainted && u.group === 'ancient');
  attackerState.hasPressureGodEnemy = defenderAllies.some((u) => !u.isFainted && (u.passiveId === 'pressure_god' || u.speciesId === 'void_emperor'));

  const defenderState = createCombatantState({
    instanceId: enemy.instanceId, speciesId: enemy.speciesId, nickname: enemy.name,
    level: enemy.level, xp: 0, stars: enemy.stars, isShiny: enemy.isShiny,
    bond: defenderBond, currentHp: enemy.currentHp, energy: enemy.energy,
    equippedSkillIds: [], equippedRune: enemy.equippedRune,
  });
  bindCombatantRuntime(defenderState, enemy);
  defenderState.defMultiplier = enemy.defBreakTurnsLeft > 0 ? 0.65 : 1.0;
  defenderState.markTurnsLeft = enemy.markTurnsLeft;
  defenderState.firstHitTaken = enemy.firstHitTaken;
  defenderState.hasLunarAuraAlly = defenderAllies.some((u) => !u.isFainted && (u.passiveId === 'lunar_aura' || u.speciesId.includes('rabbit_battle')));
  defenderState.tenacityGuardUsed = Boolean(enemy.passiveUsedOnce?.tenacityGuard);

  const dmgRes = calculateDamage(attackerState, defenderState, skill);
  if (dmgRes.oneShotSaved) {
    enemy.passiveUsedOnce = { ...(enemy.passiveUsedOnce || {}), tenacityGuard: true };
  }
  enemy.firstHitTaken = true;

  const hpBeforeDamage = enemy.currentHp;
  const barrierResult = absorbBarrierDamage(enemy.barrierHp || 0, enemy.barrierTurnsLeft || 0, dmgRes.finalDamage);
  enemy.barrierHp = barrierResult.barrierHp;
  enemy.barrierTurnsLeft = barrierResult.barrierTurnsLeft;
  const dmg = barrierResult.remainingDamage;
  enemy.currentHp = Math.max(0, enemy.currentHp - dmg);
  const lifestealHealed = resolveLifestealForHpDamage(dmgRes.lifestealHealed ?? 0, dmgRes.finalDamage, hpBeforeDamage - enemy.currentHp);

  if (enemy.currentHp <= 0) {
    const reviveCheck = checkFatalRevivePassive(enemy);
    if (reviveCheck.survived) {
      enemy.currentHp = reviveCheck.revivedHp;
      enemy.isFainted = false;
      enemy.passiveUsedOnce = reviveCheck.updatedUnit.passiveUsedOnce;
      if (reviveCheck.log) logs.push(reviveCheck.log);
    } else {
      enemy.isFainted = true;
      const killResult = handleKillPassive(attacker);
      attacker.energy = killResult.updatedKiller.energy;
      attacker.atkUpTurnsLeft = killResult.updatedKiller.atkUpTurnsLeft;
      if (killResult.log) logs.push(killResult.log);
    }
  }

  if (dmgRes.statusApplied && !enemy.isFainted) {
    if (dmgRes.statusApplied.type === 'burn') enemy.burnTurnsLeft = 2;
    if (dmgRes.statusApplied.type === 'freeze') enemy.freezeTurnsLeft = 1;
    if (dmgRes.statusApplied.type === 'stun') enemy.isStunned = true;
    if (dmgRes.statusApplied.type === 'def_break') enemy.defBreakTurnsLeft = 2;
    if (dmgRes.statusApplied.type === 'mark') enemy.markTurnsLeft = dmgRes.statusApplied.duration;
  }

  const postAttack = handlePostAttackPassives({
    attackerSpeciesId: attacker.speciesId, attackerName: attacker.name,
    defenderSpeciesId: enemy.speciesId, defenderName: enemy.name,
    damageDealt: dmg, isCrit: dmgRes.isCrit, isMelee: skill.category === 'physical',
    defenderMaxHp: enemy.maxHp, defenderCurrentHp: enemy.currentHp,
  });
  if (postAttack.attackerEnergyGain) attacker.energy = Math.min(3, attacker.energy + postAttack.attackerEnergyGain);
  if (postAttack.inflictBurnOnDefender && !enemy.isFainted) enemy.burnTurnsLeft = 2;
  if (postAttack.inflictFreezeOnDefender && !enemy.isFainted) enemy.freezeTurnsLeft = 1;
  if (postAttack.inflictStunOnAttacker && !attacker.isFainted) attacker.isStunned = true;
  if (postAttack.reflectDamageToAttacker > 0 && !attacker.isFainted) {
    attacker.currentHp = Math.max(0, attacker.currentHp - postAttack.reflectDamageToAttacker);
    if (attacker.currentHp <= 0) attacker.isFainted = true;
  }
  if (postAttack.defenderHeal > 0 && !enemy.isFainted) {
    enemy.currentHp = Math.min(enemy.maxHp, enemy.currentHp + postAttack.defenderHeal);
  }
  if (postAttack.attackerAtkBuff) attacker.atkUpTurnsLeft = Math.max(attacker.atkUpTurnsLeft, 2);
  if (postAttack.slowAttackerSpeedPercent) {
    attacker.spd = Math.max(1, Math.round(attacker.spd * (1 - postAttack.slowAttackerSpeedPercent)));
  }
  if (postAttack.logs.length > 0) logs.push(...postAttack.logs);

  if (dmg > 0 && enemy.counterTurnsLeft > 0) {
    const reflect = counterReflectDamage(dmg);
    attacker.currentHp = Math.max(0, attacker.currentHp - reflect);
    if (attacker.currentHp <= 0) attacker.isFainted = true;
    logs.push(`↩️ ${enemy.name} phản ${reflect} sát thương!`);
  }

  enemy.statusIcons = computeStatusIcons(enemy);
  logs.push(dmgRes.log);

  return {
    updatedDefender: enemy,
    damageDealt: dmg,
    finalDamage: dmgRes.finalDamage,
    lifestealHealed,
    isCrit: dmgRes.isCrit,
    elementRating: dmgRes.elementRating,
    speciesElementBonus: dmgRes.speciesElementBonus,
    statusAppliedType: dmgRes.statusApplied?.type,
    logs,
  };
}
