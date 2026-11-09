import type { PlayerBeast, GachaPullResult, BeastRarity, BeastVariant, SpiritRuneType } from '../types/beast.types';
import {
  BEAST_CATALOG,
  DUPLICATE_SHARD_BY_RARITY,
  GACHA_BANNER,
  getGachaRarityForRoll,
  pickGachaSpecies,
  rollGachaVariant,
  SHARD_SHOP_CATALOG,
  SHARD_SHOP_COST_BY_RARITY,
} from './beastCatalog';
import { getLiveOpsFeature } from './liveOpsCalendar';
import { CAMPAIGN_STAGE_LAST_IDX } from '../data/campaignStages';
import {
  DAILY_REPLAY_GEM_LIMIT,
  resolveDailyReplayGemReward,
  AFK_FOOD_PER_HOUR,
  AFK_GOLD_PER_HOUR,
  AFK_MAX_HOURS,
  PET_COOLDOWN_MS,
  PET_GOLD_REWARD,
  MAX_STAMINA,
  STAMINA_GEM_PACK,
  STAMINA_REGEN_INTERVAL_MS,
  evolveGoldCost,
  evolveShardCost,
  starUpShardCost,
  FORGE_RUNE_COST,
  type BattlePayout,
} from './beastEconomy';
import type { CampaignStageKind } from '../data/campaignStages';
import { hasSuitableBeastModel } from './beastModelCatalog';
import { getGachaEligibleSpecies } from './gachaModelPool';
import {
  ARENA_SKIN_CATALOG,
  COSMETIC_GACHA_BANNER,
  PEDESTAL_CATALOG,
  rollCosmeticGachaItem,
  type ArenaSkinId,
  type CosmeticItemDef,
  type CosmeticPullResult,
  type HabitatBiomeId,
  type PedestalSkinId,
} from './arenaCosmeticsCatalog';
export type { ArenaSkinId, CosmeticItemDef, CosmeticPullResult, HabitatBiomeId, PedestalSkinId } from './arenaCosmeticsCatalog';

export const DEFAULT_RUNE_STOCK: Record<SpiritRuneType, number> = {
  fury: 1,
  swift: 0,
  vitality: 1,
  vampire: 0,
};

export const SPIRIT_RUNE_CONFIG: Record<
  SpiritRuneType,
  { id: SpiritRuneType; label: string; icon: string; bonusDesc: string; color: string }
> = {
  fury: {
    id: 'fury',
    label: 'Cuồng',
    icon: '🔥',
    bonusDesc: '+25% ATK · +10% crit',
    color: '#f97316',
  },
  swift: {
    id: 'swift',
    label: 'Tốc',
    icon: '⚡',
    bonusDesc: '+22 SPD',
    color: '#eab308',
  },
  vitality: {
    id: 'vitality',
    label: 'Bền',
    icon: '🛡️',
    bonusDesc: '+25% HP · +15% DEF',
    color: '#22c55e',
  },
  vampire: {
    id: 'vampire',
    label: 'Hút',
    icon: '🩸',
    bonusDesc: '+15% hút máu · +10% ATK',
    color: '#ec4899',
  },
};

const STORAGE_KEY_BEASTS = 'anima_beasts_inventory_v1';
const STORAGE_KEY_RESOURCES = 'anima_beasts_resources_v1';
const STORAGE_KEY_PITY = 'anima_beasts_pity_count_v1';
const STORAGE_KEY_TEAM = 'anima_beasts_active_team_v1';
const STORAGE_KEY_AFK_TIME = 'anima_beasts_last_afk_time_v1';
const STORAGE_KEY_BIOMES = 'anima_beasts_unlocked_biomes_v1';
const STORAGE_KEY_BIOME_LV = 'anima_beasts_biome_levels_v1';
const STORAGE_KEY_STAGE_PROGRESS = 'anima_beasts_stage_progress_v1';
const STORAGE_KEY_CLEARED_STAGES = 'anima_beasts_cleared_stages_v1';
const STORAGE_KEY_FIRST_CLEAR_REWARDS = 'anima_beasts_first_clear_rewards_v1';
const STORAGE_KEY_DAILY_REPLAY_GEMS = 'anima_beasts_daily_replay_gems_v1';
export const STORAGE_KEY_DAILY_CHECKIN = 'anima_beasts_daily_checkin_v1';
const STORAGE_KEY_ONBOARDING = 'anima_beasts_onboarding_v1';
const STORAGE_KEY_STARTER_WELCOME = 'anima_beasts_starter_welcome_v1';
export const STORAGE_KEY_STARTER_CLAIMED = 'anima_beasts_starter_claimed_v1';
const STORAGE_KEY_PEDESTALS = 'anima_beasts_unlocked_pedestals_v1';
const STORAGE_KEY_EQUIPPED_PEDESTAL = 'anima_beasts_equipped_pedestal_v1';
const STORAGE_KEY_ARENAS = 'anima_beasts_unlocked_arenas_v1';
const STORAGE_KEY_EQUIPPED_ARENA = 'anima_beasts_equipped_arena_v1';
export const CLEAN_SLATE_EPOCH = 'production_clean_slate_2026_11_08_v2_4v4';
const STORAGE_KEY_CLEAN_SLATE = 'devnexus_clean_slate_epoch';

export function enforceCleanSlateWipe(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const current = localStorage.getItem(STORAGE_KEY_CLEAN_SLATE);
    if (current !== CLEAN_SLATE_EPOCH) {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('anima_') || key.startsWith('devnexus_') || key.startsWith('slither_'))) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.clear();
      }
      localStorage.setItem(STORAGE_KEY_CLEAN_SLATE, CLEAN_SLATE_EPOCH);
    }
  } catch {
    // ignore
  }
}
enforceCleanSlateWipe();
const STORAGE_KEY_WAY_QUESTS = 'anima_beasts_way_quests_v1';
const STORAGE_KEY_PET_COOLDOWN = 'anima_beasts_pet_cooldown_v1';
let memoryClearedStages: number[] | null = null;
let memoryOnboardingDone: boolean | null = null;
let memoryWayQuests: Array<'team' | 'clear' | 'summon'> | null = null;
let memoryFirstClearKeys: string[] | null = null;
let memoryPetCooldown: Record<string, number> = {};
const STORAGE_KEY_LEVEL_CAP_MIGRATED = 'anima_beasts_level_cap_v1_migrated';
const STORAGE_KEY_RESET_LV1_MIGRATED = 'anima_beasts_reset_lv1_v1_migrated';
export const STORAGE_KEY_FULL_DEPLOY_RESET_V2 = 'anima_beasts_full_deploy_reset_v2_migrated';
export const STORAGE_KEY_FULL_DEPLOY_RESET_V3 = 'anima_beasts_full_deploy_reset_v3_migrated';
export const STORAGE_KEY_FULL_DEPLOY_RESET_V4 = 'anima_beasts_full_deploy_reset_v4_migrated';
export const STORAGE_KEY_FULL_DEPLOY_RESET_V5 = 'anima_beasts_full_deploy_reset_v5_migrated';
export const STORAGE_KEY_FULL_DEPLOY_RESET_V6 = 'anima_beasts_full_deploy_reset_v6_migrated';

const RELATED_PROGRESS_KEY_PREFIXES = [
  'anima_pvp_elo_profile_v1',
  'anima_arena_local_creatures_',
  'slither_career_stats_v1',
  'anima_beasts_pick_win_v1',
];

const ACTIVE_SLOT_KEY = 'anima_save_active_slot';
const SCOPED_SAVE_KEYS = [
  STORAGE_KEY_BEASTS,
  STORAGE_KEY_RESOURCES,
  STORAGE_KEY_PITY,
  STORAGE_KEY_TEAM,
  STORAGE_KEY_AFK_TIME,
  STORAGE_KEY_BIOMES,
  STORAGE_KEY_BIOME_LV,
  STORAGE_KEY_STAGE_PROGRESS,
  STORAGE_KEY_CLEARED_STAGES,
  STORAGE_KEY_FIRST_CLEAR_REWARDS,
  STORAGE_KEY_DAILY_REPLAY_GEMS,
  STORAGE_KEY_DAILY_CHECKIN,
  STORAGE_KEY_ONBOARDING,
  STORAGE_KEY_WAY_QUESTS,
  STORAGE_KEY_STARTER_WELCOME,
  STORAGE_KEY_STARTER_CLAIMED,
  STORAGE_KEY_PEDESTALS,
  STORAGE_KEY_EQUIPPED_PEDESTAL,
  STORAGE_KEY_ARENAS,
  STORAGE_KEY_EQUIPPED_ARENA,
  STORAGE_KEY_PET_COOLDOWN,
  STORAGE_KEY_FULL_DEPLOY_RESET_V6,
];

/** Cloud saves from before this stamp are the previous season and must not return after the newbie wipe. */
export const CURRENT_SAVE_SEASON = 'newbie-2026-11-07-r2';

export function isCurrentSaveSeason(snapshot: { season?: string } | null | undefined): boolean {
  return snapshot?.season === CURRENT_SAVE_SEASON;
}

export interface AnimaSaveSnapshot {
  season: string;
  beasts: PlayerBeast[];
  resources: UserResources;
  pity: number;
  teamIds: string[];
  biomes: string[];
  biomeLevels: Record<string, number>;
  stageProgress: number;
  clearedStages: number[];
  firstClear: string[];
  dailyReplayGems?: DailyReplayGemProgress;
  dailyCheckIn?: DailyCheckInState;
  onboardingDone: boolean;
  petCooldown: Record<string, number>;
  lastAfkTime: number | null;
}

export interface DailyCheckInReward {
  day: number;
  gems: number;
  gold: number;
  foodBait: number;
  shards: number;
  stamina: number;
  label: string;
}

export interface DailyCheckInState {
  lastDate: string;
  claimedDays: number;
  streak: number;
  totalClaimed: number;
}

export interface DailyCheckInStatus {
  canClaim: boolean;
  todayClaimed: boolean;
  currentDay: number;
  claimedDays: number;
  streak: number;
  totalClaimed: number;
  schedule: DailyCheckInReward[];
}

export const DAILY_CHECKIN_SCHEDULE: DailyCheckInReward[] = [
  { day: 1, gems: 30, gold: 500, foodBait: 0, shards: 0, stamina: 0, label: 'Khởi đầu may mắn' },
  { day: 2, gems: 40, gold: 0, foodBait: 3, shards: 0, stamina: 0, label: 'Thực phẩm dinh dưỡng' },
  { day: 3, gems: 50, gold: 0, foodBait: 0, shards: 10, stamina: 0, label: 'Mảnh thần thú' },
  { day: 4, gems: 60, gold: 1000, foodBait: 0, shards: 0, stamina: 0, label: 'Kho báu phiêu lưu' },
  { day: 5, gems: 80, gold: 0, foodBait: 0, shards: 0, stamina: 5, label: 'Tiếp sức chiến đấu' },
  { day: 6, gems: 100, gold: 0, foodBait: 0, shards: 15, stamina: 0, label: 'Bí bảo linh thú' },
  { day: 7, gems: 150, gold: 2000, foodBait: 5, shards: 25, stamina: 5, label: 'Đại thưởng tuần' },
];

export interface DailyReplayGemProgress {
  date: string;
  earned: number;
}

let activeSlot = 'guest';
let legacyGuestCopied = false;
let suppressCloudPush = 0;
let cloudPushListener: (() => void) | null = null;

function slotKey(base: string, slot = activeSlot): string {
  return `${base}::${slot}`;
}

function readBrowserSlot(): string {
  try {
    if (typeof localStorage === 'undefined') return 'guest';
    return localStorage.getItem(ACTIVE_SLOT_KEY) || 'guest';
  } catch {
    return 'guest';
  }
}

activeSlot = readBrowserSlot();

