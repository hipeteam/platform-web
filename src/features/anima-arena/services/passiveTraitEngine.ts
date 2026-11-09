import type { BeastElement } from '../types/beast.types';
import type { CombatBeastUnit } from '../components/Arena3v3Stage';
import { BEAST_CATALOG } from './beastCatalog';

export interface BattlePassiveLog {
  sourceUnitName: string;
  passiveName: string;
  effectDescription: string;
  category: 'buff' | 'barrier' | 'heal' | 'status' | 'revive' | 'damage';
}

/**
 * Retrieve the passive trait definition for a given species
 */
export function getBeastPassive(speciesId: string) {
  const species = BEAST_CATALOG[speciesId];
  return species?.passiveTrait;
}

const START_BARRIER_FRACTION: Record<string, number> = {
  rune_fortress: 0.3,
  peat_wall: 0.18,
  ice_shell: 0.15,
  frost_wall: 0.16,
  umbra_wall: 0.18,
  marsh_crown: 0.2,
  wyrm_curtain: 0.2,
  slag_shell: 0.14,
  eclipse_antler: 0.16,
  spin_shell: 0.16,
  glass_claw: 0.15,
};

const START_SPD_MULT: Record<string, number> = {
  swift_hop: 1.15,
  chlorophyll: 1.2,
  ash_hop: 1.15,
  nimbus_pounce: 1.15,
  lumen_hop: 1.15,
  powder_pounce: 1.12,
};

const TURN_HEAL_FRACTION: Record<string, number> = {
  rain_dish: 0.06,
  moss_wash: 0.05,
  rime_bell: 0.05,
  shade_bell: 0.05,
  ore_preen: 0.05,
  flare_preen: 0.05,
  empress_veil: 0.06,
};

const REFLECT_FRACTION: Record<string, number> = {
  black_tortoise_aegis: 0.25,
  stone_hide: 0.25,
  death_roll: 0.2,
  magma_hide: 0.2,
  polar_guard: 0.2,
  ram_front: 0.2,
  dawn_guard: 0.2,
  tyrant_hide: 0.22,
  rift_hide: 0.18,
};

const INCOMING_MITIGATION: Record<string, number> = {
  gel_body: 0.75,
  torrent_1: 0.88,
  ice_shell: 0.88,
  slag_shell: 0.88,
  umbra_wall: 0.88,
  frost_wall: 0.88,
};

const SCRIPTED_PASSIVES = new Set([
  'lightning_rod', 'blaze_1', 'fox_cunning', 'pack_hunter', 'apex_predator',
  'multiscale', 'black_tortoise_aegis', 'triple_tail', 'solar_power', 'glacial_strike', 'blaze_2',
  'thick_fat', 'static_shock', 'frozen_gel', 'rebirth_flame', 'immortal_moon', 'shadow_frenzy',
  'lunar_aura', 'pressure_god',
]);

/** Numbers the battle actually applies. Null when the trait is only a scripted special case or flavor. */
export function passiveCombatLine(passiveId: string): string | null {
  const bits: string[] = [];
  const barrier = START_BARRIER_FRACTION[passiveId];
  if (barrier) bits.push(`Đầu trận có khiên bằng ${Math.round(barrier * 100)}% HP.`);
  const speed = START_SPD_MULT[passiveId];
  if (speed) bits.push(`Đầu trận tốc độ ×${speed}.`);
  const heal = TURN_HEAL_FRACTION[passiveId];
  if (heal) bits.push(`Mỗi lượt hồi ${Math.round(heal * 100)}% HP.`);
  const reflect = REFLECT_FRACTION[passiveId];
  if (reflect) bits.push(`Phản ${Math.round(reflect * 100)}% sát thương nhận.`);
  const mitigation = INCOMING_MITIGATION[passiveId];
  if (mitigation) bits.push(`Sát thương nhận còn ${Math.round(mitigation * 100)}%.`);
  return bits.length ? bits.join(' ') : null;
}

export function passiveHasCombatRule(passiveId: string): boolean {
  return passiveCombatLine(passiveId) !== null || SCRIPTED_PASSIVES.has(passiveId);
}

export function isCrowdControlImmune(_speciesId: string): boolean {
  return false;
}

/**
 * 1. BATTLE START HOOK
 * Called once at match start to initialize passive barriers, speed boosts, and team auras.
 */
