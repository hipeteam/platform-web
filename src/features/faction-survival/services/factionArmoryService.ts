/**
 * Faction Survival Warfare — Pre-Match Armory & Loadout Service
 * Manages tactical items, player currency, equipped weapons, accessories, and battle loadout slots.
 */

import {
  hudIcons,
  tankSpriteSheets,
  rangerSpriteSheets,
  warriorSpriteSheets,
} from '../../faction-survival-art-prototype/art-prototype-assets';
import type { ActionType } from '../types/protocol';

export type ArmoryCategory = 'weapon' | 'accessory' | 'tactical' | 'medical' | 'consumable' | 'gear';

export interface ArmoryItemStats {
  damage?: number | string;
  speed?: string;
  range?: string;
  effect?: string;
  type?: string;
}

export interface ArmoryItem {
  id: string;
  nameVi: string;
  nameEn: string;
  descriptionVi: string;
  descriptionEn: string;
  costGold: number;
  iconUrl: string;
  actionType: ActionType;
  maxStack: number;
  category: ArmoryCategory;
  stats?: ArmoryItemStats;
}

export const ARMORY_CATALOG: readonly ArmoryItem[] = [
  // ==========================================
  // 🗡️ DANH MỤC 1: VŨ KHÍ CHÍNH (WEAPONS)
  // ==========================================
  {
    id: 'weapon_sword',
    nameVi: 'Kiếm Thép Hiệp Sĩ',
    nameEn: 'Knight Steelblade',
    descriptionVi: 'Chém hình nón 110°, sát thương 85, đẩy lùi nhẹ mục tiêu. Phù hợp càn quét bầy quái nhỏ.',
    descriptionEn: 'Sweeping 110° cone slash dealing 85 DMG with slight knockback. Great for clearing swarms.',
    costGold: 200,
    iconUrl: hudIcons.classWarrior.url,
    actionType: 'LIGHT_ATTACK',
    maxStack: 1,
    category: 'weapon',
    stats: {
      damage: 85,
      speed: '1.2s / đòn',
      range: 'Cận chiến (110°)',
      type: 'Vũ khí chém lan',
    },
  },
  {
    id: 'weapon_crossbow',
    nameVi: 'Nỏ Săn Huyết Thú',
    nameEn: 'Heavy Crossbow',
    descriptionVi: 'Bắn xuyên thấu 2 mục tiêu thẳng hàng, sát thương 140 từ cự ly an toàn 350px.',
    descriptionEn: 'Pierces 2 aligned targets dealing 140 DMG from safe 350px range.',
    costGold: 350,
    iconUrl: hudIcons.classRanger.url,
    actionType: 'RANGED_SHOT',
    maxStack: 1,
    category: 'weapon',
    stats: {
      damage: 140,
      speed: '1.8s / phát',
      range: '350px (Tầm xa)',
      type: 'Vũ khí xuyên thấu',
    },
  },
  {
    id: 'weapon_axe',
    nameVi: 'Rìu Chiến Đao Phủ',
    nameEn: 'Executioner Waraxe',
    descriptionVi: 'Sát thương bộc phá cực đại 185, phá hủy nhanh công sự và làm choáng kẻ địch 0.5s.',
    descriptionEn: 'Heavy 185 DMG cleave that shatters structures and stuns foes for 0.5s.',
    costGold: 400,
    iconUrl: hudIcons.classTank.url,
    actionType: 'HEAVY_STRIKE',
    maxStack: 1,
    category: 'weapon',
    stats: {
      damage: 185,
      speed: '2.0s / đòn',
      range: 'Cận chiến nặng',
      type: 'Vũ khí phá giáp & choáng',
    },
  },

  // ==========================================
  // 💍 DANH MỤC 2: PHỤ KIỆN BỊ ĐỘNG (ACCESSORIES)
  // ==========================================
  {
    id: 'acc_boots',
    nameVi: 'Giày Chiến Trận',
    nameEn: 'Boots of Swiftness',
    descriptionVi: '+15% Tốc độ di chuyển nội tại. Dễ dàng thả diều quái và né thoát các cú cào vồ.',
    descriptionEn: '+15% Movement speed. Easily kite swarms and dodge zombie leaps.',
    costGold: 250,
    iconUrl: hudIcons.rareCore.url,
    actionType: 'CHARGE',
    maxStack: 1,
    category: 'accessory',
    stats: {
      effect: '+15% Tốc độ chạy',
      type: 'Nội tại vĩnh viễn',
    },
  },
  {
    id: 'acc_spikes',
    nameVi: 'Giáp Gai Thép',
    nameEn: 'Spiked Cuirass',
    descriptionVi: 'Giảm 20% sát thương va chạm cận chiến nhận vào, phản lại 25 sát thương lên kẻ tấn công.',
    descriptionEn: 'Reduces melee damage taken by 20% and reflects 25 damage back to attackers.',
    costGold: 300,
    iconUrl: hudIcons.barricade.url,
    actionType: 'SHIELD_BLOCK',
    maxStack: 1,
    category: 'accessory',
    stats: {
      effect: '-20% Sát thương nhận, Phản 25 DMG',
      type: 'Nội tại vĩnh viễn',
    },
  },
  {
    id: 'acc_vampiric',
    nameVi: 'Huy Hiệu Hút Hồn',
    nameEn: 'Vampiric Sigil',
    descriptionVi: 'Hồi phục ngay lập tức 25 HP mỗi khi kết liễu một zombie hoặc người chơi phe địch.',
    descriptionEn: 'Instantly restores 25 HP upon slaying an infected zombie or rival player.',
    costGold: 350,
    iconUrl: hudIcons.cureSupplies.url,
    actionType: 'USE_POTION',
    maxStack: 1,
    category: 'accessory',
    stats: {
      effect: '+25 HP khi hạ gục mục tiêu',
      type: 'Nội tại vĩnh viễn',
    },
  },
  {
    id: 'acc_mask',
    nameVi: 'Mặt Nạ Kháng Thể',
    nameEn: 'Bio-Hazard Mask',
    descriptionVi: 'Giảm 50% tốc độ tích lũy chỉ số nhiễm độc Zombie khi ở trong vùng khí độc.',
    descriptionEn: 'Slows zombie infection buildup rate by 50% in poisonous zones.',
    costGold: 200,
    iconUrl: hudIcons.antidote.url,
    actionType: 'USE_ANTIDOTE',
    maxStack: 1,
    category: 'accessory',
    stats: {
      effect: '-50% Tốc độ lây nhiễm độc',
      type: 'Nội tại vĩnh viễn',
    },
  },

  // ==========================================
  // 🧪 DANH MỤC 3: Y TẾ HỒI PHỤC (MEDICAL - GỘP MÁU + HUYẾT THANH)
  // ==========================================
  {
    id: 'medkit_combat',
    nameVi: 'Túi Cứu Thương Tác Chiến',
    nameEn: 'Combat Medkit',
    descriptionVi: 'Hồi phục 250 HP và thanh tẩy 40% chỉ số nhiễm độc Zombie cùng lúc.',
    descriptionEn: 'Restores 250 HP and cleanses 40% zombie infection simultaneously.',
    costGold: 150,
    iconUrl: hudIcons.potion.url,
    actionType: 'USE_POTION',
    maxStack: 5,
    category: 'medical',
    stats: {
      effect: '+250 HP & -40% Nhiễm độc',
      type: 'Hồi phục đa năng',
    },
  },
  // Giữ lại potion_heal & antidote_vial cho tương thích ngược dữ liệu cũ
  {
    id: 'potion_heal',
    nameVi: 'Bình Máu Khẩn Cấp',
    nameEn: 'Emergency Potion',
    descriptionVi: 'Hồi phục ngay lập tức 250 HP trong giao tranh khẩn cấp.',
    descriptionEn: 'Instantly restores 250 HP in emergency skirmishes.',
    costGold: 100,
    iconUrl: hudIcons.potion.url,
    actionType: 'USE_POTION',
    maxStack: 5,
    category: 'medical',
    stats: {
      effect: '+250 HP tức thì',
      type: 'Hồi phục sinh lực',
    },
  },
  {
    id: 'antidote_vial',
    nameVi: 'Huyết Thanh Kháng Độc',
    nameEn: 'Purifying Antidote',
    descriptionVi: 'Giảm 40% chỉ số nhiễm độc Zombie và thanh tẩy hiệu ứng cào cắn.',
    descriptionEn: 'Reduces infection by 40% and purges zombie bite venom.',
    costGold: 120,
    iconUrl: hudIcons.antidote.url,
    actionType: 'USE_ANTIDOTE',
    maxStack: 5,
    category: 'medical',
    stats: {
      effect: '-40% Nhiễm độc tức thì',
      type: 'Giải độc sinh học',
    },
  },

  // ==========================================
  // 💣 DANH MỤC 4: CHIẾN THUẬT & CÔNG SỰ (TACTICAL)
  // ==========================================
  {
    id: 'spike_trap_kit',
    nameVi: 'Bẫy Chông Ngầm',
    nameEn: 'Spike Trap Kit',
    descriptionVi: 'Cài bẫy chông tàng hình, gây sát thương 100 và làm chậm đối thủ dẫm phải trong 1.5s.',
    descriptionEn: 'Arms a hidden spike trap that slows and deals 100 DMG to encroaching enemies.',
    costGold: 150,
    iconUrl: hudIcons.trapKit.url,
    actionType: 'PLACE_TRAP',
    maxStack: 3,
    category: 'tactical',
    stats: {
      damage: 100,
      effect: 'Làm chậm 1.5s',
      type: 'Bẫy kiểm soát',
    },
  },
  {
    id: 'explosive_bomb',
    nameVi: 'Lựu Đạn Nổ Phá Thành',
    nameEn: 'High-Explosive Grenade',
    descriptionVi: 'Gây sát thương diện rộng 250 DMG và hất văng quân địch trong bán kính nổ.',
    descriptionEn: 'Deals 250 AoE blast damage and knocks back approaching foes.',
    costGold: 200,
    iconUrl: hudIcons.bomb.url,
    actionType: 'HEAVY_STRIKE',
    maxStack: 2,
    category: 'tactical',
    stats: {
      damage: 250,
      effect: 'Nổ AoE & Hất tung',
      type: 'Vũ khí bộc phá',
    },
  },
  {
    id: 'repair_kit_siege',
    nameVi: 'Bộ Đồ Nghề Công Sự',
    nameEn: 'Fortification Repair Kit',
    descriptionVi: 'Gia cố và hồi máu 350 HP cho Căn cứ hoặc Rào chắn phòng thủ.',
    descriptionEn: 'Repairs and reinforces base fortifications and barricades by 350 HP.',
    costGold: 120,
    iconUrl: hudIcons.repairKit.url,
    actionType: 'REPAIR_STRUCTURE',
    maxStack: 3,
    category: 'tactical',
    stats: {
      effect: '+350 HP Căn cứ/Công sự',
      type: 'Sửa chữa phòng tuyến',
    },
  },
] as const;

