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

export interface DailyReplayGemReward {
  gems: number;
  earnedToday: number;
  remainingToday: number;
  eligible: boolean;
  limitReached: boolean;
}

export const FIRST_CLEAR_GEMS: Record<CampaignStageKind, number> = {
  normal: 5,
  elite: 15,
  boss: 30,
  final: 60,
};

export const DAILY_REPLAY_GEM_LIMIT = 60;
export const DAILY_REPLAY_GEMS: Partial<Record<CampaignStageKind, number>> = {
  normal: 1,
  elite: 3,
  boss: 5,
  final: 8,
};
export const REPLAY_GOLD_RATE = 0.25;
export const REPLAY_GOLD_CAP = 250;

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
export const MAX_STAMINA = 10;
export const STAMINA_REGEN_INTERVAL_MS = 180 * 1000;
export const STAMINA_COST = {
  normal: 1,
  elite: 2,
  boss: 3,
  final: 3,
} as const;
export const STAMINA_GEM_PACK = { gems: 80, stamina: 3 };
export const FORGE_RUNE_COST = { gold: 480, shards: 6 };

export function resolveReplayGoldReward(listedGold: number): number {
  if (!Number.isFinite(listedGold) || listedGold <= 0) return 0;
  return Math.min(REPLAY_GOLD_CAP, Math.round(listedGold * REPLAY_GOLD_RATE));
}

export function resolveDailyReplayGemReward(
  kind: CampaignStageKind,
  earnedToday: number,
): DailyReplayGemReward {
  const stageReward = DAILY_REPLAY_GEMS[kind] ?? 0;
  const earned = Math.min(DAILY_REPLAY_GEM_LIMIT, Math.max(0, Math.floor(earnedToday)));
  const remaining = DAILY_REPLAY_GEM_LIMIT - earned;
  const gems = Math.min(stageReward, remaining);

  return {
    gems,
    earnedToday: earned + gems,
    remainingToday: remaining - gems,
    eligible: stageReward > 0,
    limitReached: stageReward > 0 && remaining - gems === 0,
  };
}

export function resolveStaminaCost(
  mode: 'pve' | 'ai',
  kind?: CampaignStageKind,
  aiChallengeIdx = 0,
): number {
  if (mode === 'ai') {
    return aiChallengeIdx >= 3 ? STAMINA_COST.boss : STAMINA_COST.normal;
  }
  if (kind === 'final') return STAMINA_COST.final;
  if (kind === 'boss') return STAMINA_COST.boss;
  if (kind === 'elite') return STAMINA_COST.elite;
  return STAMINA_COST.normal;
}

export function resolveBattlePayout(input: BattlePayoutInput): BattlePayout {
  const kind = input.kind || 'normal';
  if (!input.firstClear) {
    return {
      gold: input.mode === 'pve' ? resolveReplayGoldReward(input.listedGold) : 0,
      gems: 0,
      shards: 0,
      food: 0,
      exp: 8,
    };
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
    gems: input.listedGems,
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
