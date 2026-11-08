import * as THREE from 'three';
import type { BeastRarity } from '../types/beast.types';
import { loadEnvironmentProp3D } from './threeModelCache';

export type PedestalSkinId =
  | 'stone_moss'
  | 'jade_lotus'
  | 'obsidian_flame'
  | 'coral_pearl'
  | 'thunder_obelisk'
  | 'frost_crystal'
  | 'solar_gold'
  | 'void_astral';

export type ArenaSkinId =
  | 'meadow_glade'
  | 'caldera_forge'
  | 'sunken_atoll'
  | 'storm_citadel'
  | 'aurora_sanctum'
  | 'void_nexus';

export type HabitatBiomeId =
  | 'forest'
  | 'volcano'
  | 'ocean'
  | 'thunder'
  | 'aurora'
  | 'celestial';

export type CosmeticCategory = 'pedestal' | 'arena' | 'habitat';

export interface CosmeticItemDef {
  id: string;
  category: CosmeticCategory;
  name: string;
  rarity: BeastRarity;
  icon: string;
  primaryHex: number;
  accentHex: number;
  cssColor: string;
  description: string;
  bonusDesc: string;
  shardValueOnDuplicate: number;
  goldValueOnDuplicate: number;
  pedestalId?: PedestalSkinId;
  arenaId?: ArenaSkinId;
  habitatBiomeId?: HabitatBiomeId;
  stageThemeOverride?: 'volcano' | 'ocean' | 'forest' | 'void';
}

export interface CosmeticPullResult {
  item: CosmeticItemDef;
  isNew: boolean;
  upgradedHabitatLevel?: number;
  shardsReceived: number;
  goldReceived: number;
}

export const COSMETIC_GACHA_BANNER = {
  COST_1X: 60,
  COST_10X: 540,
  BEAST_PULL_BONUS_CHANCE_PERCENT: 35,
  BEAST_10X_MIN_BONUS_DROPS: 2,
} as const;

export const COSMETIC_CATEGORY_RATES: ReadonlyArray<{
  category: CosmeticCategory;
  label: string;
  icon: string;
  ratePercent: number;
}> = [
  { category: 'pedestal', label: 'Bục Đứng 3D', icon: '🏛️', ratePercent: 55 },
  { category: 'arena', label: 'Sàn Đấu 3D', icon: '🏟️', ratePercent: 28 },
  { category: 'habitat', label: 'Chuồng Linh Thú', icon: '🏡', ratePercent: 17 },
];

export const COSMETIC_RARITY_RATES: ReadonlyArray<{
  rarity: BeastRarity;
  label: string;
  ratePercent: number;
}> = [
  { rarity: 'Mythic', label: 'Thần Thoại', ratePercent: 2 },
  { rarity: 'Legendary', label: 'Huyền Thoại', ratePercent: 6 },
  { rarity: 'Epic', label: 'Sử Thi', ratePercent: 17 },
  { rarity: 'Rare', label: 'Hiếm', ratePercent: 35 },
  { rarity: 'Common', label: 'Thường', ratePercent: 40 },
];