export interface PlayerArmoryProfile {
  gold: number;
  inventory: Record<string, number>;
  equippedWeapon: string | null;
  equippedAccessory: string | null;
  equippedSlots: [string | null, string | null, string | null];
  totalMatchesPlayed: number;
  totalKills: number;
  lastDailyBonusClaimDate: string | null;
}

let memoryStore: Record<string, string> = {};

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getStorageItem(key: string): string | null {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key);
    }
  } catch {
    // ignore
  }
  return memoryStore[key] ?? null;
}

function setStorageItem(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
  } catch {
    // ignore
  }
  memoryStore[key] = value;
}

function removeStorageItem(key: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
  delete memoryStore[key];
}

const ARMORY_STORAGE_KEY = 'devnexus_fs_armory_profile';

const DEFAULT_PROFILE: PlayerArmoryProfile = {
  gold: 1000, // Tặng 1000 vàng khởi đầu
  inventory: {
    weapon_sword: 1,
    acc_boots: 1,
    medkit_combat: 3,
    potion_heal: 2,
    repair_kit_siege: 1,
  },
  equippedWeapon: 'weapon_sword',
  equippedAccessory: 'acc_boots',
  equippedSlots: ['medkit_combat', 'repair_kit_siege', null],
  totalMatchesPlayed: 0,
  totalKills: 0,
  lastDailyBonusClaimDate: null,
};

