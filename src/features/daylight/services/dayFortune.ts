import type { Language } from '../types/daylight.types';
import { isWeekendRest, vietnamWeekday } from './remainingWorkLine';

const STEMS = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'] as const;
const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;
const BRANCH_EMOJI = ['🐭', '🐮', '🐯', '🐰', '🐲', '🐍', '🐴', '🐐', '🐵', '🐔', '🐶', '🐷'] as const;
const BRANCH_EN = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'] as const;
type ElementName = 'Mộc' | 'Hỏa' | 'Thổ' | 'Kim' | 'Thủy';

const STEM_ELEMENT: ElementName[] = ['Mộc', 'Mộc', 'Hỏa', 'Hỏa', 'Thổ', 'Thổ', 'Kim', 'Kim', 'Thủy', 'Thủy'];

/** Nạp âm element for each pair in the 60-year cycle, starting at Giáp Tý. */
const NAP_AM_ELEMENT: ElementName[] = [
  'Kim', 'Hỏa', 'Mộc', 'Thổ', 'Kim', 'Hỏa', 'Thủy', 'Thổ', 'Kim', 'Mộc',
  'Thủy', 'Thổ', 'Hỏa', 'Mộc', 'Thủy', 'Kim', 'Hỏa', 'Mộc', 'Thổ', 'Kim',
  'Hỏa', 'Thủy', 'Thổ', 'Kim', 'Mộc', 'Thủy', 'Thổ', 'Hỏa', 'Mộc', 'Thủy',
];

const NAP_AM_NAME = [
  'Hải Trung Kim', 'Lô Trung Hỏa', 'Đại Lâm Mộc', 'Lộ Bàng Thổ', 'Kiếm Phong Kim',
  'Sơn Đầu Hỏa', 'Giản Hạ Thủy', 'Thành Đầu Thổ', 'Bạch Lạp Kim', 'Dương Liễu Mộc',
  'Tuyền Trung Thủy', 'Ốc Thượng Thổ', 'Tích Lịch Hỏa', 'Tùng Bách Mộc', 'Trường Lưu Thủy',
  'Sa Trung Kim', 'Sơn Hạ Hỏa', 'Bình Địa Mộc', 'Bích Thượng Thổ', 'Kim Bạch Kim',
  'Phúc Đăng Hỏa', 'Thiên Hà Thủy', 'Đại Trạch Thổ', 'Thoa Xuyến Kim', 'Tang Đố Mộc',
  'Đại Khê Thủy', 'Sa Trung Thổ', 'Thiên Thượng Hỏa', 'Thạch Lựu Mộc', 'Đại Hải Thủy',
] as const;

const COLOR: Record<ElementName, { vi: string; en: string; accent: string }> = {
  Kim: { vi: 'trắng', en: 'white', accent: '#cbd5e1' },
  Mộc: { vi: 'xanh lá', en: 'green', accent: '#34d399' },
  Thủy: { vi: 'xanh dương', en: 'blue', accent: '#38bdf8' },
  Hỏa: { vi: 'đỏ', en: 'red', accent: '#f87171' },
  Thổ: { vi: 'vàng', en: 'yellow', accent: '#fbbf24' },
};

const DIRECTION: Record<string, { vi: string; en: string }> = {
  Tý: { vi: 'Bắc', en: 'North' },
  Sửu: { vi: 'Đông Bắc', en: 'Northeast' },
  Dần: { vi: 'Đông Bắc', en: 'Northeast' },
  Mão: { vi: 'Đông', en: 'East' },
  Thìn: { vi: 'Đông Nam', en: 'Southeast' },
  Tỵ: { vi: 'Đông Nam', en: 'Southeast' },
  Ngọ: { vi: 'Nam', en: 'South' },
  Mùi: { vi: 'Tây Nam', en: 'Southwest' },
  Thân: { vi: 'Tây Nam', en: 'Southwest' },
  Dậu: { vi: 'Tây', en: 'West' },
  Tuất: { vi: 'Tây Bắc', en: 'Northwest' },
  Hợi: { vi: 'Tây Bắc', en: 'Northwest' },
};