export function applyBattleStartPassives(
  playerUnits: CombatBeastUnit[],
  oppUnits: CombatBeastUnit[]
): {
  updatedPlayers: CombatBeastUnit[];
  updatedOpps: CombatBeastUnit[];
  logs: string[];
} {
  const logs: string[] = [];

  const processTeam = (units: CombatBeastUnit[], _isPlayerTeam: boolean): CombatBeastUnit[] => {
    return units.map((u) => {
      const passive = getBeastPassive(u.speciesId);
      if (!passive) return u;

      const unit = { ...u };
      if (!unit.passiveId) unit.passiveId = passive.id;
      if (!unit.passiveUsedOnce) unit.passiveUsedOnce = {};

      const startBarrier = START_BARRIER_FRACTION[passive.id];
      if (startBarrier) {
        const shieldVal = Math.round(unit.maxHp * startBarrier);
        unit.barrierHp += shieldVal;
        if (!unit.statusIcons.includes('🛡️')) {
          unit.statusIcons = [...unit.statusIcons, '🛡️'];
        }
        logs.push(`🛡️ [Nội Tại - ${passive.name}] ${unit.name} khởi tạo khiên (${shieldVal} HP)!`);
      }

      const spdMult = START_SPD_MULT[passive.id];
      if (spdMult) {
        unit.spd = Math.round(unit.spd * spdMult);
        logs.push(`⚡ [Nội Tại - ${passive.name}] ${unit.name} tăng tốc đầu trận!`);
      }

      return unit;
    });
  };

  const updatedPlayers = processTeam(playerUnits, true);
  const updatedOpps = processTeam(oppUnits, false);

  // Check Team Auras
  const playerHasLunarAura = updatedPlayers.some((u) => !u.isFainted && getBeastPassive(u.speciesId)?.id === 'lunar_aura');
  if (playerHasLunarAura) {
    logs.push(`🌙 [Hào Quang Nguyệt Linh] Toàn đội phe ta nhận chúc phúc Nguyệt Tộc, giảm 15% sát thương nhận vào!`);
  }
  const oppHasPressureGod = updatedOpps.some((u) => !u.isFainted && getBeastPassive(u.speciesId)?.id === 'pressure_god');
  if (oppHasPressureGod) {
    logs.push(`👁️ [Uy Áp Thần Thánh] Hư Không Siêu Thần tỏa uy áp, giảm 25% sát thương của toàn bộ phe ta!`);
  }

  return { updatedPlayers, updatedOpps, logs };
}

/**
 * 2. TURN START HOOK
 * Called each time a unit starts its turn. Handles passive self-healing and turn-based stat gains.
 */
export function applyTurnStartPassives(unit: CombatBeastUnit): {
  unit: CombatBeastUnit;
  healAmount: number;
  spdGain: number;
  log?: string;
} {
  const passive = getBeastPassive(unit.speciesId);
  if (!passive || unit.isFainted) {
    return { unit, healAmount: 0, spdGain: 0 };
  }

  const nextUnit = { ...unit };
  let healAmount = 0;
  let spdGain = 0;
  let log: string | undefined = undefined;

  const turnHeal = TURN_HEAL_FRACTION[passive.id];
  if (turnHeal && nextUnit.currentHp < nextUnit.maxHp) {
    const raw = Math.round(nextUnit.maxHp * turnHeal);
    const isGrievous = nextUnit.currentHp < nextUnit.maxHp * 0.40 || nextUnit.burnTurnsLeft > 0 || nextUnit.markTurnsLeft > 0;
    const effective = isGrievous ? Math.max(1, Math.round(raw * 0.60)) : raw;
    healAmount = Math.min(nextUnit.maxHp - nextUnit.currentHp, effective);
    nextUnit.currentHp += healAmount;
    log = `💧 [Nội Tại - ${passive.name}] ${nextUnit.name} hồi phục +${healAmount} HP${isGrievous ? ' (Vết thương sâu -40%)' : ''}!`;
  }

  // lightning_rod: Mỗi lượt tự tăng 6% Tốc độ SPD (cộng dồn tối đa 5 lần)
  if (passive.id === 'lightning_rod') {
    const currentStacks = nextUnit.passiveStacks || 0;
    if (currentStacks < 5) {
      nextUnit.passiveStacks = currentStacks + 1;
      const boost = Math.round(nextUnit.spd * 0.06);
      nextUnit.spd += boost;
      spdGain = boost;
      log = `⚡ [Nội Tại - ${passive.name}] ${nextUnit.name} tích tụ lôi khí tầng ${nextUnit.passiveStacks}/5 (+${boost} SPD)!`;
    }
  }

  return { unit: nextUnit, healAmount, spdGain, log };
}

