import type { Language } from '../../types/daylight.types';

export const VIRAL_STATUS_PHRASES = {
  before: {
    vi: [
      '☕ Bật chế độ bán mình',
      '🥐 Ăn sáng lấy sức cày cuốc',
      '🧘 Đang gom nhặt linh hồn',
      '⏰ Giường níu kéo, deadline réo',
      '☕ 99% Cà phê, 1% Tỉnh táo',
      '🐢 Đang lết thân đến công ty',
      '🔋 Đang kích nguồn sinh học',
    ],
    en: [
      '☕ Clocking into capitalism',
      '🥐 Breakfast before the grind',
      '🧘 Gathering lost soul pieces',
      '⏰ Bed is calling, deadline screaming',
      '☕ 99% Caffeine, 1% Awake',
      '🔋 Low human battery charging...',
    ],
  },
  morning: {
    vi: [
      '🔥 Múa phím như hacker Hollywood',
      '🐛 Tính năng mới hay bug mới?',
      '🚀 Code bằng niềm tin và hy vọng',
      '🧠 Đang vận nội công gánh team',
      '⚡ Sáng hừng hực, quyết tâm 200%',
      '☕ Cà phê nhỏ giọt, task ngập đầu',
      '🎯 Đang tập trung, xin đừng gọi tên',
      '💻 Giải cứu server khỏi sụp đổ',
    ],
    en: [
      '🔥 Typing like a movie hacker',
      '🐛 Not a bug, it’s a surprise feature',
      '🚀 Coding on pure hope and dreams',
      '🧠 Channeling galaxy brain energy',
      '⚡ Morning sprint mode activated',
      '💻 Saving production from chaos',
    ],
  },
  lunch_eat: {
    vi: [
      '🍱 Nạp mana cơm trưa',
      '🥩 Cơm áo gạo tiền, cơm trước đã!',
      '🍜 Tạm đình chiến với bug để đi ăn',
      '🍲 Đi ăn thôi, sếp cũng phải đói!',
      '🥢 Ăn no để còn sức thở dài',
      '🍛 Bụng sôi như deadline réo',
      '🧆 Nuôi nấng mầm mống béo bụng',
      '🥗 Ăn cơm công sở, nhớ cơm mẹ nấu',
    ],
    en: [
      '🍱 Recharging bio-mana with carbs',
      '🍜 Truce with bugs, lunchtime!',
      '🥩 Boss gotta eat too, let’s feast!',
      '🍲 Fueling up for the afternoon battle',
      '🥢 Eating well to survive the day',
      '🥗 Office bento therapy session',
    ],
  },
  lunch_prepare: {
    vi: ['🥡 Tạm dừng deploy, đến giờ chuẩn bị cơm!', '🍱 Gom đội hình đi ăn trưa thôi!', '☕ Lưu task, chuẩn bị nạp năng lượng'],
    en: ['🥡 Pause the deploy, lunch prep starts!', '🍱 Rally the team for lunch!', '☕ Save your work and refuel'],
  },
  lunch_rest: {
    vi: [
      '😴 Chợp mắt tí, đừng ai gọi hồn!',
      '🔋 Chế độ tiết kiệm pin sinh học',
      '🧘 Đang tải lại hệ điều hành con người',
      '🛌 Đi gặp chu công đàm đạo',
      '💤 Ngủ lấy sức chiều combat tiếp',
      '🔌 Cắm sạc não bộ cấp tốc',
      '✨ Tạm ngắt kết nối với trần gian',
      '🤫 Im lặng cho các chiến thần say giấc',
    ],
    en: [
      '😴 15-minute power nap, do not disturb!',
      '🔋 Biological power-saving mode ON',
      '🧘 Rebooting human operating system',
      '💤 Charging mental batteries',
      '✨ Disconnected from mortal realm',
      '🔌 Quick brain recharge in progress',
    ],
  },
  afternoon: {
    vi: [
      '🧋 Trà sữa cứu rỗi linh hồn',
      '🥱 Mắt mở to nhưng não đã đi ngủ',
      '🥤 Một ngụm đường, mười phần tỉnh táo',
      '💻 Mắt nhìn màn hình, hồn bay về giường',
      '🔥 Đang chạy KPI bằng nghị lực sống',
      '🚀 Cầu mong không ai nhắn tin lúc này',
      '☕ Uống cà phê như uống nước lọc',
      '⚡ Chiều buông xuống, mí mắt cũng buông',
    ],
    en: [
      '🧋 Boba tea saving my mortal soul',
      '🥱 Eyes wide open, brain in sleep mode',
      '🔥 Running on pure sugar and willpower',
      '☕ Coffee is now 80% of my blood',
      '💻 Staring at code, soul floating away',
      '🚀 Praying no urgent Slack pings drop',
    ],
  },
  pre_finish: {
    vi: [
      '🏃‍♂️ Chuẩn bị bật skill tốc biến về',
      '⏰ Mắt liếc đồng hồ từng giây một',
      '📦 Cất não vào balo, sẵn sàng về',
      '🚀 Đang tắt dần các tab bí mật',
      '🏁 Đích đến tự do chỉ còn vài bước',
      '🛑 Đừng ai giao task giờ này, xin đấy!',
      '🛵 Chân đã sẵn sàng trên bàn đạp ga',
      '🎒 Đếm ngược từng phút để hồi sinh',
    ],
    en: [
      '🏃‍♂️ Getting ready to teleport home',
      '⏰ Staring intensely at the clock',
      '📦 Packing my brain into my backpack',
      '🛑 Please do NOT assign tasks right now!',
      '🛵 Engine already revving for freedom',
      '🏁 Final countdown to sweet liberty',
    ],
  },
  after: {
    vi: [
      '🎉 Trả lại tự do cho bản thân!',
      '🍻 Tắt máy rút nguồn, té khẩn cấp!',
      '🛵 Phóng xe như bay về với tổ ấm',
      '🎮 Giải cứu thế giới ảo thôi!',
      '✨ Bye sếp, bye team, hẹn mai cày tiếp',
      '🛌 Giường êm nệm ấm đang vẫy gọi',
      '🍕 Nạp đồ ngon chữa lành tâm hồn',
    ],
    en: [
      '🎉 Freedom unlocked! Escaped corporate realm!',
      '🍻 Shutdown machine, vanish immediately!',
      '🛵 Speeding home to my blanket sanctuary',
      '🎮 Off to save the virtual world!',
      '✨ Bye team, see you in tomorrow’s simulation!',
      '🍕 Treating myself after survival today',
    ],
  },
};