export const PEDESTAL_CATALOG: Record<PedestalSkinId, CosmeticItemDef> = {
  stone_moss: {
    id: 'pedestal_stone_moss',
    pedestalId: 'stone_moss',
    category: 'pedestal',
    name: 'Bục Đá Rêu Cổ',
    rarity: 'Common',
    icon: '🪨',
    primaryHex: 0x5b6570,
    accentHex: 0x86efac,
    cssColor: '#86efac',
    description: 'Bệ đá nguyên sinh phủ thảm rêu xanh của Rừng Khởi Nguyên.',
    bonusDesc: 'Mặc định · Cân bằng địa linh 6 ô',
    shardValueOnDuplicate: 6,
    goldValueOnDuplicate: 250,
  },
  jade_lotus: {
    id: 'pedestal_jade_lotus',
    pedestalId: 'jade_lotus',
    category: 'pedestal',
    name: 'Đài Sen Ngọc Bích',
    rarity: 'Rare',
    icon: '🪷',
    primaryHex: 0x065f46,
    accentHex: 0x34d399,
    cssColor: '#34d399',
    description: 'Đài ngọc lục bảo chạm khắc 8 cánh sen tỏa linh khí thanh tịnh.',
    bonusDesc: '+2% Hồi phục tinh thần tại Thánh Địa',
    shardValueOnDuplicate: 12,
    goldValueOnDuplicate: 500,
  },
  obsidian_flame: {
    id: 'pedestal_obsidian_flame',
    pedestalId: 'obsidian_flame',
    category: 'pedestal',
    name: 'Bục Hắc Diệu Hỏa',
    rarity: 'Rare',
    icon: '🌋',
    primaryHex: 0x292524,
    accentHex: 0xf97316,
    cssColor: '#f97316',
    description: 'Đá hắc diệu núi lửa nứt mạch dung nham rực cháy quanh chân thú.',
    bonusDesc: '+2% Uy thế tiền tuyến Hỏa Sơn',
    shardValueOnDuplicate: 12,
    goldValueOnDuplicate: 500,
  },
  coral_pearl: {
    id: 'pedestal_coral_pearl',
    pedestalId: 'coral_pearl',
    category: 'pedestal',
    name: 'Bục San Hô Giao Châu',
    rarity: 'Epic',
    icon: '🐚',
    primaryHex: 0x0c4a6e,
    accentHex: 0x38bdf8,
    cssColor: '#38bdf8',
    description: 'Thạch anh biển sâu kết tinh cùng ngọc trai phát quang và sóng nước đôi.',
    bonusDesc: '+4% Tốc độ kết nối Thủy Cung',
    shardValueOnDuplicate: 22,
    goldValueOnDuplicate: 900,
  },
  thunder_obelisk: {
    id: 'pedestal_thunder_obelisk',
    pedestalId: 'thunder_obelisk',
    category: 'pedestal',
    name: 'Bục Lôi Ấn Cổ Tự',
    rarity: 'Epic',
    icon: '⚡',
    primaryHex: 0x312e81,
    accentHex: 0xfacc15,
    cssColor: '#facc15',
    description: 'Bệ đá phù văn tích điện cùng 3 trụ tinh thể lôi quang bay lơ lửng.',
    bonusDesc: '+4% Linh khí sấm sét Đảo Thiên Lôi',
    shardValueOnDuplicate: 22,
    goldValueOnDuplicate: 900,
  },
  frost_crystal: {
    id: 'pedestal_frost_crystal',
    pedestalId: 'frost_crystal',
    category: 'pedestal',
    name: 'Đài Băng Tinh Vĩnh Cửu',
    rarity: 'Legendary',
    icon: '❄️',
    primaryHex: 0x164e63,
    accentHex: 0x67e8f9,
    cssColor: '#67e8f9',
    description: 'Khối băng tinh vĩnh cửu phản chiếu ánh cực quang phương Bắc.',
    bonusDesc: '+6% Hào quang băng giá & sản lượng Vàng AFK',
    shardValueOnDuplicate: 36,
    goldValueOnDuplicate: 1600,
  },
  solar_gold: {
    id: 'pedestal_solar_gold',
    pedestalId: 'solar_gold',
    category: 'pedestal',
    name: 'Long Đài Hoàng Kim',
    rarity: 'Legendary',
    icon: '👑',
    primaryHex: 0x78350f,
    accentHex: 0xf59e0b,
    cssColor: '#f59e0b',
    description: 'Bệ rồng đúc bằng vàng ròng nguyên chất cùng vòng hào quang thái dương.',
    bonusDesc: '+8% Sản lượng Vàng thu hoạch Chuồng',
    shardValueOnDuplicate: 36,
    goldValueOnDuplicate: 1600,
  },
  void_astral: {
    id: 'pedestal_void_astral',
    pedestalId: 'void_astral',
    category: 'pedestal',
    name: 'Tinh Đàn Hư Không',
    rarity: 'Mythic',
    icon: '🌌',
    primaryHex: 0x2e1065,
    accentHex: 0xc084fc,
    cssColor: '#c084fc',
    description: 'Đĩa tinh vân tối thượng lơ lửng giữa hư không với 2 vòng quỹ đạo thiên hà.',
    bonusDesc: '+10% Uy lực thẩm mỹ Tinh Hà & Vàng AFK',
    shardValueOnDuplicate: 50,
    goldValueOnDuplicate: 2600,
  },
};