/**
 * 3. OFFENSIVE PASSIVE MODIFIERS (Calculated during damage computation)
 */
export interface OffensivePassiveContext {
  attackerHpPercent: number; // 0 - 1.0
  defenderHpPercent: number; // 0 - 1.0
  skillElement: BeastElement;
  hasAncientAlly?: boolean;
}

export function computePassiveAttackMultiplier(
  speciesId: string,
  context: OffensivePassiveContext
): { multiplier: number; reason?: string } {
  const passive = getBeastPassive(speciesId);
  if (!passive) return { multiplier: 1.0 };

  // blaze_1: Khi HP dưới 40%, tăng 20% sát thương đòn đánh Hỏa
  if (passive.id === 'blaze_1' && context.attackerHpPercent < 0.4 && context.skillElement === 'fire') {
    return { multiplier: 1.2, reason: `Mồi Lửa (+20% Dmg)` };
  }

  return { multiplier: 1.0 };
}

export function computePassiveCritRate(
  speciesId: string,
  context: OffensivePassiveContext
): { bonusCritRate: number; reason?: string } {
  const passive = getBeastPassive(speciesId);
  if (!passive) return { bonusCritRate: 0 };

  let bonusCritRate = 0;
  const reasons: string[] = [];

  // fox_cunning: Tăng 20% Bạo kích khi đánh vào mục tiêu dưới 50% HP
  if (passive.id === 'fox_cunning' && context.defenderHpPercent < 0.5) {
    bonusCritRate += 0.2;
    reasons.push('Xảo Quyệt (+20% Crit)');
  }

  // pack_hunter: Tăng 15% Bạo kích khi có đồng đội nhóm Ancient
  if (passive.id === 'pack_hunter' && context.hasAncientAlly) {
    bonusCritRate += 0.15;
    reasons.push('Săn Theo Bầy (+15% Crit)');
  }

  return { bonusCritRate, reason: reasons.join(', ') || undefined };
}

export function computePassiveCritDmgMultiplier(_speciesId: string): number {
  return 1;
}

export function computePassiveDefPenetration(speciesId: string): number {
  const passive = getBeastPassive(speciesId);
  if (!passive) return 1.0;

  // apex_predator: Đòn đánh bỏ qua 30% giáp của mọi đối thủ
  if (passive.id === 'apex_predator') {
    return 0.7; // Ignores 30% DEF
  }
  return 1.0;
}

/**
 * 4. DEFENSIVE PASSIVE MODIFIERS (Calculated during damage computation on defender)
 */
export interface DefensivePassiveContext {
  defenderHp: number;
  defenderMaxHp: number;
  isFirstHit: boolean;
  isCrit: boolean;
  hasLunarAuraAlly?: boolean;
  hasPressureGodEnemy?: boolean;
}

export function computePassiveDefenseMitigation(
  speciesId: string,
  context: DefensivePassiveContext
): { mitigationMultiplier: number; cancelCrit: boolean; reason?: string } {
  const passive = getBeastPassive(speciesId);
  let mult = 1.0;
  let cancelCrit = false;
  const reasons: string[] = [];

  // Team Aura: Lunar Aura (-15% team incoming damage)
  if (context.hasLunarAuraAlly) {
    mult *= 0.85;
    reasons.push('Hào Quang Nguyệt Linh (-15%)');
  }

  // Enemy Aura: Pressure God (-25% damage)
  if (context.hasPressureGodEnemy) {
    mult *= 0.75;
    reasons.push('Uy Áp Thần Thánh (-25%)');
  }

  if (passive) {
    const incoming = INCOMING_MITIGATION[passive.id];
    if (incoming) {
      mult *= incoming;
      reasons.push(`${passive.name} (−${Math.round((1 - incoming) * 100)}%)`);
    }

    // multiscale: Khi đầy máu (HP === maxHp), nhận giảm 50% sát thương từ đòn đánh đầu tiên
    if (passive.id === 'multiscale' && context.defenderHp >= context.defenderMaxHp && context.isFirstHit) {
      mult *= 0.5;
      reasons.push('Vảy Rồng Bất Khả Xâm Phạm (-50%)');
    }

    // black_tortoise_aegis: Miễn sát thương chí mạng (crit dmg becomes standard damage)
    if (passive.id === 'black_tortoise_aegis' && context.isCrit) {
      cancelCrit = true;
      reasons.push('Huyền Vũ Miễn Chí Mạng');
    }
  }

  return { mitigationMultiplier: mult, cancelCrit, reason: reasons.join(', ') || undefined };
}

