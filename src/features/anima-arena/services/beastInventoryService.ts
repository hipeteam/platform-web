import type { PlayerBeast, GachaPullResult, BeastRarity } from '../types/beast.types';
import { BEAST_CATALOG, GACHA_BANNER } from './beastCatalog';

const STORAGE_KEY_BEASTS = 'anima_beasts_inventory_v1';
const STORAGE_KEY_RESOURCES = 'anima_beasts_resources_v1';
const STORAGE_KEY_PITY = 'anima_beasts_pity_count_v1';

export interface UserResources {
  gems: number;
  gold: number;
  shards: number;
  foodBait: number;
}

const DEFAULT_RESOURCES: UserResources = {
  gems: 1500, // Free starting gift for testing Gacha
  gold: 10000,
  shards: 50,
  foodBait: 20,
};

let memoryBeasts: PlayerBeast[] | null = null;
let memoryResources: UserResources | null = null;
let memoryPity: number | null = null;

// Create a starter beast
export function createStarterBeast(speciesId = 'ember_lizard', nickname?: string): PlayerBeast {
  const species = BEAST_CATALOG[speciesId] || BEAST_CATALOG.ember_lizard;
  return {
    instanceId: `beast_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    speciesId: species.id,
    nickname: nickname || species.name,
    level: 1,
    xp: 0,
    stars: 1,
    isShiny: false,
    bond: 20,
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
    // Default starter
    const starter = createStarterBeast('ember_lizard', 'Tiểu Hỏa Tích');
    this.saveBeasts([starter]);
    return [starter];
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
    try {
      const data = localStorage.getItem(STORAGE_KEY_RESOURCES);
      if (data) return JSON.parse(data);
    } catch {
      // ignore
    }
    this.saveResources(DEFAULT_RESOURCES);
    return DEFAULT_RESOURCES;
  },

  saveResources(resources: UserResources): void {
    try {
      localStorage.setItem(STORAGE_KEY_RESOURCES, JSON.stringify(resources));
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
    localStorage.setItem(STORAGE_KEY_PITY, pity.toString());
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

  // Feed with bait
  feedBeast(instanceId: string): { success: boolean; beast?: PlayerBeast; message: string } {
    const beasts = this.getBeasts();
    const idx = beasts.findIndex((b) => b.instanceId === instanceId);
    if (idx === -1) return { success: false, message: 'Không tìm thấy thần thú' };

    const resources = this.getResources();
    if (resources.foodBait < 1) {
      return { success: false, message: 'Đã hết Thức Ăn! Hãy chiến đấu để nhận thêm.' };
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
      let targetRarity: BeastRarity = 'R';

      // Check Hard Pity (Every 40 pulls = SSR or UR guaranteed)
      if (pity >= GACHA_BANNER.PITY_TARGET) {
        targetRarity = Math.random() < 0.2 ? 'UR' : 'SSR';
        pity = 0;
      } else {
        const roll = Math.random();
        if (roll < GACHA_BANNER.RATES.UR) {
          targetRarity = 'UR';
          pity = 0;
        } else if (roll < GACHA_BANNER.RATES.UR + GACHA_BANNER.RATES.SSR) {
          targetRarity = 'SSR';
          pity = 0;
        } else if (roll < GACHA_BANNER.RATES.UR + GACHA_BANNER.RATES.SSR + GACHA_BANNER.RATES.SR) {
          targetRarity = 'SR';
        } else {
          targetRarity = 'R';
        }
      }

      // Filter pool by rarity
      let pool = speciesList.filter((s) => s.rarity === targetRarity);
      if (pool.length === 0) pool = speciesList;

      const chosenSpecies = pool[Math.floor(Math.random() * pool.length)];

      // 5% chance to roll Shiny variant (or 100% if UR)
      const isShiny = targetRarity === 'UR' || Math.random() < 0.08;

      // Check if duplicate
      const hasDuplicate = existingBeasts.some((b) => b.speciesId === chosenSpecies.id);

      if (hasDuplicate) {
        // Give shards for star upgrade
        const shardsAmt = targetRarity === 'UR' ? 50 : targetRarity === 'SSR' ? 30 : targetRarity === 'SR' ? 15 : 5;
        resources.shards += shardsAmt;

        const dummyBeast = createStarterBeast(chosenSpecies.id);
        dummyBeast.isShiny = isShiny;

        results.push({
          beast: dummyBeast,
          species: chosenSpecies,
          isNew: false,
          shardsReceived: shardsAmt,
        });
      } else {
        const newBeast = createStarterBeast(chosenSpecies.id);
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
