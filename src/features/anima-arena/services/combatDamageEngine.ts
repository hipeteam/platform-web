import type { BeastElement, BeastSkill, PlayerBeast, DamageCalculationResult, BeastSpeciesDef } from '../types/beast.types';
import { BEAST_CATALOG } from './beastCatalog';
import {
  computePassiveAttackMultiplier,
  computePassiveCritRate,
  computePassiveCritDmgMultiplier,
  computePassiveDefPenetration,
  computePassiveDefenseMitigation,
  isCrowdControlImmune,
} from './passiveTraitEngine';

/** Damage bonus when the skill uses the attacker's own species element. */
export const SPECIES_ELEMENT_BONUS = 1.15;

export function speciesElementBonus(speciesElement: BeastElement, skillElement: BeastElement, power: number): number {
  if (power <= 0 || skillElement !== speciesElement) return 1;
  return SPECIES_ELEMENT_BONUS;
}

// Each element beats 2 and is resisted by 2. Light and Dark still beat each other.
export const ELEMENT_CHART: Record<BeastElement, { strongAgainst: BeastElement[]; weakAgainst: BeastElement[] }> = {
  fire: { strongAgainst: ['nature', 'ice'], weakAgainst: ['water', 'earth'] },
  water: { strongAgainst: ['fire', 'earth'], weakAgainst: ['lightning', 'nature'] },
  nature: { strongAgainst: ['water', 'lightning'], weakAgainst: ['fire', 'dark'] },
  wind: { strongAgainst: ['earth', 'light'], weakAgainst: ['ice', 'lightning'] },
  earth: { strongAgainst: ['lightning', 'fire'], weakAgainst: ['water', 'wind'] },
  ice: { strongAgainst: ['wind', 'dark'], weakAgainst: ['fire', 'light'] },
  lightning: { strongAgainst: ['water', 'wind'], weakAgainst: ['nature', 'earth'] },
  light: { strongAgainst: ['dark', 'ice'], weakAgainst: ['wind', 'water'] },
  dark: { strongAgainst: ['light', 'nature'], weakAgainst: ['ice', 'earth'] },
};

export function resolveBarrierFraction(skill: Pick<BeastSkill, 'barrierPercent'>): number {
  const raw = skill.barrierPercent ?? 0;
  if (raw <= 0) return 0;
  return raw > 1 ? raw / 100 : raw;
}

export function resolveStatusProcChance(skill: BeastSkill, isController: boolean): number {
  if (!skill.effectType || !skill.effectChance) return 0;
  const raw = skill.effectChance + (isController ? 0.25 : 0);
  return skill.power > 0 ? Math.min(0.75, raw) : Math.min(1, raw);
}

export function getElementMultiplier(
  attackElem: BeastElement,
  targetElem: BeastElement
): { multiplier: number; rating: 'super_effective' | 'resisted' | 'neutral' } {
  const chart = ELEMENT_CHART[attackElem];
  if (!chart) return { multiplier: 1.0, rating: 'neutral' };

  if (chart.strongAgainst.includes(targetElem)) {
    return { multiplier: 1.4, rating: 'super_effective' };
  }
  if (chart.weakAgainst.includes(targetElem)) {
    return { multiplier: 0.75, rating: 'resisted' };
  }
  return { multiplier: 1.0, rating: 'neutral' };
}

export interface CombatantState {
  beast: PlayerBeast;
  species: BeastSpeciesDef;
  maxHp: number;
  currentHp: number;
  energy: number;
  barrierHp: number; // Shield absorbing damage
  atkMultiplier: number; // e.g. 1.35 for +35% ATK
  defMultiplier: number; // e.g. 0.65 for -35% DEF
  isStunned: boolean;
  burnTurnsLeft: number;
  freezeTurnsLeft: number;
  defBreakTurnsLeft: number;
  atkUpTurnsLeft: number;
  markTurnsLeft: number;
  tauntTurnsLeft: number;
  counterTurnsLeft: number;
  hasAncientAlly?: boolean;
  hasLunarAuraAlly?: boolean;
  hasPressureGodEnemy?: boolean;
  firstHitTaken?: boolean;
}