/**
 * 5. POST-ATTACK HOOK
 * Called after damage is resolved. Handles on-hit triggers, thorns/reflect, and status procs.
 */
export interface PostAttackPassiveResult {
  attackerEnergyGain: number;
  attackerAtkBuff: boolean;
  defenderHeal: number;
  inflictBurnOnDefender: boolean;
  inflictFreezeOnDefender: boolean;
  inflictStunOnAttacker: boolean;
  slowAttackerSpeedPercent: number;
  reflectDamageToAttacker: number;
  logs: string[];
}

export function handlePostAttackPassives(params: {
  attackerSpeciesId: string;
  attackerName: string;
  defenderSpeciesId: string;
  defenderName: string;
  damageDealt: number;
  isCrit: boolean;
  isMelee: boolean;
  defenderMaxHp: number;
  defenderCurrentHp?: number;
}): PostAttackPassiveResult {
  const result: PostAttackPassiveResult = {
    attackerEnergyGain: 0,
    attackerAtkBuff: false,
    defenderHeal: 0,
    inflictBurnOnDefender: false,
    inflictFreezeOnDefender: false,
    inflictStunOnAttacker: false,
    slowAttackerSpeedPercent: 0,
    reflectDamageToAttacker: 0,
    logs: [],
  };

  const attPassive = getBeastPassive(params.attackerSpeciesId);
  const defPassive = getBeastPassive(params.defenderSpeciesId);

  // --- ATTACKER ON-HIT TRIGGERS ---
  if (attPassive) {
    // triple_tail: Mỗi đòn bạo kích lập tức hồi 1 Năng lượng
    if (attPassive.id === 'triple_tail' && params.isCrit) {
      result.attackerEnergyGain = 1;
      result.logs.push(`🔥 [Nội Tại - ${attPassive.name}] ${params.attackerName} bạo kích, hồi phục +1 Năng lượng!`);
    }

    // solar_power: Mỗi đòn bạo kích tự động gây hiệu ứng Thiêu Đốt
    if (attPassive.id === 'solar_power' && params.isCrit) {
      result.inflictBurnOnDefender = true;
      result.logs.push(`☀️ [Nội Tại - ${attPassive.name}] Đòn chí mạng của ${params.attackerName} kích hoạt Thiêu Đốt rực cháy!`);
    }

    // glacial_strike: Đòn bạo kích có 40% làm Đóng Băng đối thủ 1 lượt
    if (attPassive.id === 'glacial_strike' && params.isCrit && Math.random() < 0.4) {
      result.inflictFreezeOnDefender = true;
      result.logs.push(`❄️ [Nội Tại - ${attPassive.name}] Đòn bạo kích đóng băng cứng ngắc đối thủ!`);
    }

    // blaze_2: 25% cơ hội tự tăng 20% ATK
    if (attPassive.id === 'blaze_2' && Math.random() < 0.25) {
      result.attackerAtkBuff = true;
      result.logs.push(`🌋 [Nội Tại - ${attPassive.name}] Nham thạch sôi sục, ${params.attackerName} nhận bùa Tăng Công!`);
    }
  }

  // --- DEFENDER REACTION TRIGGERS ---
  if (defPassive && params.damageDealt > 0) {
    // thick_fat: Khi bị tấn công chí mạng, hồi 10% HP (chỉ kích hoạt khi HP >= 30% để không cản trở kết liễu)
    if (defPassive.id === 'thick_fat' && params.isCrit && (typeof params.defenderCurrentHp === 'number' ? params.defenderCurrentHp >= params.defenderMaxHp * 0.3 : true)) {
      const heal = Math.round(params.defenderMaxHp * 0.10);
      result.defenderHeal = heal;
      result.logs.push(`🌿 [Nội Tại - ${defPassive.name}] ${params.defenderName} chịu đòn bạo kích, lập tức hồi phục +${heal} HP!`);
    }

    // static_shock: Khi bị trúng đòn cận chiến, có 25% làm tê liệt (choáng) kẻ tấn công
    if (defPassive.id === 'static_shock' && params.isMelee && Math.random() < 0.25) {
      result.inflictStunOnAttacker = true;
      result.logs.push(`⚡ [Nội Tại - ${defPassive.name}] Tĩnh điện phóng ra làm tê liệt ${params.attackerName}!`);
    }

    // frozen_gel: Kẻ địch đánh trúng Slime bị giảm 20% Tốc độ SPD
    if (defPassive.id === 'frozen_gel') {
      result.slowAttackerSpeedPercent = 0.2;
      result.logs.push(`❄️ [Nội Tại - ${defPassive.name}] Băng giáp làm chậm ${params.attackerName} (-20% SPD)!`);
    }

    const reflectFrac = REFLECT_FRACTION[defPassive.id];
    if (reflectFrac) {
      const reflected = Math.max(1, Math.round(params.damageDealt * reflectFrac));
      result.reflectDamageToAttacker = reflected;
      result.logs.push(`🛡️ [Nội Tại - ${defPassive.name}] Phản lại ${reflected} sát thương cho ${params.attackerName}!`);
    }
  }

  return result;
}

