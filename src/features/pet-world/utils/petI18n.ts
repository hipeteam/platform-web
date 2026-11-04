import { Language } from '@/lib/language-context';

export function formatElement(element: string, lang: Language): string {
  const elem = (element || '').toLowerCase();
  if (lang === 'vi') {
    switch (elem) {
      case 'fire': return 'Hỏa';
      case 'water': return 'Thủy';
      case 'earth': return 'Thổ';
      case 'lightning': return 'Lôi';
      case 'ice': return 'Băng';
      case 'nature': return 'Mộc';
      case 'dark': return 'Hắc Ám';
      case 'light': return 'Quang';
      case 'wind': return 'Phong';
      default: return element.toUpperCase();
    }
  }
  return element.toUpperCase();
}

export function formatRole(role: string, lang: Language): string {
  const r = (role || '').toLowerCase();
  if (lang === 'vi') {
    switch (r) {
      case 'attacker': return 'Tấn Công';
      case 'tank': return 'Đỡ Đòn';
      case 'assassin': return 'Sát Thủ';
      case 'support': return 'Hỗ Trợ';
      case 'controller': return 'Khống Chế';
      case 'hybrid': return 'Đa Năng';
      default: return role.toUpperCase();
    }
  }
  return role.toUpperCase();
}

export function formatTier(tier: number, lang: Language): string {
  return lang === 'vi' ? `Bậc ${tier}` : `Tier ${tier}`;
}

export function formatHabitat(theme: string, lang: Language): string {
  const t = (theme || '').toLowerCase().replace(/-/g, '_');
  if (lang === 'vi') {
    switch (t) {
      case 'volcanic_den': return 'Núi Lửa';
      case 'forest_base':
      case 'garden': return 'Rừng Xanh';
      case 'ice_cave': return 'Động Băng';
      case 'sky_island': return 'Đảo Mây';
      case 'crystal_cave': return 'Động Pha Lê';
      case 'abyssal_reef':
      case 'aquarium': return 'Rạn San Hô';
      case 'ancient_ruins': return 'Di Tích Cổ';
      case 'shadow_realm':
      case 'mystic_forest': return 'Cõi Hắc Ám';
      case 'living_room': return 'Phòng Khách';
      default: return theme.replace(/_/g, ' ').toUpperCase();
    }
  }
  return theme.replace(/_/g, ' ').toUpperCase();
}