export function bindCombatantRuntime(
  state: CombatantState,
  runtime: { currentHp: number; maxHp: number; energy: number; barrierHp?: number },
): CombatantState {
  state.maxHp = runtime.maxHp;
  state.currentHp = runtime.currentHp;
  state.energy = runtime.energy;
  if (typeof runtime.barrierHp === 'number') state.barrierHp = runtime.barrierHp;
  return state;
}

export function isBossRageStage(kind?: string): boolean {
  return kind === 'elite' || kind === 'boss' || kind === 'final';
}

export function shouldEnterBossRage(hpRatio: number, phase: number): boolean {
  return phase === 1 && hpRatio > 0 && hpRatio <= 0.5;
}

export function applyBossRageStats<T extends { spd: number; maxHp: number; barrierHp: number; atkUpTurnsLeft: number; statusIcons: string[] }>(
  unit: T,
): T {
  const icons = unit.statusIcons.includes('💢') ? unit.statusIcons : [...unit.statusIcons, '💢'];
  return {
    ...unit,
    spd: Math.round(unit.spd * 1.22),
    barrierHp: unit.barrierHp + Math.round(unit.maxHp * 0.18),
    atkUpTurnsLeft: Math.max(unit.atkUpTurnsLeft, 3),
    statusIcons: icons,
  };
}

export function createCombatantState(beast: PlayerBeast): CombatantState {
  const species = BEAST_CATALOG[beast.speciesId] || BEAST_CATALOG.ember_lizard;
  const levelMult = 1 + (beast.level - 1) * 0.04;
  const starMult = 1 + (beast.stars - 1) * 0.15; // +15% per star
  const bondMult = 1 + (beast.bond / 100) * 0.10;
  const shinyMult = beast.isShiny ? 1.15 : 1.0;
  const runeHpMult = beast.equippedRune === 'vitality' ? 1.25 : 1.0;

  const totalMultiplier = levelMult * starMult * bondMult * shinyMult * runeHpMult;
  const scaledMaxHp = Math.round(species.baseStats.hp * totalMultiplier);

  return {
    beast,
    species,
    maxHp: scaledMaxHp,
    currentHp: scaledMaxHp,
    energy: species.role === 'controller' ? 2 : 1, // Controller Role starts with 2 Energy
    barrierHp: 0,
    atkMultiplier: 1.0,
    defMultiplier: 1.0,
    isStunned: false,
    burnTurnsLeft: 0,
    freezeTurnsLeft: 0,
    defBreakTurnsLeft: 0,
    atkUpTurnsLeft: 0,
    markTurnsLeft: 0,
    tauntTurnsLeft: 0,
    counterTurnsLeft: 0,
  };
}