export const factionArmoryService = {
  resetForTesting(): void {
    removeStorageItem(ARMORY_STORAGE_KEY);
    memoryStore = {};
  },

  getProfile(): PlayerArmoryProfile {
    try {
      const raw = getStorageItem(ARMORY_STORAGE_KEY);
      if (!raw) {
        setStorageItem(ARMORY_STORAGE_KEY, JSON.stringify(DEFAULT_PROFILE));
        return { ...DEFAULT_PROFILE };
      }
      const parsed = JSON.parse(raw) as Partial<PlayerArmoryProfile>;
      return {
        gold: typeof parsed.gold === 'number' ? parsed.gold : DEFAULT_PROFILE.gold,
        inventory: parsed.inventory || { ...DEFAULT_PROFILE.inventory },
        equippedWeapon: typeof parsed.equippedWeapon === 'string' || parsed.equippedWeapon === null
          ? parsed.equippedWeapon
          : DEFAULT_PROFILE.equippedWeapon,
        equippedAccessory: typeof parsed.equippedAccessory === 'string' || parsed.equippedAccessory === null
          ? parsed.equippedAccessory
          : DEFAULT_PROFILE.equippedAccessory,
        equippedSlots: Array.isArray(parsed.equippedSlots) && parsed.equippedSlots.length === 3
          ? (parsed.equippedSlots as [string | null, string | null, string | null])
          : [...DEFAULT_PROFILE.equippedSlots],
        totalMatchesPlayed: parsed.totalMatchesPlayed ?? 0,
        totalKills: parsed.totalKills ?? 0,
        lastDailyBonusClaimDate: typeof parsed.lastDailyBonusClaimDate === 'string'
          ? parsed.lastDailyBonusClaimDate
          : null,
      };
    } catch {
      return { ...DEFAULT_PROFILE };
    }
  },

  saveProfile(profile: PlayerArmoryProfile): void {
    setStorageItem(ARMORY_STORAGE_KEY, JSON.stringify(profile));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('fs:armory-updated', { detail: profile }));
    }
  },

  buyItem(itemId: string, quantity = 1): { success: boolean; message: string; nextProfile: PlayerArmoryProfile } {
    const item = ARMORY_CATALOG.find((entry) => entry.id === itemId);
    const profile = factionArmoryService.getProfile();

    if (!item) {
      return { success: false, message: 'Vật phẩm không tồn tại trong danh mục.', nextProfile: profile };
    }

    const currentCount = profile.inventory[itemId] || 0;
    if (currentCount + quantity > item.maxStack) {
      return {
        success: false,
        message: `Đã đạt giới hạn tối đa (${item.maxStack}) cho vật phẩm ${item.nameVi}.`,
        nextProfile: profile,
      };
    }

    const totalCost = item.costGold * quantity;
    if (profile.gold < totalCost) {
      return {
        success: false,
        message: `Không đủ vàng! Cần ${totalCost} 🪙, bạn chỉ có ${profile.gold} 🪙.`,
        nextProfile: profile,
      };
    }

    profile.gold -= totalCost;
    profile.inventory[itemId] = currentCount + quantity;

    // Tự động gán nếu chưa trang bị
    if (item.category === 'weapon' && !profile.equippedWeapon) {
      profile.equippedWeapon = itemId;
    } else if (item.category === 'accessory' && !profile.equippedAccessory) {
      profile.equippedAccessory = itemId;
    } else if (item.category === 'tactical' || item.category === 'medical') {
      if (!profile.equippedSlots.includes(itemId)) {
        const emptySlotIndex = profile.equippedSlots.indexOf(null);
        if (emptySlotIndex !== -1) {
          profile.equippedSlots[emptySlotIndex] = itemId;
        }
      }
    }

    factionArmoryService.saveProfile(profile);
    return {
      success: true,
      message: `Đã mua ${quantity}x ${item.nameVi} (-${totalCost} 🪙)!`,
      nextProfile: profile,
    };
  },

  equipWeapon(weaponId: string | null): { success: boolean; message: string; nextProfile: PlayerArmoryProfile } {
    const profile = factionArmoryService.getProfile();
    if (weaponId) {
      const item = ARMORY_CATALOG.find((entry) => entry.id === weaponId);
      if (!item || item.category !== 'weapon') {
        return { success: false, message: 'Vũ khí không hợp lệ.', nextProfile: profile };
      }
      if (!profile.inventory[weaponId] || profile.inventory[weaponId] < 1) {
        return { success: false, message: `Bạn chưa sở hữu ${item.nameVi}!`, nextProfile: profile };
      }
      profile.equippedWeapon = weaponId;
      factionArmoryService.saveProfile(profile);
      return { success: true, message: `Đã trang bị vũ khí: ${item.nameVi}!`, nextProfile: profile };
    }
    profile.equippedWeapon = null;
    factionArmoryService.saveProfile(profile);
    return { success: true, message: 'Đã tháo vũ khí chính.', nextProfile: profile };
  },

  equipAccessory(accessoryId: string | null): { success: boolean; message: string; nextProfile: PlayerArmoryProfile } {
    const profile = factionArmoryService.getProfile();
    if (accessoryId) {
      const item = ARMORY_CATALOG.find((entry) => entry.id === accessoryId);
      if (!item || item.category !== 'accessory') {
        return { success: false, message: 'Phụ kiện không hợp lệ.', nextProfile: profile };
      }
      if (!profile.inventory[accessoryId] || profile.inventory[accessoryId] < 1) {
        return { success: false, message: `Bạn chưa sở hữu ${item.nameVi}!`, nextProfile: profile };
      }
      profile.equippedAccessory = accessoryId;
      factionArmoryService.saveProfile(profile);
      return { success: true, message: `Đã mang phụ kiện: ${item.nameVi}!`, nextProfile: profile };
    }
    profile.equippedAccessory = null;
    factionArmoryService.saveProfile(profile);
    return { success: true, message: 'Đã tháo phụ kiện.', nextProfile: profile };
  },

  equipSlot(slotIndex: 0 | 1 | 2, itemId: string | null): { success: boolean; message: string; nextProfile: PlayerArmoryProfile } {
    const profile = factionArmoryService.getProfile();

    if (itemId !== null) {
      const item = ARMORY_CATALOG.find((entry) => entry.id === itemId);
      if (!item) {
        return { success: false, message: 'Vật phẩm không hợp lệ.', nextProfile: profile };
      }
      if (!profile.inventory[itemId] || profile.inventory[itemId] <= 0) {
        return { success: false, message: `Bạn không còn ${item.nameVi} trong kho!`, nextProfile: profile };
      }

      // Đổi chỗ nếu item đã ở slot khác
      const existingSlot = profile.equippedSlots.indexOf(itemId);
      if (existingSlot !== -1 && existingSlot !== slotIndex) {
        profile.equippedSlots[existingSlot] = profile.equippedSlots[slotIndex];
      }
    }

    profile.equippedSlots[slotIndex] = itemId;
    factionArmoryService.saveProfile(profile);

    const itemName = itemId ? ARMORY_CATALOG.find((entry) => entry.id === itemId)?.nameVi : 'Trống';
    return {
      success: true,
      message: itemId ? `Đã gán ${itemName} vào Ô [${slotIndex + 1}]!` : `Đã làm trống Ô [${slotIndex + 1}].`,
      nextProfile: profile,
    };
  },

  canClaimDailyBonus(profile: PlayerArmoryProfile, now = new Date()): boolean {
    const today = localDateKey(now);
    return profile.lastDailyBonusClaimDate !== today;
  },

  claimBonus(now = new Date()): { success: boolean; message: string; nextProfile: PlayerArmoryProfile } {
    const profile = factionArmoryService.getProfile();
    if (!factionArmoryService.canClaimDailyBonus(profile, now)) {
      return {
        success: false,
        message: 'Bạn đã nhận khoản trợ cấp quân nhu hôm nay rồi! Hãy quay lại vào ngày mai.',
        nextProfile: profile,
      };
    }

    const BONUS_AMOUNT = 500;
    profile.gold += BONUS_AMOUNT;
    profile.lastDailyBonusClaimDate = localDateKey(now);
    factionArmoryService.saveProfile(profile);

    return {
      success: true,
      message: `Đã nhận thành công +${BONUS_AMOUNT} 🪙 Vàng quân nhu hằng ngày!`,
      nextProfile: profile,
    };
  },

  addMatchReward(won: boolean): { goldEarned: number; nextProfile: PlayerArmoryProfile } {
    const profile = factionArmoryService.getProfile();
    const goldEarned = won ? 250 : 100;
    profile.gold += goldEarned;
    profile.totalMatchesPlayed += 1;
    factionArmoryService.saveProfile(profile);
    return { goldEarned, nextProfile: profile };
  },
};