function copyLegacyGuestKeys(): void {
  if (legacyGuestCopied || activeSlot !== 'guest' || typeof localStorage === 'undefined') return;
  legacyGuestCopied = true;
  if (localStorage.getItem(slotKey(STORAGE_KEY_BEASTS, 'guest'))) return;
  if (!localStorage.getItem(STORAGE_KEY_BEASTS)) return;
  for (const base of SCOPED_SAVE_KEYS) {
    const raw = localStorage.getItem(base);
    const scoped = slotKey(base, 'guest');
    if (raw != null && localStorage.getItem(scoped) == null) {
      localStorage.setItem(scoped, raw);
    }
  }
}

function storageGet(base: string): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    copyLegacyGuestKeys();
    return localStorage.getItem(slotKey(base));
  } catch {
    return null;
  }
}

function storageSet(base: string, value: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(slotKey(base), value);
  } catch {
    // ignore
  }
  if (suppressCloudPush === 0) cloudPushListener?.();
}

function storageRemove(base: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(slotKey(base));
  } catch {
    // ignore
  }
}

function clearSlotMemory(): void {
  memoryBeasts = null;
  memoryResources = null;
  memoryTeamIds = null;
  memoryLastAfkTime = null;
  memoryClearedStages = null;
  memoryOnboardingDone = null;
  memoryWayQuests = null;
  memoryFirstClearKeys = null;
  memoryDailyReplayGemProgress = null;
  memoryDailyCheckIn = null;
  memoryPetCooldown = {};
}

export function setInventoryCloudListener(listener: (() => void) | null): void {
  cloudPushListener = listener;
}

export function animaSnapshotsEqual(left: AnimaSaveSnapshot, right: AnimaSaveSnapshot): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function readStorageFlag(key: string): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
}

function writeStorageFlag(key: string): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, 'true');
  } catch {
    // ignore
  }
}

const KEEP_AFTER_SEASON_WIPE = new Set([
  STORAGE_KEY_FULL_DEPLOY_RESET_V2,
  STORAGE_KEY_FULL_DEPLOY_RESET_V3,
  STORAGE_KEY_FULL_DEPLOY_RESET_V4,
  STORAGE_KEY_FULL_DEPLOY_RESET_V5,
  STORAGE_KEY_FULL_DEPLOY_RESET_V6,
  STORAGE_KEY_RESET_LV1_MIGRATED,
  STORAGE_KEY_LEVEL_CAP_MIGRATED,
]);

function wipeStoredProgressKeys(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    for (const base of SCOPED_SAVE_KEYS) {
      if (!KEEP_AFTER_SEASON_WIPE.has(base)) storageRemove(base);
    }
    if (activeSlot === 'guest') {
      for (const base of SCOPED_SAVE_KEYS) {
        if (KEEP_AFTER_SEASON_WIPE.has(base)) continue;
        localStorage.removeItem(base);
      }
    }
    clearSlotMemory();
  } catch {
    // ignore
  }
}

function wipeRelatedSeasonKeys(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const toRemove: string[] = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key) continue;
      if (RELATED_PROGRESS_KEY_PREFIXES.some((prefix) => key === prefix || key.startsWith(`${prefix}_`) || key.startsWith(prefix))) {
        toRemove.push(key);
      }
    }
    toRemove.forEach((key) => localStorage.removeItem(key));
  } catch {
    // ignore
  }
}

export const MAX_BEAST_LEVEL = 65; // Season 1 Level Cap (Scalable for future updates)

export interface FullDeployResetResult {
  migrated: boolean;
  previousBeastsCount: number;
  starterBeasts: PlayerBeast[];
  resources: UserResources;
}

export interface LevelSquishResult {
  migrated: boolean;
  totalReducedLevels: number;
  compensation: {
    gems: number;
    gold: number;
    shards: number;
  };
  beastsAffected: { name: string; oldLevel: number; newLevel: number }[];
}

export type LevelResetResult = LevelSquishResult;

export const HABITAT_UNLOCK_COST: Record<HabitatBiomeId, { gold: number; gems: number; label: string }> = {
  forest: { gold: 0, gems: 0, label: 'Chuồng Rừng Linh Mộc' },
  volcano: { gold: 1800, gems: 0, label: 'Chuồng Hỏa Sơn' },
  ocean: { gold: 2500, gems: 80, label: 'Chuồng Thủy Cung' },
  thunder: { gold: 3500, gems: 150, label: 'Chuồng Đảo Thiên Lôi' },
  aurora: { gold: 4800, gems: 220, label: 'Chuồng Cực Quang Băng Tuyết' },
  celestial: { gold: 6500, gems: 320, label: 'Chuồng Thiên Hà Tinh Tú' },
};

export interface UserResources {
  gems: number;
  gold: number;
  shards: number;
  foodBait: number;
  stamina?: number;
  maxStamina?: number;
  lastStaminaRegen?: number;
  runeStock?: Record<SpiritRuneType, number>;
}

// Progressive Exponential EXP Formula: ExpNeeded = 50 * Level^1.55 + 30
export function getExpNeededForLevel(level: number): number {
  return Math.round(50 * Math.pow(Math.max(1, level), 1.55) + 30);
}

const DEFAULT_RESOURCES: UserResources = {
  gems: 400,
  gold: 2500,
  shards: 24,
  foodBait: 8,
  stamina: MAX_STAMINA,
  maxStamina: MAX_STAMINA,
  lastStaminaRegen: Date.now(),
  runeStock: { ...DEFAULT_RUNE_STOCK },
};

/** Starter species within the opening stat band, one pool per starting role. */
export const FAIR_STARTER_POOLS = {
  fighter: ['ember_lizard', 'granite_boar', 'rift_wolf'],
  tank: ['aqua_turtle', 'thorn_stag', 'slag_crab_scuttle', 'halo_bison', 'bone_sentinel'],
  support: ['rabbit_moon', 'seed_sprout', 'dew_moth', 'soot_bat', 'lumen_hare', 'spore_mushnub'],
  ranged: ['fox_spirit', 'gale_falcon', 'static_finch'],
} as const;

const LEGACY_UNMODELLED_STARTER_SUPPORT = new Set(['moss_slug', 'rime_priest']);

const STARTER_NICKNAMES: Record<string, string> = {
  ember_lizard: 'Tiểu Hỏa Tích',
  aqua_turtle: 'Tiểu Thủy Quy',
  rabbit_moon: 'Tiểu Ngọc Thố',
  fox_spirit: 'Tiểu Linh Hồ',
  thorn_stag: 'Lộc Giáp Gai',
  slag_crab_scuttle: 'Tiểu Hỏa Giáp Cua',
  halo_bison: 'Linh Ngưu',
  bone_sentinel: 'Cốt Binh',
};

const STARTER_SPECIES = new Set<string>([
  ...FAIR_STARTER_POOLS.fighter,
  ...FAIR_STARTER_POOLS.tank,
  ...FAIR_STARTER_POOLS.support,
  ...FAIR_STARTER_POOLS.ranged,
]);

function pickStarter(pool: readonly string[], random: () => number): string {
  const rolled = random();
  const unit = Number.isFinite(rolled) ? rolled : 0;
  const index = Math.min(pool.length - 1, Math.max(0, Math.floor(unit * pool.length)));
  return pool[index];
}

export const TEAM_SLOT_COUNT = 8;
export const TEAM_FRONT_ROW = 4;
export const TEAM_BEAST_LIMIT = 4;

/** A formation slot is 0–2 on the front row or 3–5 on the back row. */
export function teamSlotIndex(value: unknown): number | null {
  const index = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(index) || index < 0 || index >= TEAM_SLOT_COUNT) return null;
  return index;
}

export function rowStart(slot: number): number {
  return slot < TEAM_FRONT_ROW ? 0 : TEAM_FRONT_ROW;
}

export function rowBeastCount(ids: readonly string[], slot: number): number {
  const start = rowStart(slot);
  return ids.slice(start, start + TEAM_FRONT_ROW).filter((id) => id.length > 0).length;
}

function keepFirstBeasts(ids: string[]): string[] {
  const next = ids.slice(0, TEAM_SLOT_COUNT);
  while (next.length < TEAM_SLOT_COUNT) next.push('');
  let kept = 0;
  for (let index = 0; index < next.length; index += 1) {
    if (!next[index]) continue;
    kept += 1;
    if (kept > TEAM_BEAST_LIMIT) next[index] = '';
  }
  return next;
}

export function getEvolutionLine(speciesId: string): string[] {
  const previous = new Map<string, string>();
  for (const entry of Object.values(BEAST_CATALOG)) {
    if (entry.evolvesTo) previous.set(entry.evolvesTo, entry.id);
  }
  let root = speciesId;
  const guard = new Set<string>();
  while (previous.has(root) && !guard.has(root)) {
    guard.add(root);
    root = previous.get(root) || root;
  }
  const line = [root];
  const seen = new Set(line);
  let cursor = BEAST_CATALOG[root];
  while (cursor?.evolvesTo && !seen.has(cursor.evolvesTo)) {
    seen.add(cursor.evolvesTo);
    line.push(cursor.evolvesTo);
    cursor = BEAST_CATALOG[cursor.evolvesTo];
  }
  return line;
}

/** A saved length of 8 keeps empty slots. A shorter legacy list fills 2 front and 2 back. At most 4 beasts stay on the team. */
export function normalizeTeamSlotIds(ids: string[]): string[] {
  const raw = Array.isArray(ids) ? ids.map((id) => (typeof id === 'string' ? id : '')) : [];
  if (raw.length === TEAM_SLOT_COUNT) return keepFirstBeasts(raw);
  const compact = raw.filter((id) => id.length > 0).slice(0, TEAM_BEAST_LIMIT);
  const next = Array.from({ length: TEAM_SLOT_COUNT }, () => '');
  if (compact.length === 4) {
    next[1] = compact[0];
    next[2] = compact[1];
    next[4] = compact[2];
    next[7] = compact[3];
  } else {
    compact.forEach((id, index) => {
      next[index] = id;
    });
  }
  return next;
}

export function rollFairStarterSpecies(random: () => number = Math.random): [string, string, string, string] {
  return [
    pickStarter(FAIR_STARTER_POOLS.fighter, random),
    pickStarter(FAIR_STARTER_POOLS.tank, random),
    pickStarter(FAIR_STARTER_POOLS.support, random),
    pickStarter(FAIR_STARTER_POOLS.ranged, random),
  ];
}

export function isFairOpeningRoster(speciesIds: string[]): boolean {
  const [fighter, tank, support, ranged] = speciesIds;
  const baseThree = (FAIR_STARTER_POOLS.fighter as readonly string[]).includes(fighter)
    && (FAIR_STARTER_POOLS.tank as readonly string[]).includes(tank)
    && (FAIR_STARTER_POOLS.support as readonly string[]).includes(support);
  if (speciesIds.length === 3) return baseThree;
  return speciesIds.length === 4
    && baseThree
    && (FAIR_STARTER_POOLS.ranged as readonly string[]).includes(ranged);
}

function repairUnmodelledOpeningSupport(beasts: PlayerBeast[]): PlayerBeast[] {
  if (beasts.length !== 3 || beasts.some((beast) => beast.level !== 1 || beast.stars !== 1)) return beasts;
  const fighter = beasts.find((beast) => (FAIR_STARTER_POOLS.fighter as readonly string[]).includes(beast.speciesId));
  const tank = beasts.find((beast) => (FAIR_STARTER_POOLS.tank as readonly string[]).includes(beast.speciesId));
  const supportIndex = beasts.findIndex((beast) => LEGACY_UNMODELLED_STARTER_SUPPORT.has(beast.speciesId));
  if (!fighter || !tank || supportIndex < 0 || !beasts.every((beast) => beast === fighter || beast === tank || beast === beasts[supportIndex])) {
    return beasts;
  }

  const replacementId = pickStarter(FAIR_STARTER_POOLS.support, Math.random);
  const replacement = BEAST_CATALOG[replacementId];
  const next = [...beasts];
  next[supportIndex] = {
    ...beasts[supportIndex],
    speciesId: replacementId,
    nickname: replacement.name,
    currentHp: replacement.baseStats.hp,
    equippedSkillIds: replacement.skills.map((skill) => skill.id),
  };
  return next;
}

