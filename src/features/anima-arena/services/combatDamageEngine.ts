import type { BeastElement, BeastSkill, PlayerBeast, DamageCalculationResult, BeastSpeciesDef } from '../types/beast.types';
import { BEAST_CATALOG } from './beastCatalog';

// Element Advantage Multipliers (1.4x Super Effective, 0.75x Resisted)
export const ELEMENT_CHART: Record<BeastElement, { strongAgainst: BeastElement[]; weakAgainst: BeastElement[] }> = {
  fire: { strongAgainst: ['nature'], weakAgainst: ['water', 'earth'] },
  water: { strongAgainst: ['fire', 'earth'], weakAgainst: ['lightning', 'nature'] },
  nature: { strongAgainst: ['water', 'earth'], weakAgainst: ['fire'] },
  lightning: { strongAgainst: ['water'], weakAgainst: ['nature', 'earth'] },
  earth: { strongAgainst: ['fire', 'lightning'], weakAgainst: ['nature', 'water'] },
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
  barrierHp: number;
  atkMultiplier: number;
  defMultiplier: number;
  isStunned: boolean;
  burnTurnsLeft: number;
  freezeTurnsLeft: number;
}

export function createCombatantState(beast: PlayerBeast): CombatantState {
  const species = BEAST_CATALOG[beast.speciesId] || BEAST_CATALOG.ember_lizard;
  // Calculate scaled stats with Level and Stars
  // Level scaling: +4% per level above 1
  // Star scaling: +12% per star above 1
  // Bond scaling: up to +10% at 100 bond
  const levelMult = 1 + (beast.level - 1) * 0.04;
  const starMult = 1 + (beast.stars - 1) * 0.12;
  const bondMult = 1 + (beast.bond / 100) * 0.10;
  const shinyMult = beast.isShiny ? 1.15 : 1.0;

  const totalMultiplier = levelMult * starMult * bondMult * shinyMult;

  const scaledMaxHp = Math.round(species.baseStats.hp * totalMultiplier);

  return {
    beast,
    species,
    maxHp: scaledMaxHp,
    currentHp: scaledMaxHp,
    energy: 1, // Start with 1 energy
    barrierHp: 0,
    atkMultiplier: 1.0,
    defMultiplier: 1.0,
    isStunned: false,
    burnTurnsLeft: 0,
    freezeTurnsLeft: 0,
  };
}

export function calculateDamage(
  attacker: CombatantState,
  defender: CombatantState,
  skill: BeastSkill
): DamageCalculationResult {
  const totalMult = (1 + (attacker.beast.level - 1) * 0.04) *
    (1 + (attacker.beast.stars - 1) * 0.12) *
    (1 + (attacker.beast.bond / 100) * 0.10) *
    (attacker.beast.isShiny ? 1.15 : 1.0);

  const effectiveAtk = attacker.species.baseStats.atk * totalMult * attacker.atkMultiplier;

  const defMult = (1 + (defender.beast.level - 1) * 0.04) *
    (1 + (defender.beast.stars - 1) * 0.12);
  const effectiveDef = defender.species.baseStats.def * defMult * defender.defMultiplier;

  // Elemental Advantage Check
  const { multiplier: elemMult, rating: elemRating } = getElementMultiplier(skill.element, defender.species.element);

  // Critical Hit Calculation
  const isCrit = Math.random() < attacker.species.baseStats.critRate;
  const critMult = isCrit ? attacker.species.baseStats.critDmg : 1.0;

  // Defense Mitigation: 100 / (100 + Def)
  const defMitigation = 100 / (100 + Math.max(0, effectiveDef));
  const defMitigationPercent = Math.round((1 - defMitigation) * 100);

  // Base Damage = ATK * (Power / 50)
  const baseDmg = effectiveAtk * (skill.power / 50.0);

  // Random variance +/- 5%
  const variance = 0.95 + Math.random() * 0.10;

  const rawDmg = Math.round(baseDmg * elemMult * critMult);
  const finalDamage = Math.max(15, Math.round(baseDmg * defMitigation * elemMult * critMult * variance));

  // Determine status applied
  let statusApplied: DamageCalculationResult['statusApplied'] | undefined = undefined;
  if (skill.effectType && skill.effectChance && Math.random() < skill.effectChance) {
    statusApplied = {
      type: skill.effectType,
      duration: skill.effectDuration || 2,
    };
  }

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
    log += ` Kích hoạt hiệu ứng: ${vnNames[statusApplied.type] || statusApplied.type}!`;
  }

  return {
    rawDamage: rawDmg,
    finalDamage,
    isCrit,
    elementMultiplier: elemMult,
    elementRating: elemRating,
    defMitigationPercent,
    statusApplied,
    log,
  };
}