const SPECIES_TRANSLATIONS: Record<string, { viName: string; viTitle: string; viDesc: string }> = {
  ember_wolf: {
    viName: 'Sói Lửa',
    viTitle: 'Kẻ Săn Mồi Lửa Đỏ',
    viDesc: 'Loài sói dũng mãnh được bao bọc trong ngọn lửa hoang dã. Sở hữu tốc độ vồ mồi chớp nhoáng và đòn cắn thiêu đốt kẻ thù.',
  },
  moss_golem: {
    viName: 'Người Đá Rêu',
    viTitle: 'Hộ Vệ Đá Cổ Đại',
    viDesc: 'Khổng nhân hộ vệ bằng đá hoa cương phủ rêu xanh và dây leo. Sức chống chịu cực cao, bảo vệ vững chắc cho toàn đội.',
  },
  storm_hawk: {
    viName: 'Ưng Sấm Sét',
    viTitle: 'Thợ Săn Bão Lôi',
    viDesc: 'Chúa tể bầu trời với vương miện sấm sét rực sáng. Tấn công với vận tốc siêu thanh và đòn đánh chí mạng uy lực.',
  },
  frost_serpent: {
    viName: 'Mãng Xà Băng',
    viTitle: 'Chúa Tể Cuộn Băng',
    viDesc: 'Trườn lên từ vực thẳm băng giá. Đóng băng đối thủ trong hàn băng vĩnh cửu, làm chậm tốc độ và giảm sức công phá.',
  },
  bloom_guardian: {
    viName: 'Hộ Vệ Hoa Rừng',
    viTitle: 'Tinh Linh Mộc Sinh',
    viDesc: 'Tiên hoa rừng huyền bí. Hồi phục sinh lực cho đồng minh, thanh tẩy hiệu ứng tiêu cực và cường hóa sức mạnh tự nhiên.',
  },
  shadow_abyss_tiger: {
    viName: 'Bạch Hổ Hắc Ám',
    viTitle: 'Kẻ Đoạt Hồn Đêm Tối',
    viDesc: 'Ẩn mình trong bóng tối vực thẳm, vồ mồi với móng vuốt hư vô và gây mù mắt kẻ địch bằng vật chất bóng tối.',
  },
  flame_drake: {
    viName: 'Hỏa Long Drake',
    viTitle: 'Rồng Lửa Núi Lửa',
    viDesc: 'Thằn lằn bay khổng lồ phun trào những dòng dung nham thiêu đốt không dứt.',
  },
  coral_leviathan: {
    viName: 'Thủy Quái San Hô',
    viTitle: 'Cự Thú Triều Cường',
    viDesc: 'Sinh vật biển khổng lồ điều khiển dòng xoáy ngầm và những ngọn sóng thần dâng trào.',
  },
  crystal_rhino: {
    viName: 'Tê Giác Pha Lê',
    viTitle: 'Pháo Đài Sừng Kim Cương',
    viDesc: 'Bộ giáp tôi luyện từ tinh thể kim cương bất hoại. Có khả năng phản hồi những luồng năng lượng công kích.',
  },
  thunder_panther: {
    viName: 'Báo Lôi Đình',
    viTitle: 'Kẻ Săn Mồi Cao Thế',
    viDesc: 'Di chuyển như luồng sét xanh qua các vách đá cheo leo. Đòn đánh bộc phát sát thương bạo kích cực mạnh.',
  },
  lunar_stag: {
    viName: 'Hươu Ánh Trăng',
    viTitle: 'Linh Thú Trị Liệu Tinh Tú',
    viDesc: 'Cặp sừng phát ra ánh trăng dịu êm, giải độc và hồi sinh tinh thần cho đồng minh.',
  },
  iron_beetle: {
    viName: 'Bọ Giáp Sắt',
    viTitle: 'Chiến Binh Giáp Thép',
    viDesc: 'Loài côn trùng bọc giáp cứng cáp, có thể khóa chặt đối thủ nặng ký bằng cặp càng sắc như dao cạo.',
  },
  venom_spider: {
    viName: 'Nhện Độc Rừng Sâu',
    viTitle: 'Chúa Nhện Giăng Tơ Độc',
    viDesc: 'Giăng những mạng nhện tẩm độc ăn mòn, rút cạn dần sinh lực của đối thủ qua từng lượt.',
  },
  abyss_shark: {
    viName: 'Cá Mập Vực Thẳm',
    viTitle: 'Nỗi Khiếp Sợ Biển Sâu',
    viDesc: 'Săn mồi dưới rãnh đại dương sâu thẳm, đánh hơi mùi con mồi từ khoảng cách hàng hải lý.',
  },
  phoenix_wisp: {
    viName: 'Phượng Hoàng Lửa',
    viTitle: 'Đốm Lửa Bất Diệt',
    viDesc: 'Linh điểu thần thánh trỗi dậy mạnh mẽ hơn mỗi khi vượt qua thử thách cam go trên chiến trường.',
  },
  cat_tuxedo: {
    viName: 'Mèo Máy Tuxedo',
    viTitle: 'Chiến Binh Công Nghệ Cao',
    viDesc: 'Mèo cơ khí trang bị tia laser plasma, cử động nhẹ nhàng và phản xạ siêu nhanh.',
  },
  dog_shiba: {
    viName: 'Khuyển Lôi Shiba',
    viTitle: 'Chiến Binh Nhiệt Huyết',
    viDesc: 'Chú chó Shiba năng động mang nguồn năng lượng plasma tích cực, trung thành và dũng cảm.',
  },
  rabbit_cloud: {
    viName: 'Thỏ Mây Nimbulet',
    viTitle: 'Tinh Linh Mây Bồng Bềnh',
    viDesc: 'Lướt trên những đám mây trắng êm ái, phóng ra những cơn lốc gió nhẹ làm rối loạn bước chân kẻ địch.',
  },
  capybara_cozy: {
    viName: 'Capybara Suối Khoáng',
    viTitle: 'Hiền Giả Suối Nước Nóng',
    viDesc: 'Tâm thái tĩnh tại như nước, luôn bình thản cân bằng quả thanh yên trên đầu và lan tỏa nguồn an lạc.',
  },
  owl_night: {
    viName: 'Cú Mèo Tinh Tú',
    viTitle: 'Học Giả Bầu Trời Đêm',
    viDesc: 'Đôi cánh mang hình hài chòm sao huyền bí, nhìn thấu đường đi của vận mệnh và hỗ trợ tuyệt vời.',
  },
  axolotl_pink: {
    viName: 'Kỳ Nhông Bọt Nước',
    viTitle: 'Tinh Linh Tái Tạo',
    viDesc: 'Sinh vật dễ thương bơi lội trong bong bóng nước, sở hữu khả năng hồi phục diệu kỳ.',
  },
  frog_tree: {
    viName: 'Ếch Cây Thần Kỳ',
    viTitle: 'Nhạc Trưởng Cơn Mưa',
    viDesc: 'Ngồi trên lá sen cất tiếng hát gọi mưa lành, tiếp thêm sinh khí và tốc độ cho đồng đội.',
  },
  dragon_ember: {
    viName: 'Tiểu Hỏa Long',
    viTitle: 'Rồng Con Lửa Đỏ',
    viDesc: 'Chú rồng con đáng yêu với đôi cánh tập bay và ngọn lửa đuôi bập bùng, mang dòng máu rồng cổ đại.',
  },
};