const GENERATES: Record<ElementName, ElementName> = {
  Mộc: 'Hỏa',
  Hỏa: 'Thổ',
  Thổ: 'Kim',
  Kim: 'Thủy',
  Thủy: 'Mộc',
};

const OVERCOMES: Record<ElementName, ElementName> = {
  Mộc: 'Thổ',
  Thổ: 'Thủy',
  Thủy: 'Hỏa',
  Hỏa: 'Kim',
  Kim: 'Mộc',
};

export type CalendarDate = { year: number; month: number; day: number };

export type DayPillar = {
  stem: string;
  branch: string;
  element: ElementName;
};

export type BirthProfile = {
  animal: string;
  animalEn: string;
  emoji: string;
  element: ElementName;
  napAm: string;
};

export type DayFortune = {
  title: string;
  detail: string;
  note: string;
  accent: string;
  animal?: string;
  animalEn?: string;
  emoji?: string;
  elementUser?: ElementName;
  napAmUser?: string;
  luckyColor?: string;
  luckyColorHex?: string;
  auspiciousDirection?: string;
  relationType?: Relation;
  relationLabel?: { vi: string; en: string };
  actionTips?: {
    work: { vi: string; en: string };
    mindset: { vi: string; en: string };
    wellness: { vi: string; en: string };
  };
  masterQuotes?: string[];
};

export const MASTER_QUOTES = {
  vi: [
    'Quẻ dặn: Việc gì cốt lõi làm xong trước trưa, buổi chiều thư thái đóng máy đúng giờ.',
    'Tâm bình tĩnh thì vạn sự hanh thông. Không hơn thua một vài câu nói nơi công sở.',
    'Bữa cơm ấm và giấc ngủ tròn là thứ nuôi dưỡng nguyên khí tốt nhất của con người.',
    'Gặp việc gấp chớ vội cuống, uống một ngụm nước ấm, thở chậm ba nhịp rồi hẵng quyết.',
    'Đi làm là để sống hạnh phúc, đừng để deadline nuốt chửng nụ cười và sức khỏe của con.',
    'Mỗi ngày gieo một chút tử tế, vận may tự nhiên sẽ nở hoa trên từng bước chân.',
    'Hôm nay ai nhờ vả vô lý, hãy mỉm cười nhã nhặn: "Để em kiểm tra lịch" rồi thong thả làm việc của mình.',
    'Người thông thái không chạy deadline bằng mạng sống; uống đủ ngụm nước ấm rồi hẵng làm tiếp.',
    'Quẻ báo: Ăn trưa ngon miệng, chiều không buồn ngủ, ví tiền bình an, đồng nghiệp thân thiện.',
    'Hôm nay vũ trụ gửi tín hiệu: Hãy tan làm đúng giờ, về nhà tắm nước ấm và nghe bài nhạc con thích.',
    'Thắng không kiêu, bại không nản, bug nhiều không quạu, làm xong việc tự thưởng ly trà thơm.',
    'Thành công bền lâu bắt đầu từ việc làm tròn những điều nhỏ bé một cách kiên nhẫn.',
  ],
  en: [
    'The oracle says: Finish the core task before noon, leave on time with peace of mind.',
    'A calm mind opens all paths. Never waste energy arguing over small office matters.',
    'A warm meal and deep sleep are the greatest remedies for body and soul.',
    'When rushed, take a slow breath, sip warm tea, then make your decision.',
    'Work to live joyfully; do not let deadlines rob you of your health and smile.',
    'Sow small kindnesses each day; good fortune naturally blossoms on your path.',
    'A wise coder does not sacrifice peace for haste; stay hydrated and code serenely.',
    'Good signs ahead: Tasty lunch, energetic afternoon, safe wallet, smiling colleagues.',
    'The universe whispers: Leave on time, enjoy a warm shower, and play your favorite tune.',
    'Stay patient with bugs, gentle with peers, and treat yourself to a nice cup of tea.',
  ],
};

