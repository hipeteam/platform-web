import type { BeastSpeciesDef, CreatureGroup, BeastElement, BeastRarity } from '../types/beast.types';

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

export const GROUP_CONFIG: Record<CreatureGroup, { label: string; icon: string; color: string; bonus: string }> = {
  beast: {
    label: 'Beast (Linh Thú)',
    icon: '🐾',
    color: '#22c55e',
    bonus: 'Bản Năng Hoang Dã: +10% Tốc độ & +10% Bạo kích',
  },
  ancient: {
    label: 'Ancient (Cổ Đại)',
    icon: '🦖',
    color: '#f97316',
    bonus: 'Huyết Mạch Nguyên Thủy: +15% HP & Giảm 10% Sát thương nhận',
  },
  mythic: {
    label: 'Mythic (Thần Thoại)',
    icon: '🐉',
    color: '#eab308',
    bonus: 'Uy Áp Thần Thoại: Khởi đầu với +1 Năng lượng & +12% Toàn chỉ số',
  },
  arcane: {
    label: 'Arcane (Ma Thuật)',
    icon: '✨',
    color: '#38bdf8',
    bonus: 'Cộng Hưởng Ma Pháp: Tuyệt kỹ tăng +18% Sát thương & Hiệu lực',
  },
  aberrant: {
    label: 'Aberrant (Dị Biến)',
    icon: '🌑',
    color: '#a855f7',
    bonus: 'Ăn Mòn Hư Không: Đòn đánh hút 12% HP & Phá 15% Phòng thủ',
  },
};

export const ROLE_CONFIG: Record<string, { label: string; icon: string; color: string }> = {
  tank: { label: 'Chống Chịu', icon: '🛡️', color: '#38bdf8' },
  fighter: { label: 'Đấu Sĩ', icon: '⚔️', color: '#f97316' },
  attacker: { label: 'Tấn Công', icon: '⚔️', color: '#f97316' },
  assassin: { label: 'Sát Thủ', icon: '🗡️', color: '#ef4444' },
  ranged: { label: 'Xạ Thủ', icon: '🏹', color: '#eab308' },
  support: { label: 'Hỗ Trợ', icon: '💚', color: '#22c55e' },
  controller: { label: 'Khống Chế', icon: '🌀', color: '#a855f7' },
  control: { label: 'Khống Chế', icon: '🌀', color: '#a855f7' },
};

export const ELEMENT_CONFIG: Record<BeastElement, { label: string; icon: string; color: string; badge: string }> = {
  fire: { label: 'Hỏa', icon: '🔥', color: '#ef4444', badge: 'HỎA 🔥' },
  water: { label: 'Thủy', icon: '💧', color: '#38bdf8', badge: 'THỦY 💧' },
  nature: { label: 'Mộc', icon: '🌿', color: '#22c55e', badge: 'MỘC 🌿' },
  wind: { label: 'Phong', icon: '🌪️', color: '#14b8a6', badge: 'PHONG 🌪️' },
  earth: { label: 'Thổ', icon: '🪨', color: '#d97706', badge: 'THỔ 🪨' },
  ice: { label: 'Băng', icon: '❄️', color: '#06b6d4', badge: 'BĂNG ❄️' },
  lightning: { label: 'Lôi', icon: '⚡', color: '#eab308', badge: 'LÔI ⚡' },
  light: { label: 'Quang', icon: '☀️', color: '#fde047', badge: 'QUANG ☀️' },
  dark: { label: 'Ám', icon: '🌑', color: '#a855f7', badge: 'ÁM 🌑' },
};