export function calculateDamage(
  attacker: CombatantState,
  defender: CombatantState,
  skill: BeastSkill
): DamageCalculationResult {
  // Check if this is a pure status / buff / barrier skill with power = 0
  if (skill.power === 0) {
    let barrierGranted = 0;
    let log = `${attacker.beast.nickname} sử dụng [${skill.name}]!`;

    if (skill.effectType === 'barrier') {
      const fraction = resolveBarrierFraction(skill) || 0.25;
      barrierGranted = Math.round(attacker.maxHp * fraction);
      log += ` Nhận Khiên Hộ Thể hấp thụ ${barrierGranted} sát thương! 🛡️`;
    } else if (skill.effectType === 'atk_up') {
      log += ` Tăng 35% Sức Mạnh Tấn Công! ⚔️`;
    } else if (skill.effectType === 'cleanse') {
      log += ` Gột rửa hiệu ứng xấu cho đồng minh! 💧`;
    } else if (skill.effectType === 'taunt') {
      log += ` Khiêu khích, kéo hỏa lực về phía mình! 🪧`;
    } else if (skill.effectType === 'counter') {
      log += ` Thế phản đòn sẵn sàng! ↩️`;
    }

    return {
      rawDamage: 0,
      finalDamage: 0,
      isCrit: false,
      isStatusOnly: true,
      elementMultiplier: 1.0,
      elementRating: 'neutral',
      speciesElementBonus: 1,
      defMitigationPercent: 0,
      barrierGranted,
      statusApplied: skill.effectType
        ? { type: skill.effectType, duration: skill.effectDuration || 2 }
        : undefined,
      log,
    };
  }

  const totalMult = (1 + (attacker.beast.level - 1) * 0.04) *
    (1 + (attacker.beast.stars - 1) * 0.15) *
    (1 + (attacker.beast.bond / 100) * 0.10) *
    (attacker.beast.isShiny ? 1.15 : 1.0);

  // Spirit Rune & Fighter Berserk ATK Bonuses
  const runeAtkMult =
    attacker.beast.equippedRune === 'fury'
      ? 1.25
      : attacker.beast.equippedRune === 'vampire'
      ? 1.10
      : 1.0;
  // Fighter Role Passive: +20% ATK Berserk surge when below 50% HP
  const fighterBerserkMult =
    attacker.species.role === 'fighter' && attacker.currentHp < attacker.maxHp * 0.5 ? 1.20 : 1.0;

  // Controller Role Passive: Opportunist (+15% damage against debuffed targets)
  const isTargetDebuffed =
    defender.burnTurnsLeft > 0 ||
    defender.freezeTurnsLeft > 0 ||
    defender.defBreakTurnsLeft > 0 ||
    defender.isStunned;
  const controllerBonusMult =
    attacker.species.role === 'controller' && isTargetDebuffed ? 1.15 : 1.0;

  // Passive Trait Offensive Modifiers
  const passiveAtk = computePassiveAttackMultiplier(attacker.species.id, {
    attackerHpPercent: attacker.maxHp > 0 ? attacker.currentHp / attacker.maxHp : 1,
    defenderHpPercent: defender.maxHp > 0 ? defender.currentHp / defender.maxHp : 1,
    skillElement: skill.element,
    hasAncientAlly: attacker.hasAncientAlly,
  });

  const effectiveAtk =
    attacker.species.baseStats.atk *
    totalMult *
    attacker.atkMultiplier *
    runeAtkMult *
    fighterBerserkMult *
    controllerBonusMult *
    passiveAtk.multiplier;

  const defMult =
    (1 + (defender.beast.level - 1) * 0.04) *
    (1 + (defender.beast.stars - 1) * 0.15) *
    (defender.beast.equippedRune === 'vitality' ? 1.15 : 1.0);

  // Ranged Role Passive: Heavy Armor Penetration (ignores 30% of target DEF) + Apex Predator Passive
  const passiveDefPen = computePassiveDefPenetration(attacker.species.id);
  const armorPenMult = (attacker.species.role === 'ranged' ? 0.70 : 1.0) * passiveDefPen;
  const effectiveDef = defender.species.baseStats.def * defMult * defender.defMultiplier * armorPenMult;

  // The skill element checks the defender. Matching the attacker's own element is a separate bonus.
  const { multiplier: elemMult, rating: elemRating } = getElementMultiplier(skill.element, defender.species.element);
  const speciesBonus = speciesElementBonus(attacker.species.element, skill.element, skill.power);

  // Critical Hit Calculation (+18% Crit Rate & +20% Crit DMG for Assassin Role, +10% for Fury Rune, Passive bonuses)
  const passiveCrit = computePassiveCritRate(attacker.species.id, {
    attackerHpPercent: attacker.maxHp > 0 ? attacker.currentHp / attacker.maxHp : 1,
    defenderHpPercent: defender.maxHp > 0 ? defender.currentHp / defender.maxHp : 1,
    skillElement: skill.element,
    hasAncientAlly: attacker.hasAncientAlly,
  });

  const bonusCritRate =
    (attacker.species.role === 'assassin' ? 0.18 : 0) +
    (attacker.beast.equippedRune === 'fury' ? 0.10 : 0) +
    passiveCrit.bonusCritRate;
  let isCrit = Math.random() < Math.min(0.85, attacker.species.baseStats.critRate + bonusCritRate);

  // Passive Defensive Mitigation & Black Tortoise Crit Negation
  const passiveDefense = computePassiveDefenseMitigation(defender.species.id, {
    defenderHp: defender.currentHp,
    defenderMaxHp: defender.maxHp,
    isFirstHit: !defender.firstHitTaken,
    isCrit,
    hasLunarAuraAlly: defender.hasLunarAuraAlly,
    hasPressureGodEnemy: attacker.hasPressureGodEnemy,
  });

  if (passiveDefense.cancelCrit) {
    isCrit = false;
  }

  const passiveCritDmgMult = computePassiveCritDmgMultiplier(attacker.species.id);
  const assassinCritDmgBonus = attacker.species.role === 'assassin' ? 1.20 : 1.0;
  const critMult = isCrit ? attacker.species.baseStats.critDmg * assassinCritDmgBonus * passiveCritDmgMult : 1.0;

  // Defense Mitigation: 110 / (110 + Def) + Tank Role Passive (-18% incoming damage)
  const tankReduction = defender.species.role === 'tank' ? 0.82 : 1.0;
  const defMitigation = (110 / (110 + Math.max(0, effectiveDef))) * tankReduction;
  const defMitigationPercent = Math.round((1 - defMitigation) * 100);

  // Base Damage = ATK * (Power / 50)
  const baseDmg = effectiveAtk * (skill.power / 50.0);
  const variance = 0.95 + Math.random() * 0.10;

  const markMult = defender.markTurnsLeft > 0 ? 1.2 : 1.0;
  const rawDmg = Math.round(baseDmg * elemMult * speciesBonus * critMult * markMult);
  let finalDamage = Math.max(15, Math.round(baseDmg * defMitigation * elemMult * speciesBonus * critMult * variance * markMult * passiveDefense.mitigationMultiplier));

  // Anti-One-Shot Protection (Tenacity Guard):
  // A healthy unit (HP >= 70%) cannot be completely deleted in 1 hit from full to 0.
  // Damage is capped at 72% of maxHp to ensure tactical turn retaliation.
  let oneShotSaved = false;
  if (defender.currentHp >= defender.maxHp * 0.70 && finalDamage >= defender.currentHp) {
    finalDamage = Math.max(15, Math.round(defender.maxHp * 0.72));
    oneShotSaved = true;
  }

  let statusApplied: DamageCalculationResult['statusApplied'] | undefined = undefined;
  const effectiveStatusChance = resolveStatusProcChance(skill, attacker.species.role === 'controller');
  if (skill.effectType && skill.effectChance && Math.random() < effectiveStatusChance) {
    // Crowd Control Immunity Check
    if ((skill.effectType === 'stun' || skill.effectType === 'freeze') && isCrowdControlImmune(defender.species.id)) {
      statusApplied = undefined;
    } else {
      statusApplied = {
        type: skill.effectType,
        duration: skill.effectDuration || 2,
      };
    }
  }

  // Lifesteal: Skill Lifesteal (40%) + Fighter Role Passive (+15%) + Vampire Rune (+15%) + Overgrow Passive (+15%)
  const overgrowBonus = attacker.species.passiveTrait?.id === 'overgrow_1' ? 0.15 : 0;
  const lifestealRatio =
    (skill.effectType === 'lifesteal' ? 0.40 : 0) +
    (attacker.species.role === 'fighter' ? 0.15 : 0) +
    (attacker.beast.equippedRune === 'vampire' ? 0.15 : 0) +
    overgrowBonus;
  const lifestealHealed = lifestealRatio > 0 ? Math.round(finalDamage * lifestealRatio) : 0;

  // Generate Combat Log
  let log = `${attacker.beast.nickname} sử dụng [${skill.name}]! Gây ${finalDamage} sát thương.`;
  if (elemRating === 'super_effective') {
    log += ' 🔥 KHẮC HỆ (x1.4)!';
  } else if (elemRating === 'resisted') {
    log += ' 🛡️ BỊ KHÁNG (x0.75).';
  }
  if (speciesBonus > 1) {
    log += ' ĐÚNG HỆ (x1.15).';
  }
  if (isCrit) {
    log += ' 💥 BẠO KÍCH!';
  }
  if (passiveDefense.reason) {
    log += ` [${passiveDefense.reason}]`;
  }
  if (passiveAtk.reason) {
    log += ` [${passiveAtk.reason}]`;
  }
  if (oneShotSaved) {
    log += ' 🛡️ [HỘ MỆNH] Chống 1-Shot sống sót!';
  }
  if (lifestealHealed > 0) {
    log += ` Hút ${lifestealHealed} HP sinh lực! 💚`;
  }
  if (statusApplied) {
    const vnNames: Record<string, string> = {
      burn: 'Thiêu Đốt 🔥',
      freeze: 'Đóng Băng ❄️',
      stun: 'Choáng Váng ⚡',
      barrier: 'Khiên Bảo Hộ 🛡️',
      def_break: 'Phá Giáp 💔',
      atk_up: 'Tăng Công ⚔️',
      lifesteal: 'Hút Máu 💚',
      cleanse: 'Gột Rửa 💧',
      taunt: 'Khiêu Khích 🪧',
      mark: 'Dấu Ấn 🎯',
      counter: 'Phản Đòn ↩️',
    };
    log += ` Kích hoạt trạng thái: ${vnNames[statusApplied.type] || statusApplied.type}!`;
  }

  return {
    rawDamage: rawDmg,
    finalDamage,
    isCrit,
    isStatusOnly: false,
    elementMultiplier: elemMult,
    elementRating: elemRating,
    speciesElementBonus: speciesBonus,
    defMitigationPercent,
    lifestealHealed,
    statusApplied,
    log,
  };
}