export function translateSpeciesName(nameOrId: string, lang: Language): string {
  if (lang !== 'vi') return nameOrId;
  const key = nameOrId.toLowerCase().replace(/\s+/g, '_');
  if (SPECIES_TRANSLATIONS[key]) {
    return SPECIES_TRANSLATIONS[key].viName;
  }
  // Check by English name matching
  for (const trans of Object.values(SPECIES_TRANSLATIONS)) {
    if (trans.viName.toLowerCase() === nameOrId.toLowerCase()) return trans.viName;
  }
  // Evolutionary names
  if (nameOrId === 'Inferno Wolf') return 'Hỏa Sói Inferno';
  if (nameOrId === 'Solar Fenrir') return 'Thần Thú Solar Fenrir';
  if (nameOrId === 'Ancient Guardian') return 'Hộ Vệ Cổ Đại';
  if (nameOrId === 'Earth Titan') return 'Khổng Nhân Địa Thần';
  if (nameOrId === 'Thunder Roc') return 'Đại Bàng Sấm Sét';
  if (nameOrId === 'Tempest Phoenix') return 'Phượng Hoàng Phong Lôi';
  if (nameOrId === 'Glacier Wyrm') return 'Băng Long Sâu Thẳm';
  if (nameOrId === 'Eternal Ice Dragon') return 'Hàn Băng Thần Long';
  if (nameOrId === 'Lotus Archon') return 'Hoa Sen Thần Khí';
  if (nameOrId === 'World Tree Deity') return 'Thần Cây Thế Giới';

  return nameOrId;
}

export function translateSpeciesTitle(id: string, defaultTitle: string, lang: Language): string {
  if (lang !== 'vi') return defaultTitle;
  const key = id.toLowerCase().replace(/\s+/g, '_');
  return SPECIES_TRANSLATIONS[key]?.viTitle || defaultTitle;
}

export function translateSpeciesDescription(id: string, defaultDesc: string, lang: Language): string {
  if (lang !== 'vi') return defaultDesc;
  const key = id.toLowerCase().replace(/\s+/g, '_');
  return SPECIES_TRANSLATIONS[key]?.viDesc || defaultDesc;
}

