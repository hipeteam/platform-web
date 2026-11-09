import type { BeastSpeciesDef, BeastVariant, CreatureGroup, BeastElement, BeastRarity } from '../types/beast.types';
import { P3_CATALOG } from './beastCatalogP3';
import { P4_CATALOG } from './beastCatalogP4';
import { GROWTH_EVOLUTION_CATALOG } from './beastCatalogGrowth';
import { resolveBeastModelUrl } from './beastModelCatalog';
export { getGachaEligibleSpecies } from './gachaModelPool';
export { P3_SPECIES_IDS, SEASON_CONFIG, SEASON_ROAD } from './beastCatalogP3';
export { P4_SPECIES_IDS } from './beastCatalogP4';

// Front view: PokeAPI Showdown animated gif (legacy fallback)
export const getBeastFrontSpriteUrl = (pokedexId: number, isShiny = false): string => {
  if (isShiny) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/shiny/${pokedexId}.gif`;
  }
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${pokedexId}.gif`;
};

// Back view for player's perspective in combat
export const getBeastBackSpriteUrl = (pokedexId: number, isShiny = false): string => {
  if (isShiny) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/shiny/${pokedexId}.gif`;
  }
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/${pokedexId}.gif`;
};

// High-res official artwork (legacy fallback)
export const getBeastArtworkUrl = (pokedexId: number): string => {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokedexId}.png`;
};

export const GROUP_CONFIG: Record<CreatureGroup, { label: string; icon: string; color: string; identity: string }> = {
  beast: {
    label: 'Linh thú',
    icon: '🐾',
    color: '#4d7c0f',
    identity: 'Linh thú tự nhiên',
  },
  ancient: {
    label: 'Cổ đại',
    icon: '🦖',
    color: '#9a3412',
    identity: 'Sinh vật cổ đại',
  },
  mythic: {
    label: 'Thần tộc',
    icon: '🐉',
    color: '#4f46e5',
    identity: 'Thần thú truyền thuyết',
  },
  arcane: {
    label: 'Ma thuật',
    icon: '✨',
    color: '#0e7490',
    identity: 'Sinh vật ma thuật',
  },
  aberrant: {
    label: 'Dị biến',
    icon: '🌑',
    color: '#9f1239',
    identity: 'Sinh vật dị biến hư không',
  },
};

export const ROLE_CONFIG: Record<string, { label: string; icon: string; color: string }> = {
  tank: { label: 'Chống Chịu', icon: '🛡️', color: '#64748b' },
  fighter: { label: 'Đấu Sĩ', icon: '⚔️', color: '#fb7185' },
  attacker: { label: 'Tấn Công', icon: '⚔️', color: '#fb7185' },
  assassin: { label: 'Sát Thủ', icon: '🗡️', color: '#be123c' },
  ranged: { label: 'Xạ Thủ', icon: '🏹', color: '#818cf8' },
  support: { label: 'Hỗ Trợ', icon: '💚', color: '#34d399' },
  controller: { label: 'Khống Chế', icon: '🌀', color: '#c084fc' },
  control: { label: 'Khống Chế', icon: '🌀', color: '#c084fc' },
};

export const ELEMENT_CONFIG: Record<BeastElement, { label: string; icon: string; color: string; badge: string }> = {
  fire: { label: 'Hỏa', icon: '🔥', color: '#f43f5e', badge: 'HỎA 🔥' },
  water: { label: 'Thủy', icon: '💧', color: '#0284c7', badge: 'THỦY 💧' },
  nature: { label: 'Mộc', icon: '🌿', color: '#16a34a', badge: 'MỘC 🌿' },
  wind: { label: 'Phong', icon: '🌪️', color: '#14b8a6', badge: 'PHONG 🌪️' },
  earth: { label: 'Thổ', icon: '🪨', color: '#b45309', badge: 'THỔ 🪨' },
  ice: { label: 'Băng', icon: '❄️', color: '#22d3ee', badge: 'BĂNG ❄️' },
  lightning: { label: 'Lôi', icon: '⚡', color: '#facc15', badge: 'LÔI ⚡' },
  light: { label: 'Quang', icon: '☀️', color: '#fef9c3', badge: 'QUANG ☀️' },
  dark: { label: 'Ám', icon: '🌑', color: '#6d28d9', badge: 'ÁM 🌑' },
};

export const RARITY_CONFIG: Record<string, { label: string; color: string; glow: string; text: string }> = {
  Common: { label: 'Thường', color: '#94a3b8', glow: 'rgba(148, 163, 184, 0.4)', text: '#cbd5e1' },
  Rare: { label: 'Hiếm', color: '#60a5fa', glow: 'rgba(96, 165, 250, 0.55)', text: '#dbeafe' },
  Epic: { label: 'Sử Thi', color: '#d8b4fe', glow: 'rgba(216, 180, 254, 0.65)', text: '#f3e8ff' },
  Legendary: { label: 'Huyền Thoại', color: '#f59e0b', glow: 'rgba(245, 158, 11, 0.8)', text: '#fef3c7' },
  Mythic: { label: 'Thần Thoại', color: '#e11d48', glow: 'rgba(225, 29, 72, 0.85)', text: '#fecdd3' },
};

// Comprehensive Species Catalog across 5 Groups × 9 Elements × 6 Roles × 6 Rarities
export const BEAST_CATALOG: Record<string, BeastSpeciesDef> = {
  // =========================================================================
  // 1. BEAST GROUP: Linh thú tự nhiên (Cute -> Dũng mãnh)
  // =========================================================================

  // --- RABBIT LINE (Support / Healer: Ngọc Thố -> Chiến Thố -> Nguyệt Cung Tiên Thố) ---
  rabbit_moon: {
    id: 'rabbit_moon',
    pokedexId: 1001,
    name: 'Ngọc Thố',
    title: 'Thỏ Trắng Linh Động',
    group: 'beast',
    archetype: 'rabbit',
    element: 'nature',
    role: 'support',
    rarity: 'Common',
    stage: 1,
    evolvesTo: 'rabbit_battle',
    evolveLevel: 15,
    passiveTrait: { id: 'swift_hop', name: 'Nhảy Vọt Linh Hoạt', description: 'Đầu trận tăng 15% né đòn và tốc độ.' },
    baseStats: { hp: 410, atk: 45, def: 42, spd: 85, critRate: 0.12, critDmg: 1.5 },
    skills: [
      { id: 'carrot_kick', name: 'Đạp Cỏ Nhanh', element: 'nature', power: 38, energyCost: 0, category: 'physical', description: 'Cú đạp lẹ làng hồi 1 Năng lượng' },
      { id: 'heal_herbs', name: 'Thảo Dược Trị Liệu', element: 'nature', power: 0, energyCost: 1, category: 'status', description: 'Hồi 25% HP tối đa cho đồng đội thấp máu nhất', healPercent: 25, healTarget: 'lowest_hp_ally' },
      { id: 'moon_blessing', name: 'Nguyệt Thảo Hộ Đội', element: 'nature', power: 0, energyCost: 3, category: 'status', description: 'Ngọc thố dựng khiên lá bằng 25% HP tối đa cho toàn đội', effectType: 'barrier', barrierPercent: 0.25, effectDuration: 2 },
    ],
    description: 'Chú thỏ trắng nhanh nhẹn với đôi tai dài tinh tường, linh thú hỗ trợ đáng yêu nhưng vô cùng bền bỉ.',
  },
  rabbit_battle: {
    id: 'rabbit_battle',
    pokedexId: 1002,
    name: 'Chiến Thố Hộ Vệ',
    title: 'Hộ Vệ Trăng Tròn',
    group: 'beast',
    archetype: 'rabbit',
    element: 'nature',
    role: 'support',
    rarity: 'Rare',
    stage: 2,
    evolvesTo: 'rabbit_celestial',
    evolveLevel: 32,
    passiveTrait: { id: 'lunar_aura', name: 'Hào Quang Nguyệt Linh', description: 'Giảm 15% sát thương toàn đội nhận vào.' },
    baseStats: { hp: 650, atk: 68, def: 64, spd: 105, critRate: 0.16, critDmg: 1.55 },
    skills: [
      { id: 'rapid_punch', name: 'Ngọc Thố Liên Hoàn Cước', element: 'nature', power: 55, energyCost: 0, category: 'physical', description: 'Liên hoàn cước hồi 1 Năng lượng' },
      { id: 'moon_barrier', name: 'Khiên Ngọc Hộ Thể', element: 'nature', power: 0, energyCost: 1, category: 'status', description: 'Chiến thố dựng khiên ngọc thảo bằng 30% HP tối đa', effectType: 'barrier', effectDuration: 2 },
      { id: 'starlight_heal', name: 'Tinh Tú Trùng Sinh', element: 'nature', power: 120, energyCost: 3, category: 'special', targeting: 'all_enemies', description: 'Gây sát thương toàn địch và hồi 15% HP tối đa cho đồng minh', healPercent: 15, healTarget: 'all_allies' },
    ],
    description: 'Khoác giáp ngọc bích, sử dụng quyền pháp nhanh nhẹn kết hợp ma pháp ánh trăng bảo hộ bạn đồng hành.',
  },
  rabbit_celestial: {
    id: 'rabbit_celestial',
    pokedexId: 1003,
    name: 'Nguyệt Cung Tiên Thố',
    title: 'Thánh Linh Cung Quảng',
    group: 'beast',
    archetype: 'rabbit',
    element: 'light',
    role: 'support',
    rarity: 'Epic',
    stage: 3,
    passiveTrait: { id: 'immortal_moon', name: 'Nguyệt Cung Bất Diệt', description: 'Khi đồng đội tử trận, tự động hồi sinh với 35% HP (1 lần/trận).' },
    baseStats: { hp: 940, atk: 92, def: 95, spd: 125, critRate: 0.20, critDmg: 1.7 },
    skills: [
      { id: 'celestial_staff', name: 'Ngọc Trượng Hào Quang', element: 'light', power: 65, energyCost: 0, category: 'special', description: 'Đập trượng giải trừ hiệu ứng xấu, hồi 1 Năng lượng' },
      { id: 'moonlight_sanctuary', name: 'Thánh Vực Ánh Trăng', element: 'light', power: 0, energyCost: 2, category: 'status', description: 'Tạo Khiên bằng 28% HP tối đa cho toàn đội', effectType: 'barrier', barrierPercent: 0.28, effectDuration: 3 },
      { id: 'celestial_rebirth', name: 'Nguyệt Quang Vạn Linh Trùng Sinh', element: 'light', power: 160, energyCost: 3, category: 'special', targeting: 'all_enemies', description: 'Gây sát thương toàn địch, hồi 20% HP tối đa và tăng công cho đồng minh', healPercent: 20, healTarget: 'all_allies', effectType: 'atk_up', effectChance: 1.0, effectDuration: 2 },
    ],
    description: 'Thần thú ngự tại Cung Quảng Hàn, nắm giữ quyền năng chữa lành và điều khiển dòng ánh sáng tinh tú.',
  },

  // --- FOX LINE (Assassin: Linh Hồ -> Tam Vĩ Hỏa Hồ) ---
  fox_spirit: {
    id: 'fox_spirit',
    pokedexId: 1004,
    name: 'Tiểu Linh Hồ',
    title: 'Hồ Ly Hoang Dã',
    group: 'beast',
    archetype: 'fox',
    element: 'fire',
    role: 'assassin',
    rarity: 'Common',
    stage: 1,
    evolvesTo: 'fox_flame',
    evolveLevel: 16,
    passiveTrait: { id: 'fox_cunning', name: 'Xảo Quyệt Tinh Ranh', description: 'Tăng 20% tỉ lệ Bạo kích khi đánh vào mục tiêu dưới 50% HP.' },
    baseStats: { hp: 380, atk: 62, def: 38, spd: 95, critRate: 0.20, critDmg: 1.6 },
    skills: [
      { id: 'fox_slash', name: 'Móng Vuốt Linh Hồ', element: 'fire', power: 42, energyCost: 0, category: 'physical', description: 'Đòn cào lẹ làng hồi 1 Năng lượng' },
      { id: 'spirit_fire', name: 'U Hồn Hỏa', element: 'fire', power: 75, energyCost: 1, category: 'special', description: 'Bắn tia lửa ma có 40% Thiêu đốt', effectType: 'burn', effectChance: 0.4, effectDuration: 2 },
      { id: 'phantom_dash', name: 'Ảo Ảnh Đoạt Mệnh', element: 'fire', power: 125, energyCost: 3, category: 'physical', description: 'Lướt xuyên phòng ngự kẻ địch gây bạo kích' },
    ],
    description: 'Linh hồ tinh khôn sống trong rừng sương mù, di chuyển xuất quỷ nhập thần.',
  },
  fox_flame: {
    id: 'fox_flame',
    pokedexId: 1005,
    name: 'Tam Vĩ Hỏa Hồ',
    title: 'Chiến Tướng Tam Vĩ',
    group: 'beast',
    archetype: 'fox',
    element: 'fire',
    role: 'assassin',
    rarity: 'Rare',
    stage: 2,
    passiveTrait: { id: 'triple_tail', name: 'Tam Vĩ Hỏa Luân', description: 'Mỗi đòn đánh bạo kích lập tức hồi 1 Năng lượng.' },
    baseStats: { hp: 610, atk: 95, def: 58, spd: 118, critRate: 0.25, critDmg: 1.8 },
    skills: [
      { id: 'flame_fang', name: 'Liệt Nanh Chớp Nhoáng', element: 'fire', power: 60, energyCost: 0, category: 'physical', description: 'Cắn xé chớp nhoáng hồi 1 Năng lượng' },
      { id: 'fox_fire_dance', name: 'Vũ Điệu Yêu Hỏa', element: 'fire', power: 90, energyCost: 2, category: 'special', description: 'Bắn 3 cụm lửa phá 35% Giáp mục tiêu', effectType: 'def_break', effectChance: 0.6, effectDuration: 2 },
      { id: 'crimson_lotus', name: 'Hồng Liên Huyết Sát', element: 'fire', power: 155, energyCost: 3, category: 'special', description: 'Tạo đóa sen lửa phát nổ thiêu rụi mục tiêu yếu nhất' },
    ],
    description: 'Mọc ra 3 chiếc đuôi rực lửa uốn lượn, tốc độ săn mồi cực nhanh và sắc sảo.',
  },

  // --- TURTLE LINE (Tank: Tiểu Thủy Quy -> Hải Ba Linh Quy -> Huyền Vũ) ---
  aqua_turtle: {
    id: 'aqua_turtle',
    pokedexId: 7,
    name: 'Tiểu Thủy Quy',
    title: 'Thủy Giáp Vệ Sĩ',
    group: 'beast',
    archetype: 'ray',
    element: 'water',
    role: 'tank',
    rarity: 'Common',
    stage: 1,
    evolvesTo: 'tidal_tortoise',
    evolveLevel: 16,
    passiveTrait: { id: 'torrent_1', name: 'Dòng Nước Hộ Vệ', description: 'Giảm 12% sát thương nhận vào từ mọi nguồn.' },
    baseStats: { hp: 460, atk: 48, def: 72, spd: 43, critRate: 0.10, critDmg: 1.5 },
    skills: [
      { id: 'water_gun', name: 'Súng Nước Áp Lực', element: 'water', power: 40, energyCost: 0, category: 'special', description: 'Bắn tia nước hồi 1 Năng lượng' },
      { id: 'iron_shell', name: 'Kim Giáp Hộ Mệnh', element: 'water', power: 0, energyCost: 1, category: 'status', description: 'Tạo lớp khiên bảo hộ bằng 25% HP tối đa', effectType: 'barrier', effectDuration: 2 },
      { id: 'hydro_pump', name: 'Đại Hồng Thủy', element: 'water', power: 110, energyCost: 3, category: 'special', description: 'Phun vòi rồng thủy lực cực mạnh' },
    ],
    description: 'Chiếc mai rắn chắc bảo vệ khỏi mọi đòn tấn công vật lý, phản xạ nước chuẩn xác.',
  },
  tidal_tortoise: {
    id: 'tidal_tortoise',
    pokedexId: 8,
    name: 'Hải Ba Linh Quy',
    title: 'Chiến Tướng Sóng Ngầm',
    group: 'beast',
    archetype: 'turtle',
    element: 'water',
    role: 'tank',
    rarity: 'Rare',
    stage: 2,
    evolvesTo: 'leviathan_cannon',
    evolveLevel: 36,
    passiveTrait: { id: 'rain_dish', name: 'Tiếp Dẫn Thủy Khí', description: 'Hồi phục 6% HP tối đa vào đầu mỗi lượt.' },
    baseStats: { hp: 690, atk: 68, def: 96, spd: 58, critRate: 0.12, critDmg: 1.5 },
    skills: [
      { id: 'aqua_tail', name: 'Thủy Vĩ Thần Kích', element: 'water', power: 55, energyCost: 0, category: 'physical', description: 'Quật đuôi nước hồi 1 Năng lượng' },
      { id: 'bubble_barrier', name: 'Bong Bóng Hộ Tráo', element: 'water', power: 0, energyCost: 1, category: 'status', description: 'Tạo khiên bảo vệ 30% HP tối đa', effectType: 'barrier', effectDuration: 2 },
      { id: 'tsunami_burst', name: 'Cuồng Nộ Sóng Thần', element: 'water', power: 135, energyCost: 3, category: 'special', description: 'Nhấn chìm đối phương trong cuộn sóng khổng lồ' },
    ],
    description: 'Đôi tai lông vũ biểu trưng cho sự trường tồn và khả năng điều khiển dòng hải lưu ngầm.',
  },
  leviathan_cannon: {
    id: 'leviathan_cannon',
    pokedexId: 9,
    name: 'Huyền Vũ Thần Pháo',
    title: 'Bắc Phương Huyền Vũ',
    group: 'beast',
    archetype: 'turtle',
    element: 'water',
    role: 'ranged',
    rarity: 'Epic',
    stage: 3,
    passiveTrait: { id: 'black_tortoise_aegis', name: 'Huyền Vũ Thần Giáp', description: 'Mai chịu đòn, họng pháo bắn từ hàng sau — không phải tank tuyến đầu.' },
    baseStats: { hp: 820, atk: 118, def: 98, spd: 84, critRate: 0.18, critDmg: 1.7 },
    skills: [
      { id: 'water_pulse', name: 'Mạch Nước Xung Kích', element: 'water', power: 65, energyCost: 0, category: 'special', description: 'Bắn xung lực nước hồi 1 Năng lượng' },
      { id: 'ice_beam', name: 'Huyền Vũ Xuyên Lưu', element: 'water', power: 90, energyCost: 2, category: 'special', description: 'Pháo nước phương Bắc, 45% khóa cứng đối thủ 1 lượt', effectType: 'freeze', effectChance: 0.45, effectDuration: 1 },
      { id: 'hydro_cannon', name: 'Huyền Vũ Thần Uy Đại Pháo', element: 'water', power: 175, energyCost: 3, category: 'special', description: 'Thần pháo phóng luồng nước xuyên thủng toàn bộ phòng ngự' },
    ],
    description: 'Quy trong bộ long, lân, quy, phụng. Tứ Tượng phương Bắc bắn từ hàng sau, khác Thủy Tể Đầm đứng tuyến đầu.',
  },

  // --- 1. THẰN LẰN BÒ SÁT: Tiểu Hỏa Tích (Model: ember-lizard.glb - Thằn lằn 4 chân bò sát) ---
  ember_lizard: {
    id: 'ember_lizard',
    pokedexId: 4,
    name: 'Tiểu Hỏa Tích',
    title: 'Hỏa Tích Rực Cháy',
    group: 'beast',
    archetype: 'lizard',
    element: 'fire',
    role: 'fighter',
    rarity: 'Common',
    stage: 1,
    passiveTrait: { id: 'blaze_1', name: 'Mồi Lửa', description: 'Khi HP dưới 40%, tăng 20% sát thương đòn đánh Hỏa.' },
    baseStats: { hp: 400, atk: 58, def: 45, spd: 65, critRate: 0.12, critDmg: 1.5 },
    skills: [
      { id: 'ember_scratch', name: 'Cào Lửa', element: 'fire', power: 40, energyCost: 0, category: 'physical', description: 'Đòn cào bén ngót hồi 1 Năng lượng' },
      { id: 'ember_breath', name: 'Hơi Thở Tro Tàn', element: 'fire', power: 70, energyCost: 1, category: 'special', description: 'Phun lửa có 35% gây Thiêu đốt', effectType: 'burn', effectChance: 0.35, effectDuration: 2 },
      { id: 'ember_burst', name: 'Bộc Phá Hỏa Cầu', element: 'fire', power: 120, energyCost: 3, category: 'special', description: 'Tuyệt kỹ dồn nén hỏa diễm bộc phá cực mạnh' },
    ],
    description: 'Ngọn lửa trên đuôi phản ánh sinh mệnh và ý chí chiến đấu quật cường của loài thằn lằn lửa bò sát.',
  },

  // --- 2. KHỦNG LONG TIỀN SỬ: Hỏa Khủng Long (Model: raptor.glb - Khủng long ăn thịt 2 chân) ---
  flame_raptor: {
    id: 'flame_raptor',
    pokedexId: 5,
    name: 'Hỏa Khủng Long',
    title: 'Thợ Săn Nham Thạch',
    group: 'beast',
    archetype: 'raptor',
    element: 'fire',
    role: 'fighter',
    rarity: 'Rare',
    stage: 1,
    passiveTrait: { id: 'blaze_2', name: 'Nham Thạch Huyết', description: 'Đòn đánh thường có 25% tự tăng 20% ATK.' },
    baseStats: { hp: 610, atk: 86, def: 64, spd: 80, critRate: 0.16, critDmg: 1.6 },
    skills: [
      { id: 'flame_claw', name: 'Trảo Lửa Bùng Cháy', element: 'fire', power: 55, energyCost: 0, category: 'physical', description: 'Đòn chém dũng mãnh hồi 1 Năng lượng' },
      { id: 'fire_spin', name: 'Lốc Xoáy Lửa', element: 'fire', power: 85, energyCost: 1, category: 'special', description: 'Bọc đối thủ vào lốc xoáy gây Thiêu đốt', effectType: 'burn', effectChance: 0.5, effectDuration: 2 },
      { id: 'inferno_dive', name: 'Oanh Tạc Dung Nham', element: 'fire', power: 145, energyCost: 3, category: 'physical', description: 'Lao thẳng từ trên không với sức nóng dung nham' },
    ],
    description: 'Loài khủng long săn mồi cổ đại kỷ Phấn trắng, móng vuốt rực lửa sắc bén và khát khao săn mồi.',
  },

  // --- 3. THẦN THÚ HUYỀN THOẠI: Hắc Hỏa Thần Long (Model: dragon.glb - Rồng thần thoại có cánh) ---
  inferno_dragon: {
    id: 'inferno_dragon',
    pokedexId: 6,
    name: 'Hắc Hỏa Thần Long',
    title: 'Bá Chủ Thần Long',
    group: 'beast',
    archetype: 'dragon',
    element: 'fire',
    role: 'fighter',
    rarity: 'Epic',
    stage: 1,
    passiveTrait: { id: 'solar_power', name: 'Thần Diễm Viễn Cổ', description: 'Mọi đòn đánh bạo kích tự động gây hiệu ứng Thiêu Đốt.' },
    baseStats: { hp: 920, atk: 125, def: 90, spd: 100, critRate: 0.22, critDmg: 1.85 },
    skills: [
      { id: 'dragon_claw', name: 'Long Trảo Liệt Diễm', element: 'fire', power: 70, energyCost: 0, category: 'physical', description: 'Vuốt rồng xé rách phòng ngự hồi 1 Năng lượng' },
      { id: 'flare_blitz', name: 'Hỏa Thần Cuồng Nộ', element: 'fire', power: 105, energyCost: 2, category: 'physical', description: 'Phá giáp đối thủ 35% trong 2 lượt', effectType: 'def_break', effectChance: 0.65, effectDuration: 2 },
      { id: 'blast_burn', name: 'Thiên Hỏa Phần Diệt', element: 'fire', power: 185, energyCost: 3, category: 'special', targeting: 'all_enemies', description: 'Tuyệt kỹ tối thượng thiêu rụi toàn bộ chiến trường' },
    ],
    description: 'Thần Long sải cánh rực lửa phương Tây trong truyền thuyết cổ xưa, hơi thở thiêu rụi vạn vật.',
  },

  // --- NATURE FLORA/BEAST LINE (Support/Titan) ---
  seed_sprout: {
    id: 'seed_sprout',
    pokedexId: 1,
    name: 'Mầm Xanh Thảo Mộc',
    title: 'Sứ Giả Rừng Già',
    group: 'beast',
    archetype: 'titan',
    element: 'nature',
    role: 'support',
    rarity: 'Common',
    stage: 1,
    evolvesTo: 'bloom_beast',
    evolveLevel: 16,
    passiveTrait: { id: 'overgrow_1', name: 'Quang Hợp', description: 'Tăng 15% hiệu quả hồi phục và hút máu.' },
    baseStats: { hp: 470, atk: 49, def: 58, spd: 45, critRate: 0.10, critDmg: 1.5 },
    skills: [
      { id: 'vine_whip', name: 'Roi Mây Gai Nhọn', element: 'nature', power: 42, energyCost: 0, category: 'physical', description: 'Quất roi mây hồi 1 Năng lượng' },
      { id: 'leech_seed', name: 'Ký Sinh Hút Máu', element: 'nature', power: 60, energyCost: 1, category: 'special', description: 'Hồi 40% sát thương gây ra', effectType: 'lifesteal', effectChance: 1.0, effectDuration: 1 },
      { id: 'solar_beam_junior', name: 'Tụ Mộc Pháo', element: 'nature', power: 115, energyCost: 3, category: 'special', description: 'Mầm xanh hút sinh khí rừng rồi bắn chùm gai' },
    ],
    description: 'Hạt mầm trên lưng lớn lên từng ngày nhờ quang hợp và năng lượng từ đất mẹ.',
  },
  bloom_beast: {
    id: 'bloom_beast',
    pokedexId: 2,
    name: 'Cự Thảo Nụ Hoa',
    title: 'Hộ Thần Rừng Xanh',
    group: 'beast',
    archetype: 'titan',
    element: 'nature',
    role: 'support',
    rarity: 'Rare',
    stage: 2,
    evolvesTo: 'gaia_titan',
    evolveLevel: 36,
    passiveTrait: { id: 'chlorophyll', name: 'Diệp Lục Tố', description: 'Tăng 20% Tốc độ SPD khi bước vào trận.' },
    baseStats: { hp: 700, atk: 72, def: 78, spd: 60, critRate: 0.14, critDmg: 1.5 },
    skills: [
      { id: 'razor_leaf', name: 'Lưỡi Dao Lá Cắt', element: 'nature', power: 60, energyCost: 0, category: 'physical', description: 'Phóng lá sắt bén hồi 1 Năng lượng' },
      { id: 'sweet_scent_drain', name: 'Hương Thảo Đoạt Mệnh', element: 'nature', power: 80, energyCost: 1, category: 'special', description: 'Gây sát thương và hút 45% máu', effectType: 'lifesteal', effectChance: 1.0, effectDuration: 1 },
        { id: 'petals_dance', name: 'Vũ Điệu Hoa Độc', element: 'nature', power: 140, energyCost: 3, category: 'special', targeting: 'all_enemies', description: 'Cơn bão cánh hoa sắc nhọn càn quét đội hình' },
    ],
    description: 'Nụ hoa hồng hé nở tỏa ra hương thơm làm giảm sĩ khí và ý chí của kẻ địch.',
  },
  gaia_titan: {
    id: 'gaia_titan',
    pokedexId: 3,
    name: 'Vạn Cổ Thụ Thần',
    title: 'Chúa Tể Địa Linh',
    group: 'beast',
    archetype: 'titan',
    element: 'nature',
    role: 'support',
    rarity: 'Epic',
    stage: 3,
    passiveTrait: { id: 'thick_fat', name: 'Mộc Thần Vực Dậy', description: 'Khi bị tấn công chí mạng, tự động hồi ngay 18% HP.' },
    baseStats: { hp: 1020, atk: 106, def: 112, spd: 80, critRate: 0.18, critDmg: 1.65 },
    skills: [
      { id: 'power_whip', name: 'Thần Mộc Roi Thần', element: 'nature', power: 70, energyCost: 0, category: 'physical', description: 'Đòn quất hủy diệt hồi 1 Năng lượng' },
      { id: 'nature_absorb', name: 'Địa Khí Hấp Thụ', element: 'nature', power: 95, energyCost: 2, category: 'special', description: 'Gây sát thương nặng và hồi 50% máu gây ra', effectType: 'lifesteal', effectChance: 1.0, effectDuration: 1 },
      { id: 'frenzy_plant', name: 'Vạn Rễ Xuyên Tâm', element: 'nature', power: 180, energyCost: 3, category: 'special', description: 'Rễ cây cổ thụ khổng lồ trồi lên đâm xuyên mục tiêu' },
    ],
    description: 'Đóa đại hoa nở rực rỡ có khả năng điều khiển toàn bộ sinh khí của thảo mộc tự nhiên.',
  },

  // --- LIGHTNING LINE (Assassin/Ranged) ---
  spark_rodent: {
    id: 'spark_rodent',
    pokedexId: 25,
    name: 'Lôi Điện Thử',
    title: 'Tia Chớp Vàng',
    group: 'beast',
    archetype: 'rodent',
    element: 'lightning',
    role: 'assassin',
    rarity: 'Common',
    stage: 1,
    evolvesTo: 'thunder_monarch',
    evolveLevel: 30,
    passiveTrait: { id: 'static_shock', name: 'Tĩnh Điện Phản Chấn', description: 'Khi bị trúng đòn cận chiến, có 25% làm tê liệt kẻ địch.' },
    baseStats: { hp: 440, atk: 80, def: 44, spd: 118, critRate: 0.25, critDmg: 1.7 },
    skills: [
      { id: 'quick_attack', name: 'Điện Quang Cắn Lướt', element: 'lightning', power: 45, energyCost: 0, category: 'physical', description: 'Chuột sét cắn lướt, hồi 1 Năng lượng' },
      { id: 'thunderbolt', name: 'Thập Vạn Vôn Sét', element: 'lightning', power: 85, energyCost: 1, category: 'special', description: 'Có 35% làm Choáng đối thủ 1 lượt', effectType: 'stun', effectChance: 0.35, effectDuration: 1 },
      { id: 'volt_tackle', name: 'Lôi Điện Oanh Kích', element: 'lightning', power: 145, energyCost: 3, category: 'physical', description: 'Bọc tia sét quanh thân lao thẳng vào kẻ địch' },
    ],
    description: 'Hai túi má màu đỏ tích tụ điện lượng hàng ngàn volt, luôn sẵn sàng phóng điện tự vệ.',
  },
  thunder_monarch: {
    id: 'thunder_monarch',
    pokedexId: 26,
    name: 'Lôi Đình Cuồng Thú',
    title: 'Thiên Phạt Chi Lôi',
    group: 'beast',
    archetype: 'rodent',
    element: 'lightning',
    role: 'assassin',
    rarity: 'Rare',
    stage: 2,
    passiveTrait: { id: 'lightning_rod', name: 'Lôi Đình Tụ Khí', description: 'Mỗi lượt tự tăng 6% Tốc độ SPD (cộng dồn tối đa 5 lần).' },
    baseStats: { hp: 820, atk: 118, def: 68, spd: 135, critRate: 0.30, critDmg: 1.95 },
    skills: [
      { id: 'spark_strike', name: 'Lôi Kích Bạo Liệt', element: 'lightning', power: 65, energyCost: 0, category: 'physical', description: 'Cú đấm tích điện cao thế hồi 1 Năng lượng' },
      { id: 'plasma_field', name: 'Lưới Điện Plasma', element: 'lightning', power: 95, energyCost: 2, category: 'special', description: 'Làm Choáng đối thủ và tăng 30% ATK bản thân', effectType: 'stun', effectChance: 0.5, effectDuration: 1 },
      { id: 'thunder_judgment', name: 'Thiên Lôi Phán Quyết', element: 'lightning', power: 180, energyCost: 3, category: 'special', description: 'Gọi sấm sét từ chín tầng mây đánh tan tác quân thù' },
    ],
    description: 'Chiếc đuôi dài đóng vai trò như cột thu lôi xả năng lượng điện khủng khiếp xuống đất.',
  },

  // =========================================================================
  // 2. ANCIENT GROUP: Sinh vật cổ đại / Khủng long / Tiền sử
  // =========================================================================

  raptor_ancient: {
    id: 'raptor_ancient',
    pokedexId: 1007,
    name: 'Tật Phong Raptor',
    title: 'Thợ Săn Kỷ Jura',
    group: 'ancient',
    archetype: 'raptor',
    element: 'wind',
    role: 'fighter',
    rarity: 'Rare',
    stage: 1,
    evolvesTo: 'raptor_frost',
    evolveLevel: 30,
    passiveTrait: { id: 'pack_hunter', name: 'Săn Theo Bầy', description: 'Tăng 15% Tốc độ và Bạo kích khi có đồng đội cùng nhóm Ancient.' },
    baseStats: { hp: 580, atk: 88, def: 55, spd: 110, critRate: 0.22, critDmg: 1.7 },
    skills: [
      { id: 'sickle_claw', name: 'Vuốt Liềm Xé Thịt', element: 'wind', power: 52, energyCost: 0, category: 'physical', description: 'Chém móng vuốt liềm hồi 1 Năng lượng' },
      { id: 'screech_pounce', name: 'Gầm Thét Vồ Mồi', element: 'wind', power: 88, energyCost: 1, category: 'physical', description: 'Phá giáp kẻ địch 30%', effectType: 'def_break', effectChance: 0.6, effectDuration: 2 },
      { id: 'predator_frenzy', name: 'Cuồng Bạo Tiền Sử', element: 'wind', power: 150, energyCost: 3, category: 'physical', description: 'Liên tục tấn công điểm yếu xé nát kẻ địch' },
    ],
    description: 'Loài khủng long săn mồi kỷ Phấn trắng với móng vuốt lưỡi liềm sắc bén và tốc độ phi thường.',
  },
  raptor_frost: {
    id: 'raptor_frost',
    pokedexId: 1008,
    name: 'Băng Phong Raptor',
    title: 'Thợ Săn Băng Hà',
    group: 'ancient',
    archetype: 'raptor',
    element: 'ice',
    role: 'assassin',
    rarity: 'Rare',
    stage: 2,
    evolvesTo: 'rex_primordial',
    evolveLevel: 45,
    passiveTrait: { id: 'glacial_strike', name: 'Băng Phách Sát Khí', description: 'Đòn đánh bạo kích có 40% làm Đóng Băng đối thủ 1 lượt.' },
    baseStats: { hp: 780, atk: 116, def: 72, spd: 125, critRate: 0.28, critDmg: 1.9 },
    skills: [
      { id: 'ice_sickle', name: 'Hàn Băng Thần Trảo', element: 'ice', power: 65, energyCost: 0, category: 'physical', description: 'Đòn cào băng giá hồi 1 Năng lượng' },
      { id: 'blizzard_fang', name: 'Bão Tuyết Nanh Nhọn', element: 'ice', power: 100, energyCost: 2, category: 'physical', description: 'Gây sát thương và đóng băng kẻ địch', effectType: 'freeze', effectChance: 0.5, effectDuration: 1 },
      { id: 'absolute_zero_pounce', name: 'Tuyệt Đối Hàn Độ Oanh Kích', element: 'ice', power: 175, energyCost: 3, category: 'physical', description: 'Tạo vùng cực lạnh đóng băng và hủy diệt mục tiêu' },
    ],
    description: 'Thích nghi qua kỷ băng hà, cơ thể phủ gai tuyết sắc lạnh có thể đóng băng con mồi trong nháy mắt.',
  },
  rex_primordial: {
    id: 'rex_primordial',
    pokedexId: 1009,
    name: 'Viễn Cổ Bạo Long',
    title: 'Bá Chủ Kỷ Tiền Sử',
    group: 'ancient',
    archetype: 'raptor',
    element: 'earth',
    role: 'fighter',
    rarity: 'Legendary',
    stage: 3,
    passiveTrait: { id: 'apex_predator', name: 'Đỉnh Cao Chuỗi Thức Ăn', description: 'Đòn đánh bỏ qua 30% giáp của mọi đối thủ.' },
    baseStats: { hp: 1100, atk: 142, def: 105, spd: 98, critRate: 0.30, critDmg: 2.1 },
    skills: [
      { id: 'titan_crush', name: 'Cú Đạp Địa Chấn', element: 'earth', power: 75, energyCost: 0, category: 'physical', description: 'Đạp vỡ mặt đất hồi 1 Năng lượng' },
      { id: 'rex_roar', name: 'Hống Thần Viễn Cổ', element: 'earth', power: 115, energyCost: 2, category: 'special', targeting: 'all_enemies', description: 'Gầm gây sát thương và có 65% làm Choáng toàn bộ đội hình đối phương', effectType: 'stun', effectChance: 0.65, effectDuration: 1 },
      { id: 'primordial_extinction', name: 'Đại Hủy Diệt Tiền Sử', element: 'earth', power: 210, energyCost: 3, category: 'physical', description: 'Cú cắn nghiền nát sinh mệnh của kẻ địch' },
    ],
    description: 'Bá chủ tuyệt đối của kỷ tiền sử, sở hữu lực cắn có thể bẻ gãy cả kim loại cứng nhất.',
  },

  // =========================================================================
  // 3. ARCANE GROUP: Sinh vật ma thuật / Giả tưởng / Slime / Golem
  // =========================================================================

  slime_hydro: {
    id: 'slime_hydro',
    pokedexId: 1010,
    name: 'Lam Thạch Slime',
    title: 'Thạch Linh Nguyên Tố',
    group: 'arcane',
    archetype: 'slime',
    element: 'water',
    role: 'controller',
    rarity: 'Common',
    stage: 1,
    evolvesTo: 'slime_crystal',
    evolveLevel: 20,
    passiveTrait: { id: 'gel_body', name: 'Thân Thể Thạch Dẻo', description: 'Giảm 25% sát thương vật lý nhận vào.' },
    baseStats: { hp: 480, atk: 45, def: 60, spd: 50, critRate: 0.10, critDmg: 1.5 },
    skills: [
      { id: 'gel_bounce', name: 'Nảy Thạch Đàn Hồi', element: 'water', power: 38, energyCost: 0, category: 'physical', description: 'Cú nảy dẻo hồi 1 Năng lượng' },
      { id: 'acid_spray', name: 'Axit Ăn Mòn', element: 'water', power: 70, energyCost: 1, category: 'special', description: 'Phá giáp mục tiêu 35%', effectType: 'def_break', effectChance: 0.6, effectDuration: 2 },
      { id: 'slime_absorb', name: 'Hấp Thụ Thần Kích', element: 'water', power: 120, energyCost: 3, category: 'special', description: 'Bọc lấy đối phương hút máu và tạo Khiên Bảo Hộ', effectType: 'barrier', effectDuration: 2 },
    ],
    description: 'Thân thể thạch trong suốt chứa lõi năng lượng ma thuật, có thể hấp thu mọi chấn động vật lý.',
  },
  slime_crystal: {
    id: 'slime_crystal',
    pokedexId: 1011,
    name: 'Băng Tinh Ma Slime',
    title: 'Vua Thạch Băng Giá',
    group: 'arcane',
    archetype: 'slime',
    element: 'ice',
    role: 'controller',
    rarity: 'Rare',
    stage: 2,
    passiveTrait: { id: 'frozen_gel', name: 'Băng Giáp Phản Xạ', description: 'Kẻ địch đánh trúng Slime bị giảm 20% Tốc độ SPD.' },
    baseStats: { hp: 820, atk: 75, def: 98, spd: 65, critRate: 0.15, critDmg: 1.6 },
    skills: [
      { id: 'frost_glob', name: 'Bắn Cầu Băng', element: 'ice', power: 58, energyCost: 0, category: 'special', description: 'Bắn thạch băng hồi 1 Năng lượng' },
      { id: 'crystal_freeze', name: 'Băng Tinh Phong Tỏa', element: 'ice', power: 92, energyCost: 2, category: 'special', description: 'Đóng băng đối thủ 1 lượt', effectType: 'freeze', effectChance: 0.6, effectDuration: 1 },
      { id: 'king_slime_burst', name: 'Băng Hoàng Bộc Phá', element: 'ice', power: 165, energyCost: 3, category: 'special', description: 'Nổ tung gai tinh thể băng gây sát thương và choáng', effectType: 'stun', effectChance: 0.5, effectDuration: 1 },
    ],
    description: 'Đội chiếc vương miện băng tinh thể lấp lánh, nắm giữ quyền năng thao túng nhiệt độ cực hàn.',
  },
  golem_rune: {
    id: 'golem_rune',
    pokedexId: 1012,
    name: 'Phù Văn Nham Ma',
    title: 'Vệ Binh Cổ Tự',
    group: 'arcane',
    archetype: 'golem',
    element: 'earth',
    role: 'tank',
    rarity: 'Rare',
    stage: 2,
    evolvesTo: 'quartz_golem',
    evolveLevel: 32,
    passiveTrait: { id: 'rune_fortress', name: 'Trận Pháp Phù Văn', description: 'Khởi đầu trận với Khiên Chắn +30% HP tối đa.' },
    baseStats: { hp: 960, atk: 85, def: 125, spd: 40, critRate: 0.12, critDmg: 1.5 },
    skills: [
      { id: 'stone_fist', name: 'Cự Thạch Nắm Đấm', element: 'earth', power: 60, energyCost: 0, category: 'physical', description: 'Đấm đá nứt nẻ hồi 1 Năng lượng' },
      { id: 'rune_shield', name: 'Hộ Thể Phù Văn', element: 'earth', power: 0, energyCost: 1, category: 'status', description: 'Tăng 40% Phòng thủ và cấp Khiên cho cả đội', effectType: 'barrier', effectDuration: 3 },
        { id: 'earthquake_slam', name: 'Địa Chấn Càn Khôn', element: 'earth', power: 150, energyCost: 3, category: 'physical', targeting: 'all_enemies', description: 'Đập mạnh xuống đất gây chấn động Choáng toàn quân', effectType: 'stun', effectChance: 0.6, effectDuration: 1 },
    ],
    description: 'Được tạo thành từ các khối đá cổ ngữ lơ lửng, bức tường thành ma thuật không thể xuyên phá.',
  },

  // =========================================================================
  // 4. MYTHIC GROUP: Thần thoại / Truyền thuyết
  // =========================================================================

  sky_dragon: {
    id: 'sky_dragon',
    pokedexId: 149,
    name: 'Khởi Nguyên Long Thần',
    title: 'Hải Thiên Hộ Mệnh',
    group: 'mythic',
    archetype: 'dragon',
    element: 'light',
    role: 'ranged',
    rarity: 'Epic',
    stage: 3,
    passiveTrait: { id: 'multiscale', name: 'Vảy Rồng Bất Khả Xâm Phạm', description: 'Khi đầy máu, nhận giảm 50% sát thương từ đòn đánh đầu tiên.' },
    baseStats: { hp: 980, atk: 126, def: 98, spd: 96, critRate: 0.20, critDmg: 1.8 },
    skills: [
      { id: 'wing_attack', name: 'Cánh Ánh Sáng Chém', element: 'light', power: 65, energyCost: 0, category: 'physical', description: 'Đập cánh ánh sáng hồi 1 Năng lượng' },
      { id: 'dragon_dance', name: 'Long Vũ Thần Công', element: 'light', power: 0, energyCost: 1, category: 'status', description: 'Tăng 35% ATK trong 3 lượt', effectType: 'atk_up', effectChance: 1.0, effectDuration: 3 },
      { id: 'hyper_beam', name: 'Quang Ba Thần Nộ', element: 'light', power: 190, energyCost: 3, category: 'special', description: 'Chùm sáng năng lượng hủy diệt xuyên thấu' },
    ],
    description: 'Long phương Đông trong bộ long, lân, quy, phụng. Thân dài, có sừng, không cánh dơi.',
  },
  phoenix_solar: {
    id: 'phoenix_solar',
    pokedexId: 1013,
    name: 'Chu Tước Thần Điểu',
    title: 'Thần Điểu Tái Sinh',
    group: 'mythic',
    archetype: 'phoenix',
    element: 'fire',
    role: 'support',
    rarity: 'Legendary',
    stage: 3,
    passiveTrait: { id: 'rebirth_flame', name: 'Niết Bàn Trùng Sinh', description: 'Khi nhận sát thương kết liễu, tự động hồi sinh với 50% HP (1 lần/trận).' },
    baseStats: { hp: 1020, atk: 130, def: 95, spd: 115, critRate: 0.25, critDmg: 1.85 },
    skills: [
      { id: 'solar_talon', name: 'Kim Ô Liệt Trảo', element: 'fire', power: 68, energyCost: 0, category: 'physical', description: 'Vuốt lửa thánh hồi 1 Năng lượng' },
      { id: 'sacred_heal_flame', name: 'Thần Hỏa Trị Liệu', element: 'fire', power: 0, energyCost: 2, category: 'status', description: 'Hồi 35% HP tối đa và tăng công cho toàn đội', healPercent: 35, healTarget: 'all_allies', effectType: 'atk_up', effectDuration: 2 },
        { id: 'phoenix_cataclysm', name: 'Niết Bàn Thiên Hỏa Phán Quyết', element: 'fire', power: 200, energyCost: 3, category: 'special', targeting: 'all_enemies', description: 'Bùng nổ biển lửa thiêu đốt tất cả kẻ địch', effectType: 'burn', effectChance: 1.0, effectDuration: 3 },
    ],
    description: 'Phụng trong bộ long, lân, quy, phụng. Tứ Tượng phương Nam, lửa vừa thiêu vừa ban lại sinh mệnh.',
  },

  // =========================================================================
  // 5. ABERRANT GROUP: Dị biến / Void / Undead / Hắc ám
  // =========================================================================

  aberrant_wolf: {
    id: 'aberrant_wolf',
    pokedexId: 1014,
    name: 'Ám Ảnh Ma Lang',
    title: 'Lang Vương Hư Không',
    group: 'aberrant',
    archetype: 'wolf',
    element: 'dark',
    role: 'assassin',
    rarity: 'Rare',
    stage: 2,
    evolvesTo: 'void_emperor',
    evolveLevel: 50,
    passiveTrait: { id: 'shadow_frenzy', name: 'Cuồng Nộ Bóng Đêm', description: 'Mỗi lần tiêu diệt kẻ địch, hồi đầy Năng lượng và nhận 100% Bạo kích lượt kế.' },
    baseStats: { hp: 760, atk: 122, def: 64, spd: 130, critRate: 0.32, critDmg: 2.0 },
    skills: [
      { id: 'shadow_bite', name: 'Nanh Vuốt Hắc Ám', element: 'dark', power: 65, energyCost: 0, category: 'physical', description: 'Cắn xé bóng đêm hồi 1 Năng lượng' },
      { id: 'void_rupture', name: 'Xé Rách Không Gian', element: 'dark', power: 105, energyCost: 2, category: 'physical', description: 'Phá giáp 40% và hút 35% máu', effectType: 'def_break', effectChance: 0.7, effectDuration: 2 },
      { id: 'abyss_howl', name: 'Vực Thẳm Ma Hống', element: 'dark', power: 170, energyCost: 3, category: 'special', description: 'Tiếng hú tử thần bóp nghẹt ý chí kẻ địch' },
    ],
    description: 'Linh thú sói bị biến dị bởi năng lượng Hư Không, thân thể toát ra khói tím chết chóc.',
  },
  void_emperor: {
    id: 'void_emperor',
    pokedexId: 150,
    name: 'Hư Không Siêu Thần',
    title: 'Thần Tạo Hóa Vô Song',
    group: 'aberrant',
    archetype: 'aberrant',
    element: 'dark',
    role: 'controller',
    rarity: 'Mythic',
    stage: 3,
    passiveTrait: { id: 'pressure_god', name: 'Uy Áp Thần Thánh', description: 'Giảm 25% toàn bộ sát thương của phe địch đối diện.' },
    baseStats: { hp: 1150, atk: 145, def: 102, spd: 138, critRate: 0.35, critDmg: 2.2 },
    skills: [
      { id: 'psycho_cut', name: 'Hư Không Đoạt Hồn', element: 'dark', power: 75, energyCost: 0, category: 'physical', description: 'Lưỡi kiếm không gian hồi 1 Năng lượng' },
      { id: 'shadow_ball', name: 'Ám Hắc Hỗn Độn Cầu', element: 'dark', power: 120, energyCost: 2, category: 'special', description: 'Quả cầu hắc ám phá 45% giáp đối thủ', effectType: 'def_break', effectChance: 0.8, effectDuration: 2 },
      { id: 'psystrike_oblivion', name: 'Tịch Diệt Không Gian Kích', element: 'dark', power: 215, energyCost: 3, category: 'special', description: 'Tuyệt kỹ tối thượng bóp méo không gian thời gian' },
    ],
    description: 'Thực thể Hư Không tối thượng vượt qua mọi giới hạn vật chất, thống trị chiều không gian bóng tối.',
  },

  // =========================================================================
  // 6. COVERAGE EXPANSION: Combat identities for the first 36-species milestone
  // =========================================================================
  gale_falcon: {
    id: 'gale_falcon',
    pokedexId: 1015,
    name: 'Thanh Vũ Ưng',
    title: 'Tuần Ưng Của Tầng Mây',
    group: 'beast',
    archetype: 'phoenix',
    element: 'wind',
    role: 'ranged',
    rarity: 'Common',
    stage: 1,
    passiveTrait: { id: 'keen_sight', name: 'Mắt Ưng Săn Mồi', description: 'Kỹ năng đánh dấu mục tiêu yếu máu để đồng đội dễ tập trung hỏa lực.' },
    baseStats: { hp: 520, atk: 92, def: 48, spd: 112, critRate: 0.2, critDmg: 1.65 },
    skills: [
      { id: 'gale_pinfeather', name: 'Lông Vũ Xuyên Gió', element: 'wind', power: 48, energyCost: 0, category: 'special', description: 'Bắn một lông vũ gió chính xác, hồi 1 Năng lượng.' },
      { id: 'gale_sighting', name: 'Ưng Nhãn Định Vị', element: 'wind', power: 82, energyCost: 1, category: 'special', description: 'Đánh trúng một mục tiêu và phá 25% giáp trong 2 lượt.', effectType: 'def_break', effectChance: 0.75, effectDuration: 2 },
      { id: 'crosswind_volley', name: 'Vũ Tiễn Liên Hoàn', element: 'wind', power: 138, energyCost: 3, category: 'special', targeting: 'all_enemies', description: 'Bắn loạt tên lông vũ quét qua toàn bộ đối thủ.' },
    ],
    description: 'Ưng săn mồi lượn sát tầng mây, dùng thị lực sắc bén tìm ra kẽ hở trong đội hình địch.',
  },
  mist_owl: {
    id: 'mist_owl',
    pokedexId: 1016,
    name: 'Cú Sương Lam',
    title: 'Dẫn Đường Trong Màn Sương',
    group: 'arcane',
    archetype: 'phoenix',
    element: 'ice',
    role: 'support',
    rarity: 'Rare',
    stage: 1,
    passiveTrait: { id: 'quiet_watch', name: 'Canh Gác Tĩnh Lặng', description: 'Giữ nhịp đội hình bằng khả năng hỗ trợ đồng minh bị thương.' },
    baseStats: { hp: 680, atk: 64, def: 78, spd: 96, critRate: 0.12, critDmg: 1.5 },
    skills: [
      { id: 'mist_feather', name: 'Vũ Sương Êm Dịu', element: 'ice', power: 40, energyCost: 0, category: 'special', description: 'Lướt qua mục tiêu bằng luồng gió lạnh, hồi 1 Năng lượng.' },
      { id: 'mist_herbs', name: 'Sương Cú Hồi Mạch', element: 'ice', power: 0, energyCost: 1, category: 'status', description: 'Cú sương thổi hơi lạnh, hồi 22% HP tối đa cho đồng minh thấp máu nhất.', healPercent: 22, healTarget: 'lowest_hp_ally' },
      { id: 'owl_frost_circle', name: 'Vòng Trăng Băng Vũ', element: 'ice', power: 112, energyCost: 3, category: 'special', targeting: 'all_enemies', description: 'Gây sát thương toàn địch, có 30% đóng băng mỗi mục tiêu.', effectType: 'freeze', effectChance: 0.3, effectDuration: 1 },
    ],
    description: 'Cú ma thuật bay không tiếng động, dẫn đường cho đồng minh bằng những đốm sáng trong sương lạnh.',
  },
  storm_serpent: {
    id: 'storm_serpent',
    pokedexId: 1017,
    name: 'Xà Long Lốc Xoáy',
    title: 'Kẻ Uốn Dòng Phong Bạo',
    group: 'ancient',
    archetype: 'dragon',
    element: 'wind',
    role: 'controller',
    rarity: 'Rare',
    stage: 1,
    passiveTrait: { id: 'storm_pressure', name: 'Áp Suất Cuồng Phong', description: 'Chuyên làm rối đội hình bằng đòn đánh diện rộng và khống chế.' },
    baseStats: { hp: 700, atk: 76, def: 66, spd: 88, critRate: 0.14, critDmg: 1.55 },
    skills: [
      { id: 'serpent_wind_bite', name: 'Nanh Gió Cuộn', element: 'wind', power: 44, energyCost: 0, category: 'physical', description: 'Cắn nhanh bằng luồng gió xoáy, hồi 1 Năng lượng.' },
      { id: 'cyclone_bind', name: 'Phong Nhãn Trói Chân', element: 'wind', power: 72, energyCost: 1, category: 'special', description: 'Có 45% làm choáng mục tiêu trong 1 lượt.', effectType: 'stun', effectChance: 0.45, effectDuration: 1 },
      { id: 'storm_sweep', name: 'Bão Quét Cửu Tầng', element: 'wind', power: 125, energyCost: 3, category: 'special', targeting: 'all_enemies', description: 'Cuốn toàn bộ đối thủ vào một luồng bão lớn.' },
    ],
    description: 'Xà long cổ đại bơi giữa mây giông, tạo những luồng gió xoáy để chia cắt đội hình đối phương.',
  },
  coral_manta: {
    id: 'coral_manta',
    pokedexId: 1018,
    name: 'Cá Đuối San Hô',
    title: 'Lướt Sĩ Vịnh Ngọc',
    group: 'beast',
    archetype: 'ray',
    element: 'water',
    role: 'ranged',
    rarity: 'Rare',
    stage: 1,
    passiveTrait: { id: 'reef_current', name: 'Dòng Chảy Rạn Ngầm', description: 'Tạo áp lực từ hàng sau bằng các đợt sóng đánh nhiều mục tiêu.' },
    baseStats: { hp: 560, atk: 86, def: 58, spd: 94, critRate: 0.16, critDmg: 1.6 },
    skills: [
      { id: 'manta_splash', name: 'Vây Nước Lướt Sóng', element: 'water', power: 46, energyCost: 0, category: 'special', description: 'Phóng một lưỡi nước về phía mục tiêu, hồi 1 Năng lượng.' },
      { id: 'reef_jet', name: 'Thủy Pháo Rạn Ngầm', element: 'water', power: 80, energyCost: 1, category: 'special', description: 'Tia nước áp lực cao phá 25% giáp trong 2 lượt.', effectType: 'def_break', effectChance: 0.65, effectDuration: 2 },
      { id: 'tide_wing', name: 'Triều Dâng Bạt Ngàn', element: 'water', power: 132, energyCost: 3, category: 'special', targeting: 'all_enemies', description: 'Tạo sóng lớn gây sát thương toàn đội đối phương.' },
    ],
    description: 'Cá đuối manta lướt sát rạn san hô, dùng đôi vây rộng điều khiển những lưỡi sóng chính xác.',
  },
  thorn_stag: {
    id: 'thorn_stag',
    pokedexId: 1019,
    name: 'Lộc Giáp Gai',
    title: 'Hộ Vệ Rừng Gai',
    group: 'beast',
    archetype: 'titan',
    element: 'nature',
    role: 'tank',
    rarity: 'Common',
    stage: 1,
    passiveTrait: { id: 'briar_guard', name: 'Gạc Gai Hộ Mệnh', description: 'Đứng tuyến đầu và tạo khiên để che chắn đồng minh.' },
    baseStats: { hp: 850, atk: 62, def: 108, spd: 56, critRate: 0.08, critDmg: 1.5 },
    skills: [
      { id: 'stag_butt', name: 'Húc Gạc Rừng Sâu', element: 'nature', power: 42, energyCost: 0, category: 'physical', description: 'Húc bằng cặp gạc cứng, hồi 1 Năng lượng.' },
      { id: 'briar_shell', name: 'Vỏ Gai Sinh Trưởng', element: 'nature', power: 0, energyCost: 1, category: 'status', description: 'Tạo khiên bằng 12% HP tối đa cho toàn đội.', effectType: 'barrier', barrierPercent: 0.12, effectDuration: 2 },
      { id: 'rooted_bastion', name: 'Thành Lũy Rễ Cổ Thụ', element: 'nature', power: 0, energyCost: 3, category: 'status', description: 'Tạo khiên bằng 16% HP tối đa cho toàn đội.', effectType: 'barrier', barrierPercent: 0.16, effectDuration: 2 },
    ],
    description: 'Lộc rừng có gạc phủ gai gỗ, dùng bộ rễ bám sâu tạo lớp bảo hộ cho cả đàn.',
  },
  cinder_newt: {
    id: 'cinder_newt',
    pokedexId: 1020,
    name: 'Kỳ Nhông Tro Hồng',
    title: 'Thợ Săn Miệng Núi Lửa',
    group: 'ancient',
    archetype: 'raptor',
    element: 'fire',
    role: 'controller',
    rarity: 'Common',
    stage: 1,
    passiveTrait: { id: 'ember_trail', name: 'Dấu Tro Âm Ỉ', description: 'Dùng bỏng lửa để gây áp lực lên mục tiêu qua nhiều lượt.' },
    baseStats: { hp: 500, atk: 68, def: 52, spd: 78, critRate: 0.12, critDmg: 1.5 },
    skills: [
      { id: 'cinder_snap', name: 'Ngoạm Than Hồng', element: 'fire', power: 42, energyCost: 0, category: 'physical', description: 'Ngoạm nhanh bằng hàm nóng, hồi 1 Năng lượng.' },
      { id: 'ash_spit', name: 'Phun Tro Bỏng Rát', element: 'fire', power: 65, energyCost: 1, category: 'special', description: 'Có 55% thiêu đốt mục tiêu trong 2 lượt.', effectType: 'burn', effectChance: 0.55, effectDuration: 2 },
      { id: 'fumarole_burst', name: 'Miệng Khói Phun Trào', element: 'fire', power: 108, energyCost: 3, category: 'special', targeting: 'all_enemies', description: 'Phun tro nóng gây sát thương và có 30% thiêu đốt toàn địch.', effectType: 'burn', effectChance: 0.3, effectDuration: 2 },
    ],
    description: 'Kỳ nhông nhỏ sống quanh miệng núi lửa, để lại vệt tro nóng giúp kiểm soát đường tiến của đối thủ.',
  },
  iron_beetle: {
    id: 'iron_beetle',
    pokedexId: 1021,
    name: 'Bọ Tê Giáp Thạch',
    title: 'Pháo Đài Địa Tầng',
    group: 'arcane',
    archetype: 'golem',
    element: 'earth',
    role: 'tank',
    rarity: 'Common',
    stage: 1,
    passiveTrait: { id: 'stone_carapace', name: 'Mai Đá Nhiều Lớp', description: 'Chịu đòn tuyến đầu và dựng khiên cho đồng minh.' },
    baseStats: { hp: 900, atk: 72, def: 116, spd: 42, critRate: 0.08, critDmg: 1.5 },
    skills: [
      { id: 'beetle_ram', name: 'Húc Mai Địa Tầng', element: 'earth', power: 48, energyCost: 0, category: 'physical', description: 'Lấy mai đá húc bật mục tiêu, hồi 1 Năng lượng.' },
      { id: 'stone_dust', name: 'Bụi Đá Mài Giáp', element: 'earth', power: 72, energyCost: 1, category: 'physical', description: 'Làm suy yếu giáp mục tiêu 30% trong 2 lượt.', effectType: 'def_break', effectChance: 0.6, effectDuration: 2 },
      { id: 'basalt_guard', name: 'Mai Khiên Hắc Nham', element: 'earth', power: 0, energyCost: 3, category: 'status', description: 'Tạo khiên bằng 20% HP tối đa cho toàn đội.', effectType: 'barrier', barrierPercent: 0.2, effectDuration: 2 },
    ],
    description: 'Bọ giáp có mai kết tinh từ nhiều lớp đá núi lửa, chuyên đứng chắn lối tiến của kẻ địch.',
  },
  dawn_lion: {
    id: 'dawn_lion',
    pokedexId: 1022,
    name: 'Sư Tử Bình Minh',
    title: 'Dũng Sĩ Nhật Quang',
    group: 'mythic',
    archetype: 'wolf',
    element: 'light',
    role: 'fighter',
    rarity: 'Legendary',
    stage: 1,
    passiveTrait: { id: 'first_light', name: 'Ý Chí Rạng Đông', description: 'Tăng công cho đồng minh để mở nhịp phản công.' },
    baseStats: { hp: 760, atk: 98, def: 76, spd: 88, critRate: 0.18, critDmg: 1.65 },
    skills: [
      { id: 'lion_paw', name: 'Chưởng Trảo Nhật Quang', element: 'light', power: 50, energyCost: 0, category: 'physical', description: 'Đánh bằng vuốt sáng, hồi 1 Năng lượng.' },
      { id: 'dawn_roar', name: 'Hống Lệnh Bình Minh', element: 'light', power: 0, energyCost: 1, category: 'status', description: 'Tăng công cho toàn đội trong 2 lượt.', effectType: 'atk_up', effectChance: 1, effectDuration: 2 },
      { id: 'sunline_charge', name: 'Xung Kích Đường Chân Trời', element: 'light', power: 152, energyCost: 3, category: 'physical', description: 'Dồn sức mạnh ánh sáng vào một đòn đánh đơn mục tiêu.' },
    ],
    description: 'Sư tử thần thoại mang bờm sáng như bình minh, dẫn đội hình tiến lên bằng khí thế và sức mạnh.',
  },
  dusk_bat: {
    id: 'dusk_bat',
    pokedexId: 1023,
    name: 'Dơi Hắc Vũ',
    title: 'Kẻ Rình Mồi Chạng Vạng',
    group: 'aberrant',
    archetype: 'wolf',
    element: 'dark',
    role: 'assassin',
    rarity: 'Common',
    stage: 1,
    passiveTrait: { id: 'echo_hunter', name: 'Định Vị Bằng Vọng Âm', description: 'Tìm sơ hở của mục tiêu để dồn sát thương chính xác.' },
    baseStats: { hp: 510, atk: 96, def: 46, spd: 118, critRate: 0.24, critDmg: 1.75 },
    skills: [
      { id: 'bat_echo', name: 'Vọng Âm Đoạt Ảnh', element: 'dark', power: 46, energyCost: 0, category: 'physical', description: 'Lao tới theo tiếng vọng, hồi 1 Năng lượng.' },
      { id: 'night_puncture', name: 'Móng Đêm Xuyên Kẽ', element: 'dark', power: 84, energyCost: 1, category: 'physical', description: 'Đâm vào điểm yếu, phá 30% giáp mục tiêu trong 2 lượt.', effectType: 'def_break', effectChance: 0.65, effectDuration: 2 },
      { id: 'eclipse_dive', name: 'Lặn Qua Nhật Thực', element: 'dark', power: 160, energyCost: 3, category: 'physical', description: 'Bổ nhào gây sát thương lớn lên một mục tiêu.' },
    ],
    description: 'Dơi dị biến lần theo vọng âm trong bóng tối, bổ nhào nhanh để kết liễu mục tiêu sơ hở.',
  },

  // =========================================================================
  // P2b — 36 → 50: lỗ Phong/Lôi/Xạ thủ, cleanse, taunt, mark, counter
  // =========================================================================
  zephyr_lynx: {
    id: 'zephyr_lynx',
    pokedexId: 1024,
    name: 'Phong Ly Nanh',
    title: 'Móng Gió Trong Tán',
    group: 'beast',
    archetype: 'fox',
    element: 'wind',
    role: 'assassin',
    rarity: 'Common',
    stage: 1,
    passiveTrait: { id: 'wind_sight', name: 'Tầm Nhìn Gió Lùa', description: 'Lẻn đánh dấu rồi kết liễu — khác Ưng xạ thủ.' },
    baseStats: { hp: 430, atk: 98, def: 40, spd: 124, critRate: 0.26, critDmg: 1.8 },
    skills: [
      { id: 'lynx_gust', name: 'Vuốt Gió Lướt', element: 'wind', power: 46, energyCost: 0, category: 'physical', description: 'Quẹt móng, hồi 1 Năng lượng.' },
      { id: 'quill_mark', name: 'Lông Gió Định Vị', element: 'wind', power: 82, energyCost: 1, category: 'physical', description: 'Gắn dấu ấn, mục tiêu nhận thêm 20% sát thương trong 2 lượt.', effectType: 'mark', effectChance: 1, effectDuration: 2 },
      { id: 'gale_volley', name: 'Liên Hoàn Phong Trảo', element: 'wind', power: 156, energyCost: 3, category: 'physical', description: 'Dồn móng một mục tiêu đã đánh dấu.' },
    ],
    description: 'Linh miêu lẻn trong tán, đánh dấu rồi kết liễu — sát thủ Phong, khác Thanh Vũ Ưng xạ thủ.',
  },
  volt_osprey: {
    id: 'volt_osprey',
    pokedexId: 1025,
    name: 'Lôi Ưng Dương',
    title: 'Móng Sét Trên Sóng',
    group: 'mythic',
    archetype: 'phoenix',
    element: 'lightning',
    role: 'ranged',
    rarity: 'Rare',
    stage: 1,
    passiveTrait: { id: 'storm_dive', name: 'Bổ Nhào Tĩnh Điện', description: 'Đòn đánh xa xuyên giáp và đánh dấu mục tiêu ướt.' },
    baseStats: { hp: 560, atk: 108, def: 52, spd: 116, critRate: 0.22, critDmg: 1.7 },
    skills: [
      { id: 'osprey_spark', name: 'Móng Tia', element: 'lightning', power: 48, energyCost: 0, category: 'special', description: 'Móng điện châm, hồi 1 Năng lượng.' },
      { id: 'ion_mark', name: 'Dấu Tĩnh Điện', element: 'lightning', power: 88, energyCost: 1, category: 'special', description: 'Gắn dấu sét, mục tiêu nhận thêm sát thương.', effectType: 'mark', effectChance: 1, effectDuration: 2 },
      { id: 'thunder_plunge', name: 'Bổ Nhào Sấm', element: 'lightning', power: 168, energyCost: 3, category: 'special', description: 'Lao xuống một mục tiêu đã đánh dấu.' },
    ],
    description: 'Ưng thần thoại lượn trên mây sét, bổ nhào như tia chớp vào mục tiêu đã bị đánh dấu.',
  },
  halo_bison: {
    id: 'halo_bison',
    pokedexId: 1026,
    name: 'Quang Ngưu Khiên',
    title: 'Sừng Hào Quang',
    group: 'ancient',
    archetype: 'golem',
    element: 'light',
    role: 'tank',
    rarity: 'Rare',
    stage: 1,
    passiveTrait: { id: 'halo_wall', name: 'Vành Sáng Chắn', description: 'Khiêu khích để kéo hỏa lực khỏi hàng sau.' },
    baseStats: { hp: 980, atk: 62, def: 118, spd: 48, critRate: 0.08, critDmg: 1.4 },
    skills: [
      { id: 'bison_shoulder', name: 'Húc Vai Thánh', element: 'light', power: 40, energyCost: 0, category: 'physical', description: 'Húc nhẹ, hồi 1 Năng lượng.' },
      { id: 'halo_taunt', name: 'Hống Hào Quang', element: 'light', power: 0, energyCost: 1, category: 'status', description: 'Khiêu khích toàn địch trong 2 lượt.', effectType: 'taunt', effectChance: 1, effectDuration: 2 },
      { id: 'aegis_share', name: 'Khiên Chia Sừng', element: 'light', power: 0, energyCost: 3, category: 'status', description: 'Tạo khiên 18% HP cho toàn đội.', effectType: 'barrier', barrierPercent: 0.18, effectDuration: 2 },
    ],
    description: 'Bò rừng cổ đại mang vành sáng trên sừng, đứng chắn và kéo đòn về phía mình.',
  },
  dew_moth: {
    id: 'dew_moth',
    pokedexId: 1027,
    name: 'Bướm Sương',
    title: 'Cánh Sương Ban Mai',
    group: 'arcane',
    archetype: 'slime',
    element: 'nature',
    role: 'support',
    rarity: 'Common',
    stage: 1,
    passiveTrait: { id: 'dew_wash', name: 'Sương Gột Rửa', description: 'Phủi bỏng, choáng và dấu ấn khỏi đồng đội.' },
    baseStats: { hp: 430, atk: 42, def: 44, spd: 90, critRate: 0.1, critDmg: 1.45 },
    skills: [
      { id: 'dew_dust', name: 'Phấn Sương', element: 'nature', power: 32, energyCost: 0, category: 'special', description: 'Phủ phấn nhẹ, hồi 1 Năng lượng.' },
      { id: 'mist_cleanse', name: 'Sương Tẩy', element: 'nature', power: 0, energyCost: 1, category: 'status', description: 'Gột rửa hiệu ứng xấu toàn đội.', effectType: 'cleanse', effectChance: 1, effectDuration: 1 },
      { id: 'canopy_mist', name: 'Màn Sương Tán Lá', element: 'nature', power: 0, energyCost: 3, category: 'status', description: 'Hồi 18% HP đồng minh thấp máu nhất.', healPercent: 18, healTarget: 'lowest_hp_ally' },
    ],
    description: 'Bướm sương nhỏ phất cánh là đồng đội hết bỏng, hết choáng — hỗ trợ cleanse tuyến sau.',
  },
  shade_naga: {
    id: 'shade_naga',
    pokedexId: 1028,
    name: 'Ám Xà Ảnh',
    title: 'Vảy Đêm Khắc Dấu',
    group: 'aberrant',
    archetype: 'dragon',
    element: 'dark',
    role: 'controller',
    rarity: 'Rare',
    stage: 1,
    passiveTrait: { id: 'shadow_brand', name: 'Thương Ấn Bóng', description: 'Đánh dấu rồi siết sát thương lên mục tiêu đó.' },
    baseStats: { hp: 610, atk: 90, def: 70, spd: 96, critRate: 0.16, critDmg: 1.6 },
    skills: [
      { id: 'naga_coil', name: 'Quấn Bóng', element: 'dark', power: 42, energyCost: 0, category: 'special', description: 'Quấn nhẹ, hồi 1 Năng lượng.' },
      { id: 'void_brand', name: 'Ấn Hư Ảnh', element: 'dark', power: 70, energyCost: 1, category: 'special', description: 'Gắn dấu ấn bóng tối trong 2 lượt.', effectType: 'mark', effectChance: 1, effectDuration: 2 },
      { id: 'eclipse_bind', name: 'Trói Nhật Thực', element: 'dark', power: 96, energyCost: 3, category: 'special', targeting: 'all_enemies', description: 'Siết toàn đội địch, có 40% choáng mục tiêu đã dấu.', effectType: 'stun', effectChance: 0.4, effectDuration: 1 },
    ],
    description: 'Xà dị biến khắc ấn lên kẻ địch rồi siết cổ từ bóng tối — khống chế bằng dấu ấn, không spam choáng.',
  },
  granite_boar: {
    id: 'granite_boar',
    pokedexId: 1029,
    name: 'Thạch Trư',
    title: 'Nanh Đá Phản Đòn',
    group: 'ancient',
    archetype: 'raptor',
    element: 'earth',
    role: 'fighter',
    rarity: 'Common',
    stage: 1,
    passiveTrait: { id: 'stone_hide', name: 'Da Đá Phản Lực', description: 'Nhận đòn rồi trả 25% sát thương đã xuyên khiên.' },
    baseStats: { hp: 720, atk: 88, def: 92, spd: 62, critRate: 0.14, critDmg: 1.55 },
    skills: [
      { id: 'boar_tusk', name: 'Nanh Đá', element: 'earth', power: 46, energyCost: 0, category: 'physical', description: 'Húc nanh, hồi 1 Năng lượng.' },
      { id: 'rubble_guard', name: 'Thế Nanh Gằm', element: 'earth', power: 0, energyCost: 1, category: 'status', description: 'Vào thế phản đòn trong 2 lượt.', effectType: 'counter', effectChance: 1, effectDuration: 2 },
      { id: 'quarry_charge', name: 'Húc Mỏ Đá', element: 'earth', power: 150, energyCost: 3, category: 'physical', description: 'Lao tới một mục tiêu, hút 15% sát thương.', effectType: 'lifesteal', effectChance: 1, effectDuration: 1 },
    ],
    description: 'Heo đá cổ đại gằm nanh chờ đòn, trả lực vào kẻ dám đánh mình.',
  },
  rime_weasel: {
    id: 'rime_weasel',
    pokedexId: 1030,
    name: 'Băng Điêu',
    title: 'Lưỡi Sương Lẻn',
    group: 'beast',
    archetype: 'fox',
    element: 'ice',
    role: 'assassin',
    rarity: 'Common',
    stage: 1,
    passiveTrait: { id: 'rime_cut', name: 'Vết Sương', description: 'Cắt nhanh rồi đánh dấu mạch máu lạnh.' },
    baseStats: { hp: 400, atk: 92, def: 38, spd: 122, critRate: 0.26, critDmg: 1.8 },
    skills: [
      { id: 'weasel_nick', name: 'Cắn Sương', element: 'ice', power: 44, energyCost: 0, category: 'physical', description: 'Cắn lẹ, hồi 1 Năng lượng.' },
      { id: 'frost_brand', name: 'Dấu Băng', element: 'ice', power: 80, energyCost: 1, category: 'physical', description: 'Gắn dấu ấn lạnh trong 2 lượt.', effectType: 'mark', effectChance: 1, effectDuration: 2 },
      { id: 'whiteout_stab', name: 'Đâm Xóa Trắng', element: 'ice', power: 158, energyCost: 3, category: 'physical', description: 'Đâm một mục tiêu đã đánh dấu.' },
    ],
    description: 'Chồn băng lẻn sau lưng, đánh dấu rồi kết liễu — sát thủ băng không dựa vào đóng băng spam.',
  },
  static_finch: {
    id: 'static_finch',
    pokedexId: 1031,
    name: 'Tước Tĩnh Điện',
    title: 'Tiếng Hót Có Tia',
    group: 'beast',
    archetype: 'rodent',
    element: 'lightning',
    role: 'ranged',
    rarity: 'Common',
    stage: 1,
    evolvesTo: 'volt_osprey',
    evolveLevel: 20,
    passiveTrait: { id: 'static_chirp', name: 'Hót Tĩnh Điện', description: 'Đòn đánh xa nhỏ, xuyên một phần giáp xạ thủ.' },
    baseStats: { hp: 390, atk: 78, def: 36, spd: 118, critRate: 0.18, critDmg: 1.6 },
    skills: [
      { id: 'finch_peck', name: 'Mổ Tia', element: 'lightning', power: 40, energyCost: 0, category: 'special', description: 'Mổ điện, hồi 1 Năng lượng.' },
      { id: 'zip_spark', name: 'Tia Nảy', element: 'lightning', power: 74, energyCost: 1, category: 'special', description: 'Tia nảy phá 20% giáp trong 2 lượt.', effectType: 'def_break', effectChance: 0.55, effectDuration: 2 },
      { id: 'nest_burst', name: 'Tổ Sét Nổ', element: 'lightning', power: 118, energyCost: 3, category: 'special', targeting: 'all_enemies', description: 'Nổ tĩnh điện diện hẹp.' },
    ],
    description: 'Chim sẻ nhỏ mang lông tĩnh điện, xạ thủ Lôi cửa ải sớm.',
  },
  quill_porcupine: {
    id: 'quill_porcupine',
    pokedexId: 1032,
    name: 'Trư Tiên Gai',
    title: 'Lưng Rừng Gai',
    group: 'beast',
    archetype: 'titan',
    element: 'nature',
    role: 'fighter',
    rarity: 'Common',
    stage: 1,
    passiveTrait: { id: 'bristle_wall', name: 'Da Gai Phản', description: 'Đỡ rồi bắn gai — đấu sĩ Mộc, khác Lộc khiên.' },
    baseStats: { hp: 720, atk: 92, def: 88, spd: 58, critRate: 0.14, critDmg: 1.55 },
    skills: [
      { id: 'quill_nudge', name: 'Chạm Gai', element: 'nature', power: 44, energyCost: 0, category: 'physical', description: 'Chạm gai, hồi 1 Năng lượng.' },
      { id: 'bristle_taunt', name: 'Thế Gai Gằm', element: 'nature', power: 0, energyCost: 1, category: 'status', description: 'Vào thế phản đòn 2 lượt.', effectType: 'counter', effectChance: 1, effectDuration: 2 },
      { id: 'needle_rain', name: 'Mưa Gai Tán', element: 'nature', power: 128, energyCost: 3, category: 'physical', targeting: 'all_enemies', description: 'Bắn gai toàn địch.' },
    ],
    description: 'Nhím xù gai phản đòn — đấu sĩ Mộc, khác Lộc Giáp Gai tank khiên.',
  },
  mirror_carp: {
    id: 'mirror_carp',
    pokedexId: 1033,
    name: 'Kính Lý',
    title: 'Vảy Soi Trăng',
    group: 'arcane',
    archetype: 'turtle',
    element: 'water',
    role: 'support',
    rarity: 'Common',
    stage: 1,
    passiveTrait: { id: 'mirror_wash', name: 'Vảy Gột', description: 'Phản chiếu sương, gột rửa đồng đội.' },
    baseStats: { hp: 580, atk: 50, def: 72, spd: 70, critRate: 0.1, critDmg: 1.45 },
    skills: [
      { id: 'carp_ripple', name: 'Gợn Kính', element: 'water', power: 34, energyCost: 0, category: 'special', description: 'Gợn nước, hồi 1 Năng lượng.' },
      { id: 'scale_cleanse', name: 'Vảy Tẩy Trần', element: 'water', power: 0, energyCost: 1, category: 'status', description: 'Gột rửa hiệu ứng xấu toàn đội.', effectType: 'cleanse', effectChance: 1, effectDuration: 1 },
      { id: 'moon_pool', name: 'Hồ Trăng', element: 'water', power: 0, energyCost: 3, category: 'status', description: 'Hồi 14% HP toàn đội.', healPercent: 14, healTarget: 'all_allies' },
    ],
    description: 'Cá chép vảy kính gột bỏng và choáng, hỗ trợ Thủy không trùng khiên rùa.',
  },
  basalt_ape: {
    id: 'basalt_ape',
    pokedexId: 1034,
    name: 'Hắc Nham Viên',
    title: 'Nắm Đấm Bazan',
    group: 'ancient',
    archetype: 'golem',
    element: 'earth',
    role: 'fighter',
    rarity: 'Common',
    stage: 1,
    passiveTrait: { id: 'basalt_guard', name: 'Bao Cát Đá', description: 'Đỡ đòn rồi đấm trả.' },
    baseStats: { hp: 780, atk: 102, def: 88, spd: 68, critRate: 0.16, critDmg: 1.6 },
    skills: [
      { id: 'ape_jab', name: 'Đấm Tro', element: 'earth', power: 50, energyCost: 0, category: 'physical', description: 'Đấm ngắn, hồi 1 Năng lượng.' },
      { id: 'lava_guard', name: 'Thế Bao Đá', element: 'earth', power: 0, energyCost: 1, category: 'status', description: 'Vào thế phản đòn 2 lượt.', effectType: 'counter', effectChance: 1, effectDuration: 2 },
      { id: 'caldera_slam', name: 'Đập Caldera', element: 'earth', power: 162, energyCost: 3, category: 'physical', description: 'Đập một mục tiêu, hút máu nhẹ.', effectType: 'lifesteal', effectChance: 1, effectDuration: 1 },
    ],
    description: 'Vượn bazan đứng cửa lò, đỡ rồi đấm — đấu sĩ Thổ khác heo đá (nanh) và nham ma (khiên).',
  },
  prism_moth: {
    id: 'prism_moth',
    pokedexId: 1035,
    name: 'Bướm Lăng Kính',
    title: 'Cánh Tách Sáng',
    group: 'arcane',
    archetype: 'phoenix',
    element: 'light',
    role: 'support',
    rarity: 'Common',
    stage: 1,
    passiveTrait: { id: 'prism_veil', name: 'Màn Lăng Kính', description: 'Tách ánh sáng để gột rửa và hồi nhẹ.' },
    baseStats: { hp: 500, atk: 54, def: 50, spd: 100, critRate: 0.12, critDmg: 1.5 },
    skills: [
      { id: 'prism_dust', name: 'Bụi Quang', element: 'light', power: 36, energyCost: 0, category: 'special', description: 'Bụi sáng, hồi 1 Năng lượng.' },
      { id: 'spectrum_cleanse', name: 'Phổ Sáng Tẩy', element: 'light', power: 0, energyCost: 1, category: 'status', description: 'Gột rửa hiệu ứng xấu toàn đội.', effectType: 'cleanse', effectChance: 1, effectDuration: 1 },
      { id: 'halo_dust', name: 'Mưa Bụi Hào Quang', element: 'light', power: 0, energyCost: 3, category: 'status', description: 'Hồi 12% HP toàn đội và tăng công 2 lượt.', healPercent: 12, healTarget: 'all_allies', effectType: 'atk_up', effectChance: 1, effectDuration: 2 },
    ],
    description: 'Bướm lăng kính gột rửa bằng ánh sáng, hỗ trợ Quang khác thỏ trăng (khiên).',
  },
  gale_hare: {
    id: 'gale_hare',
    pokedexId: 1036,
    name: 'Phong Thố',
    title: 'Tai Gió Lướt',
    group: 'beast',
    archetype: 'rabbit',
    element: 'wind',
    role: 'assassin',
    rarity: 'Common',
    stage: 1,
    passiveTrait: { id: 'gale_hop', name: 'Nhảy Gió', description: 'Sát thủ Phong cửa ải, khác Ngọc Thố hỗ trợ.' },
    baseStats: { hp: 410, atk: 90, def: 40, spd: 126, critRate: 0.24, critDmg: 1.75 },
    skills: [
      { id: 'hare_kick', name: 'Đạp Gió', element: 'wind', power: 42, energyCost: 0, category: 'physical', description: 'Đạp lẹ, hồi 1 Năng lượng.' },
      { id: 'slipstream', name: 'Luồng Lướt', element: 'wind', power: 82, energyCost: 1, category: 'physical', description: 'Lướt cắt, gắn dấu ấn 2 lượt.', effectType: 'mark', effectChance: 0.8, effectDuration: 2 },
      { id: 'cyclone_kick', name: 'Liên Hoàn Phong Cước', element: 'wind', power: 154, energyCost: 3, category: 'physical', description: 'Dồn cước một mục tiêu.' },
    ],
    description: 'Thỏ gió sát thủ — cùng tai Ngọc Thố nhưng kit hoàn toàn khác: đánh dấu rồi kết liễu.',
  },
  obsidian_lynx: {
    id: 'obsidian_lynx',
    pokedexId: 1037,
    name: 'Bạch Hổ',
    title: 'Tây Phương Thủ Hộ',
    group: 'mythic',
    archetype: 'wolf',
    element: 'light',
    role: 'fighter',
    rarity: 'Legendary',
    stage: 1,
    passiveTrait: { id: 'obsidian_guard', name: 'Da Trắng', description: 'Đấu sĩ Quang phản đòn. Hổ trắng phía Tây của Tứ Tượng.' },
    baseStats: { hp: 820, atk: 110, def: 86, spd: 92, critRate: 0.2, critDmg: 1.7 },
    skills: [
      { id: 'lynx_claw', name: 'Vuốt Trắng', element: 'light', power: 52, energyCost: 0, category: 'physical', description: 'Quẹt móng, hồi 1 Năng lượng.' },
      { id: 'glass_guard', name: 'Thế Tây', element: 'light', power: 0, energyCost: 1, category: 'status', description: 'Vào thế phản đòn 2 lượt.', effectType: 'counter', effectChance: 1, effectDuration: 2 },
      { id: 'eclipse_maul', name: 'Vồ Bạch Hổ', element: 'light', power: 175, energyCost: 3, category: 'physical', description: 'Vồ một mục tiêu, hút máu.', effectType: 'lifesteal', effectChance: 1, effectDuration: 1 },
    ],
    description: 'Bạch Hổ phía Tây của Tứ Tượng. Đứng cạnh Long, Chu Tước và Huyền Vũ.',
  },
  ...P3_CATALOG,
  ...P4_CATALOG,
  ...GROWTH_EVOLUTION_CATALOG,
};

export const P2B_SPECIES_IDS = [
  'zephyr_lynx',
  'volt_osprey',
  'halo_bison',
  'dew_moth',
  'shade_naga',
  'rime_weasel',
  'static_finch',
  'quill_porcupine',
  'mirror_carp',
  'basalt_ape',
  'prism_moth',
  'gale_hare',
  'obsidian_lynx',
] as const;

export const MODELED_P2B_SPECIES_IDS = P2B_SPECIES_IDS.filter((speciesId) => {
  return resolveBeastModelUrl(speciesId);
});

// Gacha Banner Configuration
export const GACHA_RARITY_RATES: { rarity: BeastRarity; label: string; ratePercent: number }[] = [
  { rarity: 'Mythic', label: 'Thần Thoại', ratePercent: 1 },
  { rarity: 'Legendary', label: 'Huyền Thoại', ratePercent: 4 },
  { rarity: 'Epic', label: 'Sử Thi', ratePercent: 15 },
  { rarity: 'Rare', label: 'Hiếm', ratePercent: 40 },
  { rarity: 'Common', label: 'Thường', ratePercent: 40 },
];

export function getGachaRarityForRoll(rollPercent: number): BeastRarity {
  let upperBound = 0;
  for (const tier of GACHA_RARITY_RATES) {
    upperBound += tier.ratePercent;
    if (rollPercent < upperBound) return tier.rarity;
  }
  return GACHA_RARITY_RATES[GACHA_RARITY_RATES.length - 1].rarity;
}

export const GACHA_BANNER = {
  COST_1X: 100,
  COST_10X: 900,
  PITY_TARGET: 90,
  PITY_MYTHIC_CHANCE_PERCENT: 10,
  FEATURED_WEIGHT: 3,
};

/** Non-mythic variant odds. Mythic pulls skip this table and are always celestial. */
export const GACHA_VARIANT_RATES: { variant: BeastVariant; label: string; ratePercent: number }[] = [
  { variant: 'celestial', label: 'Thiên thể', ratePercent: 5 },
  { variant: 'shiny', label: 'Lấp lánh', ratePercent: 7 },
  { variant: 'corrupted', label: 'Ám', ratePercent: 6 },
  { variant: 'ancient', label: 'Cổ', ratePercent: 6 },
  { variant: 'normal', label: 'Gốc', ratePercent: 76 },
];

export function rollGachaVariant(rarity: BeastRarity, roll: number): BeastVariant {
  if (rarity === 'Mythic') return 'celestial';
  let upperBound = 0;
  for (const tier of GACHA_VARIANT_RATES) {
    upperBound += tier.ratePercent;
    if (roll * 100 < upperBound) return tier.variant;
  }
  return 'normal';
}

export const DUPLICATE_SHARD_BY_RARITY: Record<BeastRarity, number> = {
  Mythic: 60,
  Legendary: 35,
  Epic: 18,
  Rare: 12,
  Common: 6,
};

export function getEvolvedSpeciesIds(catalog = BEAST_CATALOG): Set<string> {
  return new Set(
    Object.values(catalog)
      .map((species) => species.evolvesTo)
      .filter((id): id is string => Boolean(id)),
  );
}

export function pickGachaSpecies(
  rarity: BeastRarity,
  featuredIds: string[],
  roll: () => number = Math.random,
  catalog = BEAST_CATALOG,
): BeastSpeciesDef | null {
  const evolvedIds = getEvolvedSpeciesIds(catalog);
  const pool = Object.values(catalog).filter((species) => species.rarity === rarity && !evolvedIds.has(species.id) && resolveBeastModelUrl(species.id));
  if (pool.length === 0) return null;
  const featured = new Set(featuredIds);
  const weights = pool.map((species) => (featured.has(species.id) ? GACHA_BANNER.FEATURED_WEIGHT : 1));
  let cursor = roll() * weights.reduce((sum, weight) => sum + weight, 0);
  for (let i = 0; i < pool.length; i += 1) {
    cursor -= weights[i];
    if (cursor < 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export const SHARD_SHOP_COST_BY_RARITY: Record<BeastRarity, number | null> = {
  Common: 36,
  Rare: 96,
  Epic: 240,
  Legendary: 720,
  Mythic: null,
};

const SHARD_SHOP_SPECIES_IDS = [
  'void_emperor',
  'phoenix_solar',
  'rex_primordial',
  'rabbit_celestial',
  'inferno_dragon',
  'leviathan_cannon',
  'golem_rune',
  'raptor_frost',
  'gale_falcon',
  'coral_manta',
  'thorn_stag',
  'dusk_bat',
  'dew_moth',
  'static_finch',
  'zephyr_lynx',
  'granite_boar',
  'mirror_carp',
  'volt_osprey',
  'halo_bison',
  'obsidian_lynx',
  'peat_toad',
  'moss_slug',
  'marsh_leviathan',
  'slag_crab',
  'caldera_tyrant',
  'nimbus_fox',
  'tempest_hydra',
  'aurora_wyrm',
  'eclipse_empress',
  'glacier_toad',
  'mire_wisp',
  'ember_parrot',
  'bone_sentinel',
  'spore_mushnub',
  'gaia_wisp',
  'aurora_elk',
  'eclipse_stag',
  'quartz_golem',
] as const;

export const SHARD_SHOP_CATALOG = SHARD_SHOP_SPECIES_IDS.flatMap((speciesId) => {
  const species = BEAST_CATALOG[speciesId];
  if (!species || !resolveBeastModelUrl(species.id)) return [];
  const shardsCost = SHARD_SHOP_COST_BY_RARITY[species.rarity];
  if (shardsCost == null) return [];
  return [
    {
      speciesId,
      shardsCost,
      label: `${species.name} (${RARITY_CONFIG[species.rarity].label})`,
    },
  ];
});

export type ObtainPath = 'gacha' | 'shard' | 'campaign';

export function getSpeciesObtainPaths(speciesId: string, campaignSpeciesIds: Set<string>): ObtainPath[] {
  const paths: ObtainPath[] = ['gacha'];
  if (SHARD_SHOP_CATALOG.some((item) => item.speciesId === speciesId)) paths.push('shard');
  if (campaignSpeciesIds.has(speciesId)) paths.push('campaign');
  return paths;
}