export type DaylightStage =
  | 'before'
  | 'preparation'
  | 'morning'
  | 'lunch_prepare'
  | 'lunch_eat'
  | 'lunch_nap'
  | 'afternoon'
  | 'pre_finish'
  | 'after';

export const WORKDAY_MARKS = [
  { at: 0, vi: 'Vào ca', en: 'Start', time: '09:00' },
  { at: 30.6, vi: 'Nghỉ trưa', en: 'Lunch', time: '11:45' },
  { at: 44.4, vi: 'Dậy cống hiến', en: 'Lunch ends', time: '13:00' },
  { at: 88.9, vi: 'Nước rút', en: 'Final push', time: '17:00' },
  { at: 100, vi: 'Tan làm', en: 'Finish', time: '18:00' },
] as const;

export function resolveDaylightStage(
  minutesPastMidnight: number,
  workStartMinutes: number = 9 * 60,
  workEndMinutes: number = 18 * 60,
): DaylightStage {
  if (minutesPastMidnight < 8 * 60) return 'before';
  if (minutesPastMidnight < workStartMinutes) return 'preparation';
  if (minutesPastMidnight >= workEndMinutes) return 'after';
  if (minutesPastMidnight < 11 * 60 + 45) return 'morning';
  if (minutesPastMidnight < 12 * 60) return 'lunch_prepare';
  if (minutesPastMidnight < 12 * 60 + 30) return 'lunch_eat';
  if (minutesPastMidnight < 13 * 60) return 'lunch_nap';
  if (minutesPastMidnight < 17 * 60) return 'afternoon';
  return 'pre_finish';
}

export function pickViralStatusPhrase(
  stage: keyof typeof VIRAL_STATUS_PHRASES,
  lang: Language,
  seed: number = 0,
): string {
  const pool = VIRAL_STATUS_PHRASES[stage][lang];
  if (pool.length === 0) return '';
  const safeIndex = ((Math.trunc(seed) % pool.length) + pool.length) % pool.length;
  return pool[safeIndex];
}

export function stageBarFill(stage: DaylightStage, isAfter: boolean, dark: boolean) {
  if (isAfter || stage === 'after') {
    return {
      background: 'linear-gradient(90deg,#a855f7,#ec4899)',
      boxShadow: dark ? '0 0 10px rgba(168, 85, 247, 0.28)' : '0 0 6px rgba(168, 85, 247, 0.16)',
    };
  }
  if (stage === 'lunch_prepare' || stage === 'lunch_eat' || stage === 'lunch_nap') {
    return {
      background: 'linear-gradient(90deg,#fb923c,#f59e0b)',
      boxShadow: dark ? '0 0 8px rgba(249, 115, 22, 0.28)' : '0 0 5px rgba(249, 115, 22, 0.16)',
    };
  }
  if (stage === 'pre_finish') {
    return {
      background: 'linear-gradient(90deg,#f59e0b,#fde047)',
      boxShadow: dark ? '0 0 8px rgba(245, 158, 11, 0.28)' : '0 0 5px rgba(245, 158, 11, 0.16)',
    };
  }
  if (stage === 'afternoon') {
    return {
      background: 'linear-gradient(90deg,#38bdf8,#f59e0b)',
      boxShadow: dark ? '0 0 8px rgba(56, 189, 248, 0.28)' : '0 0 5px rgba(56, 189, 248, 0.14)',
    };
  }
  if (stage === 'before' || stage === 'preparation') {
    return {
      background: 'linear-gradient(90deg,#64748b,#38bdf8)',
      boxShadow: dark ? '0 0 6px rgba(100, 116, 139, 0.25)' : '0 0 4px rgba(100, 116, 139, 0.12)',
    };
  }
  return {
    background: 'linear-gradient(90deg,#10b981,#38bdf8)',
    boxShadow: dark ? '0 0 8px rgba(16, 185, 129, 0.28)' : '0 0 5px rgba(16, 185, 129, 0.14)',
  };
}

export function compactNearRainLine(lang: Language, rainPct: number, hasRainSoon: boolean): string {
  if (lang === 'vi') {
    if (rainPct >= 70) return `Trong 1–2 giờ nữa khả năng mưa rào khá cao (${rainPct}%).`;
    if (hasRainSoon || rainPct >= 40) return `Trong 1–2 giờ nữa có thể mưa nhẹ rải rác (${rainPct}%).`;
    return 'Trong 1–2 giờ nữa trời khô, chưa thấy mưa.';
  }
  if (rainPct >= 70) return `Rain looks likely over the next 1–2 hours (${rainPct}%).`;
  if (hasRainSoon || rainPct >= 40) return `A little scattered rain is possible in the next 1–2 hours (${rainPct}%).`;
  return 'The next 1–2 hours look dry.';
}