export const ARENA_SKIN_CATALOG: Record<ArenaSkinId, CosmeticItemDef> = {
  meadow_glade: {
    id: 'arena_meadow_glade',
    arenaId: 'meadow_glade',
    category: 'arena',
    name: 'Sàn Thảo Nguyên Linh Mộc',
    rarity: 'Common',
    icon: '🌿',
    primaryHex: 0xb7d48a,
    accentHex: 0x22c55e,
    cssColor: '#22c55e',
    stageThemeOverride: 'forest',
    description: 'Đấu trường cổ thụ xanh mát giữa Rừng Khởi Nguyên.',
    bonusDesc: 'Mặc định · Sàn đấu tiêu chuẩn 6 ô (4vs4)',
    shardValueOnDuplicate: 8,
    goldValueOnDuplicate: 300,
  },
  caldera_forge: {
    id: 'arena_caldera_forge',
    arenaId: 'caldera_forge',
    category: 'arena',
    name: 'Sàn Lò Luyện Hỏa Sơn',
    rarity: 'Rare',
    icon: '🔥',
    primaryHex: 0xc47a52,
    accentHex: 0xef4444,
    cssColor: '#ef4444',
    stageThemeOverride: 'volcano',
    description: 'Đấu trường đá bazan giữa miệng núi lửa rực hồng và cột đá cổ.',
    bonusDesc: 'Mở hiệu ứng tàn lửa bay trong trận đấu',
    shardValueOnDuplicate: 14,
    goldValueOnDuplicate: 600,
  },
  sunken_atoll: {
    id: 'arena_sunken_atoll',
    arenaId: 'sunken_atoll',
    category: 'arena',
    name: 'Sàn Thánh Địa San Hô',
    rarity: 'Epic',
    icon: '🌊',
    primaryHex: 0xe2d2a8,
    accentHex: 0x38bdf8,
    cssColor: '#38bdf8',
    stageThemeOverride: 'ocean',
    description: 'Đấu trường cát trắng đại dương bao quanh bởi trụ đá Thủy Cung.',
    bonusDesc: 'Mở hiệu ứng bọt biển ánh sáng đại dương',
    shardValueOnDuplicate: 24,
    goldValueOnDuplicate: 1000,
  },
  storm_citadel: {
    id: 'arena_storm_citadel',
    arenaId: 'storm_citadel',
    category: 'arena',
    name: 'Sàn Đảo Mây Thiên Lôi',
    rarity: 'Epic',
    icon: '🌩️',
    primaryHex: 0x94a3b8,
    accentHex: 0xfacc15,
    cssColor: '#facc15',
    stageThemeOverride: 'forest',
    description: 'Đấu trường lơ lửng trên tầng mây tích điện của Rừng Sấm.',
    bonusDesc: 'Mở hiệu ứng vòng trung tâm ánh hoàng kim',
    shardValueOnDuplicate: 24,
    goldValueOnDuplicate: 1000,
  },
  aurora_sanctum: {
    id: 'arena_aurora_sanctum',
    arenaId: 'aurora_sanctum',
    category: 'arena',
    name: 'Sàn Cung Điện Cực Quang',
    rarity: 'Legendary',
    icon: '💎',
    primaryHex: 0xcffafe,
    accentHex: 0x06b6d4,
    cssColor: '#22d3ee',
    stageThemeOverride: 'ocean',
    description: 'Thánh điện băng tuyết vĩnh cửu dưới dải cực quang lung linh.',
    bonusDesc: 'Mở hiệu ứng tinh thể băng cực quang toàn sân',
    shardValueOnDuplicate: 40,
    goldValueOnDuplicate: 1800,
  },
  void_nexus: {
    id: 'arena_void_nexus',
    arenaId: 'void_nexus',
    category: 'arena',
    name: 'Sàn Đài Tinh Hà Hư Không',
    rarity: 'Mythic',
    icon: '🪐',
    primaryHex: 0xb8a8c9,
    accentHex: 0xa855f7,
    cssColor: '#c084fc',
    stageThemeOverride: 'void',
    description: 'Đấu trường tối thượng nơi giao thoa giữa các vì sao và Hư Không.',
    bonusDesc: 'Mở bầu trời đêm Tinh Hà & bụi sao vũ trụ',
    shardValueOnDuplicate: 55,
    goldValueOnDuplicate: 2800,
  },
};

