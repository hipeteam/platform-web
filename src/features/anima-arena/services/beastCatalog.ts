import type { BeastSpeciesDef, BeastElement, BeastRarity } from '../types/beast.types';

// Helper to construct animated sprite URLs
// Front view: PokeAPI Showdown animated gif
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

// High-res official artwork for Card UI & Gacha reveal
export const getBeastArtworkUrl = (pokedexId: number): string => {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokedexId}.png`;
};

// Comprehensive Species Catalog (24+ Species across 6 Elements with 3-stage Evolution lines)
export const BEAST_CATALOG: Record<string, BeastSpeciesDef> = {
  // --- FIRE LINE (Charmander -> Charmeleon -> Charizard) ---
  ember_lizard: {
    id: 'ember_lizard',
    pokedexId: 4,
    name: 'Tiểu Hỏa Tích',
    title: 'Hỏa Tích Rực Cháy',
    element: 'fire',
    rarity: 'R',
    stage: 1,
    evolvesTo: 'flame_raptor',
    evolveLevel: 16,
    baseStats: { hp: 380, atk: 52, def: 43, spd: 65, critRate: 0.12, critDmg: 1.5 },
    skills: [
      { id: 'ember_scratch', name: 'Cào Lửa', element: 'fire', power: 40, energyCost: 0, category: 'physical', description: 'Đòn cào bén ngót hồi 1 Năng lượng' },
      { id: 'ember_breath', name: 'Hơi Thở Tro Tàn', element: 'fire', power: 70, energyCost: 1, category: 'special', description: 'Phun lửa có 30% gây Thiêu đốt', effectType: 'burn', effectChance: 0.3, effectDuration: 2 },
      { id: 'ember_burst', name: 'Bộc Phá Hỏa Cầu', element: 'fire', power: 120, energyCost: 3, category: 'special', description: 'Tuyệt kỹ dồn nén toàn bộ hỏa diễm gây sát thương bộc phá lớn' },
    ],
    description: 'Ngọn lửa trên đuôi phản ánh sinh mệnh và ý chí chiến đấu quật cường của Tiểu Hỏa Tích.',
  },
  flame_raptor: {
    id: 'flame_raptor',
    pokedexId: 5,
    name: 'Hỏa Khủng Long',
    title: 'Chiến Tướng Nham Thạch',
    element: 'fire',
    rarity: 'SR',
    stage: 2,
    evolvesTo: 'inferno_dragon',
    evolveLevel: 36,
    baseStats: { hp: 580, atk: 78, def: 62, spd: 80, critRate: 0.16, critDmg: 1.6 },
    skills: [
      { id: 'flame_claw', name: 'Trảo Lửa Bùng Cháy', element: 'fire', power: 55, energyCost: 0, category: 'physical', description: 'Đòn chém dũng mãnh hồi 1 Năng lượng' },
      { id: 'fire_spin', name: 'Lốc Xoáy Lửa', element: 'fire', power: 85, energyCost: 1, category: 'special', description: 'Bọc đối thủ vào lốc xoáy gây Thiêu đốt', effectType: 'burn', effectChance: 0.5, effectDuration: 2 },
      { id: 'inferno_dive', name: 'Oanh Tạc Dung Nham', element: 'fire', power: 145, energyCost: 3, category: 'physical', description: 'Lao thẳng từ trên không với sức nóng dung nham khủng khiếp' },
    ],
    description: 'Móng vuốt sắt bén phát lửa sắc bén, tính tình hung bạo và khát khao săn mồi.',
  },
  inferno_dragon: {
    id: 'inferno_dragon',
    pokedexId: 6,
    name: 'Hắc Hỏa Thần Long',
    title: 'Bá Chủ Viễn Cổ',
    element: 'fire',
    rarity: 'SSR',
    stage: 3,
    baseStats: { hp: 860, atk: 115, def: 88, spd: 100, critRate: 0.22, critDmg: 1.8 },
    skills: [
      { id: 'dragon_claw', name: 'Long Trảo Liệt Diễm', element: 'fire', power: 70, energyCost: 0, category: 'physical', description: 'Vuốt rồng xé rách phòng ngự hồi 1 Năng lượng' },
      { id: 'flare_blitz', name: 'Hỏa Thần Cuồng Nộ', element: 'fire', power: 105, energyCost: 2, category: 'physical', description: 'Phá giáp đối thủ 35% trong 2 lượt', effectType: 'def_break', effectChance: 0.6, effectDuration: 2 },
      { id: 'blast_burn', name: 'Thiên Hỏa Phần Diệt', element: 'fire', power: 175, energyCost: 3, category: 'special', description: 'Tuyệt kỹ tối thượng thiêu rụi toàn bộ chiến trường' },
    ],
    description: 'Sải cánh bao trùm bầu trời, ngọn lửa từ miệng có thể làm tan chảy cả đá granite ngàn năm.',
  },

  // --- WATER LINE (Squirtle -> Wartortle -> Blastoise) ---
  aqua_turtle: {
    id: 'aqua_turtle',
    pokedexId: 7,
    name: 'Tiểu Thủy Quy',
    title: 'Thủy Giáp Vệ Sĩ',
    element: 'water',
    rarity: 'R',
    stage: 1,
    evolvesTo: 'tidal_tortoise',
    evolveLevel: 16,
    baseStats: { hp: 440, atk: 48, def: 65, spd: 43, critRate: 0.10, critDmg: 1.5 },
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
    element: 'water',
    rarity: 'SR',
    stage: 2,
    evolvesTo: 'leviathan_cannon',
    evolveLevel: 36,
    baseStats: { hp: 640, atk: 68, def: 88, spd: 58, critRate: 0.12, critDmg: 1.5 },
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
    name: 'Thần Pháo Thủy Ngạc',
    title: 'Pháo Đài Biển Sâu',
    element: 'water',
    rarity: 'SSR',
    stage: 3,
    baseStats: { hp: 920, atk: 98, def: 118, spd: 78, critRate: 0.15, critDmg: 1.6 },
    skills: [
      { id: 'water_pulse', name: 'Mạch Nước Xung Kích', element: 'water', power: 65, energyCost: 0, category: 'special', description: 'Bắn xung lực nước hồi 1 Năng lượng' },
      { id: 'ice_beam', name: 'Tia Băng Hàn Băng', element: 'water', power: 90, energyCost: 2, category: 'special', description: 'Có 40% đóng băng đối thủ 1 lượt', effectType: 'freeze', effectChance: 0.4, effectDuration: 1 },
      { id: 'hydro_cannon', name: 'Thủy Thần Trọng Pháo', element: 'water', power: 165, energyCost: 3, category: 'special', description: 'Hai khẩu thần pháo phóng luồng nước xuyên thủng mọi hàng phòng ngự' },
    ],
    description: 'Hai họng pháo thép trên lưng có thể bắn xuyên thủng các phiến đá ngầm sâu nghìn mét.',
  },

  // --- NATURE/LEAF LINE (Bulbasaur -> Ivysaur -> Venusaur) ---
  seed_sprout: {
    id: 'seed_sprout',
    pokedexId: 1,
    name: 'Mầm Xanh Thảo Mộc',
    title: 'Sứ Giả Rừng Già',
    element: 'nature',
    rarity: 'R',
    stage: 1,
    evolvesTo: 'bloom_beast',
    evolveLevel: 16,
    baseStats: { hp: 450, atk: 49, def: 55, spd: 45, critRate: 0.10, critDmg: 1.5 },
    skills: [
      { id: 'vine_whip', name: 'Roi Mây Gai Nhọn', element: 'nature', power: 42, energyCost: 0, category: 'physical', description: 'Quất roi mây hồi 1 Năng lượng' },
      { id: 'leech_seed', name: 'Ký Sinh Hút Máu', element: 'nature', power: 55, energyCost: 1, category: 'special', description: 'Hồi 35% sát thương gây ra', effectType: 'lifesteal', effectChance: 1.0, effectDuration: 1 },
      { id: 'solar_beam_junior', name: 'Tụ Quang Pháo', element: 'nature', power: 115, energyCost: 3, category: 'special', description: 'Hấp thụ ánh sáng mặt trời bắn chùm tia cực mạnh' },
    ],
    description: 'Hạt mầm trên lưng lớn lên từng ngày nhờ quang hợp và năng lượng từ đất mẹ.',
  },
  bloom_beast: {
    id: 'bloom_beast',
    pokedexId: 2,
    name: 'Cự Thảo Nụ Hoa',
    title: 'Hộ Thần Rừng Xanh',
    element: 'nature',
    rarity: 'SR',
    stage: 2,
    evolvesTo: 'gaia_titan',
    evolveLevel: 36,
    baseStats: { hp: 650, atk: 72, def: 75, spd: 60, critRate: 0.14, critDmg: 1.5 },
    skills: [
      { id: 'razor_leaf', name: 'Lưỡi Dao Lá Cắt', element: 'nature', power: 60, energyCost: 0, category: 'physical', description: 'Phóng lá sắt bén hồi 1 Năng lượng' },
      { id: 'sweet_scent_drain', name: 'Hương Thảo Đoạt Mệnh', element: 'nature', power: 75, energyCost: 1, category: 'special', description: 'Gây sát thương và hút 40% máu', effectType: 'lifesteal', effectChance: 1.0, effectDuration: 1 },
      { id: 'petals_dance', name: 'Vũ Điệu Hoa Độc', element: 'nature', power: 135, energyCost: 3, category: 'special', description: 'Cơn bão cánh hoa sắc nhọn càn quét đội hình' },
    ],
    description: 'Nụ hoa hồng hé nở tỏa ra hương thơm làm giảm sĩ khí và ý chí của kẻ địch.',
  },
  gaia_titan: {
    id: 'gaia_titan',
    pokedexId: 3,
    name: 'Vạn Cổ Thụ Thần',
    title: 'Chúa Tể Địa Linh',
    element: 'nature',
    rarity: 'SSR',
    stage: 3,
    baseStats: { hp: 960, atk: 102, def: 105, spd: 80, critRate: 0.18, critDmg: 1.65 },
    skills: [
      { id: 'power_whip', name: 'Thần Mộc Roi Thần', element: 'nature', power: 70, energyCost: 0, category: 'physical', description: 'Đòn quất hủy diệt hồi 1 Năng lượng' },
      { id: 'nature_absorb', name: 'Địa Khí Hấp Thụ', element: 'nature', power: 90, energyCost: 2, category: 'special', description: 'Gây sát thương nặng và hồi 50% lượng máu gây ra', effectType: 'lifesteal', effectChance: 1.0, effectDuration: 1 },
      { id: 'frenzy_plant', name: 'Vạn Rễ Xuyên Tâm', element: 'nature', power: 170, energyCost: 3, category: 'special', description: 'Rễ cây cổ thụ khổng lồ trồi lên đâm xuyên mục tiêu' },
    ],
    description: 'Đóa đại hoa nở rực rỡ có khả năng điều khiển toàn bộ sinh khí của thảo mộc tự nhiên.',
  },

  // --- LIGHTNING LINE (Pikachu -> Raichu) ---
  spark_rodent: {
    id: 'spark_rodent',
    pokedexId: 25,
    name: 'Lôi Điện Thử',
    title: 'Tia Chớp Vàng',
    element: 'lightning',
    rarity: 'SR',
    stage: 1,
    evolvesTo: 'thunder_monarch',
    evolveLevel: 30,
    baseStats: { hp: 420, atk: 75, def: 42, spd: 110, critRate: 0.25, critDmg: 1.7 },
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
    element: 'lightning',
    rarity: 'SSR',
    stage: 2,
    baseStats: { hp: 760, atk: 110, def: 65, spd: 125, critRate: 0.30, critDmg: 1.9 },
    skills: [
      { id: 'spark_strike', name: 'Lôi Kích Bạo Liệt', element: 'lightning', power: 65, energyCost: 0, category: 'physical', description: 'Cú đấm tích điện cao thế hồi 1 Năng lượng' },
      { id: 'plasma_field', name: 'Lưới Điện Plasma', element: 'lightning', power: 95, energyCost: 2, category: 'special', description: 'Làm Choáng đối thủ và tăng 30% ATK bản thân', effectType: 'stun', effectChance: 0.5, effectDuration: 1 },
      { id: 'thunder_judgment', name: 'Thiên Lôi Phán Quyết', element: 'lightning', power: 170, energyCost: 3, category: 'special', description: 'Gọi sấm sét từ chín tầng mây đánh tan tác quân thù' },
    ],
    description: 'Chiếc đuôi dài đóng vai trò như cột thu lôi xả năng lượng điện khủng khiếp xuống đất.',
  },

  // --- DARK / PSYCHIC LINE (Mewtwo - UR God Tier) ---
  void_emperor: {
    id: 'void_emperor',
    pokedexId: 150,
    name: 'Hư Không Siêu Thần',
    title: 'Thần Tạo Hóa Vô Song',
    element: 'dark',
    rarity: 'UR',
    stage: 1,
    baseStats: { hp: 1050, atk: 135, def: 95, spd: 130, critRate: 0.35, critDmg: 2.1 },
    skills: [
      { id: 'psycho_cut', name: 'Hư Không Đoạt Hồn', element: 'dark', power: 75, energyCost: 0, category: 'physical', description: 'Lưỡi kiếm không gian hồi 1 Năng lượng' },
      { id: 'shadow_ball', name: 'Ám Hắc Hỗn Độn Cầu', element: 'dark', power: 110, energyCost: 2, category: 'special', description: 'Quả cầu hắc ám phá 40% giáp đối thủ', effectType: 'def_break', effectChance: 0.7, effectDuration: 2 },
      { id: 'psystrike_oblivion', name: 'Tịch Diệt Không Gian Kích', element: 'dark', power: 195, energyCost: 3, category: 'special', description: 'Chiêu thức thần thánh bóp méo thực tại, sát thương vô song' },
    ],
    description: 'Sinh vật thần thoại vượt khỏi mọi giới hạn di truyền, sở hữu sức mạnh tâm linh thao túng vật chất.',
  },

  // --- LIGHT / DRAGON LINE (Dragonite - SSR Tier) ---
  sky_dragon: {
    id: 'sky_dragon',
    pokedexId: 149,
    name: 'Khởi Nguyên Long Thần',
    title: 'Hải Thiên Hộ Mệnh',
    element: 'light',
    rarity: 'SSR',
    stage: 3,
    baseStats: { hp: 940, atk: 120, def: 95, spd: 90, critRate: 0.20, critDmg: 1.75 },
    skills: [
      { id: 'wing_attack', name: 'Cánh Ánh Sáng Chém', element: 'light', power: 65, energyCost: 0, category: 'physical', description: 'Đập cánh ánh sáng hồi 1 Năng lượng' },
      { id: 'dragon_dance', name: 'Long Vũ Thần Công', element: 'light', power: 0, energyCost: 1, category: 'status', description: 'Tăng 35% ATK trong 3 lượt', effectType: 'atk_up', effectChance: 1.0, effectDuration: 3 },
      { id: 'hyper_beam', name: 'Quang Ba Thần Nộ', element: 'light', power: 180, energyCost: 3, category: 'special', description: 'Chùm sáng năng lượng hủy diệt' },
    ],
    description: 'Linh vật của sự nhân từ và hòa bình nhưng khi giận dữ có thể lật nhào cả bão tố biển khơi.',
  },
};

// Gacha Pools
export const GACHA_BANNER = {
  COST_1X: 100, // gems
  COST_10X: 900, // gems (discounted)
  PITY_TARGET: 40, // guarantees SSR / UR
  RATES: {
    UR: 0.02, // 2%
    SSR: 0.08, // 8%
    SR: 0.30, // 30%
    R: 0.60, // 60%
  },
};
