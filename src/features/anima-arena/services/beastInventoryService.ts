import type { PlayerBeast, GachaPullResult, BeastRarity, BeastVariant, SpiritRuneType } from '../types/beast.types';
import { BEAST_CATALOG, GACHA_BANNER, SHARD_SHOP_CATALOG } from './beastCatalog';

export const SPIRIT_RUNE_CONFIG: Record<
  SpiritRuneType,
  { id: SpiritRuneType; label: string; icon: string; bonusDesc: string; color: string }
> = {
  fury: {
    id: 'fury',
    label: 'Cổ Ngữ Cuồng Nộ',
    icon: '🔥',
    bonusDesc: '+25% Sức Tấn Công (ATK) & +10% Bạo Kích',
    color: '#f97316',
  },
  swift: {
    id: 'swift',
    label: 'Cổ Ngữ Thần Tốc',
    icon: '⚡',
    bonusDesc: '+22 Tốc Độ (SPD) giành lượt ATB siêu tốc',
    color: '#eab308',
  },
  vitality: {
    id: 'vitality',
    label: 'Cổ Ngữ Bất Diệt',
    icon: '🛡️',
    bonusDesc: '+25% Sinh Lực Tối Đa (HP) & +15% Phòng Thủ',
    color: '#22c55e',
  },
  vampire: {
    id: 'vampire',
    label: 'Cổ Ngữ Huyết Nguyệt',
    icon: '🩸',
    bonusDesc: '+15% Hút Máu toàn bộ đòn đánh & +10% ATK',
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

export type HabitatBiomeId = 'forest' | 'volcano' | 'ocean' | 'thunder';

export const HABITAT_UNLOCK_COST: Record<HabitatBiomeId, { gold: number; gems: number; label: string }> = {
  forest: { gold: 0, gems: 0, label: 'Chuồng Rừng Linh Mộc' },
  volcano: { gold: 1800, gems: 0, label: 'Chuồng Hỏa Sơn' },
  ocean: { gold: 2500, gems: 80, label: 'Chuồng Thủy Cung' },
  thunder: { gold: 3500, gems: 150, label: 'Chuồng Đảo Thiên Lôi' },
};

export interface UserResources {
  gems: number;
  gold: number;
  shards: number;
  foodBait: number;
}

const DEFAULT_RESOURCES: UserResources = {
  gems: 1500,
  gold: 10000,
  shards: 80,
  foodBait: 25,
};

let memoryBeasts: PlayerBeast[] | null = null;
let memoryResources: UserResources | null = null;
let memoryTeamIds: string[] | null = null;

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

export const beastInventoryService = {
  // Load beasts
  getBeasts(): PlayerBeast[] {
    if (memoryBeasts && memoryBeasts.length > 0) {
      return [...memoryBeasts];
    }
    try {
      if (typeof localStorage !== 'undefined') {
        const data = localStorage.getItem(STORAGE_KEY_BEASTS);
        if (data) {
          const parsed = JSON.parse(data);
          if (Array.isArray(parsed) && parsed.length > 0) {
            memoryBeasts = parsed;
            return parsed;
          }
        }
      }
    } catch {
      // ignore
    }
    const starter1 = createStarterBeast('ember_lizard', 'Tiểu Hỏa Tích');
    const starter2 = createStarterBeast('aqua_turtle', 'Tiểu Thủy Quy');
    const starter3 = createStarterBeast('rabbit_moon', 'Tiểu Ngọc Thố');
    this.saveBeasts([starter1, starter2, starter3]);
    return [starter1, starter2, starter3];
  },

  saveBeasts(beasts: PlayerBeast[]): void {
    memoryBeasts = [...beasts];
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_BEASTS, JSON.stringify(beasts));
      }
    } catch {
      // ignore
    }
  },

  // Resources
  getResources(): UserResources {
    if (memoryResources) return { ...memoryResources };
    try {
      if (typeof localStorage !== 'undefined') {
        const data = localStorage.getItem(STORAGE_KEY_RESOURCES);
        if (data) {
          const parsed = JSON.parse(data);
          memoryResources = parsed;
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    this.saveResources(DEFAULT_RESOURCES);
    return DEFAULT_RESOURCES;
  },

  saveResources(resources: UserResources): void {
    memoryResources = { ...resources };
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_RESOURCES, JSON.stringify(resources));
      }
    } catch {
      // ignore
    }
  },

  // Active 3v3 Team (Array of 3 instanceIds)
  getActiveTeam(): PlayerBeast[] {
    const beasts = this.getBeasts();
    let teamIds: string[] = [];
    if (memoryTeamIds && memoryTeamIds.length > 0) {
      teamIds = memoryTeamIds;
    } else {
      try {
        if (typeof localStorage !== 'undefined') {
          const data = localStorage.getItem(STORAGE_KEY_TEAM);
          if (data) teamIds = JSON.parse(data);
        }
      } catch {
        // ignore
      }
    }

    let team = beasts.filter((b) => teamIds.includes(b.instanceId));
    if (team.length < 3) {
      for (const b of beasts) {
        if (!team.some((t) => t.instanceId === b.instanceId)) {
          team.push(b);
          if (team.length >= 3) break;
        }
      }
      this.saveActiveTeam(team.map((b) => b.instanceId));
    }
    return team;
  },

  saveActiveTeam(instanceIds: string[]): void {
    memoryTeamIds = [...instanceIds];
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_TEAM, JSON.stringify(instanceIds));
      }
    } catch {
      // ignore
    }
  },

  // Pity
  getPity(): number {
    try {
      return parseInt(localStorage.getItem(STORAGE_KEY_PITY) || '0', 10);
    } catch {
      return 0;
    }
  },

  savePity(pity: number): void {
    try {
      localStorage.setItem(STORAGE_KEY_PITY, pity.toString());
    } catch {
      // ignore
    }
  },

  // Habitat Biomes Unlock & Upgrade Economy (Starts with only 'forest' unlocked!)
  getUnlockedBiomes(): HabitatBiomeId[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_BIOMES);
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
      return { success: true, message: 'Chuồng này đã được mở khóa!', unlocked };
    }
    const cost = HABITAT_UNLOCK_COST[biome];
    const res = this.getResources();
    if (res.gold < cost.gold || res.gems < cost.gems) {
      return {
        success: false,
        message: `Cần ${cost.gold} 🪙 Vàng${cost.gems > 0 ? ` + ${cost.gems} 💎 Kim Cương` : ''} để mở khóa [${cost.label}]!`,
        unlocked,
      };
    }
    res.gold -= cost.gold;
    res.gems -= cost.gems;
    this.saveResources(res);
    const next = [...unlocked, biome];
    try {
      localStorage.setItem(STORAGE_KEY_BIOMES, JSON.stringify(next));
    } catch {
      // ignore
    }
    return {
      success: true,
      message: `🎉 Đã mở khóa thành công [${cost.label}]! Sản lượng AFK và sức chứa linh thú được mở rộng!`,
      unlocked: next,
    };
  },

  getBiomeLevels(): Record<HabitatBiomeId, number> {
    const defaults: Record<HabitatBiomeId, number> = { forest: 1, volcano: 1, ocean: 1, thunder: 1 };
    try {
      const raw = localStorage.getItem(STORAGE_KEY_BIOME_LV);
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
      return { success: false, level: curLv, message: 'Chuồng Sinh Thái đã đạt Cấp tối đa (Lv.5)!' };
    }
    const costGold = curLv * 800;
    const res = this.getResources();
    if (res.gold < costGold) {
      return { success: false, level: curLv, message: `Cần ${costGold} 🪙 Vàng để nâng cấp Chuồng lên Lv.${curLv + 1}!` };
    }
    res.gold -= costGold;
    this.saveResources(res);
    levels[biome] = curLv + 1;
    try {
      localStorage.setItem(STORAGE_KEY_BIOME_LV, JSON.stringify(levels));
    } catch {
      // ignore
    }
    return {
      success: true,
      level: levels[biome],
      message: `🏡 Chuồng Sinh Thái đã nâng lên Cấp ${levels[biome]} (+25% Sản lượng AFK & mở rộng sức chứa)!`,
    };
  },

  // Campaign Stage Sequential Progression (Starts at Stage 0 = Ải 1)
  getUnlockedStageIdx(): number {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_STAGE_PROGRESS);
      return raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
    } catch {
      return 0;
    }
  },

  unlockStageIdx(stageIdx: number): number {
    const currentMax = this.getUnlockedStageIdx();
    const nextMax = Math.max(currentMax, stageIdx);
    try {
      localStorage.setItem(STORAGE_KEY_STAGE_PROGRESS, String(nextMax));
    } catch {
      // ignore
    }
    return nextMax;
  },

  // AFK Habitat Rewards (Collect Gold & Food while away, scaled by unlocked habitats & levels)
  collectAfkHabitatRewards(): { gold: number; food: number; hours: number } {
    const now = Date.now();
    let lastTime = now - 3600 * 1000 * 2; // default 2 hours ago
    try {
      const stored = localStorage.getItem(STORAGE_KEY_AFK_TIME);
      if (stored) lastTime = parseInt(stored, 10);
    } catch {
      // ignore
    }

    const unlocked = this.getUnlockedBiomes();
    const levels = this.getBiomeLevels();
    const totalBiomeMultiplier = unlocked.reduce((acc, bKey) => acc + (1 + ((levels[bKey] || 1) - 1) * 0.25), 0);

    const elapsedHours = Math.min(8, Math.max(0.15, (now - lastTime) / (3600 * 1000)));
    const goldEarned = Math.round(elapsedHours * 380 * totalBiomeMultiplier);
    const foodEarned = Math.max(1, Math.round(elapsedHours * 2 * totalBiomeMultiplier));

    const res = this.getResources();
    res.gold += goldEarned;
    res.foodBait += foodEarned;
    this.saveResources(res);

    try {
      localStorage.setItem(STORAGE_KEY_AFK_TIME, now.toString());
    } catch {
      // ignore
    }

    return { gold: goldEarned, food: foodEarned, hours: parseFloat(elapsedHours.toFixed(1)) };
  },

  // Level Up / Train
  trainBeast(instanceId: string): { success: boolean; beast?: PlayerBeast; message: string } {
    const beasts = this.getBeasts();
    const idx = beasts.findIndex((b) => b.instanceId === instanceId);
    if (idx === -1) return { success: false, message: 'Không tìm thấy thần thú' };

    const resources = this.getResources();
    const goldCost = beasts[idx].level * 150;
    if (resources.gold < goldCost) {
      return { success: false, message: `Cần ${goldCost} Vàng để nâng cấp!` };
    }

    resources.gold -= goldCost;
    beasts[idx].level += 1;
    beasts[idx].bond = Math.min(100, beasts[idx].bond + 2);

    this.saveBeasts(beasts);
    this.saveResources(resources);

    return {
      success: true,
      beast: beasts[idx],
      message: `Thần thú đã lên Cấp ${beasts[idx].level}! Chỉ số tăng +4%`,
    };
  },

  // Star-Up Breakthrough (1 to 5 Stars using Soul Shards)
  starUpBeast(instanceId: string): { success: boolean; beast?: PlayerBeast; message: string } {
    const beasts = this.getBeasts();
    const idx = beasts.findIndex((b) => b.instanceId === instanceId);
    if (idx === -1) return { success: false, message: 'Không tìm thấy thần thú' };

    const currentBeast = beasts[idx];
    if (currentBeast.stars >= 5) {
      return { success: false, message: 'Thần thú đã đạt tối đa 5⭐ Hoàng Kim!' };
    }

    const costShards = currentBeast.stars * 20; // 20, 40, 60, 80 shards
    const resources = this.getResources();
    if (resources.shards < costShards) {
      return { success: false, message: `Cần ${costShards} Mảnh Tinh Hồn để đột phá (Bạn có: ${resources.shards})` };
    }

    resources.shards -= costShards;
    currentBeast.stars += 1;

    this.saveBeasts(beasts);
    this.saveResources(resources);

    return {
      success: true,
      beast: currentBeast,
      message: `🌟 Đột Phá Thành Công! Thần thú đạt ${currentBeast.stars}⭐ (+15% toàn chỉ số)!`,
    };
  },

  // Feed with bait
  feedBeast(instanceId: string): { success: boolean; beast?: PlayerBeast; message: string } {
    const beasts = this.getBeasts();
    const idx = beasts.findIndex((b) => b.instanceId === instanceId);
    if (idx === -1) return { success: false, message: 'Không tìm thấy thần thú' };

    const resources = this.getResources();
    if (resources.foodBait < 1) {
      return { success: false, message: 'Đã hết Thức Ăn! Hãy thu hoạch chuồng hoặc chiến đấu.' };
    }

    resources.foodBait -= 1;
    beasts[idx].bond = Math.min(100, beasts[idx].bond + 5);

    this.saveBeasts(beasts);
    this.saveResources(resources);

    return {
      success: true,
      beast: beasts[idx],
      message: `Độ thân mật đạt ${beasts[idx].bond}%! Thưởng chỉ số gia tăng.`,
    };
  },

  // Evolve Beast
  evolveBeast(instanceId: string): { success: boolean; beast?: PlayerBeast; message: string } {
    const beasts = this.getBeasts();
    const idx = beasts.findIndex((b) => b.instanceId === instanceId);
    if (idx === -1) return { success: false, message: 'Không tìm thấy thần thú' };

    const currentBeast = beasts[idx];
    const species = BEAST_CATALOG[currentBeast.speciesId];
    if (!species || !species.evolvesTo) {
      return { success: false, message: 'Thần thú này đã đạt hình thái tối thượng!' };
    }

    const reqLevel = species.evolveLevel || 16;
    if (currentBeast.level < reqLevel) {
      return { success: false, message: `Cần đạt Cấp ${reqLevel} để tiến hóa (hiện tại: Lv.${currentBeast.level})` };
    }

    const nextSpecies = BEAST_CATALOG[species.evolvesTo];
    if (!nextSpecies) return { success: false, message: 'Không tìm thấy dữ liệu tiến hóa' };

    currentBeast.speciesId = nextSpecies.id;
    currentBeast.nickname = nextSpecies.name;
    currentBeast.equippedSkillIds = nextSpecies.skills.map((s) => s.id);

    this.saveBeasts(beasts);

    return {
      success: true,
      beast: currentBeast,
      message: `🎉 Chúc mừng! Thần thú đã tiến hóa thành [${nextSpecies.name}]!`,
    };
  },

  // Equip Spirit Rune (Cổ Ngữ Linh Hồn)
  equipRune(instanceId: string, rune: SpiritRuneType): { success: boolean; beast?: PlayerBeast; message: string } {
    const beasts = this.getBeasts();
    const idx = beasts.findIndex((b) => b.instanceId === instanceId);
    if (idx === -1) return { success: false, message: 'Không tìm thấy thần thú' };

    beasts[idx].equippedRune = rune;
    this.saveBeasts(beasts);
    const cfg = SPIRIT_RUNE_CONFIG[rune];

    return {
      success: true,
      beast: beasts[idx],
      message: `${cfg.icon} Đã khắc [${cfg.label}] cho [${beasts[idx].nickname}]: ${cfg.bonusDesc}!`,
    };
  },

  // Buy from Shard Shop
  buyFromShardShop(speciesId: string): { success: boolean; message: string } {
    const item = SHARD_SHOP_CATALOG.find((i) => i.speciesId === speciesId);
    if (!item) return { success: false, message: 'Vật phẩm không tồn tại' };

    const resources = this.getResources();
    if (resources.shards < item.shardsCost) {
      return { success: false, message: `Cần ${item.shardsCost} Mảnh Tinh Hồn (Bạn có: ${resources.shards})` };
    }

    resources.shards -= item.shardsCost;
    const beasts = this.getBeasts();
    const newBeast = createStarterBeast(speciesId);
    beasts.push(newBeast);

    this.saveBeasts(beasts);
    this.saveResources(resources);

    return {
      success: true,
      message: `🎉 Mở khóa thành công Thần Thú [${item.label}]!`,
    };
  },

  // Gacha Pull Logic
  pullGacha(pullCount: 1 | 10): { success: boolean; pulls: GachaPullResult[]; message: string } {
    const cost = pullCount === 1 ? GACHA_BANNER.COST_1X : GACHA_BANNER.COST_10X;
    const resources = this.getResources();

    if (resources.gems < cost) {
      return {
        success: false,
        pulls: [],
        message: `Không đủ Kim Cương! Cần ${cost} Kim Cương (Bạn có ${resources.gems}).`,
      };
    }

    resources.gems -= cost;
    let pity = this.getPity();
    const existingBeasts = this.getBeasts();
    const results: GachaPullResult[] = [];

    const speciesList = Object.values(BEAST_CATALOG);

    for (let i = 0; i < pullCount; i++) {
      pity += 1;
      let targetRarity: BeastRarity = 'Rare';

      // Check Hard Pity (Every 40 pulls = Mythic or Legendary guaranteed)
      if (pity >= GACHA_BANNER.PITY_TARGET) {
        targetRarity = Math.random() < 0.25 ? 'Mythic' : 'Legendary';
        pity = 0;
      } else {
        const roll = Math.random();
        if (roll < 0.03) {
          targetRarity = 'Mythic';
          pity = 0;
        } else if (roll < 0.12) {
          targetRarity = 'Legendary';
          pity = 0;
        } else if (roll < 0.40) {
          targetRarity = 'Epic';
        } else if (roll < 0.75) {
          targetRarity = 'Rare';
        } else {
          targetRarity = 'Common';
        }
      }

      let pool = speciesList.filter(
        (s) =>
          s.rarity === targetRarity ||
          (targetRarity === 'Mythic' && (s.rarity === 'UR' || s.rarity === 'Mythic')) ||
          (targetRarity === 'Legendary' && (s.rarity === 'SSR' || s.rarity === 'Legendary')) ||
          (targetRarity === 'Epic' && (s.rarity === 'SR' || s.rarity === 'Epic')) ||
          (targetRarity === 'Rare' && (s.rarity === 'R' || s.rarity === 'Rare'))
      );
      if (pool.length === 0) pool = speciesList;

      const chosenSpecies = pool[Math.floor(Math.random() * pool.length)];

      // Variant Roll
      let variant: BeastVariant = 'normal';
      const variantRoll = Math.random();
      if (targetRarity === 'Mythic' || variantRoll < 0.05) {
        variant = 'celestial';
      } else if (variantRoll < 0.12) {
        variant = 'shiny';
      } else if (variantRoll < 0.18) {
        variant = 'corrupted';
      } else if (variantRoll < 0.24) {
        variant = 'ancient';
      }

      const isShiny = variant === 'shiny';
      const hasDuplicate = existingBeasts.some((b) => b.speciesId === chosenSpecies.id);

      if (hasDuplicate) {
        const shardsAmt =
          chosenSpecies.rarity === 'Mythic' || chosenSpecies.rarity === 'UR'
            ? 60
            : chosenSpecies.rarity === 'Legendary' || chosenSpecies.rarity === 'SSR'
            ? 35
            : chosenSpecies.rarity === 'Epic' || chosenSpecies.rarity === 'SR'
            ? 18
            : 6;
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

    return {
      success: true,
      pulls: results,
      message: `Triệu hồi thành công x${pullCount}!`,
    };
  },
};