export const HABITAT_GACHA_CATALOG: Record<HabitatBiomeId, CosmeticItemDef> = {
  forest: {
    id: 'habitat_forest',
    habitatBiomeId: 'forest',
    category: 'habitat',
    name: 'Chuồng Rừng Linh Mộc',
    rarity: 'Common',
    icon: '🌿',
    primaryHex: 0x166534,
    accentHex: 0x4ade80,
    cssColor: '#4ade80',
    description: 'Suối nguồn cổ thụ giúp linh thú hồi phục thể lực và kết nối tâm linh.',
    bonusDesc: 'Trùng lặp: Tự động nâng +1 Level Chuồng Rừng (Tối đa Lv.5)',
    shardValueOnDuplicate: 10,
    goldValueOnDuplicate: 500,
  },
  volcano: {
    id: 'habitat_volcano',
    habitatBiomeId: 'volcano',
    category: 'habitat',
    name: 'Chuồng Hỏa Sơn',
    rarity: 'Rare',
    icon: '🌋',
    primaryHex: 0x991b1b,
    accentHex: 0xf87171,
    cssColor: '#f87171',
    description: 'Mạch dung nham cổ đại rèn luyện vảy giáp và sản sinh khoáng thạch vàng.',
    bonusDesc: 'Mở khóa miễn phí hoặc +1 Level Chuồng Hỏa Sơn',
    shardValueOnDuplicate: 16,
    goldValueOnDuplicate: 800,
  },
  ocean: {
    id: 'habitat_ocean',
    habitatBiomeId: 'ocean',
    category: 'habitat',
    name: 'Chuồng Thủy Cung',
    rarity: 'Epic',
    icon: '🌊',
    primaryHex: 0x075985,
    accentHex: 0x38bdf8,
    cssColor: '#38bdf8',
    description: 'Thánh địa san hô dưới đáy đại dương giúp linh thú hấp thụ linh khí biển sâu.',
    bonusDesc: 'Mở khóa miễn phí hoặc +1 Level Chuồng Thủy Cung',
    shardValueOnDuplicate: 26,
    goldValueOnDuplicate: 1200,
  },
  thunder: {
    id: 'habitat_thunder',
    habitatBiomeId: 'thunder',
    category: 'habitat',
    name: 'Chuồng Đảo Thiên Lôi',
    rarity: 'Epic',
    icon: '⚡',
    primaryHex: 0x854d0e,
    accentHex: 0xfacc15,
    cssColor: '#facc15',
    description: 'Đảo nổi tích điện trên tầng mây giúp kích hoạt huyết mạch thần thoại.',
    bonusDesc: 'Mở khóa miễn phí hoặc +1 Level Chuồng Thiên Lôi',
    shardValueOnDuplicate: 28,
    goldValueOnDuplicate: 1400,
  },
  aurora: {
    id: 'habitat_aurora',
    habitatBiomeId: 'aurora',
    category: 'habitat',
    name: 'Chuồng Cực Quang Băng Tuyết',
    rarity: 'Legendary',
    icon: '❄️',
    primaryHex: 0x155e75,
    accentHex: 0x67e8f9,
    cssColor: '#67e8f9',
    description: 'Thung lũng băng ngọc phản chiếu cực quang phương Bắc, tăng mạnh sản lượng AFK.',
    bonusDesc: 'Mở khóa miễn phí hoặc +1 Level Chuồng Cực Quang (+35% AFK)',
    shardValueOnDuplicate: 42,
    goldValueOnDuplicate: 2000,
  },
  celestial: {
    id: 'habitat_celestial',
    habitatBiomeId: 'celestial',
    category: 'habitat',
    name: 'Chuồng Thiên Hà Tinh Tú',
    rarity: 'Mythic',
    icon: '🌌',
    primaryHex: 0x4c1d95,
    accentHex: 0xc084fc,
    cssColor: '#c084fc',
    description: 'Thánh địa lơ lửng giữa dải ngân hà, hội tụ tinh hoa vũ trụ cho toàn bộ linh thú.',
    bonusDesc: 'Mở khóa miễn phí hoặc +1 Level Chuồng Thiên Hà (+50% AFK)',
    shardValueOnDuplicate: 60,
    goldValueOnDuplicate: 3000,
  },
};

