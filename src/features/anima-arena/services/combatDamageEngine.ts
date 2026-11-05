import type { BeastElement, BeastSkill, PlayerBeast, DamageCalculationResult, BeastSpeciesDef } from '../types/beast.types';
import { BEAST_CATALOG } from './beastCatalog';

// 9 Elements Advantage Multipliers (1.4x Super Effective, 0.75x Resisted)
export const ELEMENT_CHART: Record<BeastElement, { strongAgainst: BeastElement[]; weakAgainst: BeastElement[] }> = {
  fire: { strongAgainst: ['nature', 'ice'], weakAgainst: ['water', 'earth'] },
  water: { strongAgainst: ['fire', 'earth'], weakAgainst: ['lightning', 'nature'] },
  nature: { strongAgainst: ['water', 'earth'], weakAgainst: ['fire', 'ice'] },
  wind: { strongAgainst: ['earth', 'nature'], weakAgainst: ['ice', 'lightning'] },
  earth: { strongAgainst: ['fire', 'lightning'], weakAgainst: ['nature', 'water', 'wind'] },
  ice: { strongAgainst: ['nature', 'wind'], weakAgainst: ['fire', 'earth'] },
  lightning: { strongAgainst: ['water', 'wind'], weakAgainst: ['earth', 'nature'] },
  dark: { strongAgainst: ['light'], weakAgainst: ['light'] },
  light: { strongAgainst: ['dark'], weakAgainst: ['dark'] },
};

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
      barrierGranted = Math.round(attacker.maxHp * 0.25);
      log += ` Nhận Khiên Hộ Thể hấp thụ ${barrierGranted} sát thương! 🛡️`;
    } else if (skill.effectType === 'atk_up') {
      log += ` Tăng 35% Sức Mạnh Tấn Công! ⚔️`;
    }

    return {
      rawDamage: 0,
      finalDamage: 0,
      isCrit: false,
      isStatusOnly: true,
      elementMultiplier: 1.0,
      elementRating: 'neutral',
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
  const fighterBerserkMult =
    attacker.species.role === 'fighter' && attacker.currentHp < attacker.maxHp * 0.5 ? 1.15 : 1.0;

  const effectiveAtk =
    attacker.species.baseStats.atk * totalMult * attacker.atkMultiplier * runeAtkMult * fighterBerserkMult;

  const defMult =
    (1 + (defender.beast.level - 1) * 0.04) *
    (1 + (defender.beast.stars - 1) * 0.15) *
    (defender.beast.equippedRune === 'vitality' ? 1.15 : 1.0);

  // Ranged Role Passive: Armor Penetration (ignores 25% of target DEF)
  const armorPenMult = attacker.species.role === 'ranged' ? 0.75 : 1.0;
  const effectiveDef = defender.species.baseStats.def * defMult * defender.defMultiplier * armorPenMult;

  // Elemental Advantage Check
  const { multiplier: elemMult, rating: elemRating } = getElementMultiplier(skill.element, defender.species.element);

  // Critical Hit Calculation (+15% for Assassin Role, +10% for Fury Rune)
  const bonusCritRate =
    (attacker.species.role === 'assassin' ? 0.15 : 0) +
    (attacker.beast.equippedRune === 'fury' ? 0.10 : 0);
  const isCrit = Math.random() < Math.min(0.85, attacker.species.baseStats.critRate + bonusCritRate);
  const critMult = isCrit ? attacker.species.baseStats.critDmg : 1.0;

  // Defense Mitigation: 100 / (100 + Def) + Tank Role Passive (-12% incoming damage)
  const tankReduction = defender.species.role === 'tank' ? 0.88 : 1.0;
  const defMitigation = (100 / (100 + Math.max(0, effectiveDef))) * tankReduction;
  const defMitigationPercent = Math.round((1 - defMitigation) * 100);

  // Base Damage = ATK * (Power / 50)
  const baseDmg = effectiveAtk * (skill.power / 50.0);
  const variance = 0.95 + Math.random() * 0.10;

  const rawDmg = Math.round(baseDmg * elemMult * critMult);
  const finalDamage = Math.max(15, Math.round(baseDmg * defMitigation * elemMult * critMult * variance));

  // Determine status applied (+20% Effect Hit Rate for Controller Role)
  let statusApplied: DamageCalculationResult['statusApplied'] | undefined = undefined;
  const effectiveStatusChance =
    (skill.effectChance || 0) + (attacker.species.role === 'controller' ? 0.20 : 0);
  if (skill.effectType && skill.effectChance && Math.random() < effectiveStatusChance) {
    statusApplied = {
      type: skill.effectType,
      duration: skill.effectDuration || 2,
    };
  }

  // Lifesteal: Skill Lifesteal (40%) + Fighter Role Passive (+12%) + Vampire Rune (+15%)
  const lifestealRatio =
    (skill.effectType === 'lifesteal' ? 0.40 : 0) +
    (attacker.species.role === 'fighter' ? 0.12 : 0) +
    (attacker.beast.equippedRune === 'vampire' ? 0.15 : 0);
  const lifestealHealed = lifestealRatio > 0 ? Math.round(finalDamage * lifestealRatio) : 0;

  // Generate Combat Log
  let log = `${attacker.beast.nickname} sử dụng [${skill.name}]! Gây ${finalDamage} sát thương.`;
  if (elemRating === 'super_effective') {
    log += ' 🔥 KHẮC HỆ (x1.4)!';
  } else if (elemRating === 'resisted') {
    log += ' 🛡️ BỊ KHÁNG (x0.75).';
  }
  if (isCrit) {
    log += ' 💥 BẠO KÍCH!';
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
    defMitigationPercent,
    lifestealHealed,
    statusApplied,
    log,
  };
}
