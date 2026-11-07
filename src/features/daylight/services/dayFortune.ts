import type { Language } from '../types/daylight.types';
import { isWeekendRest, vietnamWeekday } from './remainingWorkLine';

const STEMS = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'] as const;
const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;
const BRANCH_EMOJI = ['🐭', '🐮', '🐯', '🐰', '🐲', '🐍', '🐴', '🐐', '🐵', '🐔', '🐶', '🐷'] as const;
const BRANCH_EN = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'] as const;
const ELEMENTS = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'] as const;
type ElementName = (typeof ELEMENTS)[number];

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

export function readBirthYear(userId: string): number | null {
  try {
    const raw = localStorage.getItem(`daylight_birth_year_${userId}`);
    const year = Number(raw);
    return birthProfile(year) ? year : null;
  } catch {
    return null;
  }
}

export function saveBirthYear(userId: string, year: number | null): void {
  const key = `daylight_birth_year_${userId}`;
  try {
    if (year == null || !birthProfile(year)) localStorage.removeItem(key);
    else localStorage.setItem(key, String(year));
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('daylight-birth-year'));
  } catch {
    // ignore
  }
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
  const title = input.lang === 'vi' ? 'Thầy phán hôm nay' : 'The master says';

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
  };
}