export const LOT_ACCEPT_LABELS = {
  vi: [
    '🎋 Đón Nhận Quẻ Lành',
    '✨ Lĩnh Ý, Xuất Hành Thôi!',
    '🍵 Đã Rõ, Tâm An Vạn Sự Lành',
    '🚀 Nhận Quẻ, Hôm Nay Hanh Thông!',
    '🌸 Hoan Hỉ Đón Lộc',
    '🧘 Đã Tỏ Tường, Làm Vừa Sức Thôi',
    '🍀 Nhận Quẻ May, Tan Làm Đúng Giờ!',
    '☕ Lòng Thảnh Thơi, Đón Ngày Tươi Đẹp',
  ],
  en: [
    '🎋 Embrace Good Fortune',
    '✨ Understood, Let’s Roll!',
    '🍵 Peace in Mind, Joy in Heart',
    '🚀 Ready for a Great Day!',
    '🌸 Joyfully Accepted',
    '🧘 Clear & Balanced Today',
    '🍀 Blessed & Leaving on Time!',
    '☕ Serene Heart, Great Vibes Ahead',
  ],
};

const BIRTH_YEAR_MIN = 1930;
const BIRTH_YEAR_MAX = 2020;

export function vietnamCalendarDate(date: Date): CalendarDate {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return { year: read('year'), month: read('month'), day: read('day') };
}

/** Julian day number for a Gregorian calendar date. */
export function julianDay(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return day
    + Math.floor((153 * m + 2) / 5)
    + 365 * y
    + Math.floor(y / 4)
    - Math.floor(y / 100)
    + Math.floor(y / 400)
    - 32045;
}

/** Spoken lunar date. Day 1–10 uses “mùng”; a leap month is marked nhuận. */
export function lunarDateLabel(date: Date): { vi: string; en: string } {
  const parts = new Intl.DateTimeFormat('en-u-ca-chinese', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: 'numeric',
    month: 'numeric',
  }).formatToParts(date);
  const day = Number(parts.find((part) => part.type === 'day')?.value ?? 0);
  const monthRaw = parts.find((part) => part.type === 'month')?.value ?? '';
  const leap = monthRaw.endsWith('bis');
  const month = Number.parseInt(monthRaw, 10);
  const dayVi = day <= 10 ? `mùng ${day}` : String(day);
  const monthVi = leap ? `tháng ${month} nhuận` : `tháng ${month}`;
  return {
    vi: `${dayVi} ${monthVi}`,
    en: leap ? `lunar day ${day} of leap month ${month}` : `lunar day ${day} of month ${month}`,
  };
}

export function dayPillar(date: CalendarDate): DayPillar {
  const jd = julianDay(date.year, date.month, date.day);
  const stemIndex = (jd + 9) % 10;
  return {
    stem: STEMS[stemIndex],
    branch: BRANCHES[(jd + 1) % 12],
    element: STEM_ELEMENT[stemIndex],
  };
}

export function birthProfile(year: number): BirthProfile | null {
  if (!Number.isInteger(year) || year < BIRTH_YEAR_MIN || year > BIRTH_YEAR_MAX) return null;
  const branchIndex = (year - 4) % 12;
  const pair = Math.floor(((year - 4) % 60) / 2);
  return {
    animal: BRANCHES[branchIndex],
    animalEn: BRANCH_EN[branchIndex],
    emoji: BRANCH_EMOJI[branchIndex],
    element: NAP_AM_ELEMENT[pair],
    napAm: NAP_AM_NAME[pair],
  };
}

export function fortuneSeenKey(date: Date): string {
  const { year, month, day } = vietnamCalendarDate(date);
  const monthText = String(month).padStart(2, '0');
  const dayText = String(day).padStart(2, '0');
  return `daylight_fortune_seen_${year}-${monthText}-${dayText}`;
}

export interface BirthDateProfile {
  day?: number | null;
  month?: number | null;
  year?: number | null;
}