export const ALL_COSMETIC_ITEMS: CosmeticItemDef[] = [
  ...Object.values(PEDESTAL_CATALOG),
  ...Object.values(ARENA_SKIN_CATALOG),
  ...Object.values(HABITAT_GACHA_CATALOG),
];

export function getCosmeticCategoryForRoll(rollPercent: number): CosmeticCategory {
  const clamped = Math.max(0, Math.min(99.9999, rollPercent));
  let acc = 0;
  for (const tier of COSMETIC_CATEGORY_RATES) {
    acc += tier.ratePercent;
    if (clamped < acc) return tier.category;
  }
  return 'pedestal';
}

export function getCosmeticRarityForRoll(rollPercent: number): BeastRarity {
  const clamped = Math.max(0, Math.min(99.9999, rollPercent));
  let acc = 0;
  for (const tier of COSMETIC_RARITY_RATES) {
    acc += tier.ratePercent;
    if (clamped < acc) return tier.rarity;
  }
  return 'Common';
}

export function rollCosmeticGachaItem(
  random: () => number = Math.random,
  minRarity?: BeastRarity
): CosmeticItemDef {
  const rarityOrder: BeastRarity[] = ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'];
  const category = getCosmeticCategoryForRoll(random() * 100);
  let rarity = getCosmeticRarityForRoll(random() * 100);

  if (minRarity && rarityOrder.indexOf(rarity) < rarityOrder.indexOf(minRarity)) {
    rarity = minRarity;
  }

  const categoryPool = ALL_COSMETIC_ITEMS.filter((item) => item.category === category);
  const exactPool = categoryPool.filter((item) => item.rarity === rarity);
  if (exactPool.length > 0) {
    const idx = Math.min(exactPool.length - 1, Math.floor(random() * exactPool.length));
    return exactPool[idx];
  }

  // Fallback to closest rarity within the rolled category
  const targetRank = rarityOrder.indexOf(rarity);
  const sortedByCloseness = [...categoryPool].sort(
    (a, b) =>
      Math.abs(rarityOrder.indexOf(a.rarity) - targetRank) -
      Math.abs(rarityOrder.indexOf(b.rarity) - targetRank)
  );
  return sortedByCloseness[0] || PEDESTAL_CATALOG.stone_moss;
}

/**
 * Builds distinct 3D pedestal geometry for Arena3v3Stage based on the equipped PedestalSkinId.
 */