const SKILL_TRANSLATIONS: Record<string, { viName: string; viDesc: string }> = {
  'Flame Fang': { viName: 'Nanh Vuốt Lửa', viDesc: 'Tấn công kẻ địch bằng nanh vuốt rực lửa thiêu đốt.' },
  'Inferno Burst': { viName: 'Hỏa Bộc Phát', viDesc: 'Giải phóng vụ nổ lửa cuồng nộ gây sát thương lớn.' },
  'Solar Howl Ultimate': { viName: 'Tiếng Hú Thái Dương (Tuyệt Kỹ)', viDesc: 'Hú vang triệu hồi ngọn lửa mặt trời thiêu rụi toàn bộ kẻ thù.' },
  'Stone Slam': { viName: 'Đá Nghiền', viDesc: 'Dộng nắm đấm đá khổng lồ nghiền nát đối phương.' },
  'Earthen Bastion': { viName: 'Thành Trì Đất Mẹ', viDesc: 'Tạo lớp khiên bảo hộ kiên cố và gia tăng phòng ngự.' },
  'Tectonic Cataclysm': { viName: 'Địa Chấn Hủy Diệt (Tuyệt Kỹ)', viDesc: 'Làm nứt toác mặt đất để làm choáng và nghiền nát đối thủ.' },
  'Volt Talons': { viName: 'Móng Vuốt Điện', viDesc: 'Cào xé chớp nhoáng mang dòng điện áp cao.' },
  'Lightning Dive': { viName: 'Lao Lao Sấm Sét', viDesc: 'Lao bổ nhào từ tầng mây với xung lực sóng chấn động.' },
  'Tempest Vortex': { viName: 'Vòi Rồng Lôi Điện (Tuyệt Kỹ)', viDesc: 'Triệu hồi xoáy lốc sấm sét càn quét đấu trường.' },
  'Ice Shard': { viName: 'Mảnh Băng Nhọn', viDesc: 'Phóng mũi tên băng sắc lẹm găm vào mục tiêu.' },
  'Permafrost Prison': { viName: 'Ngục Băng Vĩnh Cửu', viDesc: 'Đóng băng kẻ địch khiến đối phương tê liệt hành động.' },
  'Blizzard Wipeout': { viName: 'Bão Tuyết Tuyệt Đối (Tuyệt Kỹ)', viDesc: 'Quét sạch chiến trường bằng trận bão tuyết âm độ tuyệt đối.' },
  'Petal Strike': { viName: 'Hoa Tiêu Trảm', viDesc: 'Bắn ra những cánh hoa ngọc bích sắc bén.' },
  'Spring Dew Heal': { viName: 'Sương Mai Trị Liệu', viDesc: 'Hồi phục lượng lớn sinh lực cho linh thú thấp máu nhất.' },
  'Sanctuary Rebirth': { viName: 'Hồi Sinh Thánh Địa (Tuyệt Kỹ)', viDesc: 'Hồi máu toàn đội và ban phát hào quang tái sinh dồi dào.' },
  'Void Claw': { viName: 'Móng Vuốt Hư Vô', viDesc: 'Cào xé xuyên thấu phòng ngự từ màn đêm.' },
  'Magma Breath': { viName: 'Hơi Thở Nham Thạch', viDesc: 'Phun trào dòng nham thạch nóng chảy làm bỏng mục tiêu.' },
  'Tidal Surge': { viName: 'Sóng Thần Đột Kích', viDesc: 'Triệu hồi cột sóng nước dồn dập đè bẹp kẻ thù.' },
  'Quartz Ram': { viName: 'Húc Thạch Anh', viDesc: 'Dùng chiếc sừng đá cứng đâm thẳng vào đối thủ.' },
  'Spark Fang': { viName: 'Nanh Lửa Điện', viDesc: 'Cắn xé phóng thích tia lửa điện áp cực mạnh.' },
  'Starlight Blessing': { viName: 'Phước Lành Tinh Tú', viDesc: 'Ánh trăng thanh tẩy làm dịu vết thương và tăng sĩ khí.' },
  'Iron Pincer': { viName: 'Càng Thép Kẹp Chặt', viDesc: 'Cặp càng kim loại khóa chặt đối thủ nặng ký.' },
  'Toxic Bite': { viName: 'Vết Cắn Kịch Độc', viDesc: 'Tiêm nọc độc ăn mòn rút cạn sinh lực qua từng lượt.' },
  'Hydro Chomp': { viName: 'Ngoạm Sóng Nước', viDesc: 'Cú ngoạm uy lực từ đáy đại dương sâu thẳm.' },
  'Solar Flare': { viName: 'Ngọn Lửa Bất Diệt', viDesc: 'Bùng nổ ánh dương quang thiêu rụi bóng tối.' },
};

export function translateSkillName(skillName: string, lang: Language): string {
  if (lang !== 'vi') return skillName;
  return SKILL_TRANSLATIONS[skillName]?.viName || skillName;
}

export function translateSkillDesc(skillName: string, defaultDesc: string = '', lang: Language): string {
  if (lang !== 'vi') return defaultDesc;
  return SKILL_TRANSLATIONS[skillName]?.viDesc || defaultDesc;
}

export function translateSocialMessage(msg: string, lang: Language): string {
  if (lang !== 'vi') return msg;
  if (!msg) return '';

  if (msg.includes('cheered for')) {
    return msg.replace(/You cheered for (.*?)(!|$)/i, 'Bạn đã cổ vũ nồng nhiệt cho $1! 💖');
  }
  if (msg.includes('pranked')) {
    return msg.replace(/You pranked (.*?) with sparkles(!|$)/i, 'Bạn đã rắc bụi phép thuật trêu chọc $1! ✨');
  }
  if (msg.includes('raided') || msg.includes('raid')) {
    return msg.replace(/You raided (.*?) and collected (.*?) coins(!|$)/i, 'Bạn đã giao đấu với $1 và thu thập được $2 Xu! ⚔️');
  }
  return msg;
}