export function createOpeningBeasts(random: () => number = Math.random): PlayerBeast[] {
  return rollFairStarterSpecies(random).map((speciesId) => createStarterBeast(speciesId, STARTER_NICKNAMES[speciesId]));
}

export function saveHasProgress(snapshot: AnimaSaveSnapshot): boolean {
  const beasts = snapshot.beasts || [];
  const grown = (beasts.length !== 4 && beasts.length !== 3) || beasts.some((beast) => (
    beast.level > 1 || beast.stars > 1 || !STARTER_SPECIES.has(beast.speciesId)
  ));
  const resources = snapshot.resources;
  const economy = !resources
    || resources.gems !== DEFAULT_RESOURCES.gems
    || resources.gold !== DEFAULT_RESOURCES.gold
    || resources.shards !== DEFAULT_RESOURCES.shards
    || resources.foodBait !== DEFAULT_RESOURCES.foodBait;
  return grown || economy || snapshot.stageProgress > 0 || snapshot.pity > 0 || snapshot.clearedStages.length > 0;
}

let memoryBeasts: PlayerBeast[] | null = null;
let memoryResources: UserResources | null = null;
let memoryTeamIds: string[] | null = null;
let memoryLastAfkTime: number | null = null;
let memoryDailyReplayGemProgress: DailyReplayGemProgress | null = null;
let memoryDailyCheckIn: DailyCheckInState | null = null;

function utcDateKey(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10);
}

