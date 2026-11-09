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
import { grantBarrier } from './combatBarrier';

/** Damage bonus when the skill uses the attacker's own species element. */
export const SPECIES_ELEMENT_BONUS = 1.15;
export const MAX_LIFESTEAL_FRACTION = 0.25;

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
  tenacityGuardUsed?: boolean;
}

/**
 * Resolves incoming healing applying Grievous Wounds (Vết Thương Sâu).
 * If target has < 40% HP (critical condition) OR is suffering from Burn / Mark,
 * incoming healing is reduced by 40% to prevent endless red-to-green stalling.
 */
export function resolveEffectiveHeal(
  targetHp: number,
  targetMaxHp: number,
  rawHeal: number,
  hasDebuff: boolean,
): number {
  if (rawHeal <= 0) return 0;
  const ratio = targetMaxHp > 0 ? targetHp / targetMaxHp : 1;
  const isGrievous = ratio < 0.40 || hasDebuff;
  const mult = isGrievous ? 0.60 : 1.0;
  return Math.max(1, Math.round(rawHeal * mult));
}

export function bindCombatantRuntime(
  state: CombatantState,
  runtime: { currentHp: number; maxHp: number; energy: number; barrierHp?: number; tenacityGuardUsed?: boolean },
): CombatantState {
  state.maxHp = runtime.maxHp;
  state.currentHp = runtime.currentHp;
  state.energy = runtime.energy;
  if (typeof runtime.barrierHp === 'number') state.barrierHp = runtime.barrierHp;
  if (typeof runtime.tenacityGuardUsed === 'boolean') state.tenacityGuardUsed = runtime.tenacityGuardUsed;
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
  const barrier = grantBarrier(unit.barrierHp, unit.maxHp, Math.round(unit.maxHp * 0.18), 0);
  return {
    ...unit,
    spd: Math.round(unit.spd * 1.22),
    ...barrier,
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

  // Defense Mitigation: 140 / (140 + Def) + Tank Role Passive (-18% incoming damage)
  const tankReduction = defender.species.role === 'tank' ? 0.82 : 1.0;
  const defMitigation = (140 / (140 + Math.max(0, effectiveDef))) * tankReduction;
  const defMitigationPercent = Math.round((1 - defMitigation) * 100);

  // Base Damage = ATK * (Power / 36) - Adjusted so beasts deal punchy, decisive damage preventing 30m stalls
  const baseDmg = effectiveAtk * (skill.power / 36.0);
  const variance = 0.95 + Math.random() * 0.10;

  // Execute Surge:
  // When target is in critical condition (HP < 35% Max HP):
  // Assassin & Fighter roles receive +25% execute bonus damage to finish off weakened prey.
  // High-energy nuke skills (3 Energy) gain up to +25% bonus damage based on missing HP.
  const defenderHpRatio = defender.maxHp > 0 ? defender.currentHp / defender.maxHp : 1;
  const isExecuteRange = defenderHpRatio < 0.35;
  const executeBonus = isExecuteRange && (attacker.species.role === 'assassin' || attacker.species.role === 'fighter') ? 1.25 : 1.0;
  const missingHpUltBonus = isExecuteRange && skill.energyCost >= 3 ? 1.0 + (1.0 - defenderHpRatio) * 0.25 : 1.0;
  const isExecute = executeBonus > 1.0 || missingHpUltBonus > 1.0;

  const markMult = defender.markTurnsLeft > 0 ? 1.2 : 1.0;
  const rawDmg = Math.round(baseDmg * elemMult * speciesBonus * critMult * markMult * executeBonus * missingHpUltBonus);
  let finalDamage = Math.max(
    Math.max(25, Math.round(effectiveAtk * 0.35)),
    Math.round(
      baseDmg *
        defMitigation *
        elemMult *
        speciesBonus *
        critMult *
        variance *
        markMult *
        passiveDefense.mitigationMultiplier *
        executeBonus *
        missingHpUltBonus,
    ),
  );

  // Anti-One-Shot Protection (Tenacity Guard):
  // Triggers ONLY ONCE per combat per unit, and ONLY if the unit was healthy (HP >= 85%).
  // Prevents fresh units from being instantly 1-shot deleted before having a chance to act,
  // but CANNOT be looped by healing back up from critical red HP.
  let oneShotSaved = false;
  if (!defender.tenacityGuardUsed && defender.currentHp >= defender.maxHp * 0.85 && finalDamage >= defender.currentHp) {
    finalDamage = Math.max(15, Math.round(defender.maxHp * 0.72));
    oneShotSaved = true;
    defender.tenacityGuardUsed = true;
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

  // Lifesteal bonuses stack, but total healing is capped to 25% of damage dealt.
  const overgrowBonus = attacker.species.passiveTrait?.id === 'overgrow_1' ? 0.15 : 0;
  const lifestealRatio = Math.min(MAX_LIFESTEAL_FRACTION,
    (skill.effectType === 'lifesteal' ? 0.25 : 0) +
    (attacker.species.role === 'fighter' ? 0.15 : 0) +
    (attacker.beast.equippedRune === 'vampire' ? 0.15 : 0) +
    overgrowBonus,
  );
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
  if (isExecute) {
    log += ' ⚔️ [KẾT LIỄU] Tăng sát thương hạ gục!';
  }
  if (oneShotSaved) {
    log += ' 🛡️ [HỘ MỆNH] Chống 1-Shot sống sót (duy nhất 1 lần)!';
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
    oneShotSaved,
    isExecute,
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

export const TEAM_FRONT_ROW_SIZE = 4;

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