/**
 * 6. FATAL DAMAGE / REVIVE HOOK
 * Called when a unit takes lethal damage (currentHp <= 0).
 * Checks if the unit can revive once per battle.
 */
export function checkFatalRevivePassive(unit: CombatBeastUnit): {
  survived: boolean;
  revivedHp: number;
  log?: string;
  updatedUnit: CombatBeastUnit;
} {
  const passive = getBeastPassive(unit.speciesId);
  const usedMap = unit.passiveUsedOnce || {};

  if (!passive) {
    return { survived: false, revivedHp: 0, updatedUnit: unit };
  }

  // rebirth_flame (Chu Tước Bất Tử Điểu): Hồi sinh 50% HP (1 lần/trận)
  if (passive.id === 'rebirth_flame' && !usedMap.rebirth_flame) {
    const revivedHp = Math.round(unit.maxHp * 0.5);
    const nextUnit: CombatBeastUnit = {
      ...unit,
      currentHp: revivedHp,
      isFainted: false,
      passiveUsedOnce: { ...usedMap, rebirth_flame: true },
    };
    return {
      survived: true,
      revivedHp,
      log: `🔥 [Nội Tại - ${passive.name}] ${unit.name} bùng cháy ngọn lửa Niết Bàn, TRÙNG SINH với ${revivedHp} HP!`,
      updatedUnit: nextUnit,
    };
  }

  // immortal_moon (Nguyệt Cung Tiên Thố): Hồi sinh 35% HP (1 lần/trận)
  if (passive.id === 'immortal_moon' && !usedMap.immortal_moon) {
    const revivedHp = Math.round(unit.maxHp * 0.35);
    const nextUnit: CombatBeastUnit = {
      ...unit,
      currentHp: revivedHp,
      isFainted: false,
      passiveUsedOnce: { ...usedMap, immortal_moon: true },
    };
    return {
      survived: true,
      revivedHp,
      log: `🌙 [Nội Tại - ${passive.name}] ${unit.name} thọ nhận ánh trăng bất diệt, HỒI SINH với ${revivedHp} HP!`,
      updatedUnit: nextUnit,
    };
  }

  return { survived: false, revivedHp: 0, updatedUnit: unit };
}

/**
 * 7. ON-KILL TRIGGER HOOK
 * Called when a unit executes or kills an enemy target.
 */
export function handleKillPassive(killer: CombatBeastUnit): {
  updatedKiller: CombatBeastUnit;
  log?: string;
} {
  const passive = getBeastPassive(killer.speciesId);
  if (!passive) {
    return { updatedKiller: killer };
  }

  // shadow_frenzy: Mỗi lần tiêu diệt kẻ địch, hồi đầy Năng lượng và nhận bùa Tăng Công lượt kế
  if (passive.id === 'shadow_frenzy') {
    const updatedKiller: CombatBeastUnit = {
      ...killer,
      energy: 3,
      atkUpTurnsLeft: 2,
    };
    if (!updatedKiller.statusIcons.includes('⚔️')) {
      updatedKiller.statusIcons = [...updatedKiller.statusIcons, '⚔️'];
    }
    return {
      updatedKiller,
      log: `🌑 [Nội Tại - ${passive.name}] ${killer.name} đoạt mạng kẻ địch, hồi đầy 3 Năng Lượng và Cuồng Nộ Tăng Công!`,
    };
  }

  return { updatedKiller: killer };
}