export function createStarterBeast(speciesId = 'ember_lizard', nickname?: string, variant: BeastVariant = 'normal'): PlayerBeast {
  const species = BEAST_CATALOG[speciesId] || BEAST_CATALOG.ember_lizard;
  return {
    instanceId: `beast_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    speciesId: species.id,
    nickname: nickname || species.name,
    level: 1,
    xp: 0,
    stars: 1,
    isShiny: variant === 'shiny',
    variant,
    bond: 25,
    currentHp: species.baseStats.hp,
    energy: 1,
    equippedSkillIds: species.skills.map((s) => s.id),
  };
}

const RETIRED_SPECIES: Record<string, string> = {
  fox_kitsune: 'fox_flame',
  rabbit_celestial: 'rabbit_battle',
};

function remapRetiredSpecies(beasts: PlayerBeast[]): { beasts: PlayerBeast[]; changed: boolean } {
  let changed = false;
  const next = beasts.map((beast) => {
    const replacementId = RETIRED_SPECIES[beast.speciesId];
    const species = replacementId ? BEAST_CATALOG[replacementId] : undefined;
    if (!species) return beast;
    changed = true;
    const retiredNames: Record<string, string> = {
      fox_kitsune: 'Cửu Vĩ Thiên Hồ',
      rabbit_celestial: 'Nguyệt Cung Tiên Thố',
    };
    const keptName = beast.nickname && beast.nickname !== retiredNames[beast.speciesId];
    return {
      ...beast,
      speciesId: species.id,
      nickname: keptName ? beast.nickname : species.name,
      equippedSkillIds: species.skills.map((skill) => skill.id),
      currentHp: Math.min(beast.currentHp, species.baseStats.hp),
    };
  });
  return { beasts: changed ? next : beasts, changed };
}

export const beastInventoryService = {
  // Load beasts
  getBeasts(): PlayerBeast[] {
    if (memoryBeasts && memoryBeasts.length > 0) {
      const modelledBeasts = repairUnmodelledOpeningSupport(memoryBeasts);
      if (modelledBeasts !== memoryBeasts) this.saveBeasts(modelledBeasts);
      return [...memoryBeasts];
    }
    try {
      if (typeof localStorage !== 'undefined') {
        const data = storageGet(STORAGE_KEY_BEASTS);
        if (data) {
          const parsed = JSON.parse(data);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const remapped = remapRetiredSpecies(parsed);
            const modelledBeasts = repairUnmodelledOpeningSupport(remapped.beasts);
            memoryBeasts = modelledBeasts;
            if (remapped.changed || modelledBeasts !== remapped.beasts) this.saveBeasts(modelledBeasts);
            return [...modelledBeasts];
          }
        }
      }
    } catch {
      // ignore
    }
    const starters = createOpeningBeasts();
    this.saveBeasts(starters);
    this.saveActiveTeam([
      '',
      starters[0]?.instanceId || '',
      starters[1]?.instanceId || '',
      '',
      starters[2]?.instanceId || '',
      '',
      '',
      starters[3]?.instanceId || '',
    ]);
    return starters;
  },

  hasClaimedStarterBeasts(): boolean {
    if (typeof localStorage === 'undefined') return true;
    if (storageGet(STORAGE_KEY_STARTER_CLAIMED) === '1' || localStorage.getItem(STORAGE_KEY_STARTER_CLAIMED) === '1') {
      return true;
    }
    try {
      const snapshot = this.exportSnapshot();
      if (saveHasProgress(snapshot)) {
        storageSet(STORAGE_KEY_STARTER_CLAIMED, '1');
        return true;
      }
    } catch {
      // ignore
    }
    return false;
  },

  markStarterClaimed(claimed = true): void {
    try {
      if (typeof localStorage === 'undefined') return;
      if (claimed) {
        storageSet(STORAGE_KEY_STARTER_CLAIMED, '1');
      } else {
        storageRemove(STORAGE_KEY_STARTER_CLAIMED);
      }
    } catch {
      // ignore
    }
  },

  claimStarterBeasts(): PlayerBeast[] {
    const starters = createOpeningBeasts();
    this.saveBeasts(starters);
    this.saveActiveTeam([
      '',
      starters[0]?.instanceId || '',
      starters[1]?.instanceId || '',
      '',
      starters[2]?.instanceId || '',
      '',
      '',
      starters[3]?.instanceId || '',
    ]);
    storageSet(STORAGE_KEY_STARTER_CLAIMED, '1');
    storageSet(STORAGE_KEY_STARTER_WELCOME, '1');
    return starters;
  },

  consumeStarterWelcome(skip = false): PlayerBeast[] | null {
    if (storageGet(STORAGE_KEY_STARTER_WELCOME) === '1' || localStorage.getItem(STORAGE_KEY_STARTER_WELCOME) === '1') return null;
    storageSet(STORAGE_KEY_STARTER_WELCOME, '1');
    if (skip) return null;

    const snapshot = this.exportSnapshot();
    if (saveHasProgress(snapshot) || !isFairOpeningRoster(snapshot.beasts.map((beast) => beast.speciesId))) {
      return null;
    }
    return snapshot.beasts;
  },

  saveBeasts(beasts: PlayerBeast[]): void {
    memoryBeasts = [...remapRetiredSpecies(beasts).beasts];
    try {
      if (typeof localStorage !== 'undefined') {
        storageSet(STORAGE_KEY_BEASTS, JSON.stringify(memoryBeasts));
      }
    } catch {
      // ignore
    }
  },

  // Resources
  getResources(): UserResources {
    let res: UserResources = memoryResources ? { ...memoryResources } : DEFAULT_RESOURCES;
    try {
      if (typeof localStorage !== 'undefined') {
        const data = storageGet(STORAGE_KEY_RESOURCES);
        if (data) {
          const parsed = JSON.parse(data);
          res = parsed;
        }
      }
    } catch {
      // ignore
    }

    // Stamina regen: 1 point per STAMINA_REGEN_INTERVAL_MS while below cap
    const now = Date.now();
    const parsedStamina = typeof res.stamina === 'number' ? res.stamina : MAX_STAMINA;
    const curStamina = Math.min(MAX_STAMINA, Math.max(0, parsedStamina));
    const lastRegen = res.lastStaminaRegen || now;

    if (curStamina < MAX_STAMINA) {
      const elapsed = Math.max(0, now - lastRegen);
      const regenCount = Math.floor(elapsed / STAMINA_REGEN_INTERVAL_MS);
      if (regenCount > 0) {
        res.stamina = Math.min(MAX_STAMINA, curStamina + regenCount);
        res.lastStaminaRegen = now - (elapsed % STAMINA_REGEN_INTERVAL_MS);
      } else {
        res.stamina = curStamina;
        res.lastStaminaRegen = lastRegen;
      }
    } else {
      res.stamina = curStamina;
      res.lastStaminaRegen = now;
    }
    res.maxStamina = MAX_STAMINA;
    res.runeStock = { ...DEFAULT_RUNE_STOCK, ...(res.runeStock || {}) };
    memoryResources = { ...res };
    if (parsedStamina > MAX_STAMINA) {
      try {
        if (typeof localStorage !== 'undefined') {
          storageSet(STORAGE_KEY_RESOURCES, JSON.stringify(res));
        }
      } catch {
        // ignore
      }
    }
    return { ...res };
  },

  consumeStamina(amount: number): { success: boolean; currentStamina: number; message?: string } {
    if (!Number.isInteger(amount) || amount <= 0) {
      return { success: false, currentStamina: this.getResources().stamina ?? MAX_STAMINA, message: 'Mức tiêu hao thể lực không hợp lệ.' };
    }
    const res = this.getResources();
    const current = res.stamina ?? MAX_STAMINA;
    if (current < amount) {
      return {
        success: false,
        currentStamina: current,
        message: `Không đủ thể lực! Cần ${amount}⚡ (còn ${current}).`,
      };
    }
    res.stamina = current - amount;
    this.saveResources(res);
    return { success: true, currentStamina: res.stamina };
  },

  buyStaminaWithGems(
    costGems = STAMINA_GEM_PACK.gems,
    amount = STAMINA_GEM_PACK.stamina,
  ): { success: boolean; message: string; currentStamina: number } {
    const res = this.getResources();
    const maxStamina = MAX_STAMINA;
    const current = res.stamina ?? MAX_STAMINA;
    if (current >= maxStamina) {
      return { success: false, message: 'Thể lực đã đầy.', currentStamina: current };
    }
    if (res.gems < costGems) {
      return {
        success: false,
        message: `Cần ${costGems}💎.`,
        currentStamina: current,
      };
    }
    res.gems -= costGems;
    res.stamina = Math.min(maxStamina, current + amount);
    this.saveResources(res);
    return {
      success: true,
      message: `+${Math.min(amount, maxStamina - current)}⚡`,
      currentStamina: res.stamina,
    };
  },

  saveResources(resources: UserResources): void {
    memoryResources = { ...resources };
    try {
      if (typeof localStorage !== 'undefined') {
        storageSet(STORAGE_KEY_RESOURCES, JSON.stringify(resources));
      }
    } catch {
      // ignore
    }
  },

  resetForTests(): void {
    memoryBeasts = null;
    memoryResources = null;
    memoryTeamIds = null;
    memoryLastAfkTime = null;
    memoryDailyReplayGemProgress = null;
    memoryDailyCheckIn = null;
    memoryClearedStages = null;
    memoryOnboardingDone = null;
    memoryWayQuests = null;
    memoryFirstClearKeys = null;
    memoryPetCooldown = {};
    activeSlot = 'guest';
    legacyGuestCopied = false;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.clear();
      }
    } catch {
      // ignore
    }
  },

  getActiveSlot(): string {
    return activeSlot;
  },

  clearSlot(slot: string): void {
    try {
      if (typeof localStorage !== 'undefined') {
        for (const base of SCOPED_SAVE_KEYS) {
          localStorage.removeItem(slotKey(base, slot));
        }
      }
    } catch {
      // ignore
    }
    if (slot === activeSlot) clearSlotMemory();
  },

  switchSlot(slot: string): void {
    const next = slot.trim() || 'guest';
    if (next === activeSlot) return;
    activeSlot = next;
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(ACTIVE_SLOT_KEY, next);
    } catch {
      // The in-memory slot still changes for this page load.
    }
    clearSlotMemory();
  },

  exportSnapshot(): AnimaSaveSnapshot {
    return {
      season: CURRENT_SAVE_SEASON,
      beasts: this.getBeasts(),
      resources: this.getResources(),
      pity: this.getPity(),
      teamIds: this.readTeamIds(),
      biomes: this.getUnlockedBiomes(),
      biomeLevels: this.getBiomeLevels(),
      stageProgress: this.getUnlockedStageIdx(),
      clearedStages: this.getClearedStageIds(),
      firstClear: this.getClaimedFirstClearRewardKeys(),
      onboardingDone: this.hasCompletedOnboarding(),
      petCooldown: { ...memoryPetCooldown },
      lastAfkTime: memoryLastAfkTime,
      dailyReplayGems: this.getDailyReplayGemProgress(),
      dailyCheckIn: this.getDailyCheckInState(),
    };
  },

  readSnapshot(slot: string): AnimaSaveSnapshot {
    const current = activeSlot;
    suppressCloudPush += 1;
    try {
      if (slot !== current) this.switchSlot(slot);
      return this.exportSnapshot();
    } finally {
      if (activeSlot !== current) this.switchSlot(current);
      suppressCloudPush = Math.max(0, suppressCloudPush - 1);
    }
  },

  importSnapshot(snapshot: AnimaSaveSnapshot): void {
    suppressCloudPush += 1;
    try {
      this.saveBeasts(snapshot.beasts);
      this.saveResources(snapshot.resources);
      this.savePity(snapshot.pity);
      this.saveActiveTeam(snapshot.teamIds);
      memoryClearedStages = [...snapshot.clearedStages];
      memoryFirstClearKeys = [...snapshot.firstClear];
      const dailyProgress = snapshot.dailyReplayGems;
      const today = utcDateKey(Date.now());
      memoryDailyReplayGemProgress = { date: today, earned: 0 };
      if (dailyProgress) {
        const validDate = /^\d{4}-\d{2}-\d{2}$/.test(dailyProgress.date);
        const validEarned =
          Number.isInteger(dailyProgress.earned) &&
          dailyProgress.earned >= 0 &&
          dailyProgress.earned <= DAILY_REPLAY_GEM_LIMIT;
        if (!validDate || !validEarned) {
          memoryDailyReplayGemProgress.earned = DAILY_REPLAY_GEM_LIMIT;
        } else if (dailyProgress.date === today) {
          memoryDailyReplayGemProgress = { ...dailyProgress };
        }
      }
      const importedDailyProgress = { ...memoryDailyReplayGemProgress };
      const importedDailyCheckIn = snapshot.dailyCheckIn ? { ...snapshot.dailyCheckIn } : null;
      memoryOnboardingDone = snapshot.onboardingDone;
      memoryPetCooldown = { ...snapshot.petCooldown };
      memoryLastAfkTime = snapshot.lastAfkTime;
      storageSet(STORAGE_KEY_CLEARED_STAGES, JSON.stringify(snapshot.clearedStages));
      storageSet(STORAGE_KEY_FIRST_CLEAR_REWARDS, JSON.stringify(snapshot.firstClear));
      storageSet(STORAGE_KEY_DAILY_REPLAY_GEMS, JSON.stringify(memoryDailyReplayGemProgress));
      if (snapshot.dailyCheckIn) {
        storageSet(STORAGE_KEY_DAILY_CHECKIN, JSON.stringify(snapshot.dailyCheckIn));
      } else {
        storageRemove(STORAGE_KEY_DAILY_CHECKIN);
      }
      storageSet(STORAGE_KEY_ONBOARDING, snapshot.onboardingDone ? '1' : '0');
      storageSet(STORAGE_KEY_PET_COOLDOWN, JSON.stringify(snapshot.petCooldown));
      storageSet(STORAGE_KEY_STAGE_PROGRESS, String(snapshot.stageProgress));
      storageSet(STORAGE_KEY_BIOMES, JSON.stringify(snapshot.biomes));
      storageSet(STORAGE_KEY_BIOME_LV, JSON.stringify(snapshot.biomeLevels));
      if (snapshot.lastAfkTime) storageSet(STORAGE_KEY_AFK_TIME, String(snapshot.lastAfkTime));
      else storageRemove(STORAGE_KEY_AFK_TIME);
      clearSlotMemory();
      memoryDailyReplayGemProgress = importedDailyProgress;
      memoryDailyCheckIn = importedDailyCheckIn;
    } finally {
      suppressCloudPush = Math.max(0, suppressCloudPush - 1);
    }
  },

  // Active team: 6 slots, 2 rows of 3. Empty strings keep a hole so a back-row choice stays there.
  getActiveTeamSlots(): (PlayerBeast | null)[] {
    const beasts = this.getBeasts();
    return this.readTeamIds().map((id) => {
      const beast = beasts.find((item) => item.instanceId === id);
      return beast && hasSuitableBeastModel(beast.speciesId) ? beast : null;
    });
  },

  readTeamIds(): string[] {
    let teamIds: string[] | null = memoryTeamIds;
    if (teamIds === null) {
      try {
        if (typeof localStorage !== 'undefined') {
          const data = storageGet(STORAGE_KEY_TEAM);
          if (data) {
            const parsed = JSON.parse(data);
            if (Array.isArray(parsed)) teamIds = parsed.filter((id): id is string => typeof id === 'string');
          }
        }
      } catch {
        // ignore
      }
    }
    if (teamIds === null) {
      const fallback = this.getBeasts().slice(0, TEAM_BEAST_LIMIT).map((beast) => beast.instanceId);
      this.saveActiveTeam(fallback);
      return this.readTeamIds();
    }
    return normalizeTeamSlotIds(teamIds);
  },

  // Compact list of beasts actually standing in the six slots.
  getActiveTeam(): PlayerBeast[] {
    return this.getActiveTeamSlots().filter((beast): beast is PlayerBeast => Boolean(beast));
  },

  fillTeamForBattle(preferred?: PlayerBeast[]): PlayerBeast[] {
    const roster = this.getBeasts();
    return (preferred ?? this.getActiveTeam())
      .map((beast) => roster.find((item) => item.instanceId === beast.instanceId))
      .filter((beast): beast is PlayerBeast => Boolean(beast && hasSuitableBeastModel(beast.speciesId)))
      .slice(0, TEAM_SLOT_COUNT);
  },

  saveActiveTeam(instanceIds: string[]): void {
    memoryTeamIds = normalizeTeamSlotIds(instanceIds);
    try {
      if (typeof localStorage !== 'undefined') {
        storageSet(STORAGE_KEY_TEAM, JSON.stringify(memoryTeamIds));
      }
    } catch {
      // ignore
    }
  },

  // Pity
  getPity(): number {
    try {
      return parseInt(storageGet(STORAGE_KEY_PITY) || '0', 10);
    } catch {
      return 0;
    }
  },

  savePity(pity: number): void {
    try {
      storageSet(STORAGE_KEY_PITY, pity.toString());
    } catch {
      // ignore
    }
  },

  // Habitat Biomes Unlock & Upgrade Economy (Starts with only 'forest' unlocked!)
  getUnlockedBiomes(): HabitatBiomeId[] {
    try {
      const raw = storageGet(STORAGE_KEY_BIOMES);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return ['forest'];
  },

  unlockBiome(biome: HabitatBiomeId): { success: boolean; message: string; unlocked: HabitatBiomeId[] } {
    const unlocked = this.getUnlockedBiomes();
    if (unlocked.includes(biome)) {
      return { success: true, message: 'Đã mở.', unlocked };
    }
    const cost = HABITAT_UNLOCK_COST[biome];
    const res = this.getResources();
    if (res.gold < cost.gold || res.gems < cost.gems) {
      return {
        success: false,
        message: `Cần ${cost.gold} vàng${cost.gems > 0 ? ` + ${cost.gems}💎` : ''}.`,
        unlocked,
      };
    }
    res.gold -= cost.gold;
    res.gems -= cost.gems;
    this.saveResources(res);
    const next = [...unlocked, biome];
    try {
      storageSet(STORAGE_KEY_BIOMES, JSON.stringify(next));
    } catch {
      // ignore
    }
    return {
      success: true,
      message: `Mở ${cost.label}.`,
      unlocked: next,
    };
  },

  getBiomeLevels(): Record<HabitatBiomeId, number> {
    const defaults: Record<HabitatBiomeId, number> = {
      forest: 1,
      volcano: 1,
      ocean: 1,
      thunder: 1,
      aurora: 1,
      celestial: 1,
    };
    try {
      const raw = storageGet(STORAGE_KEY_BIOME_LV);
      if (raw) return { ...defaults, ...JSON.parse(raw) };
    } catch {
      // ignore
    }
    return defaults;
  },

  upgradeBiome(biome: HabitatBiomeId): { success: boolean; level: number; message: string } {
    const levels = this.getBiomeLevels();
    const curLv = levels[biome] || 1;
    if (curLv >= 5) {
      return { success: false, level: curLv, message: 'Chuồng Lv.5.' };
    }
    const costGold = curLv * 800;
    const res = this.getResources();
    if (res.gold < costGold) {
      return { success: false, level: curLv, message: `Cần ${costGold} vàng.` };
    }
    res.gold -= costGold;
    this.saveResources(res);
    levels[biome] = curLv + 1;
    try {
      storageSet(STORAGE_KEY_BIOME_LV, JSON.stringify(levels));
    } catch {
      // ignore
    }
    return {
      success: true,
      level: levels[biome],
      message: `Chuồng Lv.${levels[biome]}`,
    };
  },

  // Campaign Stage Sequential Progression (Starts at Stage 0 = Ải 1)
  getUnlockedStageIdx(): number {
    try {
      const raw = storageGet(STORAGE_KEY_STAGE_PROGRESS);
      const parsed = raw ? Number.parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) ? Math.max(0, Math.min(CAMPAIGN_STAGE_LAST_IDX, parsed)) : 0;
    } catch {
      return 0;
    }
  },

  unlockStageIdx(stageIdx: number): number {
    const currentMax = this.getUnlockedStageIdx();
    const safeStageIdx = Number.isFinite(stageIdx)
      ? Math.min(CAMPAIGN_STAGE_LAST_IDX, Math.max(0, stageIdx))
      : currentMax;
    const nextMax = Math.max(currentMax, safeStageIdx);
    try {
      storageSet(STORAGE_KEY_STAGE_PROGRESS, String(nextMax));
    } catch {
      // ignore
    }
    return nextMax;
  },

  getClaimedFirstClearRewardKeys(): string[] {
    let keys: string[] = memoryFirstClearKeys ? [...memoryFirstClearKeys] : [];
    if (!memoryFirstClearKeys) {
      try {
        const raw = storageGet(STORAGE_KEY_FIRST_CLEAR_REWARDS);
        const parsed: unknown = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) keys = parsed.filter((key): key is string => typeof key === 'string');
      } catch {
        // Keep the in-memory fallback when browser storage is unavailable.
      }
    }
    // Older saves stored campaign progress but not claims. Treat past stages as claimed
    // so an update cannot grant the entire campaign's first-clear currency retroactively.
    const legacyClears = Array.from({ length: this.getUnlockedStageIdx() }, (_, idx) => `pve:${idx}`);
    const merged = [...new Set([...keys, ...legacyClears])];
    memoryFirstClearKeys = merged;
    try {
      storageSet(STORAGE_KEY_FIRST_CLEAR_REWARDS, JSON.stringify(merged));
    } catch {
      // Keep using the merged list for this call.
    }
    return [...merged];
  },

  hasClaimedFirstClearReward(mode: 'pve' | 'ai', stageIdx: number): boolean {
    return this.getClaimedFirstClearRewardKeys().includes(`${mode}:${stageIdx}`);
  },

  claimFirstClearReward(mode: 'pve' | 'ai', stageIdx: number): boolean {
    if (!Number.isInteger(stageIdx) || stageIdx < 0) return false;
    const keys = this.getClaimedFirstClearRewardKeys();
    const key = `${mode}:${stageIdx}`;
    if (keys.includes(key)) return false;
    const next = [...keys, key];
    memoryFirstClearKeys = next;
    try {
      storageSet(STORAGE_KEY_FIRST_CLEAR_REWARDS, JSON.stringify(next));
    } catch {
      // Memory cache still records the claim for this session.
    }
    return true;
  },

  getDailyReplayGemProgress(now = Date.now()): DailyReplayGemProgress {
    const today = utcDateKey(now);
    if (!memoryDailyReplayGemProgress) {
      try {
        const raw = storageGet(STORAGE_KEY_DAILY_REPLAY_GEMS);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<DailyReplayGemProgress>;
          if (typeof parsed.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(parsed.date)) {
            memoryDailyReplayGemProgress = { date: today, earned: DAILY_REPLAY_GEM_LIMIT };
          } else if (parsed.date !== today) {
            memoryDailyReplayGemProgress = { date: today, earned: 0 };
          } else if (
            typeof parsed.earned === 'number' &&
            Number.isInteger(parsed.earned) &&
            parsed.earned >= 0 &&
            parsed.earned <= DAILY_REPLAY_GEM_LIMIT
          ) {
            memoryDailyReplayGemProgress = { date: today, earned: parsed.earned };
          } else {
            memoryDailyReplayGemProgress = { date: today, earned: DAILY_REPLAY_GEM_LIMIT };
          }
        }
      } catch {
        memoryDailyReplayGemProgress = { date: today, earned: DAILY_REPLAY_GEM_LIMIT };
      }
      if (!memoryDailyReplayGemProgress) {
        memoryDailyReplayGemProgress = { date: today, earned: 0 };
      }
    }

    if (memoryDailyReplayGemProgress.date !== today) {
      memoryDailyReplayGemProgress = { date: today, earned: 0 };
    }
    return { ...memoryDailyReplayGemProgress };
  },

  claimDailyReplayGemReward(
    kind: CampaignStageKind,
    now = Date.now(),
  ): ReturnType<typeof resolveDailyReplayGemReward> {
    const current = this.getDailyReplayGemProgress(now);
    const reward = resolveDailyReplayGemReward(kind, current.earned);
    if (reward.gems > 0) {
      memoryDailyReplayGemProgress = { date: current.date, earned: reward.earnedToday };
      storageSet(STORAGE_KEY_DAILY_REPLAY_GEMS, JSON.stringify(memoryDailyReplayGemProgress));
    }
    return reward;
  },

  getDailyCheckInState(): DailyCheckInState | undefined {
    if (!memoryDailyCheckIn) {
      try {
        const raw = storageGet(STORAGE_KEY_DAILY_CHECKIN);
        if (raw) {
          memoryDailyCheckIn = JSON.parse(raw);
        }
      } catch {
        // ignore
      }
    }
    return memoryDailyCheckIn ? { ...memoryDailyCheckIn } : undefined;
  },

  getDailyCheckInStatus(now = Date.now()): DailyCheckInStatus {
    const today = utcDateKey(now);
    if (!memoryDailyCheckIn) {
      try {
        const raw = storageGet(STORAGE_KEY_DAILY_CHECKIN);
        if (raw) {
          memoryDailyCheckIn = JSON.parse(raw);
        }
      } catch {
        // ignore
      }
      if (!memoryDailyCheckIn) {
        memoryDailyCheckIn = {
          lastDate: '',
          claimedDays: 0,
          streak: 0,
          totalClaimed: 0,
        };
      }
    }

    const todayClaimed = memoryDailyCheckIn.lastDate === today;
    const canClaim = !todayClaimed;
    const currentDay = todayClaimed
      ? (memoryDailyCheckIn.claimedDays === 0 ? 1 : memoryDailyCheckIn.claimedDays)
      : ((memoryDailyCheckIn.claimedDays % 7) + 1);

    return {
      canClaim,
      todayClaimed,
      currentDay,
      claimedDays: memoryDailyCheckIn.claimedDays,
      streak: memoryDailyCheckIn.streak,
      totalClaimed: memoryDailyCheckIn.totalClaimed,
      schedule: DAILY_CHECKIN_SCHEDULE,
    };
  },

  claimDailyCheckIn(now = Date.now()): {
    success: boolean;
    reward?: DailyCheckInReward;
    message: string;
    status: DailyCheckInStatus;
  } {
    if (typeof localStorage !== 'undefined') {
      try {
        copyLegacyGuestKeys();
        const raw = localStorage.getItem(slotKey(STORAGE_KEY_DAILY_CHECKIN));
        memoryDailyCheckIn = raw ? JSON.parse(raw) as DailyCheckInState : null;
      } catch {
        // Keep the in-memory state when storage is unavailable or invalid.
      }
    }
    const status = this.getDailyCheckInStatus(now);
    if (!status.canClaim) {
      return {
        success: false,
        message: 'Bạn đã điểm danh hôm nay rồi! Hãy quay lại vào ngày mai nhé.',
        status,
      };
    }

    const today = utcDateKey(now);
    const yesterday = utcDateKey(now - 24 * 60 * 60 * 1000);
    const targetDayIndex = memoryDailyCheckIn!.claimedDays % 7;
    const reward = DAILY_CHECKIN_SCHEDULE[targetDayIndex];
    const isConsecutive = memoryDailyCheckIn!.lastDate === yesterday;
    const nextStreak = isConsecutive ? (memoryDailyCheckIn!.streak || 0) + 1 : 1;
    const nextClaimedDays = targetDayIndex + 1;

    memoryDailyCheckIn = {
      lastDate: today,
      claimedDays: nextClaimedDays,
      streak: nextStreak,
      totalClaimed: (memoryDailyCheckIn!.totalClaimed || 0) + 1,
    };
    storageSet(STORAGE_KEY_DAILY_CHECKIN, JSON.stringify(memoryDailyCheckIn));

    // Award items
    const res = this.getResources();
    res.gems += reward.gems;
    res.gold += reward.gold;
    res.foodBait += reward.foodBait;
    res.shards += reward.shards;
    if (reward.stamina > 0) {
      const maxStam = res.maxStamina ?? MAX_STAMINA;
      res.stamina = Math.min(maxStam * 2, (res.stamina ?? MAX_STAMINA) + reward.stamina);
    }
    this.saveResources(res);

    return {
      success: true,
      reward,
      message: `Điểm danh Ngày ${reward.day} thành công! +${reward.gems}💎`,
      status: this.getDailyCheckInStatus(now),
    };
  },

  getClearedStageIds(): number[] {
    if (memoryClearedStages) return [...memoryClearedStages];
    try {
      const raw = storageGet(STORAGE_KEY_CLEARED_STAGES);
      if (raw) {
        const parsed = JSON.parse(raw) as number[];
        if (Array.isArray(parsed)) {
          memoryClearedStages = parsed.filter((id) => Number.isInteger(id) && id >= 0);
          return [...memoryClearedStages];
        }
      }
    } catch {
      // ignore
    }
    const unlocked = this.getUnlockedStageIdx();
    memoryClearedStages = unlocked > 0 ? Array.from({ length: unlocked }, (_, idx) => idx) : [];
    return [...memoryClearedStages];
  },

  isStageCleared(stageIdx: number): boolean {
    return this.getClearedStageIds().includes(stageIdx);
  },

  markStageCleared(stageIdx: number): boolean {
    const current = this.getClearedStageIds();
    if (current.includes(stageIdx)) return false;
    memoryClearedStages = [...current, stageIdx];
    try {
      storageSet(STORAGE_KEY_CLEARED_STAGES, JSON.stringify(memoryClearedStages));
    } catch {
      // ignore
    }
    return true;
  },

  hasCompletedOnboarding(): boolean {
    if (memoryOnboardingDone !== null) return memoryOnboardingDone;
    try {
      memoryOnboardingDone = storageGet(STORAGE_KEY_ONBOARDING) === '1';
    } catch {
      memoryOnboardingDone = false;
    }
    return memoryOnboardingDone;
  },

  completeOnboarding(): void {
    memoryOnboardingDone = true;
    try {
      storageSet(STORAGE_KEY_ONBOARDING, '1');
    } catch {
      // ignore
    }
  },

  wayQuestState(id: 'team' | 'clear' | 'summon'): 'ready' | 'wait' | 'done' {
    const claimed = this.claimedWayQuests();
    if (claimed.includes(id)) return 'done';
    if (id === 'team') return this.getActiveTeam().length >= 3 ? 'ready' : 'wait';
    if (id === 'clear') return this.isStageCleared(0) ? 'ready' : 'wait';
    return this.getBeasts().length > TEAM_BEAST_LIMIT ? 'ready' : 'wait';
  },

  claimWayQuest(id: 'team' | 'clear' | 'summon'): number {
    if (this.wayQuestState(id) !== 'ready') return 0;
    const gold = id === 'clear' ? 300 : 200;
    const resources = this.getResources();
    resources.gold += gold;
    this.saveResources(resources);
    const next = [...this.claimedWayQuests(), id];
    memoryWayQuests = next;
    try {
      storageSet(STORAGE_KEY_WAY_QUESTS, JSON.stringify(next));
    } catch {
      // ignore
    }
    if (next.length >= 3) this.completeOnboarding();
    return gold;
  },

  claimedWayQuests(): Array<'team' | 'clear' | 'summon'> {
    if (memoryWayQuests) return memoryWayQuests;
    try {
      const raw = storageGet(STORAGE_KEY_WAY_QUESTS);
      const parsed = raw ? JSON.parse(raw) as Array<'team' | 'clear' | 'summon'> : [];
      memoryWayQuests = Array.isArray(parsed) ? parsed : [];
    } catch {
      memoryWayQuests = [];
    }
    return memoryWayQuests;
  },

  setLastAfkTimeForTests(timestamp: number): void {
    memoryLastAfkTime = timestamp;
    try {
      if (typeof localStorage !== 'undefined') {
        storageSet(STORAGE_KEY_AFK_TIME, timestamp.toString());
      }
    } catch {
      // ignore
    }
  },

  peekAfkHabitatRewards(): { gold: number; food: number; hours: number } {
    const now = Date.now();
    let lastTime = 0;
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = storageGet(STORAGE_KEY_AFK_TIME);
        if (stored) lastTime = parseInt(stored, 10);
      }
    } catch {
      // ignore
    }
    if (!lastTime && memoryLastAfkTime) lastTime = memoryLastAfkTime;
    if (!lastTime) {
      // First visit: initialize the AFK clock so it starts counting from now
      try {
        if (typeof localStorage !== 'undefined') {
          storageSet(STORAGE_KEY_AFK_TIME, now.toString());
        }
      } catch {
        // ignore
      }
      memoryLastAfkTime = now;
      return { gold: 0, food: 0, hours: 0 };
    }

    const unlocked = this.getUnlockedBiomes();
    const levels = this.getBiomeLevels();
    const totalBiomeMultiplier = Math.max(
      1,
      unlocked.reduce((acc, bKey) => acc + (1 + ((levels[bKey] || 1) - 1) * 0.25), 0),
    );
    const elapsedHours = Math.min(AFK_MAX_HOURS, Math.max(0, (now - lastTime) / (3600 * 1000)));
    return {
      gold: Math.round(elapsedHours * AFK_GOLD_PER_HOUR * totalBiomeMultiplier),
      food: Math.round(elapsedHours * AFK_FOOD_PER_HOUR * totalBiomeMultiplier),
      hours: parseFloat(elapsedHours.toFixed(1)),
    };
  },

  // AFK Habitat Rewards (Collect Gold & Food while away, scaled by unlocked habitats & levels)
  collectAfkHabitatRewards(): { gold: number; food: number; hours: number } {
    const now = Date.now();
    const pending = this.peekAfkHabitatRewards();
    let lastTime = 0;
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = storageGet(STORAGE_KEY_AFK_TIME);
        if (stored) lastTime = parseInt(stored, 10);
      }
    } catch {
      // ignore
    }
    if (!lastTime && memoryLastAfkTime) lastTime = memoryLastAfkTime;
    if (!lastTime) {
      try {
        if (typeof localStorage !== 'undefined') {
          storageSet(STORAGE_KEY_AFK_TIME, now.toString());
        }
      } catch {
        // ignore
      }
      memoryLastAfkTime = now;
      return { gold: 0, food: 0, hours: 0 };
    }

    const res = this.getResources();
    res.gold += pending.gold;
    res.foodBait += pending.food;
    this.saveResources(res);

    try {
      storageSet(STORAGE_KEY_AFK_TIME, now.toString());
    } catch {
      // ignore
    }
    memoryLastAfkTime = now;

    return pending;
  },

  // Add EXP & Handle Level-Up Progression (Capped at MAX_BEAST_LEVEL)
  addExpToBeast(
    instanceId: string,
    expGained: number
  ): { success: boolean; beast?: PlayerBeast; levelsGained: number; message: string } {
    const beasts = this.getBeasts();
    const idx = beasts.findIndex((b) => b.instanceId === instanceId);
    if (idx === -1) return { success: false, levelsGained: 0, message: 'Không tìm thấy thần thú' };

    const beast = beasts[idx];

    // Check level cap
    if (beast.level >= MAX_BEAST_LEVEL) {
      beast.level = MAX_BEAST_LEVEL;
      beast.xp = 0;
      return {
        success: true,
        beast,
        levelsGained: 0,
        message: `Đã cấp ${MAX_BEAST_LEVEL}.`,
      };
    }

    beast.xp = (beast.xp || 0) + expGained;
    let levelsGained = 0;

    while (beast.xp >= getExpNeededForLevel(beast.level)) {
      if (beast.level >= MAX_BEAST_LEVEL) {
        beast.level = MAX_BEAST_LEVEL;
        beast.xp = 0;
        break;
      }
      beast.xp -= getExpNeededForLevel(beast.level);
      beast.level += 1;
      levelsGained += 1;
      beast.bond = Math.min(100, beast.bond + 1);
    }

    this.saveBeasts(beasts);

    const message =
      levelsGained > 0
        ? `🎉 ${beast.nickname} nhận +${expGained} EXP và LÊN CẤP ${beast.level}! (+${levelsGained * 4}% chỉ số)`
        : `✨ ${beast.nickname} nhận +${expGained} EXP (${beast.xp}/${getExpNeededForLevel(beast.level)})`;

    return {
      success: true,
      beast,
      levelsGained,
      message,
    };
  },

  // Level Up / Train with Gold
  trainBeast(instanceId: string): { success: boolean; beast?: PlayerBeast; message: string } {
    const beasts = this.getBeasts();
    const idx = beasts.findIndex((b) => b.instanceId === instanceId);
    if (idx === -1) return { success: false, message: 'Không tìm thấy thần thú' };

    const currentBeast = beasts[idx];
    if (currentBeast.level >= MAX_BEAST_LEVEL) {
      return { success: false, message: `Thần thú đã đạt trần cấp độ tối đa (Đã cấp ${MAX_BEAST_LEVEL}).` };
    }

    const resources = this.getResources();
    const goldCost = currentBeast.level * 120;
    if (resources.gold < goldCost) {
      return { success: false, message: `Cần ${goldCost} Vàng để huấn luyện!` };
    }

    resources.gold -= goldCost;
    this.saveResources(resources);

    // Training grants an entire level threshold of EXP
    const expGain = getExpNeededForLevel(currentBeast.level);
    const res = this.addExpToBeast(instanceId, expGain);

    return {
      success: true,
      beast: res.beast,
      message:
        res.levelsGained > 0
          ? `Cấp ${res.beast?.level}`
          : `+${expGain} EXP`,
    };
  },

  // One-time Level Squish & Compensation for Over-leveled Beasts
  checkAndApplyLevelSquish(): LevelSquishResult {
    const beasts = this.getBeasts();
    let totalReducedLevels = 0;
    const beastsAffected: { name: string; oldLevel: number; newLevel: number }[] = [];

    let hasChanges = false;
    for (const beast of beasts) {
      if (beast.level > MAX_BEAST_LEVEL) {
        const diff = beast.level - MAX_BEAST_LEVEL;
        beastsAffected.push({
          name: beast.nickname || beast.speciesId,
          oldLevel: beast.level,
          newLevel: MAX_BEAST_LEVEL,
        });
        beast.level = MAX_BEAST_LEVEL;
        beast.xp = 0;
        totalReducedLevels += diff;
        hasChanges = true;
      }
    }

    if (hasChanges) {
      this.saveBeasts(beasts);
      const compensation = {
        gems: totalReducedLevels * 25,
        gold: totalReducedLevels * 1200,
        shards: totalReducedLevels * 6,
      };
      const res = this.getResources();
      res.gems += compensation.gems;
      res.gold += compensation.gold;
      res.shards += compensation.shards;
      this.saveResources(res);

      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(STORAGE_KEY_LEVEL_CAP_MIGRATED, 'true');
        }
      } catch {
        // ignore
      }

      return {
        migrated: true,
        totalReducedLevels,
        compensation,
        beastsAffected,
      };
    }

    return {
      migrated: false,
      totalReducedLevels: 0,
      compensation: { gems: 0, gold: 0, shards: 0 },
      beastsAffected: [],
    };
  },

  // One-time Level 1 Hard Reset & Compensation for Legacy Players
  checkAndApplyLevelResetLv1(): LevelResetResult {
    try {
      if (typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY_RESET_LV1_MIGRATED) === 'true') {
        return {
          migrated: false,
          totalReducedLevels: 0,
          compensation: { gems: 0, gold: 0, shards: 0 },
          beastsAffected: [],
        };
      }
    } catch {
      // ignore
    }

    const beasts = this.getBeasts();
    let totalReducedLevels = 0;
    const beastsAffected: { name: string; oldLevel: number; newLevel: number }[] = [];

    let hasChanges = false;
    for (const beast of beasts) {
      if (beast.level > 1) {
        const diff = beast.level - 1;
        beastsAffected.push({
          name: beast.nickname || beast.speciesId,
          oldLevel: beast.level,
          newLevel: 1,
        });
        beast.level = 1;
        beast.xp = 0;
        const species = BEAST_CATALOG[beast.speciesId];
        if (species) {
          beast.currentHp = species.baseStats.hp;
        }
        totalReducedLevels += diff;
        hasChanges = true;
      }
    }

    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_RESET_LV1_MIGRATED, 'true');
      }
    } catch {
      // ignore
    }

    if (hasChanges) {
      this.saveBeasts(beasts);
      const compensation = {
        gems: totalReducedLevels * 20,
        gold: totalReducedLevels * 1000,
        shards: totalReducedLevels * 5,
      };
      const res = this.getResources();
      res.gems += compensation.gems;
      res.gold += compensation.gold;
      res.shards += compensation.shards;
      this.saveResources(res);

      return {
        migrated: true,
        totalReducedLevels,
        compensation,
        beastsAffected,
      };
    }

    return {
      migrated: false,
      totalReducedLevels: 0,
      compensation: { gems: 0, gold: 0, shards: 0 },
      beastsAffected: [],
    };
  },

  // One-time Safe Full Account Wipe (Beasts, Levels, Campaign & Resources) for New Season Deploy
  checkAndApplyFullDeployReset(): FullDeployResetResult {
    if (storageGet(STORAGE_KEY_FULL_DEPLOY_RESET_V6) === 'true') {
      return {
        migrated: false,
        previousBeastsCount: 0,
        starterBeasts: [],
        resources: this.getResources(),
      };
    }

    suppressCloudPush += 1;
    try {

    // Mùa V2/V3 vẫn wipe: kim cương, thú, cấp về gói tân thủ.
    let hasExistingData =
      readStorageFlag(STORAGE_KEY_FULL_DEPLOY_RESET_V2) || readStorageFlag(STORAGE_KEY_FULL_DEPLOY_RESET_V3);
    let prevBeastsCount = 0;
    try {
      if (typeof localStorage !== 'undefined') {
        const storedBeasts = storageGet(STORAGE_KEY_BEASTS);
        const storedProg = storageGet(STORAGE_KEY_STAGE_PROGRESS);
        const storedRes = storageGet(STORAGE_KEY_RESOURCES);
        const storedPity = storageGet(STORAGE_KEY_PITY);
        if (storedBeasts) {
          try {
            const parsed = JSON.parse(storedBeasts);
            if (Array.isArray(parsed) && parsed.length > 0) {
              hasExistingData = true;
              prevBeastsCount = parsed.length;
            }
          } catch {
            // ignore
          }
        }
        if (storedProg || storedRes || (storedPity && storedPity !== '0')) {
          hasExistingData = true;
        }
      }
    } catch {
      // ignore
    }

    if (memoryBeasts && memoryBeasts.length > 0) {
      hasExistingData = true;
      if (prevBeastsCount === 0) prevBeastsCount = memoryBeasts.length;
    }

    writeStorageFlag(STORAGE_KEY_FULL_DEPLOY_RESET_V5);
    writeStorageFlag(STORAGE_KEY_FULL_DEPLOY_RESET_V4);
    writeStorageFlag(STORAGE_KEY_FULL_DEPLOY_RESET_V3);
    writeStorageFlag(STORAGE_KEY_FULL_DEPLOY_RESET_V2);
    writeStorageFlag(STORAGE_KEY_RESET_LV1_MIGRATED);
    writeStorageFlag(STORAGE_KEY_LEVEL_CAP_MIGRATED);
    storageSet(STORAGE_KEY_FULL_DEPLOY_RESET_V6, 'true');
    wipeStoredProgressKeys();

    // If brand new user with no previous data, initialize starter and return
    if (!hasExistingData) {
      return {
        migrated: false,
        previousBeastsCount: 0,
        starterBeasts: this.getBeasts(),
        resources: this.getResources(),
      };
    }

    memoryOnboardingDone = false;
    memoryWayQuests = [];
    wipeRelatedSeasonKeys();

    // Perform clean, safe full wipe
    // 1. Reset Starter Beasts (Lv 1, 0 XP, 1 Star, full base HP)
    const freshStarters = createOpeningBeasts();
    this.saveBeasts(freshStarters);

    // 2. Reset Active Team
    this.saveActiveTeam(freshStarters.map((b) => b.instanceId));

    // 3. Reset Resources to Season Starter Balance (Đồng nhất 100% như tân thủ mới chơi)
    const freshResources: UserResources = {
      ...DEFAULT_RESOURCES,
      lastStaminaRegen: Date.now(),
      runeStock: { ...DEFAULT_RUNE_STOCK },
    };
    this.saveResources(freshResources);

    // 4. Reset Campaign & Clear Records
    memoryClearedStages = [];
    memoryFirstClearKeys = [];
    try {
      if (typeof localStorage !== 'undefined') {
        storageSet(STORAGE_KEY_STAGE_PROGRESS, '0');
        storageSet(STORAGE_KEY_CLEARED_STAGES, JSON.stringify([]));
        storageSet(STORAGE_KEY_FIRST_CLEAR_REWARDS, JSON.stringify([]));
      }
    } catch {
      // ignore
    }

    // 5. Reset Habitat Biomes & Levels
    try {
      if (typeof localStorage !== 'undefined') {
        storageSet(STORAGE_KEY_BIOMES, JSON.stringify(['forest']));
        storageSet(STORAGE_KEY_BIOME_LV, JSON.stringify({ forest: 1 }));
      }
    } catch {
      // ignore
    }

    // 6. Reset Pity & AFK Time & Pet Cooldown & Daily Checkin
    memoryLastAfkTime = null;
    memoryDailyReplayGemProgress = null;
    memoryDailyCheckIn = null;
    memoryPetCooldown = {};
    try {
      if (typeof localStorage !== 'undefined') {
        storageSet(STORAGE_KEY_PITY, '0');
        storageRemove(STORAGE_KEY_AFK_TIME);
        storageRemove(STORAGE_KEY_DAILY_REPLAY_GEMS);
        storageRemove(STORAGE_KEY_DAILY_CHECKIN);
        storageRemove(STORAGE_KEY_PET_COOLDOWN);
        storageRemove(STORAGE_KEY_ONBOARDING);
      }
    } catch {
      // ignore
    }

    return {
      migrated: true,
      previousBeastsCount: prevBeastsCount,
      starterBeasts: freshStarters,
      resources: freshResources,
    };
    } finally {
      suppressCloudPush = Math.max(0, suppressCloudPush - 1);
    }
  },

  // Star-Up Breakthrough (1 to 5 Stars using Soul Shards)
  starUpBeast(instanceId: string): { success: boolean; beast?: PlayerBeast; message: string } {
    const beasts = this.getBeasts();
    const idx = beasts.findIndex((b) => b.instanceId === instanceId);
    if (idx === -1) return { success: false, message: 'Không tìm thấy thần thú' };

    const currentBeast = beasts[idx];
    if (currentBeast.stars >= 5) {
      return { success: false, message: 'Đã 5⭐.' };
    }

    const costShards = starUpShardCost(currentBeast.stars);
    const resources = this.getResources();
    if (resources.shards < costShards) {
      return { success: false, message: `Cần ${costShards} mảnh.` };
    }

    resources.shards -= costShards;
    currentBeast.stars += 1;

    this.saveBeasts(beasts);
    this.saveResources(resources);

    return {
      success: true,
      beast: currentBeast,
      message: `${currentBeast.stars}⭐`,
    };
  },

  // Feed with bait
  feedBeast(instanceId: string): { success: boolean; beast?: PlayerBeast; message: string } {
    const beasts = this.getBeasts();
    const idx = beasts.findIndex((b) => b.instanceId === instanceId);
    if (idx === -1) return { success: false, message: 'Không tìm thấy thần thú' };

    if (beasts[idx].bond >= 100) {
      return { success: false, message: 'Thân mật đã đạt mức tối đa (100%).' };
    }

    const resources = this.getResources();
    if (resources.foodBait < 1) {
      return { success: false, message: 'Hết thức ăn.' };
    }

    resources.foodBait -= 1;
    beasts[idx].bond = Math.min(100, beasts[idx].bond + 5);

    this.saveBeasts(beasts);
    this.saveResources(resources);

    return {
      success: true,
      beast: beasts[idx],
      message: `Thân mật ${beasts[idx].bond}%.`,
    };
  },

  petBeast(instanceId: string): { success: boolean; beast?: PlayerBeast; message: string; gold: number } {
    const beasts = this.getBeasts();
    const idx = beasts.findIndex((b) => b.instanceId === instanceId);
    if (idx === -1) return { success: false, message: 'Không tìm thấy thần thú', gold: 0 };

    let lastPet = memoryPetCooldown[instanceId] || 0;
    try {
      const raw = storageGet(STORAGE_KEY_PET_COOLDOWN);
      if (raw) {
        const map = JSON.parse(raw) as Record<string, number>;
        lastPet = Math.max(lastPet, map[instanceId] || 0);
      }
    } catch {
      // ignore
    }
    const now = Date.now();
    if (now - lastPet < PET_COOLDOWN_MS) {
      const waitMin = Math.ceil((PET_COOLDOWN_MS - (now - lastPet)) / 60000);
      return {
        success: false,
        beast: beasts[idx],
        message: `Đợi ${waitMin} phút.`,
        gold: 0,
      };
    }

    beasts[idx].bond = Math.min(100, beasts[idx].bond + 2);
    const gold = PET_GOLD_REWARD;
    if (gold > 0) {
      const resources = this.getResources();
      resources.gold += gold;
      this.saveResources(resources);
    }
    this.saveBeasts(beasts);
    memoryPetCooldown[instanceId] = now;
    try {
      storageSet(STORAGE_KEY_PET_COOLDOWN, JSON.stringify(memoryPetCooldown));
    } catch {
      // ignore
    }
    return {
      success: true,
      beast: beasts[idx],
      gold,
      message: gold > 0
        ? `+${gold} vàng`
        : `Thân mật ${beasts[idx].bond}%.`,
    };
  },

  addGold(amount: number): void {
    if (amount <= 0) return;
    const res = this.getResources();
    res.gold += Math.round(amount);
    this.saveResources(res);
  },

  addFoodBait(amount: number): void {
    if (amount <= 0) return;
    const res = this.getResources();
    res.foodBait += Math.round(amount);
    this.saveResources(res);
  },

  applyBattlePayout(payout: BattlePayout): void {
    const res = this.getResources();
    res.gold += payout.gold;
    res.gems += payout.gems;
    res.shards += payout.shards;
    res.foodBait += payout.food;
    this.saveResources(res);
  },

  // Evolve Beast
  evolveBeast(instanceId: string): { success: boolean; beast?: PlayerBeast; message: string } {
    const beasts = this.getBeasts();
    const idx = beasts.findIndex((b) => b.instanceId === instanceId);
    if (idx === -1) return { success: false, message: 'Không tìm thấy thần thú' };

    const currentBeast = beasts[idx];
    const species = BEAST_CATALOG[currentBeast.speciesId];
    if (!species || !species.evolvesTo) {
      return { success: false, message: 'Đã tiến hóa tối đa.' };
    }

    const reqLevel = species.evolveLevel || 16;
    if (currentBeast.level < reqLevel) {
      return { success: false, message: `Cần Lv.${reqLevel}.` };
    }

    const nextSpecies = BEAST_CATALOG[species.evolvesTo];
    if (!nextSpecies) return { success: false, message: 'Không tìm thấy dữ liệu tiến hóa' };

    const goldCost = evolveGoldCost(reqLevel);
    const shardCost = evolveShardCost(species.rarity);
    const resources = this.getResources();
    if (resources.gold < goldCost) {
      return { success: false, message: `Cần ${goldCost} vàng.` };
    }
    if (resources.shards < shardCost) {
      return { success: false, message: `Cần ${shardCost} mảnh.` };
    }
    resources.gold -= goldCost;
    resources.shards -= shardCost;
    this.saveResources(resources);

    currentBeast.speciesId = nextSpecies.id;
    // Preserve custom nickname if user renamed their pet, otherwise use next form's name
    if (!currentBeast.nickname || currentBeast.nickname === species.name) {
      currentBeast.nickname = nextSpecies.name;
    }
    currentBeast.equippedSkillIds = nextSpecies.skills.map((s) => s.id);
    // Recalculate max/current HP for evolved form
    const newMaxHp = Math.round(nextSpecies.baseStats.hp * (1 + (currentBeast.level - 1) * 0.04) * (1 + (currentBeast.stars - 1) * 0.15));
    currentBeast.currentHp = newMaxHp;

    this.saveBeasts(beasts);

    return {
      success: true,
      beast: currentBeast,
      message: `→ ${nextSpecies.name}`,
    };
  },

  forgeRune(rune: SpiritRuneType): { success: boolean; message: string; resources?: UserResources } {
    const cfg = SPIRIT_RUNE_CONFIG[rune];
    if (!cfg) return { success: false, message: 'Không rèn được.' };
    const res = this.getResources();
    if (res.gold < FORGE_RUNE_COST.gold || res.shards < FORGE_RUNE_COST.shards) {
      return { success: false, message: `Cần ${FORGE_RUNE_COST.gold} vàng · ${FORGE_RUNE_COST.shards} mảnh.` };
    }
    res.gold -= FORGE_RUNE_COST.gold;
    res.shards -= FORGE_RUNE_COST.shards;
    const stock = { ...DEFAULT_RUNE_STOCK, ...(res.runeStock || {}) };
    stock[rune] += 1;
    res.runeStock = stock;
    this.saveResources(res);
    return { success: true, message: `Rèn ${cfg.label}`, resources: res };
  },

  equipRune(instanceId: string, rune: SpiritRuneType): { success: boolean; beast?: PlayerBeast; message: string } {
    const beasts = this.getBeasts();
    const idx = beasts.findIndex((b) => b.instanceId === instanceId);
    if (idx === -1) return { success: false, message: 'Không tìm thấy thần thú' };

    const res = this.getResources();
    const stock = { ...DEFAULT_RUNE_STOCK, ...(res.runeStock || {}) };
    const current = beasts[idx].equippedRune;
    if (current === rune) {
      beasts[idx].equippedRune = undefined;
      stock[rune] += 1;
      res.runeStock = stock;
      this.saveBeasts(beasts);
      this.saveResources(res);
      return { success: true, beast: beasts[idx], message: `Tháo ${SPIRIT_RUNE_CONFIG[rune].label}` };
    }
    if (stock[rune] < 1) {
      return { success: false, message: `Hết ${SPIRIT_RUNE_CONFIG[rune].label}. Rèn thêm.` };
    }
    if (current) stock[current] += 1;
    stock[rune] -= 1;
    beasts[idx].equippedRune = rune;
    res.runeStock = stock;
    this.saveBeasts(beasts);
    this.saveResources(res);

    return {
      success: true,
      beast: beasts[idx],
      message: SPIRIT_RUNE_CONFIG[rune].label,
    };
  },

  // Buy from Shard Shop
  buyFromShardShop(speciesId: string): { success: boolean; message: string } {
    const species = BEAST_CATALOG[speciesId];
    if (species && SHARD_SHOP_COST_BY_RARITY[species.rarity] == null) {
      return { success: false, message: 'Thần thoại không đổi mảnh.' };
    }
    const item = SHARD_SHOP_CATALOG.find((i) => i.speciesId === speciesId);
    if (!item) return { success: false, message: 'Vật phẩm không tồn tại' };

    const resources = this.getResources();
    const beasts = this.getBeasts();
    const targetLine = getEvolutionLine(speciesId);
    if (beasts.some((beast) => targetLine.includes(beast.speciesId))) {
      return { success: false, message: 'Đã sở hữu thần thú cùng nhánh tiến hóa.' };
    }
    if (resources.shards < item.shardsCost) {
      return { success: false, message: `Cần ${item.shardsCost} mảnh.` };
    }

    resources.shards -= item.shardsCost;
    const newBeast = createStarterBeast(speciesId);
    beasts.push(newBeast);

    this.saveBeasts(beasts);
    this.saveResources(resources);

    return {
      success: true,
      message: `Nhận ${item.label}`,
    };
  },

  // Pedestal & Arena 3D Cosmetics Inventory
  getUnlockedPedestals(): PedestalSkinId[] {
    try {
      const raw = storageGet(STORAGE_KEY_PEDESTALS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const valid = parsed.filter((id): id is PedestalSkinId => id in PEDESTAL_CATALOG);
          if (!valid.includes('stone_moss')) valid.unshift('stone_moss');
          return valid;
        }
      }
    } catch {
      // ignore
    }
    return ['stone_moss'];
  },

  getEquippedPedestal(): PedestalSkinId {
    try {
      const raw = storageGet(STORAGE_KEY_EQUIPPED_PEDESTAL) as PedestalSkinId | null;
      if (raw && raw in PEDESTAL_CATALOG && this.getUnlockedPedestals().includes(raw)) {
        return raw;
      }
    } catch {
      // ignore
    }
    return 'stone_moss';
  },

  equipPedestal(skinId: PedestalSkinId): { success: boolean; message: string } {
    if (!(skinId in PEDESTAL_CATALOG)) return { success: false, message: 'Bục đứng không tồn tại.' };
    if (!this.getUnlockedPedestals().includes(skinId)) {
      return { success: false, message: 'Chưa mở khóa bục đứng này trong Gacha.' };
    }
    storageSet(STORAGE_KEY_EQUIPPED_PEDESTAL, skinId);
    return { success: true, message: `Đã trang bị ${PEDESTAL_CATALOG[skinId].name}` };
  },

  getUnlockedArenas(): ArenaSkinId[] {
    try {
      const raw = storageGet(STORAGE_KEY_ARENAS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const valid = parsed.filter((id): id is ArenaSkinId => id in ARENA_SKIN_CATALOG);
          if (!valid.includes('meadow_glade')) valid.unshift('meadow_glade');
          return valid;
        }
      }
    } catch {
      // ignore
    }
    return ['meadow_glade'];
  },

  getEquippedArena(): ArenaSkinId {
    try {
      const raw = storageGet(STORAGE_KEY_EQUIPPED_ARENA) as ArenaSkinId | null;
      if (raw && raw in ARENA_SKIN_CATALOG && this.getUnlockedArenas().includes(raw)) {
        return raw;
      }
    } catch {
      // ignore
    }
    return 'meadow_glade';
  },

  equipArena(arenaId: ArenaSkinId): { success: boolean; message: string } {
    if (!(arenaId in ARENA_SKIN_CATALOG)) return { success: false, message: 'Sàn đấu không tồn tại.' };
    if (!this.getUnlockedArenas().includes(arenaId)) {
      return { success: false, message: 'Chưa mở khóa sàn đấu này trong Gacha.' };
    }
    storageSet(STORAGE_KEY_EQUIPPED_ARENA, arenaId);
    return { success: true, message: `Đã trang bị ${ARENA_SKIN_CATALOG[arenaId].name}` };
  },

  applyCosmeticDrop(item: CosmeticItemDef): CosmeticPullResult {
    const res = this.getResources();
    if (item.category === 'pedestal' && item.pedestalId) {
      const unlocked = this.getUnlockedPedestals();
      if (!unlocked.includes(item.pedestalId)) {
        const next = [...unlocked, item.pedestalId];
        storageSet(STORAGE_KEY_PEDESTALS, JSON.stringify(next));
        return { item, isNew: true, shardsReceived: 0, goldReceived: 0 };
      }
    } else if (item.category === 'arena' && item.arenaId) {
      const unlocked = this.getUnlockedArenas();
      if (!unlocked.includes(item.arenaId)) {
        const next = [...unlocked, item.arenaId];
        storageSet(STORAGE_KEY_ARENAS, JSON.stringify(next));
        return { item, isNew: true, shardsReceived: 0, goldReceived: 0 };
      }
    } else if (item.category === 'habitat' && item.habitatBiomeId) {
      const unlocked = this.getUnlockedBiomes();
      if (!unlocked.includes(item.habitatBiomeId)) {
        const next = [...unlocked, item.habitatBiomeId];
        storageSet(STORAGE_KEY_BIOMES, JSON.stringify(next));
        return { item, isNew: true, shardsReceived: 0, goldReceived: 0 };
      }
      const levels = this.getBiomeLevels();
      const curLv = levels[item.habitatBiomeId] || 1;
      if (curLv < 5) {
        levels[item.habitatBiomeId] = curLv + 1;
        storageSet(STORAGE_KEY_BIOME_LV, JSON.stringify(levels));
        return {
          item,
          isNew: false,
          upgradedHabitatLevel: curLv + 1,
          shardsReceived: 0,
          goldReceived: 0,
        };
      }
    }

    // Duplicate conversion into Shards & Gold
    res.shards += item.shardValueOnDuplicate;
    res.gold += item.goldValueOnDuplicate;
    this.saveResources(res);
    return {
      item,
      isNew: false,
      shardsReceived: item.shardValueOnDuplicate,
      goldReceived: item.goldValueOnDuplicate,
    };
  },

  pullCosmeticGacha(pullCount: 1 | 10): { success: boolean; pulls: CosmeticPullResult[]; message: string } {
    const cost = pullCount === 1 ? COSMETIC_GACHA_BANNER.COST_1X : COSMETIC_GACHA_BANNER.COST_10X;
    const resources = this.getResources();
    if (resources.gems < cost) {
      return {
        success: false,
        pulls: [],
        message: `Cần ${cost}💎 (còn ${resources.gems}).`,
      };
    }
    resources.gems -= cost;
    this.saveResources(resources);

    const results: CosmeticPullResult[] = [];
    for (let i = 0; i < pullCount; i += 1) {
      const guaranteedEpicPlus =
        pullCount === 10 &&
        i === pullCount - 1 &&
        !results.some((r) => ['Epic', 'Legendary', 'Mythic'].includes(r.item.rarity));
      const item = rollCosmeticGachaItem(Math.random, guaranteedEpicPlus ? 'Epic' : undefined);
      results.push(this.applyCosmeticDrop(item));
    }
    return {
      success: true,
      pulls: results,
      message: `Quay Kiến Trúc thành công x${pullCount}!`,
    };
  },

  // Gacha Pull Logic
  pullGacha(pullCount: 1 | 10): {
    success: boolean;
    pulls: GachaPullResult[];
    bonusRelics?: CosmeticPullResult[];
    message: string;
  } {
    const cost = pullCount === 1 ? GACHA_BANNER.COST_1X : GACHA_BANNER.COST_10X;
    const resources = this.getResources();

    if (resources.gems < cost) {
      return {
        success: false,
        pulls: [],
        message: `Cần ${cost}💎 (còn ${resources.gems}).`,
      };
    }

    let pity = this.getPity();
    const existingBeasts = this.getBeasts();
    const results: GachaPullResult[] = [];
    const gachaPools = new Map<BeastRarity, ReturnType<typeof getGachaEligibleSpecies>>(
      (['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'] as BeastRarity[]).map((rarity) => [rarity, getGachaEligibleSpecies(rarity)]),
    );

    const featuredIds = getLiveOpsFeature().speciesIds;

    if ([...gachaPools.values()].every((pool) => pool.length === 0)) {
      return { success: false, pulls: [], message: 'Chưa có thú phù hợp để triệu hồi.' };
    }

    const rolls: { rarity: BeastRarity; species: NonNullable<ReturnType<typeof pickGachaSpecies>>; variant: BeastVariant }[] = [];
    let nextPity = pity;
    for (let i = 0; i < pullCount; i += 1) {
      nextPity += 1;
      let targetRarity: BeastRarity;
      if (nextPity >= GACHA_BANNER.PITY_TARGET) {
        targetRarity = Math.random() * 100 < GACHA_BANNER.PITY_MYTHIC_CHANCE_PERCENT ? 'Mythic' : 'Legendary';
        nextPity = 0;
      } else {
        targetRarity = getGachaRarityForRoll(Math.random() * 100);
        if (targetRarity === 'Mythic' || targetRarity === 'Legendary') nextPity = 0;
      }
      const pool = gachaPools.get(targetRarity) ?? [];
      if (!pool.length) {
        const availableRarities = (['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'] as BeastRarity[]).filter((rarity) => gachaPools.get(rarity)?.length);
        const rarityOrder: BeastRarity[] = ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'];
        const targetRank = rarityOrder.indexOf(targetRarity);
        const replacementRarity = availableRarities.find((rarity) => rarityOrder.indexOf(rarity) >= targetRank) ?? availableRarities[availableRarities.length - 1];
        const replacementPool = gachaPools.get(replacementRarity) ?? [];
        const species = replacementPool[Math.floor(Math.random() * replacementPool.length)];
        if (!species) return { success: false, pulls: [], message: 'Chưa có thú phù hợp để triệu hồi.' };
        rolls.push({ rarity: species.rarity, species, variant: rollGachaVariant(species.rarity, Math.random()) });
        continue;
      }
      const species = pickGachaSpecies(targetRarity, featuredIds);
      if (!species) return { success: false, pulls: [], message: 'Chưa có thú phù hợp để triệu hồi.' };
      rolls.push({ rarity: targetRarity, species, variant: rollGachaVariant(targetRarity, Math.random()) });
    }

    resources.gems -= cost;
    pity = nextPity;

    for (const roll of rolls) {
      const chosenSpecies = roll.species;
      const variant = roll.variant;

      const isShiny = variant === 'shiny';
      // Find existing beast either with matching speciesId OR in the same evolution line
      const targetLine = getEvolutionLine(chosenSpecies.id);
      const existingBeast = existingBeasts.find((b) => targetLine.includes(b.speciesId));
      const hasDuplicate = Boolean(existingBeast);

      if (hasDuplicate && existingBeast) {
        // If pulled roll has a special variant and the current pet is normal, upgrade the owned pet!
        if (variant !== 'normal' && (!existingBeast.variant || existingBeast.variant === 'normal')) {
          existingBeast.variant = variant;
          if (isShiny) existingBeast.isShiny = true;
        }

        const shardsAmt = DUPLICATE_SHARD_BY_RARITY[chosenSpecies.rarity];
        resources.shards += shardsAmt;

        const dummyBeast = createStarterBeast(chosenSpecies.id, undefined, variant);
        dummyBeast.isShiny = isShiny;

        results.push({
          beast: dummyBeast,
          species: chosenSpecies,
          isNew: false,
          shardsReceived: shardsAmt,
        });
      } else {
        const newBeast = createStarterBeast(chosenSpecies.id, undefined, variant);
        newBeast.isShiny = isShiny;
        existingBeasts.push(newBeast);

        results.push({
          beast: newBeast,
          species: chosenSpecies,
          isNew: true,
          shardsReceived: 0,
        });
      }
    }

    this.savePity(pity);
    this.saveBeasts(existingBeasts);
    this.saveResources(resources);

    // Bonus Relic Drops (Pedestal / Arena / Habitat) alongside Beast Summons
    const bonusRelics: CosmeticPullResult[] = [];
    let droppedCount = 0;
    for (let i = 0; i < results.length; i += 1) {
      const mustDrop =
        pullCount === 10 &&
        results.length - i <= COSMETIC_GACHA_BANNER.BEAST_10X_MIN_BONUS_DROPS - droppedCount;
      const rolledDrop = Math.random() * 100 < COSMETIC_GACHA_BANNER.BEAST_PULL_BONUS_CHANCE_PERCENT;
      if (mustDrop || rolledDrop) {
        droppedCount += 1;
        const item = rollCosmeticGachaItem(Math.random);
        const applied = this.applyCosmeticDrop(item);
        bonusRelics.push(applied);
        results[i].bonusRelic = {
          id: applied.item.id,
          category: applied.item.category,
          name: applied.item.name,
          rarity: applied.item.rarity,
          icon: applied.item.icon,
          cssColor: applied.item.cssColor,
          isNew: applied.isNew,
          upgradedHabitatLevel: applied.upgradedHabitatLevel,
          shardsReceived: applied.shardsReceived,
          goldReceived: applied.goldReceived,
        };
      }
    }

    return {
      success: true,
      pulls: results,
      bonusRelics,
      message: `Triệu hồi thành công x${pullCount}!`,
    };
  },
};