export function readBirthDate(userId: string): BirthDateProfile {
  try {
    const raw = localStorage.getItem(`daylight_birth_date_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        day: typeof parsed.day === 'number' && parsed.day >= 1 && parsed.day <= 31 ? parsed.day : null,
        month: typeof parsed.month === 'number' && parsed.month >= 1 && parsed.month <= 12 ? parsed.month : null,
        year: typeof parsed.year === 'number' && parsed.year >= 1900 && parsed.year <= 2100 ? parsed.year : null,
      };
    }
  } catch {
    // ignore
  }

  // Fallback to legacy year key if available
  const legacyYear = readBirthYear(userId);
  return {
    day: null,
    month: null,
    year: legacyYear,
  };
}

export function saveBirthDate(userId: string, data: BirthDateProfile): void {
  const dateKey = `daylight_birth_date_${userId}`;
  const yearKey = `daylight_birth_year_${userId}`;
  try {
    const cleanDay = data.day && data.day >= 1 && data.day <= 31 ? Number(data.day) : null;
    const cleanMonth = data.month && data.month >= 1 && data.month <= 12 ? Number(data.month) : null;
    const cleanYear = data.year && data.year >= 1900 && data.year <= 2100 ? Number(data.year) : null;

    if (!cleanDay && !cleanMonth && !cleanYear) {
      localStorage.removeItem(dateKey);
      localStorage.removeItem(yearKey);
    } else {
      localStorage.setItem(
        dateKey,
        JSON.stringify({ day: cleanDay, month: cleanMonth, year: cleanYear })
      );
      if (cleanYear && birthProfile(cleanYear)) {
        localStorage.setItem(yearKey, String(cleanYear));
      } else {
        localStorage.removeItem(yearKey);
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('daylight-birth-year'));
      window.dispatchEvent(new Event('daylight-birth-date'));
    }
  } catch {
    // ignore
  }
}

export function readBirthYear(userId: string): number | null {
  try {
    const dateRaw = localStorage.getItem(`daylight_birth_date_${userId}`);
    if (dateRaw) {
      const parsed = JSON.parse(dateRaw);
      const year = Number(parsed.year);
      if (birthProfile(year)) return year;
    }
    const raw = localStorage.getItem(`daylight_birth_year_${userId}`);
    const year = Number(raw);
    return birthProfile(year) ? year : null;
  } catch {
    return null;
  }
}

export function saveBirthYear(userId: string, year: number | null): void {
  const current = readBirthDate(userId);
  saveBirthDate(userId, { ...current, year });
}

type Relation = 'same' | 'day-feeds' | 'you-feed' | 'day-clash' | 'you-clash';

function relation(day: ElementName, yours: ElementName): Relation {
  if (day === yours) return 'same';
  if (GENERATES[day] === yours) return 'day-feeds';
  if (GENERATES[yours] === day) return 'you-feed';
  if (OVERCOMES[day] === yours) return 'day-clash';
  return 'you-clash';
}

function verdict(
  lang: Language,
  kind: Relation,
  weekend: boolean,
  direction: string,
  yourColor: string,
): string {
  if (lang === 'vi') {
    if (kind === 'same') {
      return weekend
        ? 'Tuổi con hợp ngày. Cuối tuần nằm cũng được.'
        : 'Tuổi con hợp ngày. Làm một việc rồi nghỉ.';
    }
    if (kind === 'day-feeds') {
      return weekend
        ? `Ngày đang nâng tuổi con. Đi hướng ${direction}, ăn một bữa ngon.`
        : 'Ngày đang nâng tuổi con. Xong việc chính là đủ.';
    }
    if (kind === 'you-feed') {
      return weekend
        ? 'Tuổi con đang gánh ngày. Cuối tuần nghỉ tay.'
        : 'Tuổi con đang gánh ngày. Làm vừa, chiều nghỉ.';
    }
    if (kind === 'day-clash') {
      return `Ngày hơi lệch tuổi con. Đi chậm, uống nước, màu ${yourColor} đỡ hơn.`;
    }
    return weekend
      ? 'Tuổi con thắng ngày, nhưng đừng cãi ai.'
      : 'Tuổi con thắng ngày. Vui thôi, đừng cãi.';
  }
  if (kind === 'same') {
    return weekend
      ? 'You match the day. The weekend can be spent lying down.'
      : 'You match the day. Finish one real task, then stop.';
  }
  if (kind === 'day-feeds') {
    return weekend
      ? `The day is feeding you. Head ${direction} and eat something good.`
      : 'The day is lifting you. One real task is enough.';
  }
  if (kind === 'you-feed') {
    return weekend
      ? 'You are feeding the day. Rest your hands. No weekend heroics.'
      : 'You are feeding the day. Do enough, then stop this afternoon.';
  }
  if (kind === 'day-clash') {
    return `The day pushes back. Go slow, drink water, and wear ${yourColor}.`;
  }
  return weekend
    ? 'You outmatch the day. Still, do not pick a fight.'
    : 'You outmatch the day. Enjoy it, and skip the argument.';
}

/** The spoken line uses the lunar date. The stem-branch only chooses color, direction, and the day’s mood. */
export function dayFortune(input: {
  lang: Language;
  date: Date;
  displayName?: string;
  birthYear?: number | null;
}): DayFortune {
  const calendar = vietnamCalendarDate(input.date);
  const pillar = dayPillar(calendar);
  const lunar = lunarDateLabel(input.date);
  const weekend = isWeekendRest(vietnamWeekday(input.date));
  const direction = DIRECTION[pillar.branch];
  const dayColor = COLOR[pillar.element];
  const profile = input.birthYear ? birthProfile(input.birthYear) : null;
  const name = input.displayName?.trim();
  const title = input.lang === 'vi' ? 'Gieo quẻ hôm nay' : 'Today’s lot';

  const RELATION_LABELS: Record<Relation, { vi: string; en: string }> = {
    same: { vi: 'Tự Hòa · Bình Ổn Hài Hòa', en: 'Harmony · Balanced Energy' },
    'day-feeds': { vi: 'Tương Sinh · Khí Vận Nâng Đỡ', en: 'Generating · Day Elevates You' },
    'you-feed': { vi: 'Sinh Xuất · Hao Tổn Nguyên Khí', en: 'Draining · Conserve Energy' },
    'day-clash': { vi: 'Tương Khắc · Cẩn Trọng Vững Tâm', en: 'Clashing · Move Mindfully' },
    'you-clash': { vi: 'Khắc Xuất · Thắng Thế Khiêm Nhường', en: 'Overcoming · Stay Humble' },
  };

  const ACTION_TIPS: Record<Relation, { work: { vi: string; en: string }; mindset: { vi: string; en: string }; wellness: { vi: string; en: string } }> = {
    same: {
      work: { vi: 'Tập trung giải quyết 1 việc then chốt, chớ ôm đồm nhiều việc', en: 'Focus on one key milestone, avoid multitasking' },
      mindset: { vi: 'Giữ tâm lý thư thái, việc gì đến thì thong dong đón nhận', en: 'Maintain ease, welcome things with poise' },
      wellness: { vi: 'Đi dạo nhẹ nhàng sau bữa trưa để nạp khí tươi mới', en: 'Take a gentle walk after lunch to recharge' },
    },
    'day-feeds': {
      work: { vi: 'Thuận lợi đề xuất ý tưởng, gặp gỡ đối tác và chốt việc lớn', en: 'Ideal time to pitch ideas, meet partners, finalize work' },
      mindset: { vi: 'Tự tin đón nhận cơ hội, mở lòng học hỏi điều mới', en: 'Embrace opportunities with open curiosity' },
      wellness: { vi: 'Thưởng thức bữa trưa ấm nóng thơm ngon bên bạn bè', en: 'Enjoy a warm, hearty meal with companions' },
    },
    'you-feed': {
      work: { vi: 'Làm tròn bổn phận, việc chưa gấp để sang hôm sau', en: 'Fulfill core duties, postpone non-urgent tasks' },
      mindset: { vi: 'Biết từ chối đúng lúc, chớ gánh vác việc thay người khác', en: 'Learn to say no, do not carry others’ loads' },
      wellness: { vi: 'Nghỉ ngơi chiều sớm, tối ngủ đủ giấc để dưỡng thần', en: 'Wrap up on time, rest early to replenish energy' },
    },
    'day-clash': {
      work: { vi: 'Kiểm tra kỹ hợp đồng và văn bản, tránh tranh luận nơi công sở', en: 'Check documents carefully, avoid office debates' },
      mindset: { vi: 'Lùi một bước biển rộng trời cao, nhẫn nại là vàng', en: 'Take a step back, patience yields quiet strength' },
      wellness: { vi: 'Uống nhiều nước ấm, đi chậm ngắm phố, giảm bớt caffeine', en: 'Drink warm water, walk slowly, reduce caffeine' },
    },
    'you-clash': {
      work: { vi: 'Nắm chắc quyền chủ động nhưng giao tiếp thật nhã nhặn', en: 'Take charge gently with polite communication' },
      mindset: { vi: 'Thắng không kiêu, giữ thái độ khiêm nhu với xung quanh', en: 'Stay humble in achievement, show grace to all' },
      wellness: { vi: 'Vận động cổ vai gáy giữa các giờ ngồi làm việc', en: 'Stretch your neck and shoulders between tasks' },
    },
  };

  if (!profile) {
    const seen = name
      ? (input.lang === 'vi' ? ` Thầy thấy ${name} rồi, nhưng chưa có năm sinh.` : ` The master sees ${name}, but not a birth year.`)
      : '';
    return {
      title,
      detail: input.lang === 'vi'
        ? `Hôm nay ${lunar.vi}. Màu của ngày là ${dayColor.vi}, hướng ${direction.vi}.${seen || ' Thầy cần năm sinh mới phán theo tuổi.'}`
        : `Today is ${lunar.en}. The day’s color is ${dayColor.en}, direction ${direction.en}.${seen || ' A birth year lets the master read your sign.'}`,
      note: name
        ? ''
        : (input.lang === 'vi' ? 'Đăng nhập, rồi cho thầy năm sinh.' : 'Sign in, then give the master your birth year.'),
      accent: dayColor.accent,
      luckyColor: dayColor[input.lang === 'vi' ? 'vi' : 'en'],
      luckyColorHex: dayColor.accent,
      auspiciousDirection: input.lang === 'vi' ? direction.vi : direction.en,
      masterQuotes: MASTER_QUOTES[input.lang === 'vi' ? 'vi' : 'en'],
    };
  }

  const kind = relation(pillar.element, profile.element);
  const line = verdict(input.lang, kind, weekend, input.lang === 'vi' ? direction.vi : direction.en, input.lang === 'vi' ? COLOR[profile.element].vi : COLOR[profile.element].en);

  return {
    title,
    detail: input.lang === 'vi'
      ? `Hôm nay ${lunar.vi}. Con tuổi ${profile.animal} ${profile.emoji}. ${line}`
      : `Today is ${lunar.en}. You are a ${profile.animalEn} ${profile.emoji}. ${line}`,
    note: '',
    accent: dayColor.accent,
    animal: profile.animal,
    animalEn: profile.animalEn,
    emoji: profile.emoji,
    elementUser: profile.element,
    napAmUser: profile.napAm,
    luckyColor: COLOR[profile.element][input.lang === 'vi' ? 'vi' : 'en'],
    luckyColorHex: COLOR[profile.element].accent,
    auspiciousDirection: input.lang === 'vi' ? direction.vi : direction.en,
    relationType: kind,
    relationLabel: RELATION_LABELS[kind],
    actionTips: ACTION_TIPS[kind],
    masterQuotes: MASTER_QUOTES[input.lang === 'vi' ? 'vi' : 'en'],
  };
}
