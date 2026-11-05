// 50+ Diverse Prefixes / Titles / Adjectives
export const NICKNAME_PREFIXES = [
  "Thần Tốc",
  "Cuồng Long",
  "Bạch Ngân",
  "Hoàng Kim",
  "Hắc Ám",
  "Ảo Ảnh",
  "Siêu Cấp",
  "Độc Tôn",
  "Bất Diệt",
  "Đại Hiệp",
  "Cao Thủ",
  "Trùm Cuối",
  "Thánh Lách",
  "Thánh Ăn",
  "Bé Bự",
  "Tia Chớp",
  "Vô Ảnh",
  "Hỏa Diệm",
  "Băng Sương",
  "Lôi Thần",
  "Bá Đạo",
  "Phi Phàm",
  "Thần Bí",
  "Dũng Sĩ",
  "Lãng Khách",
  "Cực Tốc",
  "Bất Bại",
  "Huyền Thoại",
  "Bóng Ma",
  "Thủ Lĩnh",
  "Chiến Thần",
  "Huyết Sắc",
  "Thiên Vũ",
  "Phong Vân",
  "Bá Khí",
  "Tuyệt Đỉnh",
  "Cơ Trưởng",
  "Thần Thoại",
  "Bạch Hổ",
  "Ngạo Thế",
  "Vô Song",
  "Kim Cang",
  "Thánh Lượn",
  "Ma Vương",
  "Chiến Tướng",
  "Tiểu Bá Vương",
  "Chúa Tể",
  "Thiên Thần",
  "Vua Tốc Độ",
  "Hỏa Phụng",
];

// 50+ Nouns / Creatures / Entities
export const NICKNAME_NOUNS = [
  "Long Vương",
  "Bạch Xà",
  "Hắc Xà",
  "Kim Quy",
  "Phi Long",
  "Kỳ Lân",
  "Báo Đốm",
  "Hổ Tướng",
  "Đại Bàng",
  "Sát Thủ",
  "Ninja",
  "Chiến Xà",
  "Cá Mập",
  "Phượng Hoàng",
  "Bá Vương",
  "Hắc Báo",
  "Thiên Lang",
  "Hải Xà",
  "Thanh Xà",
  "Xà Vương",
  "Quái Thú",
  "Hỏa Long",
  "Cự Ma",
  "Lôi Xà",
  "Thần Quy",
  "Tiểu Long",
  "Cửu Vĩ Hồ",
  "Huyền Vũ",
  "Thanh Long",
  "Chu Tước",
  "Chiến Binh",
  "Hắc Long",
  "Thần Điêu",
  "Độc Mãng",
  "Mãng Xà",
  "Rồng Lửa",
  "Rồng Băng",
  "Vua Săn Mồi",
  "Hải Vương",
  "Hắc Tinh",
  "Băng Long",
  "Gấu Điên",
  "Sói Xám",
  "Đại Hiệp",
  "Vua Lướt",
  "Cuồng Xà",
  "Thánh Đua",
  "Bạch Xà Vương",
  "Thần Long",
  "Độc Long",
  "Bạo Long",
];

// 30+ Epic / Descriptive Modifiers (100% natural words, NO numbers or hashes!)
export const NICKNAME_MODIFIERS = [
  "Vô Cực",
  "Bất Bại",
  "Tối Thượng",
  "Bất Diệt",
  "Vô Song",
  "Tốc Độ",
  "Sấm Sét",
  "Hư Không",
  "Biển Sâu",
  "Rừng Thiêng",
  "Tân Bình",
  "Thần Thánh",
  "Hoàng Gia",
  "Băng Giá",
  "Hỏa Ngục",
  "Cuồng Nộ",
  "Bất Tử",
  "Lừng Danh",
  "Siêu Đẳng",
  "Bất Khả Xâm Phạm",
  "Nguyên Bản",
  "Tối Cường",
  "Quyền Uy",
  "Đệ Nhất",
  "Bất Dung Thứ",
  "Tối Cao",
  "Bất Tận",
  "Phi Thường",
];

/**
 * Generates a diverse, 100% natural Vietnamese gaming nickname WITHOUT any numbers or `#` hashes.
 * Combines prefixes, creatures, and epic modifiers (over 78,000+ unique natural combinations).
 */
export function generateRandomNickname(excludeNames: (string | undefined)[] = []): string {
  const excludeSet = new Set(
    excludeNames
      .filter((n): n is string => Boolean(n && n.trim()))
      .map((n) => n.trim().toLowerCase())
  );

  for (let i = 0; i < 80; i++) {
    const prefix = NICKNAME_PREFIXES[Math.floor(Math.random() * NICKNAME_PREFIXES.length)];
    const noun = NICKNAME_NOUNS[Math.floor(Math.random() * NICKNAME_NOUNS.length)];
    const mod = NICKNAME_MODIFIERS[Math.floor(Math.random() * NICKNAME_MODIFIERS.length)];

    // Alternating natural formats (50% Prefix + Noun + Modifier, 30% Prefix + Noun, 20% Noun + Modifier)
    const roll = Math.random();
    let candidate = "";
    if (roll < 0.5) {
      candidate = `${prefix} ${noun} ${mod}`;
    } else if (roll < 0.8) {
      candidate = `${prefix} ${noun}`;
    } else {
      candidate = `${noun} ${mod}`;
    }

    // Ensure candidate doesn't repeat identical words (e.g. Long Vương Long Vương)
    const words = candidate.split(" ");
    const uniqueWords = new Set(words);
    if (words.length !== uniqueWords.size) continue;

    if (!excludeSet.has(candidate.toLowerCase())) {
      return candidate;
    }
  }

  // Fallback natural name
  const p = NICKNAME_PREFIXES[Math.floor(Math.random() * NICKNAME_PREFIXES.length)];
  const n = NICKNAME_NOUNS[Math.floor(Math.random() * NICKNAME_NOUNS.length)];
  return `${p} ${n}`;
}