export function counterReflectDamage(incomingHpDamage: number): number {
  if (incomingHpDamage <= 0) return 0;
  return Math.max(1, Math.round(incomingHpDamage * 0.25));
}

export function pickTauntedLivingIndex<T extends { isFainted: boolean; currentHp: number; tauntTurnsLeft: number }>(
  units: T[],
): number {
  return units.findIndex((unit) => !unit.isFainted && unit.currentHp > 0 && unit.tauntTurnsLeft > 0);
}

const PIERCE_ROLES = new Set(['assassin', 'ranged']);

export function roleShootsPastVanguard(role: string): boolean {
  return PIERCE_ROLES.has(role);
}

export function isLivingCombatant(unit: { isFainted: boolean; currentHp: number } | undefined): boolean {
  return Boolean(unit && !unit.isFainted && unit.currentHp > 0);
}

export const TEAM_FRONT_ROW_SIZE = 3;

export function formationSlotOf(unit: { formationSlot?: number } | undefined, index: number): number {
  return typeof unit?.formationSlot === 'number' ? unit.formationSlot : index;
}

export function isFrontRowSlot(slot: number): boolean {
  return slot >= 0 && slot < TEAM_FRONT_ROW_SIZE;
}

/** Back-row clicks stick only for assassin and ranged, and only while that enemy is alive. */
export function acceptEnemyTargetClick(
  actorRole: string,
  clickedIndex: number,
  enemies: Array<{ isFainted: boolean; currentHp: number; formationSlot?: number }>,
): boolean {
  const clicked = enemies[clickedIndex];
  if (!isLivingCombatant(clicked)) return false;
  const frontAlive = enemies.some((unit, index) => isFrontRowSlot(formationSlotOf(unit, index)) && isLivingCombatant(unit));
  if (frontAlive && !isFrontRowSlot(formationSlotOf(clicked, clickedIndex)) && !roleShootsPastVanguard(actorRole)) return false;
  return true;
}