export const RARITY_CONFIG: Record<string, { label: string; color: string; glow: string; text: string }> = {
  Common: { label: 'Thường (C)', color: '#94a3b8', glow: 'rgba(148, 163, 184, 0.4)', text: '#cbd5e1' },
  Uncommon: { label: 'Cao Cấp (U)', color: '#22c55e', glow: 'rgba(34, 197, 94, 0.5)', text: '#bbf7d0' },
  Rare: { label: 'Hiếm (R)', color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.6)', text: '#bae6fd' },
  R: { label: 'Hiếm (R)', color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.6)', text: '#bae6fd' },
  Epic: { label: 'Sử Thi (SR)', color: '#a855f7', glow: 'rgba(168, 85, 247, 0.7)', text: '#e9d5ff' },
  SR: { label: 'Sử Thi (SR)', color: '#a855f7', glow: 'rgba(168, 85, 247, 0.7)', text: '#e9d5ff' },
  Legendary: { label: 'Huyền Thoại (SSR)', color: '#eab308', glow: 'rgba(234, 179, 8, 0.8)', text: '#fef08a' },
  SSR: { label: 'Huyền Thoại (SSR)', color: '#eab308', glow: 'rgba(234, 179, 8, 0.8)', text: '#fef08a' },
  Mythic: { label: 'Thần Thoại (UR)', color: '#ef4444', glow: 'rgba(239, 68, 68, 0.85)', text: '#fca5a5' },
  UR: { label: 'Thần Thoại (UR)', color: '#ef4444', glow: 'rgba(239, 68, 68, 0.85)', text: '#fca5a5' },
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
      { id: 'heal_herbs', name: 'Thảo Dược Trị Liệu', element: 'nature', power: 0, energyCost: 1, category: 'status', description: 'Hồi 25% HP tối đa cho đồng đội thấp máu nhất', effectType: 'barrier', effectDuration: 2 },
      { id: 'moon_blessing', name: 'Ánh Trăng Chúc Phúc', element: 'light', power: 80, energyCost: 3, category: 'special', description: 'Ban Khiên Bảo Hộ 25% HP cho toàn đội' },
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
      { id: 'moon_barrier', name: 'Khiên Trăng Hộ Thể', element: 'light', power: 0, energyCost: 1, category: 'status', description: 'Tạo Khiên Chắn 30% HP tối đa', effectType: 'barrier', effectDuration: 2 },
      { id: 'starlight_heal', name: 'Tinh Tú Trùng Sinh', element: 'nature', power: 120, energyCost: 3, category: 'special', description: 'Gây sát thương và hồi máu cho toàn bộ phe ta', effectType: 'lifesteal', effectChance: 1.0, effectDuration: 1 },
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
    rarity: 'Legendary',
    stage: 3,
    passiveTrait: { id: 'immortal_moon', name: 'Nguyệt Cung Bất Diệt', description: 'Khi đồng đội tử trận, tự động hồi sinh với 35% HP (1 lần/trận).' },
    baseStats: { hp: 940, atk: 92, def: 95, spd: 125, critRate: 0.20, critDmg: 1.7 },
    skills: [
      { id: 'celestial_staff', name: 'Ngọc Trượng Hào Quang', element: 'light', power: 65, energyCost: 0, category: 'special', description: 'Đập trượng giải trừ hiệu ứng xấu, hồi 1 Năng lượng' },
      { id: 'moonlight_sanctuary', name: 'Thánh Vực Ánh Trăng', element: 'light', power: 0, energyCost: 2, category: 'status', description: 'Tăng 35% Phòng thủ và tạo Khiên 35% HP', effectType: 'barrier', effectDuration: 3 },
      { id: 'celestial_rebirth', name: 'Nguyệt Quang Vạn Linh Trùng Sinh', element: 'light', power: 160, energyCost: 3, category: 'special', description: 'Tuyệt kỹ tối thượng hồi phục toàn đội và giáng phạt kẻ địch', effectType: 'atk_up', effectChance: 1.0, effectDuration: 2 },
    ],
    description: 'Thần thú ngự tại Cung Quảng Hàn, nắm giữ quyền năng chữa lành và điều khiển dòng ánh sáng tinh tú.',
  },

  // --- FOX LINE (Assassin: Linh Hồ -> Hỏa Hồ -> Cửu Vĩ Kitsune) ---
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
    evolvesTo: 'fox_kitsune',
    evolveLevel: 35,
    passiveTrait: { id: 'triple_tail', name: 'Tam Vĩ Hỏa Luân', description: 'Mỗi đòn đánh bạo kích lập tức hồi 1 Năng lượng.' },
    baseStats: { hp: 610, atk: 95, def: 58, spd: 118, critRate: 0.25, critDmg: 1.8 },
    skills: [
      { id: 'flame_fang', name: 'Liệt Nanh Chớp Nhoáng', element: 'fire', power: 60, energyCost: 0, category: 'physical', description: 'Cắn xé chớp nhoáng hồi 1 Năng lượng' },
      { id: 'fox_fire_dance', name: 'Vũ Điệu Yêu Hỏa', element: 'fire', power: 90, energyCost: 2, category: 'special', description: 'Bắn 3 cụm lửa phá 35% Giáp mục tiêu', effectType: 'def_break', effectChance: 0.6, effectDuration: 2 },
      { id: 'crimson_lotus', name: 'Hồng Liên Huyết Sát', element: 'fire', power: 155, energyCost: 3, category: 'special', description: 'Tạo đóa sen lửa phát nổ thiêu rụi mục tiêu yếu nhất' },
    ],
    description: 'Mọc ra 3 chiếc đuôi rực lửa uốn lượn, tốc độ săn mồi cực nhanh và sắc sảo.',
  },
  fox_kitsune: {
    id: 'fox_kitsune',
    pokedexId: 1006,
    name: 'Cửu Vĩ Thiên Hồ',
    title: 'Thần Hồ Vạn Tượng',
    group: 'mythic',
    archetype: 'fox',
    element: 'fire',
    role: 'assassin',
    rarity: 'Legendary',
    stage: 3,
    passiveTrait: { id: 'nine_tails_curse', name: 'Cửu Vĩ Yêu Đồng', description: 'Miễn nhiễm khống chế và tăng 40% Sát thương Bạo kích.' },
    baseStats: { hp: 860, atk: 135, def: 78, spd: 140, critRate: 0.32, critDmg: 2.1 },
    skills: [
      { id: 'kitsune_strike', name: 'Thiên Hồ Thần Trảo', element: 'fire', power: 72, energyCost: 0, category: 'physical', description: 'Xé rách không gian hồi 1 Năng lượng' },
      { id: 'fox_curse_fire', name: 'U Minh Yêu Hỏa Trận', element: 'fire', power: 115, energyCost: 2, category: 'special', description: 'Phá giáp 45% và làm Choáng đối thủ', effectType: 'stun', effectChance: 0.5, effectDuration: 1 },
      { id: 'nine_tailed_annihilation', name: 'Cửu Vĩ Thiên Hỏa Phần Diệt', element: 'fire', power: 195, energyCost: 3, category: 'special', description: '9 ngọn lửa cửu vĩ dồn nén thiêu rụi kẻ địch ngay lập tức' },
    ],
    description: 'Thần thú Cửu Vĩ nắm giữ yêu hỏa viễn cổ, mỗi chiếc đuôi đại diện cho một sức mạnh hủy diệt.',
  },

  // --- TURTLE LINE (Tank: Tiểu Thủy Quy -> Hải Ba Linh Quy -> Huyền Vũ) ---
  aqua_turtle: {
    id: 'aqua_turtle',
    pokedexId: 7,
    name: 'Tiểu Thủy Quy',
    title: 'Thủy Giáp Vệ Sĩ',
    group: 'beast',
    archetype: 'turtle',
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
    group: 'mythic',
    archetype: 'turtle',
    element: 'water',
    role: 'tank',
    rarity: 'Legendary',
    stage: 3,
    passiveTrait: { id: 'black_tortoise_aegis', name: 'Huyền Vũ Thần Giáp', description: 'Miễn sát thương chí mạng và phản lại 25% sát thương nhận vào.' },
    baseStats: { hp: 1050, atk: 98, def: 135, spd: 78, critRate: 0.15, critDmg: 1.6 },
    skills: [
      { id: 'water_pulse', name: 'Mạch Nước Xung Kích', element: 'water', power: 65, energyCost: 0, category: 'special', description: 'Bắn xung lực nước hồi 1 Năng lượng' },
      { id: 'ice_beam', name: 'Tia Băng Hàn Băng', element: 'ice', power: 90, energyCost: 2, category: 'special', description: 'Có 45% đóng băng đối thủ 1 lượt', effectType: 'freeze', effectChance: 0.45, effectDuration: 1 },
      { id: 'hydro_cannon', name: 'Huyền Vũ Thần Uy Đại Pháo', element: 'water', power: 175, energyCost: 3, category: 'special', description: 'Thần pháo phóng luồng nước xuyên thủng toàn bộ phòng ngự' },
    ],
    description: 'Linh thú Tứ Tượng trấn thủ phương Bắc, chiếc mai bất hoại cùng hai họng pháo nước hủy diệt.',
  },

  // --- FIRE REPTILE/BEAST LINE (Fighter: Tiểu Hỏa Tích -> Hỏa Khủng Long -> Hắc Hỏa Thần Long) ---
  ember_lizard: {
    id: 'ember_lizard',
    pokedexId: 4,
    name: 'Tiểu Hỏa Tích',
    title: 'Hỏa Tích Rực Cháy',
    group: 'beast',
    archetype: 'dragon',
    element: 'fire',
    role: 'fighter',
    rarity: 'Common',
    stage: 1,
    evolvesTo: 'flame_raptor',
    evolveLevel: 16,
    passiveTrait: { id: 'blaze_1', name: 'Mồi Lửa', description: 'Khi HP dưới 40%, tăng 20% sát thương đòn đánh Hỏa.' },
    baseStats: { hp: 400, atk: 58, def: 45, spd: 65, critRate: 0.12, critDmg: 1.5 },
    skills: [
      { id: 'ember_scratch', name: 'Cào Lửa', element: 'fire', power: 40, energyCost: 0, category: 'physical', description: 'Đòn cào bén ngót hồi 1 Năng lượng' },
      { id: 'ember_breath', name: 'Hơi Thở Tro Tàn', element: 'fire', power: 70, energyCost: 1, category: 'special', description: 'Phun lửa có 35% gây Thiêu đốt', effectType: 'burn', effectChance: 0.35, effectDuration: 2 },
      { id: 'ember_burst', name: 'Bộc Phá Hỏa Cầu', element: 'fire', power: 120, energyCost: 3, category: 'special', description: 'Tuyệt kỹ dồn nén hỏa diễm bộc phá cực mạnh' },
    ],
    description: 'Ngọn lửa trên đuôi phản ánh sinh mệnh và ý chí chiến đấu quật cường của Tiểu Hỏa Tích.',
  },
  flame_raptor: {
    id: 'flame_raptor',
    pokedexId: 5,
    name: 'Hỏa Khủng Long',
    title: 'Chiến Tướng Nham Thạch',
    group: 'beast',
    archetype: 'dragon',
    element: 'fire',
    role: 'fighter',
    rarity: 'Rare',
    stage: 2,
    evolvesTo: 'inferno_dragon',
    evolveLevel: 36,
    passiveTrait: { id: 'blaze_2', name: 'Nham Thạch Huyết', description: 'Đòn đánh thường có 25% tự tăng 20% ATK.' },
    baseStats: { hp: 610, atk: 86, def: 64, spd: 80, critRate: 0.16, critDmg: 1.6 },
    skills: [
      { id: 'flame_claw', name: 'Trảo Lửa Bùng Cháy', element: 'fire', power: 55, energyCost: 0, category: 'physical', description: 'Đòn chém dũng mãnh hồi 1 Năng lượng' },
      { id: 'fire_spin', name: 'Lốc Xoáy Lửa', element: 'fire', power: 85, energyCost: 1, category: 'special', description: 'Bọc đối thủ vào lốc xoáy gây Thiêu đốt', effectType: 'burn', effectChance: 0.5, effectDuration: 2 },
      { id: 'inferno_dive', name: 'Oanh Tạc Dung Nham', element: 'fire', power: 145, energyCost: 3, category: 'physical', description: 'Lao thẳng từ trên không với sức nóng dung nham' },
    ],
    description: 'Móng vuốt sắt bén phát lửa sắc bén, tính tình hung bạo và khát khao săn mồi.',
  },
  inferno_dragon: {
    id: 'inferno_dragon',
    pokedexId: 6,
    name: 'Hắc Hỏa Thần Long',
    title: 'Bá Chủ Viễn Cổ',
    group: 'mythic',
    archetype: 'dragon',
    element: 'fire',
    role: 'fighter',
    rarity: 'Legendary',
    stage: 3,
    passiveTrait: { id: 'solar_power', name: 'Thần Diễm Viễn Cổ', description: 'Mọi đòn đánh bạo kích tự động gây hiệu ứng Thiêu Đốt.' },
    baseStats: { hp: 920, atk: 125, def: 90, spd: 100, critRate: 0.22, critDmg: 1.85 },
    skills: [
      { id: 'dragon_claw', name: 'Long Trảo Liệt Diễm', element: 'fire', power: 70, energyCost: 0, category: 'physical', description: 'Vuốt rồng xé rách phòng ngự hồi 1 Năng lượng' },
      { id: 'flare_blitz', name: 'Hỏa Thần Cuồng Nộ', element: 'fire', power: 105, energyCost: 2, category: 'physical', description: 'Phá giáp đối thủ 35% trong 2 lượt', effectType: 'def_break', effectChance: 0.65, effectDuration: 2 },
      { id: 'blast_burn', name: 'Thiên Hỏa Phần Diệt', element: 'fire', power: 185, energyCost: 3, category: 'special', description: 'Tuyệt kỹ tối thượng thiêu rụi toàn bộ chiến trường' },
    ],
    description: 'Sải cánh bao trùm bầu trời, ngọn lửa từ miệng có thể làm tan chảy cả đá granite ngàn năm.',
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
      { id: 'solar_beam_junior', name: 'Tụ Quang Pháo', element: 'nature', power: 115, energyCost: 3, category: 'special', description: 'Hấp thụ ánh sáng mặt trời bắn chùm tia cực mạnh' },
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
      { id: 'petals_dance', name: 'Vũ Điệu Hoa Độc', element: 'nature', power: 140, energyCost: 3, category: 'special', description: 'Cơn bão cánh hoa sắc nhọn càn quét đội hình' },
    ],
    description: 'Nụ hoa hồng hé nở tỏa ra hương thơm làm giảm sĩ khí và ý chí của kẻ địch.',
  },
  gaia_titan: {
    id: 'gaia_titan',
    pokedexId: 3,
    name: 'Vạn Cổ Thụ Thần',
    title: 'Chúa Tể Địa Linh',
    group: 'ancient',
    archetype: 'titan',
    element: 'nature',
    role: 'support',
    rarity: 'Legendary',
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
    rarity: 'Rare',
    stage: 1,
    evolvesTo: 'thunder_monarch',
    evolveLevel: 30,
    passiveTrait: { id: 'static_shock', name: 'Tĩnh Điện Phản Chấn', description: 'Khi bị trúng đòn cận chiến, có 25% làm tê liệt kẻ địch.' },
    baseStats: { hp: 440, atk: 80, def: 44, spd: 118, critRate: 0.25, critDmg: 1.7 },
    skills: [
      { id: 'quick_attack', name: 'Điện Quang Thạch Hỏa', element: 'lightning', power: 45, energyCost: 0, category: 'physical', description: 'Lướt đòn chớp nhoáng hồi 1 Năng lượng' },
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
    group: 'mythic',
    archetype: 'rodent',
    element: 'lightning',
    role: 'assassin',
    rarity: 'Legendary',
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
    rarity: 'Epic',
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
    rarity: 'Mythic',
    stage: 3,
    passiveTrait: { id: 'apex_predator', name: 'Đỉnh Cao Chuỗi Thức Ăn', description: 'Đòn đánh bỏ qua 30% giáp của mọi đối thủ.' },
    baseStats: { hp: 1100, atk: 142, def: 105, spd: 98, critRate: 0.30, critDmg: 2.1 },
    skills: [
      { id: 'titan_crush', name: 'Cú Đạp Địa Chấn', element: 'earth', power: 75, energyCost: 0, category: 'physical', description: 'Đạp vỡ mặt đất hồi 1 Năng lượng' },
      { id: 'rex_roar', name: 'Hống Thần Viễn Cổ', element: 'earth', power: 115, energyCost: 2, category: 'special', description: 'Tiếng gầm làm Choáng toàn bộ đội hình đối phương', effectType: 'stun', effectChance: 0.65, effectDuration: 1 },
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
    rarity: 'Epic',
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
    rarity: 'Epic',
    stage: 2,
    passiveTrait: { id: 'rune_fortress', name: 'Trận Pháp Phù Văn', description: 'Khởi đầu trận với Khiên Chắn +30% HP tối đa.' },
    baseStats: { hp: 960, atk: 85, def: 125, spd: 40, critRate: 0.12, critDmg: 1.5 },
    skills: [
      { id: 'stone_fist', name: 'Cự Thạch Nắm Đấm', element: 'earth', power: 60, energyCost: 0, category: 'physical', description: 'Đấm đá nứt nẻ hồi 1 Năng lượng' },
      { id: 'rune_shield', name: 'Hộ Thể Phù Văn', element: 'earth', power: 0, energyCost: 1, category: 'status', description: 'Tăng 40% Phòng thủ và cấp Khiên cho cả đội', effectType: 'barrier', effectDuration: 3 },
      { id: 'earthquake_slam', name: 'Địa Chấn Càn Khôn', element: 'earth', power: 150, energyCost: 3, category: 'physical', description: 'Đập mạnh xuống đất gây chấn động Choáng toàn quân', effectType: 'stun', effectChance: 0.6, effectDuration: 1 },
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
    rarity: 'Legendary',
    stage: 3,
    passiveTrait: { id: 'multiscale', name: 'Vảy Rồng Bất Khả Xâm Phạm', description: 'Khi đầy máu, nhận giảm 50% sát thương từ đòn đánh đầu tiên.' },
    baseStats: { hp: 980, atk: 126, def: 98, spd: 96, critRate: 0.20, critDmg: 1.8 },
    skills: [
      { id: 'wing_attack', name: 'Cánh Ánh Sáng Chém', element: 'light', power: 65, energyCost: 0, category: 'physical', description: 'Đập cánh ánh sáng hồi 1 Năng lượng' },
      { id: 'dragon_dance', name: 'Long Vũ Thần Công', element: 'light', power: 0, energyCost: 1, category: 'status', description: 'Tăng 35% ATK trong 3 lượt', effectType: 'atk_up', effectChance: 1.0, effectDuration: 3 },
      { id: 'hyper_beam', name: 'Quang Ba Thần Nộ', element: 'light', power: 190, energyCost: 3, category: 'special', description: 'Chùm sáng năng lượng hủy diệt xuyên thấu' },
    ],
    description: 'Linh vật của sự nhân từ và hòa bình nhưng khi giận dữ có thể lật nhào cả bão tố biển khơi.',
  },
  phoenix_solar: {
    id: 'phoenix_solar',
    pokedexId: 1013,
    name: 'Chu Tước Bất Tử Điểu',
    title: 'Thần Điểu Tái Sinh',
    group: 'mythic',
    archetype: 'phoenix',
    element: 'fire',
    role: 'support',
    rarity: 'Mythic',
    stage: 3,
    passiveTrait: { id: 'rebirth_flame', name: 'Niết Bàn Trùng Sinh', description: 'Khi nhận sát thương kết liễu, tự động hồi sinh với 50% HP (1 lần/trận).' },
    baseStats: { hp: 1020, atk: 130, def: 95, spd: 115, critRate: 0.25, critDmg: 1.85 },
    skills: [
      { id: 'solar_talon', name: 'Kim Ô Liệt Trảo', element: 'fire', power: 68, energyCost: 0, category: 'physical', description: 'Vuốt lửa thánh hồi 1 Năng lượng' },
      { id: 'sacred_heal_flame', name: 'Thần Hỏa Trị Liệu', element: 'fire', power: 0, energyCost: 2, category: 'status', description: 'Hồi phục 35% HP và tăng 30% ATK cho toàn đội', effectType: 'atk_up', effectDuration: 2 },
      { id: 'phoenix_cataclysm', name: 'Niết Bàn Thiên Hỏa Phán Quyết', element: 'fire', power: 200, energyCost: 3, category: 'special', description: 'Bùng nổ biển lửa thiêu đốt tất cả kẻ địch', effectType: 'burn', effectChance: 1.0, effectDuration: 3 },
    ],
    description: 'Thần thú Tứ Tượng phương Nam, ngọn lửa vĩnh cửu có thể thiêu rụi tà ma đồng thời ban sinh mệnh mới.',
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
    rarity: 'Epic',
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
    stage: 1,
    passiveTrait: { id: 'pressure_god', name: 'Uy Áp Thần Thánh', description: 'Giảm 25% toàn bộ sát thương của phe địch đối diện.' },
    baseStats: { hp: 1150, atk: 145, def: 102, spd: 138, critRate: 0.35, critDmg: 2.2 },
    skills: [
      { id: 'psycho_cut', name: 'Hư Không Đoạt Hồn', element: 'dark', power: 75, energyCost: 0, category: 'physical', description: 'Lưỡi kiếm không gian hồi 1 Năng lượng' },
      { id: 'shadow_ball', name: 'Ám Hắc Hỗn Độn Cầu', element: 'dark', power: 120, energyCost: 2, category: 'special', description: 'Quả cầu hắc ám phá 45% giáp đối thủ', effectType: 'def_break', effectChance: 0.8, effectDuration: 2 },
      { id: 'psystrike_oblivion', name: 'Tịch Diệt Không Gian Kích', element: 'dark', power: 215, energyCost: 3, category: 'special', description: 'Tuyệt kỹ tối thượng bóp méo không gian thời gian' },
    ],
    description: 'Thực thể Hư Không tối thượng vượt qua mọi giới hạn vật chất, thống trị chiều không gian bóng tối.',
  },
};

// Gacha Banner Configuration
export const GACHA_RARITY_RATES: { rarity: BeastRarity; label: string; ratePercent: number }[] = [
  { rarity: 'Mythic', label: 'Thần Thoại (UR)', ratePercent: 3 },
  { rarity: 'Legendary', label: 'Huyền Thoại (SSR)', ratePercent: 9 },
  { rarity: 'Epic', label: 'Sử Thi (SR)', ratePercent: 28 },
  { rarity: 'Rare', label: 'Hiếm (R)', ratePercent: 35 },
  { rarity: 'Common', label: 'Thường (C)', ratePercent: 25 },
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
  PITY_TARGET: 40,
  PITY_MYTHIC_CHANCE_PERCENT: 25,
};

// Shard Exchange Shop Items
export const SHARD_SHOP_CATALOG = [
  { speciesId: 'void_emperor', shardsCost: 100, label: 'Hư Không Siêu Thần (Mythic/UR)' },
  { speciesId: 'phoenix_solar', shardsCost: 100, label: 'Chu Tước Bất Tử Điểu (Mythic/UR)' },
  { speciesId: 'rex_primordial', shardsCost: 100, label: 'Viễn Cổ Bạo Long (Mythic/UR)' },
  { speciesId: 'fox_kitsune', shardsCost: 75, label: 'Cửu Vĩ Thiên Hồ (Legendary/SSR)' },
  { speciesId: 'rabbit_celestial', shardsCost: 75, label: 'Nguyệt Cung Tiên Thố (Legendary/SSR)' },
  { speciesId: 'inferno_dragon', shardsCost: 50, label: 'Hắc Hỏa Thần Long (Legendary/SSR)' },
  { speciesId: 'leviathan_cannon', shardsCost: 50, label: 'Huyền Vũ Thần Pháo (Legendary/SSR)' },
  { speciesId: 'golem_rune', shardsCost: 35, label: 'Phù Văn Nham Ma (Epic/SR)' },
  { speciesId: 'raptor_frost', shardsCost: 35, label: 'Băng Phong Raptor (Epic/SR)' },
];
