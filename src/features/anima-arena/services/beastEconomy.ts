import type { CampaignStageKind } from '../data/campaignStages';
import type { BeastRarity } from '../types/beast.types';

export interface BattlePayoutInput {
  mode: 'pve' | 'ai';
  firstClear: boolean;
  kind?: CampaignStageKind;
  listedGold: number;
  listedGems: number;
}

export interface BattlePayout {
  gold: number;
  gems: number;
  shards: number;
  food: number;
  exp: number;
}

const FIRST_CLEAR_GEMS: Record<CampaignStageKind, number> = {
  normal: 0,
  elite: 8,
  boss: 20,
  final: 40,
};

const FIRST_CLEAR_SHARDS: Record<CampaignStageKind, number> = {
  normal: 0,
  elite: 2,
  boss: 4,
  final: 6,
};

export const EVOLVE_SHARD_COST: Record<BeastRarity, number> = {
  Common: 10,
  Rare: 18,
  Epic: 28,
  Legendary: 40,
  Mythic: 60,
};

export const PET_GOLD_REWARD = 0;
export const PET_COOLDOWN_MS = 15 * 60 * 1000;
export const AFK_GOLD_PER_HOUR = 90;
export const AFK_FOOD_PER_HOUR = 1;
export const AFK_MAX_HOURS = 8;
export const STAMINA_GEM_PACK = { gems: 80, stamina: 30 };

export function resolveBattlePayout(input: BattlePayoutInput): BattlePayout {
  const kind = input.kind || 'normal';
  if (!input.firstClear) {
    return { gold: 0, gems: 0, shards: 0, food: 0, exp: 8 };
  }
  if (input.mode === 'ai') {
    return {
      gold: Math.min(input.listedGold, 180),
      gems: 0,
      shards: 0,
      food: 1,
      exp: 36,
    };
  }
  return {
    gold: input.listedGold,
    gems: FIRST_CLEAR_GEMS[kind],
    shards: FIRST_CLEAR_SHARDS[kind],
    food: 2,
    exp: Math.round(input.listedGold * 0.35 + 30),
  };
}

export function evolveGoldCost(requiredLevel: number): number {
  return requiredLevel * 180;
}

export function evolveShardCost(rarity: BeastRarity): number {
  return EVOLVE_SHARD_COST[rarity];
}

export function starUpShardCost(currentStars: number): number {
  return currentStars * 28;
}
