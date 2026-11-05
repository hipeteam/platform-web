import type { BeastSpeciesDef } from '../types/beast.types';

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

// High-res official artwork (PNG 32-bit Anti-Aliased) for HD Crisp Card & Habitat
export const getBeastArtworkUrl = (pokedexId: number): string => {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokedexId}.png`;
};

// Comprehensive Species Catalog (7 Elements, 5 Roles, Passive Traits, Evolution Lines)
export const BEAST_CATALOG: Record<string, BeastSpeciesDef> = {
  // --- FIRE LINE (Charmander -> Charmeleon -> Charizard) ---
  ember_lizard: {
    id: 'ember_lizard',
    pokedexId: 4,
    name: 'Tiểu Hỏa Tích',
    title: 'Hỏa Tích Rực Cháy',
    element: 'fire',
    role: 'attacker',
    rarity: 'R',
    stage: 1,
    evolvesTo: 'flame_raptor',
    evolveLevel: 16,
    passiveTrait: { id: 'blaze_1', name: 'Mồi Lửa', description: 'Khi HP dưới 40%, tăng 20% sát thương đòn đánh Hỏa.' },
    baseStats: { hp: 390, atk: 55, def: 43, spd: 65, critRate: 0.12, critDmg: 1.5 },
    skills: [
      { id: 'ember_scratch', name: 'Cào Lửa', element: 'fire', power: 40, energyCost: 0, category: 'physical', description: 'Đòn cào bén ngót hồi 1 Năng lượng' },
      { id: 'ember_breath', name: 'Hơi Thở Tro Tàn', element: 'fire', power: 70, energyCost: 1, category: 'special', description: 'Phun lửa có 30% gây Thiêu đốt', effectType: 'burn', effectChance: 0.35, effectDuration: 2 },
      { id: 'ember_burst', name: 'Bộc Phá Hỏa Cầu', element: 'fire', power: 120, energyCost: 3, category: 'special', description: 'Tuyệt kỹ dồn nén hỏa diễm bộc phá cực mạnh' },
    ],
    description: 'Ngọn lửa trên đuôi phản ánh sinh mệnh và ý chí chiến đấu quật cường của Tiểu Hỏa Tích.',
  },
  flame_raptor: {
    id: 'flame_raptor',
    pokedexId: 5,
    name: 'Hỏa Khủng Long',
    title: 'Chiến Tướng Nham Thạch',
    element: 'fire',
    role: 'attacker',
    rarity: 'SR',
    stage: 2,
    evolvesTo: 'inferno_dragon',
    evolveLevel: 36,
    passiveTrait: { id: 'blaze_2', name: 'Nham Thạch Huyết', description: 'Đòn đánh thường có 20% tự tăng 20% ATK.' },
    baseStats: { hp: 590, atk: 82, def: 62, spd: 80, critRate: 0.16, critDmg: 1.6 },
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
    element: 'fire',
    role: 'attacker',
    rarity: 'SSR',
    stage: 3,
    passiveTrait: { id: 'solar_power', name: 'Thần Diễm Viễn Cổ', description: 'Mọi đòn đánh bạo kích tự động gây hiệu ứng Thiêu Đốt.' },
    baseStats: { hp: 880, atk: 120, def: 88, spd: 100, critRate: 0.22, critDmg: 1.85 },
    skills: [
      { id: 'dragon_claw', name: 'Long Trảo Liệt Diễm', element: 'fire', power: 70, energyCost: 0, category: 'physical', description: 'Vuốt rồng xé rách phòng ngự hồi 1 Năng lượng' },
      { id: 'flare_blitz', name: 'Hỏa Thần Cuồng Nộ', element: 'fire', power: 105, energyCost: 2, category: 'physical', description: 'Phá giáp đối thủ 35% trong 2 lượt', effectType: 'def_break', effectChance: 0.65, effectDuration: 2 },
      { id: 'blast_burn', name: 'Thiên Hỏa Phần Diệt', element: 'fire', power: 180, energyCost: 3, category: 'special', description: 'Tuyệt kỹ tối thượng thiêu rụi toàn bộ chiến trường' },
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
    role: 'tank',
    rarity: 'R',
    stage: 1,
    evolvesTo: 'tidal_tortoise',
    evolveLevel: 16,
    passiveTrait: { id: 'torrent_1', name: 'Dòng Nước Hộ Vệ', description: 'Giảm 10% sát thương nhận vào từ mọi nguồn.' },
    baseStats: { hp: 450, atk: 48, def: 68, spd: 43, critRate: 0.10, critDmg: 1.5 },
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
    role: 'tank',
    rarity: 'SR',
    stage: 2,
    evolvesTo: 'leviathan_cannon',
    evolveLevel: 36,
    passiveTrait: { id: 'rain_dish', name: 'Tiếp Dẫn Thủy Khí', description: 'Hồi phục 5% HP tối đa vào đầu mỗi lượt.' },
    baseStats: { hp: 660, atk: 68, def: 90, spd: 58, critRate: 0.12, critDmg: 1.5 },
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
    role: 'tank',
    rarity: 'SSR',
    stage: 3,
    passiveTrait: { id: 'mega_launcher', name: 'Trọng Pháo Nạp Đạn', description: 'Các đòn bắn pháo nước tăng 25% sát thương.' },
    baseStats: { hp: 950, atk: 98, def: 122, spd: 78, critRate: 0.15, critDmg: 1.6 },
    skills: [
      { id: 'water_pulse', name: 'Mạch Nước Xung Kích', element: 'water', power: 65, energyCost: 0, category: 'special', description: 'Bắn xung lực nước hồi 1 Năng lượng' },
      { id: 'ice_beam', name: 'Tia Băng Hàn Băng', element: 'water', power: 90, energyCost: 2, category: 'special', description: 'Có 40% đóng băng đối thủ 1 lượt', effectType: 'freeze', effectChance: 0.45, effectDuration: 1 },
      { id: 'hydro_cannon', name: 'Thủy Thần Trọng Pháo', element: 'water', power: 170, energyCost: 3, category: 'special', description: 'Hai khẩu thần pháo phóng luồng nước xuyên thủng phòng ngự' },
    ],
    description: 'Hai họng pháo thép trên lưng có thể bắn xuyên thủng các phiến đá ngầm sâu nghìn mét.',
  },

  // --- NATURE LINE (Bulbasaur -> Ivysaur -> Venusaur) ---
  seed_sprout: {
    id: 'seed_sprout',
    pokedexId: 1,
    name: 'Mầm Xanh Thảo Mộc',
    title: 'Sứ Giả Rừng Già',
    element: 'nature',
    role: 'support',
    rarity: 'R',
    stage: 1,
    evolvesTo: 'bloom_beast',
    evolveLevel: 16,
    passiveTrait: { id: 'overgrow_1', name: 'Quang Hợp', description: 'Tăng 15% hiệu quả hồi phục và hút máu.' },
    baseStats: { hp: 460, atk: 49, def: 55, spd: 45, critRate: 0.10, critDmg: 1.5 },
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
    element: 'nature',
    role: 'support',
    rarity: 'SR',
    stage: 2,
    evolvesTo: 'gaia_titan',
    evolveLevel: 36,
    passiveTrait: { id: 'chlorophyll', name: 'Diệp Lục Tố', description: 'Tăng 20% Tốc độ SPD khi bước vào trận.' },
    baseStats: { hp: 670, atk: 72, def: 75, spd: 60, critRate: 0.14, critDmg: 1.5 },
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
    element: 'nature',
    role: 'support',
    rarity: 'SSR',
    stage: 3,
    passiveTrait: { id: 'thick_fat', name: 'Mộc Thần Vực Dậy', description: 'Khi bị tấn công chí mạng, tự động hồi ngay 15% HP.' },
    baseStats: { hp: 980, atk: 104, def: 108, spd: 80, critRate: 0.18, critDmg: 1.65 },
    skills: [
      { id: 'power_whip', name: 'Thần Mộc Roi Thần', element: 'nature', power: 70, energyCost: 0, category: 'physical', description: 'Đòn quất hủy diệt hồi 1 Năng lượng' },
      { id: 'nature_absorb', name: 'Địa Khí Hấp Thụ', element: 'nature', power: 95, energyCost: 2, category: 'special', description: 'Gây sát thương nặng và hồi 50% máu gây ra', effectType: 'lifesteal', effectChance: 1.0, effectDuration: 1 },
      { id: 'frenzy_plant', name: 'Vạn Rễ Xuyên Tâm', element: 'nature', power: 175, energyCost: 3, category: 'special', description: 'Rễ cây cổ thụ khổng lồ trồi lên đâm xuyên mục tiêu' },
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
    role: 'assassin',
    rarity: 'SR',
    stage: 1,
    evolvesTo: 'thunder_monarch',
    evolveLevel: 30,
    passiveTrait: { id: 'static_shock', name: 'Tĩnh Điện Phản Chấn', description: 'Khi bị trúng đòn cận chiến, có 25% làm tê liệt kẻ địch.' },
    baseStats: { hp: 430, atk: 78, def: 42, spd: 115, critRate: 0.25, critDmg: 1.7 },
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
    role: 'assassin',
    rarity: 'SSR',
    stage: 2,
    passiveTrait: { id: 'lightning_rod', name: 'Lôi Đình Tụ Khí', description: 'Mỗi lượt tự tăng 5% Tốc độ SPD (cộng dồn tối đa 5 lần).' },
    baseStats: { hp: 780, atk: 114, def: 65, spd: 130, critRate: 0.30, critDmg: 1.95 },
    skills: [
      { id: 'spark_strike', name: 'Lôi Kích Bạo Liệt', element: 'lightning', power: 65, energyCost: 0, category: 'physical', description: 'Cú đấm tích điện cao thế hồi 1 Năng lượng' },
      { id: 'plasma_field', name: 'Lưới Điện Plasma', element: 'lightning', power: 95, energyCost: 2, category: 'special', description: 'Làm Choáng đối thủ và tăng 30% ATK bản thân', effectType: 'stun', effectChance: 0.5, effectDuration: 1 },
      { id: 'thunder_judgment', name: 'Thiên Lôi Phán Quyết', element: 'lightning', power: 175, energyCost: 3, category: 'special', description: 'Gọi sấm sét từ chín tầng mây đánh tan tác quân thù' },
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
    role: 'control',
    rarity: 'UR',
    stage: 1,
    passiveTrait: { id: 'pressure_god', name: 'Uy Áp Thần Thánh', description: 'Giảm 20% sát thương của mọi kẻ địch đối diện.' },
    baseStats: { hp: 1080, atk: 140, def: 98, spd: 135, critRate: 0.35, critDmg: 2.15 },
    skills: [
      { id: 'psycho_cut', name: 'Hư Không Đoạt Hồn', element: 'dark', power: 75, energyCost: 0, category: 'physical', description: 'Lưỡi kiếm không gian hồi 1 Năng lượng' },
      { id: 'shadow_ball', name: 'Ám Hắc Hỗn Độn Cầu', element: 'dark', power: 115, energyCost: 2, category: 'special', description: 'Quả cầu hắc ám phá 40% giáp đối thủ', effectType: 'def_break', effectChance: 0.75, effectDuration: 2 },
      { id: 'psystrike_oblivion', name: 'Tịch Diệt Không Gian Kích', element: 'dark', power: 200, energyCost: 3, category: 'special', description: 'Tuyệt kỹ tối thượng bóp méo không gian' },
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
    role: 'attacker',
    rarity: 'SSR',
    stage: 3,
    passiveTrait: { id: 'multiscale', name: 'Vảy Rồng Bất Khả Xâm Phạm', description: 'Khi đầy máu, nhận giảm 50% sát thương từ đòn đánh đầu tiên.' },
    baseStats: { hp: 960, atk: 122, def: 96, spd: 92, critRate: 0.20, critDmg: 1.8 },
    skills: [
      { id: 'wing_attack', name: 'Cánh Ánh Sáng Chém', element: 'light', power: 65, energyCost: 0, category: 'physical', description: 'Đập cánh ánh sáng hồi 1 Năng lượng' },
      { id: 'dragon_dance', name: 'Long Vũ Thần Công', element: 'light', power: 0, energyCost: 1, category: 'status', description: 'Tăng 35% ATK trong 3 lượt', effectType: 'atk_up', effectChance: 1.0, effectDuration: 3 },
      { id: 'hyper_beam', name: 'Quang Ba Thần Nộ', element: 'light', power: 185, energyCost: 3, category: 'special', description: 'Chùm sáng năng lượng hủy diệt xuyên thấu' },
    ],
    description: 'Linh vật của sự nhân từ và hòa bình nhưng khi giận dữ có thể lật nhào cả bão tố biển khơi.',
  },
};

// Gacha Banner Configuration
export const GACHA_BANNER = {
  COST_1X: 100,
  COST_10X: 900,
  PITY_TARGET: 40,
  RATES: {
    UR: 0.02,
    SSR: 0.08,
    SR: 0.30,
    R: 0.60,
  },
};

// Shard Exchange Shop Items
export const SHARD_SHOP_CATALOG = [
  { speciesId: 'void_emperor', shardsCost: 100, label: 'Hư Không Siêu Thần (UR)' },
  { speciesId: 'inferno_dragon', shardsCost: 50, label: 'Hắc Hỏa Thần Long (SSR)' },
  { speciesId: 'leviathan_cannon', shardsCost: 50, label: 'Thần Pháo Thủy Ngạc (SSR)' },
  { speciesId: 'gaia_titan', shardsCost: 50, label: 'Vạn Cổ Thụ Thần (SSR)' },
  { speciesId: 'thunder_monarch', shardsCost: 50, label: 'Lôi Đình Cuồng Thú (SSR)' },
  { speciesId: 'sky_dragon', shardsCost: 50, label: 'Khởi Nguyên Long Thần (SSR)' },
];