export function buildCustomPedestalMesh(skinId: PedestalSkinId = 'stone_moss'): THREE.Group {
  const group = new THREE.Group();
  const def = PEDESTAL_CATALOG[skinId] || PEDESTAL_CATALOG.stone_moss;

  if (skinId === 'stone_moss') {
    void loadEnvironmentProp3D('rock', 1.45).then((rock) => {
      rock.scale.set(1.2, 0.38, 1.2);
      group.add(rock);
    });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xc5d6a4, roughness: 0.84 });
    const cap = new THREE.Mesh(new THREE.CircleGeometry(0.82, 28), capMat);
    cap.rotation.x = -Math.PI / 2;
    cap.position.y = 0.22;
    group.add(cap);
    return group;
  }

  // Base cylinder platform for sculpted pedestals
  const baseMat = new THREE.MeshStandardMaterial({
    color: def.primaryHex,
    roughness: 0.35,
    metalness: 0.35,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: def.accentHex,
    emissive: def.accentHex,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.5,
  });

  const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.12, 0.28, 24), baseMat);
  baseDisc.position.y = 0.14;
  group.add(baseDisc);

  const innerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.88, 0.08, 24), accentMat);
  innerCap.position.y = 0.3;
  group.add(innerCap);

  if (skinId === 'jade_lotus') {
    const petalGeo = new THREE.ConeGeometry(0.22, 0.48, 4);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(petalGeo, accentMat);
      petal.position.set(Math.cos(ang) * 0.92, 0.24, Math.sin(ang) * 0.92);
      petal.rotation.z = -Math.cos(ang) * 0.55;
      petal.rotation.x = Math.sin(ang) * 0.55;
      group.add(petal);
    }
  } else if (skinId === 'obsidian_flame') {
    const spireGeo = new THREE.ConeGeometry(0.16, 0.65, 5);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const spire = new THREE.Mesh(spireGeo, accentMat);
      spire.position.set(Math.cos(ang) * 0.98, 0.34, Math.sin(ang) * 0.98);
      group.add(spire);
    }
  } else if (skinId === 'coral_pearl') {
    const waveRing = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.05, 10, 32), accentMat);
    waveRing.rotation.x = Math.PI / 2;
    waveRing.position.y = 0.26;
    group.add(waveRing);
    const pearlGeo = new THREE.SphereGeometry(0.12, 12, 12);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const pearl = new THREE.Mesh(pearlGeo, accentMat);
      pearl.position.set(Math.cos(ang) * 0.96, 0.32, Math.sin(ang) * 0.96);
      group.add(pearl);
    }
  } else if (skinId === 'thunder_obelisk') {
    const crystalGeo = new THREE.OctahedronGeometry(0.18, 0);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const crystal = new THREE.Mesh(crystalGeo, accentMat);
      crystal.position.set(Math.cos(ang) * 1.02, 0.48, Math.sin(ang) * 1.02);
      group.add(crystal);
    }
  } else if (skinId === 'frost_crystal') {
    const iceGeo = new THREE.ConeGeometry(0.15, 0.78, 6);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const shard = new THREE.Mesh(iceGeo, accentMat);
      shard.position.set(Math.cos(ang) * 0.98, 0.38, Math.sin(ang) * 0.98);
      shard.rotation.z = -Math.cos(ang) * 0.25;
      shard.rotation.x = Math.sin(ang) * 0.25;
      group.add(shard);
    }
  } else if (skinId === 'solar_gold') {
    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.07, 12, 36), accentMat);
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.y = 0.32;
    group.add(crownRing);
    const pillarGeo = new THREE.CylinderGeometry(0.08, 0.12, 0.55, 8);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const pillar = new THREE.Mesh(pillarGeo, accentMat);
      pillar.position.set(Math.cos(ang) * 1.02, 0.34, Math.sin(ang) * 1.02);
      group.add(pillar);
    }
  } else if (skinId === 'void_astral') {
    const orbit1 = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.045, 10, 40), accentMat);
    orbit1.rotation.x = Math.PI / 2 + 0.22;
    orbit1.position.y = 0.38;
    group.add(orbit1);

    const orbit2 = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.045, 10, 40), accentMat);
    orbit2.rotation.x = Math.PI / 2 - 0.22;
    orbit2.rotation.y = 0.5;
    orbit2.position.y = 0.38;
    group.add(orbit2);
  }

  return group;
}