/**
 * Single-target lock. Taunt wins. Otherwise a non-piercing role stays on the living vanguard.
 * AoE callers must not use this list.
 */
export function resolveSingleEnemyTarget<T extends { isFainted: boolean; currentHp: number; tauntTurnsLeft: number; formationSlot?: number }>(
  actorRole: string,
  selectedIdx: number,
  enemies: T[],
): number {
  const taunted = pickTauntedLivingIndex(enemies);
  if (taunted !== -1) return taunted;
  const frontAlive = enemies.findIndex((unit, index) => isFrontRowSlot(formationSlotOf(unit, index)) && isLivingCombatant(unit));
  if (frontAlive !== -1 && !roleShootsPastVanguard(actorRole)) {
    const selected = enemies[selectedIdx];
    if (isLivingCombatant(selected) && isFrontRowSlot(formationSlotOf(selected, selectedIdx))) return selectedIdx;
    return frontAlive;
  }
  if (isLivingCombatant(enemies[selectedIdx])) return selectedIdx;
  return enemies.findIndex((unit) => isLivingCombatant(unit));
}

export function applyCleansableStatuses<T extends {
  isStunned: boolean;
  freezeTurnsLeft: number;
  burnTurnsLeft: number;
  defBreakTurnsLeft: number;
  markTurnsLeft: number;
}>(unit: T): T {
  return {
    ...unit,
    isStunned: false,
    freezeTurnsLeft: 0,
    burnTurnsLeft: 0,
    defBreakTurnsLeft: 0,
    markTurnsLeft: 0,
  };
}