export function translateCombatLog(log: string, lang: Language): string {
  if (lang !== 'vi' || !log) return log;
  let res = log;

  // Turn prefix
  res = res.replace(/Turn\s+(\d+):/gi, 'Hiệp $1:');

  // Used skill dealing damage
  // e.g. "Ember Wolf used Flame Fang dealing 35 damage!"
  res = res.replace(/(.*?) used (.*?) dealing (\d+) damage(!|\.)?/gi, (_m, actor, skill, dmg) => {
    return `${translateSpeciesName(actor.trim(), lang)} dùng ${translateSkillName(skill.trim(), lang)} gây ${dmg} sát thương!`;
  });

  // Critical hit
  res = res.replace(/Critical hit!\s*(.*?)\s*deals?\s*(\d+)\s*damage(!|\.)?/gi, (_m, actor, dmg) => {
    return `Đòn chí mạng! ${translateSpeciesName(actor.trim(), lang)} gây bộc phát ${dmg} sát thương!`;
  });

  // Defeated
  res = res.replace(/(.*?) was defeated(!|\.)?/gi, (_m, actor) => {
    return `${translateSpeciesName(actor.trim(), lang)} đã bị hạ gục!`;
  });

  return res;
}

export function getSpeciesElement(speciesId: string): string {
  switch (speciesId) {
    case 'ember_wolf':
    case 'flame_drake':
    case 'dragon_ember':
      return 'fire';
    case 'frost_serpent':
    case 'frost_bear':
      return 'ice';
    case 'moss_golem':
    case 'crystal_rhino':
    case 'iron_beetle':
      return 'earth';
    case 'storm_hawk':
    case 'thunder_panther':
    case 'cat_tuxedo':
      return 'lightning';
    case 'bloom_guardian':
    case 'frog_tree':
    case 'venom_spider':
      return 'nature';
    case 'shadow_abyss_tiger':
    case 'void_mimic':
      return 'dark';
    case 'lunar_stag':
    case 'owl_night':
    case 'phoenix_wisp':
      return 'light';
    case 'coral_leviathan':
    case 'abyss_shark':
    case 'axolotl_pink':
      return 'water';
    default:
      return 'fire';
  }
}

export interface ElementalAdvantageResult {
  multiplier: number;
  label: string;
  isSuperEffective: boolean;
  isResisted: boolean;
  color: string;
}

export function getElementAdvantage(attackElem: string, defendElem: string, lang: Language): ElementalAdvantageResult {
  const atk = (attackElem || '').toLowerCase();
  const def = (defendElem || '').toLowerCase();

  // Strong vs
  const strongAgainst: Record<string, string[]> = {
    fire: ['nature', 'ice'],
    water: ['fire', 'earth'],
    earth: ['lightning', 'fire'],
    lightning: ['water', 'wind'],
    nature: ['earth', 'water'],
    ice: ['nature', 'lightning'],
    dark: ['light'],
    light: ['dark'],
  };

  // Weak vs (Resisted)
  const weakAgainst: Record<string, string[]> = {
    fire: ['water', 'fire'],
    water: ['nature', 'water'],
    nature: ['fire', 'nature'],
    earth: ['nature', 'earth'],
    lightning: ['earth', 'lightning'],
    ice: ['fire', 'ice'],
  };

  if (strongAgainst[atk]?.includes(def)) {
    return {
      multiplier: 1.8,
      label: lang === 'vi' ? '🔥 SIÊU KHẮC CHẾ (x1.8)' : '🔥 SUPER EFFECTIVE (x1.8)',
      isSuperEffective: true,
      isResisted: false,
      color: '#22c55e',
    };
  }

  if (weakAgainst[atk]?.includes(def)) {
    return {
      multiplier: 0.65,
      label: lang === 'vi' ? '🛡️ BỊ KHÁNG ĐÒN (x0.65)' : '🛡️ RESISTED (x0.65)',
      isSuperEffective: false,
      isResisted: true,
      color: '#ef4444',
    };
  }

  return {
    multiplier: 1.0,
    label: lang === 'vi' ? '⚔️ CÂN BẰNG (x1.0)' : '⚔️ NEUTRAL (x1.0)',
    isSuperEffective: false,
    isResisted: false,
    color: '#94a3b8',
  };
}
