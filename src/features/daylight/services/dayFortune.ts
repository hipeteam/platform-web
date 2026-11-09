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

export type LotRank = {
  vi: string;
  en: string;
  tone: 'great' | 'good' | 'steady';
};

export type PracticalLot = {
  number: number;
  rank: LotRank;
  name: { vi: string; en: string };
  summary: { vi: string; en: string };
  focusWindow: { vi: string; en: string };
  doTip: { vi: string; en: string };
  avoidTip: { vi: string; en: string };
  wellnessTip: { vi: string; en: string };
};

export type DayFortune = {
  title: string;
  detail: string;
  note: string;
  accent: string;
  lunarLabel: string;
  dayElement: ElementName;
  lotNumber: number;
  lotRank: LotRank;
  lotName: { vi: string; en: string };
  focusWindow: { vi: string; en: string };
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
  actionTips: {
    work: { vi: string; en: string };
    mindset: { vi: string; en: string };
    wellness: { vi: string; en: string };
  };
  masterQuotes: string[];
};

export const PRACTICAL_LOTS: PracticalLot[] = [
  {
    number: 1,
    rank: { vi: 'Thượng Cát', en: 'High Fortune', tone: 'great' },
    name: { vi: 'Thuận Đà Chốt Việc', en: 'Clear Momentum' },
    summary: {
      vi: 'Đầu óc sáng sủa, làm việc gì cũng dễ vào guồng. Việc khó hoặc cần quyết định nên đẩy lên làm ngay trong buổi sáng.',
      en: 'Sharp focus and smooth workflow today. Tackle your hardest task or key decision in the morning.',
    },
    focusWindow: { vi: '09:00 – 11:00', en: '09:00 – 11:00' },
    doTip: {
      vi: 'Chốt dứt điểm 1–2 đầu việc quan trọng nhất trước giờ nghỉ trưa; chủ động gửi kết quả sớm.',
      en: 'Close out your 1–2 highest-priority deliverables before lunch and share updates early.',
    },
    avoidTip: {
      vi: 'Tránh mở quá nhiều tab hoặc nhảy qua lại giữa các việc vụn vặt làm đứt mạch tập trung.',
      en: 'Avoid context-switching across minor tasks while your focus is peaking.',
    },
    wellnessTip: {
      vi: 'Uống một cốc nước ấm đầu giờ sáng, đứng dậy vươn vai 3 phút sau khi xong việc chính.',
      en: 'Start with a glass of water and stretch your back for 3 minutes after finishing your main task.',
    },
  },
  {
    number: 5,
    rank: { vi: 'Trung Cát', en: 'Good Fortune', tone: 'good' },
    name: { vi: 'Gỡ Nút Thắt Tồn Đọng', en: 'Untangling Knots' },
    summary: {
      vi: 'Hôm nay hợp để xử lý các việc còn vướng mắc, dọn dẹp bug/tài liệu cũ hoặc làm rõ những chỗ đang hiểu lệch nhau.',
      en: 'A practical day to clear backlog items, fix lingering issues, or align on unclear requirements.',
    },
    focusWindow: { vi: '09:30 – 11:30', en: '09:30 – 11:30' },
    doTip: {
      vi: 'Chia việc lớn thành từng bước nhỏ, cái nào vướng quá 30 phút thì hỏi trực tiếp người liên quan ngay.',
      en: 'Break complex work into small steps; if stuck for over 30 minutes, ask a teammate directly.',
    },
    avoidTip: {
      vi: 'Đừng tự đoán yêu cầu mập mờ rồi cắm đầu làm; hỏi lại 2 phút tiết kiệm được 2 tiếng sửa lại.',
      en: 'Do not guess vague requirements—spend 2 minutes clarifying to save 2 hours of rework.',
    },
    wellnessTip: {
      vi: 'Cho mắt nghỉ ngơi 10 phút buổi trưa, hạn chế vừa ăn vừa nhìn màn hình điện thoại.',
      en: 'Rest your eyes for 10 minutes at lunch instead of scrolling through your phone while eating.',
    },
  },
  {
    number: 8,
    rank: { vi: 'Đại Cát', en: 'Great Fortune', tone: 'great' },
    name: { vi: 'Hợp Tác Hanh Thông', en: 'Smooth Collaboration' },
    summary: {
      vi: 'Giao tiếp thuận lợi, dễ tìm được tiếng nói chung. Rất hợp để trao đổi công việc, review phương án hoặc xin phê duyệt.',
      en: 'Communication flows naturally today. Great for design reviews, team alignment, or approvals.',
    },
    focusWindow: { vi: '10:00 – 11:30', en: '10:00 – 11:30' },
    doTip: {
      vi: 'Chuẩn bị sẵn 3 gạch đầu dòng ngắn gọn trước khi họp hoặc nhắn tin nhờ đồng nghiệp hỗ trợ.',
      en: 'Prepare 3 concise bullet points before meetings or when asking colleagues for help.',
    },
    avoidTip: {
      vi: 'Tránh lan man trong cuộc họp; việc gì đã thống nhất nên tóm tắt lại bằng tin nhắn để khỏi quên.',
      en: 'Keep meetings on track and write down agreed action items right after.',
    },
    wellnessTip: {
      vi: 'Rủ đồng nghiệp đi bộ vài phút sau bữa trưa hoặc đổi gió bằng một ly trà ít đường.',
      en: 'Take a short walk after lunch or switch to low-sugar tea for steady afternoon energy.',
    },
  },
  {
    number: 12,
    rank: { vi: 'Bình Hòa', en: 'Steady Balance', tone: 'steady' },
    name: { vi: 'Chậm Mà Chắc', en: 'Steady & Thorough' },
    summary: {
      vi: 'Nhịp ngày cần sự cẩn thận hơn là tốc độ. Cứ làm tuần tự từng việc, kiểm tra kỹ chi tiết thì chiều sẽ nhàn.',
      en: 'Accuracy matters more than speed today. Work methodically and double-check details.',
    },
    focusWindow: { vi: '14:00 – 16:00', en: '14:00 – 16:00' },
    doTip: {
      vi: 'Kiểm tra lại số liệu, đường dẫn, file đính kèm hoặc chạy test kỹ trước khi bàn giao.',
      en: 'Double-check numbers, links, attachments, or test cases before handing off your work.',
    },
    avoidTip: {
      vi: 'Không nên vội vàng chốt hoặc bấm gửi/deploy sát giờ tan làm khi chưa rà soát kỹ.',
      en: 'Avoid rushing deployments or sending important files right before logging off.',
    },
    wellnessTip: {
      vi: 'Ngồi thẳng lưng, hạ vai xuống khỏi tai và giảm bớt cà phê sau 3 giờ chiều để tối dễ ngủ.',
      en: 'Check your posture, relax your shoulders, and skip late-afternoon caffeine for better sleep.',
    },
  },
  {
    number: 16,
    rank: { vi: 'Thượng Cát', en: 'High Fortune', tone: 'great' },
    name: { vi: 'Tập Trung Một Mũi Nhọn', en: 'Single-Point Focus' },
    summary: {
      vi: 'Năng lượng tập trung cao. Nếu tắt bớt thông báo gây xao nhãng, bạn sẽ giải quyết xong khối lượng việc của cả ngày chỉ trong một buổi.',
      en: 'Deep-work energy is strong. Mute distractions and you can finish a full day’s core work in one block.',
    },
    focusWindow: { vi: '08:45 – 11:15', en: '08:45 – 11:15' },
    doTip: {
      vi: 'Dành 90 phút đầu ngày không nhìn chat vụn để làm trọn vẹn đầu việc nặng ký nhất.',
      en: 'Block 90 uninterrupted minutes early on to complete your most demanding task.',
    },
    avoidTip: {
      vi: 'Tránh nhận lời xử lý ngay lập tức những việc không gấp của người khác khi đang dở tay.',
      en: 'Do not let non-urgent requests interrupt your deep-work block; batch them for later.',
    },
    wellnessTip: {
      vi: 'Sau mỗi chặng làm việc căng, nhìn ra xa 20 giây để mắt đỡ mỏi và uống thêm nước lọc.',
      en: 'Look away from the screen for 20 seconds after intense sprints and stay hydrated.',
    },
  },
  {
    number: 19,
    rank: { vi: 'Trung Cát', en: 'Good Fortune', tone: 'good' },
    name: { vi: 'Lắng Nghe & Quan Sát', en: 'Listen & Observe' },
    summary: {
      vi: 'Hôm nay giữ thái độ điềm tĩnh, nghe kỹ trước khi phản hồi sẽ giúp bạn tránh được hiểu lầm không đáng có và nhìn ra cách giải quyết rất gọn.',
      en: 'Listening first and replying second saves time and reveals the simplest solution today.',
    },
    focusWindow: { vi: '13:30 – 15:30', en: '13:30 – 15:30' },
    doTip: {
      vi: 'Đọc kỹ toàn bộ ngữ cảnh tin nhắn/tài liệu trước khi trả lời; ưu tiên giải pháp đơn giản, dễ làm.',
      en: 'Read the full context before replying, and favor simple, practical solutions.',
    },
    avoidTip: {
      vi: 'Tránh tranh cãi hơn thua trên nhóm chat; nếu quá 3 tin nhắn chưa hiểu nhau thì gọi trao đổi nhanh.',
      en: 'Skip long chat debates—if 3 messages do not resolve it, hop on a quick call.',
    },
    wellnessTip: {
      vi: 'Thở sâu 3 nhịp khi gặp việc phát sinh bất ngờ; chiều tan làm đúng giờ để nạp lại năng lượng.',
      en: 'Take 3 slow breaths when surprises pop up, and wrap up on time this evening.',
    },
  },
  {
    number: 24,
    rank: { vi: 'Trung Cát', en: 'Good Fortune', tone: 'good' },
    name: { vi: 'Sắp Xếp Gọn Gàng', en: 'Clean Slate & Order' },
    summary: {
      vi: 'Mọi thứ đi vào trật tự. Rất hợp để chốt danh sách việc cần làm, dọn gọn bàn làm việc/thư mục và đóng các việc tồn từ đầu tuần.',
      en: 'A great day for structure: organize priorities, clean up pending items, and set a clear pace.',
    },
    focusWindow: { vi: '09:00 – 10:30', en: '09:00 – 10:30' },
    doTip: {
      vi: 'Viết ra đúng 3 việc cần hoàn thành hôm nay; gạch bỏ những việc có thể dời sang ngày mai.',
      en: 'Write down exactly 3 must-do items for today and defer what does not need immediate action.',
    },
    avoidTip: {
      vi: 'Tránh ôm đồm làm cùng lúc nhiều thứ khiến cuối ngày việc nào cũng chỉ xong một nửa.',
      en: 'Avoid starting five things at once and ending the day with five half-done tasks.',
    },
    wellnessTip: {
      vi: 'Ăn trưa đủ chất, tránh bỏ bữa hoặc ăn qua loa tại bàn làm việc.',
      en: 'Have a proper lunch away from your keyboard instead of rushing through a snack.',
    },
  },
  {
    number: 27,
    rank: { vi: 'Bình Hòa', en: 'Steady Balance', tone: 'steady' },
    name: { vi: 'Giữ Sức Đường Dài', en: 'Pace Yourself' },
    summary: {
      vi: 'Năng lượng ở mức vừa phải, không cần ép bản thân chạy quá sức. Làm chắc phần việc chính, giữ sức khỏe và đầu óc tỉnh táo là thắng lợi.',
      en: 'Energy is steady rather than explosive. Complete your core duties without overextending yourself.',
    },
    focusWindow: { vi: '10:00 – 11:30', en: '10:00 – 11:30' },
    doTip: {
      vi: 'Ưu tiên hoàn thành việc bắt buộc trong ca, những việc cải tiến phụ có thể lên lịch cho hôm sau.',
      en: 'Finish mandatory tasks first and schedule nice-to-have improvements for another day.',
    },
    avoidTip: {
      vi: 'Đừng nhận thêm việc gấp cuối giờ chiều hoặc thức khuya bù việc khi cơ thể đã báo mỏi.',
      en: 'Avoid taking on last-minute late-afternoon fire drills or burning midnight oil.',
    },
    wellnessTip: {
      vi: 'Xoay nhẹ cổ vai gáy giữa giờ chiều, về nhà nghỉ ngơi sớm và ngủ đủ giấc.',
      en: 'Roll your neck and shoulders mid-afternoon, and head home on time for a full night’s rest.',
    },
  },
];

export const MASTER_QUOTES = {
  vi: [
    'Việc quan trọng nhất giải quyết xong trước 11h trưa, cả buổi chiều sẽ nhẹ đầu.',
    'Họp 5 phút rõ việc còn hơn nhắn tin qua lại cả tiếng đồng hồ.',
    'Yêu cầu chưa rõ thì hỏi lại ngay từ đầu, đừng làm xong rồi mới hỏi.',
    'Bận mấy cũng nhớ uống nước và đứng dậy duỗi lưng vài phút sau mỗi giờ ngồi máy.',
    'Một ngày hiệu quả là làm dứt điểm 3 việc cốt lõi, không phải mở 20 tab cùng lúc.',
    'Kiểm tra kỹ thêm 1 phút trước khi bấm gửi giúp tiết kiệm cả buổi chiều sửa sai.',
    'Ai nhờ việc phát sinh khi đang bận, cứ hẹn giờ cụ thể: "Xong việc hiện tại mình xem nhé".',
    'Ăn trưa đàng hoàng, rời màn hình 15 phút thì buổi chiều làm việc mới tỉnh táo.',
    'Chuyện công việc giữ ở mức rõ ràng, thực tế; đừng để cảm xúc cuốn vào tranh luận dài dòng.',
    'Cuối giờ chiều dành 5 phút ghi lại việc cho ngày mai rồi yên tâm đóng máy về nghỉ.',
    'Cột sống, đôi mắt và giấc ngủ tối nay quan trọng không kém bất kỳ deadline nào.',
    'Làm ra làm, nghỉ ra nghỉ — giữ nhịp đều đặn mới đi được đường dài.',
  ],
  en: [
    'Finish your hardest task before 11 AM and the whole afternoon feels lighter.',
    'A 5-minute direct conversation beats an hour of back-and-forth chat messages.',
    'Clarify ambiguous requirements upfront instead of rebuilding after the fact.',
    'No matter how busy, drink water and stretch your back for a couple of minutes every hour.',
    'Productivity is finishing 3 real priorities, not keeping 20 browser tabs open.',
    'One extra minute of review before sending saves an entire afternoon of hotfixes.',
    'When urgent side-requests appear, protect your focus: "I will check right after this task."',
    'Step away from your screen at lunch so your afternoon brain actually works.',
    'Keep work discussions factual and brief; never let ego drag out a simple thread.',
    'Spend 5 minutes at wrap-up listing tomorrow’s top tasks, then log off cleanly.',
    'Your posture, eyesight, and sleep tonight matter just as much as any deadline.',
    'Work with focus, rest without guilt—steady pacing wins the long game.',
  ],
};

export const LOT_ACCEPT_LABELS = {
  vi: [
    '🎋 Nhận Quẻ · Vào Việc Thôi!',
    '✨ Đã Rõ · Tập Trung Việc Chính',
    '🍵 Nhớ Lời Dặn · Làm Vừa Sức',
    '🚀 Chốt Quẻ · Hôm Nay Gọn Việc!',
    '👍 Ok Quẻ Này · Triển Khai Luôn',
    '🧘 Giữ Nhịp Đều · Chiều Về Đúng Giờ',
    '🍀 Nhận Lộc Ngày Mới',
    '☕ Sẵn Sàng Cho Hôm Nay',
  ],
  en: [
    '🎋 Got It · Let’s Focus!',
    '✨ Clear Plan · Start Strong',
    '🍵 Noted · Pace Yourself Today',
    '🚀 Lock It In · Productive Day Ahead',
    '👍 Good Reading · Let’s Roll',
    '🧘 Steady Pace · Leave On Time',
    '🍀 Ready for Today',
    '☕ Let’s Have a Good Workday',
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

const GUEST_STORAGE_ID = 'guest';
const memoryFortuneStore = new Map<string, string>();

function getFortuneStorage() {
  if (
    typeof window !== 'undefined' &&
    typeof window.localStorage !== 'undefined' &&
    typeof window.localStorage.getItem === 'function'
  ) {
    return window.localStorage;
  }
  return {
    getItem: (k: string) => memoryFortuneStore.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memoryFortuneStore.set(k, String(v));
    },
    removeItem: (k: string) => {
      memoryFortuneStore.delete(k);
    },
  };
}

export function readBirthDate(userId?: string | null): BirthDateProfile {
  const keyId = userId || GUEST_STORAGE_ID;
  const storage = getFortuneStorage();
  try {
    const raw = storage.getItem(`daylight_birth_date_${keyId}`);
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
  const legacyYear = readBirthYear(keyId);
  return {
    day: null,
    month: null,
    year: legacyYear,
  };
}

export function saveBirthDate(userId: string | null | undefined, data: BirthDateProfile): void {
  const keyId = userId || GUEST_STORAGE_ID;
  const dateKey = `daylight_birth_date_${keyId}`;
  const yearKey = `daylight_birth_year_${keyId}`;
  const storage = getFortuneStorage();
  try {
    const cleanDay = data.day && data.day >= 1 && data.day <= 31 ? Number(data.day) : null;
    const cleanMonth = data.month && data.month >= 1 && data.month <= 12 ? Number(data.month) : null;
    const cleanYear = data.year && data.year >= 1900 && data.year <= 2100 ? Number(data.year) : null;

    if (!cleanDay && !cleanMonth && !cleanYear) {
      storage.removeItem(dateKey);
      storage.removeItem(yearKey);
    } else {
      storage.setItem(
        dateKey,
        JSON.stringify({ day: cleanDay, month: cleanMonth, year: cleanYear })
      );
      if (cleanYear && birthProfile(cleanYear)) {
        storage.setItem(yearKey, String(cleanYear));
      } else {
        storage.removeItem(yearKey);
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

export function readBirthYear(userId?: string | null): number | null {
  const keysToTry = userId ? [userId, GUEST_STORAGE_ID] : [GUEST_STORAGE_ID];
  const storage = getFortuneStorage();
  for (const keyId of keysToTry) {
    try {
      const dateRaw = storage.getItem(`daylight_birth_date_${keyId}`);
      if (dateRaw) {
        const parsed = JSON.parse(dateRaw);
        const year = Number(parsed.year);
        if (birthProfile(year)) return year;
      }
      const raw = storage.getItem(`daylight_birth_year_${keyId}`);
      const year = Number(raw);
      if (birthProfile(year)) return year;
    } catch {
      // ignore
    }
  }
  return null;
}

export function saveBirthYear(userId: string | null | undefined, year: number | null): void {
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
        ? 'Tuổi hợp ngày, cuối tuần thong thả nghỉ ngơi lấy lại sức.'
        : 'Tuổi hợp ngày, tập trung dứt điểm việc chính sẽ rất trôi chảy.';
    }
    if (kind === 'day-feeds') {
      return weekend
        ? `Ngày tương sinh nâng đỡ tuổi bạn. Ra ngoài hướng ${direction} đổi gió rất hợp.`
        : 'Ngày tương sinh nâng đỡ, thuận lợi để chốt việc quan trọng hoặc trao đổi với đồng nghiệp.';
    }
    if (kind === 'you-feed') {
      return weekend
        ? 'Hôm nay dễ hao sức, cuối tuần nên nghỉ ngơi, bớt ôm việc vào người.'
        : 'Ngày dễ hao sức, cứ làm tròn việc chính rồi chiều nghỉ đúng giờ.';
    }
    if (kind === 'day-clash') {
      return `Ngày hơi lệch nhịp với tuổi. Cứ làm chậm mà chắc, kiểm tra kỹ chi tiết, dùng tông màu ${yourColor} sẽ hài hòa hơn.`;
    }
    return weekend
      ? 'Chủ động được nhịp ngày, nhưng giữ lời nói hòa nhã để cuối tuần vui vẻ.'
      : 'Bạn làm chủ tình thế hôm nay; cứ giải quyết việc gọn gàng và tránh tranh cãi vụn vặt.';
  }
  if (kind === 'same') {
    return weekend
      ? 'You match the day. Take the weekend to recharge peacefully.'
      : 'You match the day. Focus on your main priority and it will flow smoothly.';
  }
  if (kind === 'day-feeds') {
    return weekend
      ? `The day supports your energy. Heading ${direction} for a refreshing break suits you well.`
      : 'The day supports your energy—ideal for closing key tasks or aligning with teammates.';
  }
  if (kind === 'you-feed') {
    return weekend
      ? 'Energy drains easily today. Rest up and skip extra chores this weekend.'
      : 'Pace your energy today: finish your core work and log off on time.';
  }
  if (kind === 'day-clash') {
    return `The day pushes back slightly. Double-check details, move steadily, and favor ${yourColor} tones.`;
  }
  return weekend
    ? 'You have the upper hand today—keep conversations light and enjoy your weekend.'
    : 'You are in control of the pace today; handle tasks cleanly and skip unnecessary debates.';
}

/** The spoken line uses the lunar date. The stem-branch only chooses color, direction, and the day’s mood. */
export function dayFortune(input: {
  lang: Language;
  date: Date;
  displayName?: string;
  birthYear?: number | null;
  castOffset?: number;
}): DayFortune {
  const calendar = vietnamCalendarDate(input.date);
  const jd = julianDay(calendar.year, calendar.month, calendar.day);
  const pillar = dayPillar(calendar);
  const lunar = lunarDateLabel(input.date);
  const weekend = isWeekendRest(vietnamWeekday(input.date));
  const direction = DIRECTION[pillar.branch];
  const dayColor = COLOR[pillar.element];
  const profile = input.birthYear ? birthProfile(input.birthYear) : null;
  const title = input.lang === 'vi' ? 'Gieo quẻ hôm nay' : 'Today’s lot';

  const offset = Math.max(0, Math.floor(input.castOffset ?? 0));
  const lotIndex = Math.abs(jd + (profile ? (input.birthYear ?? 0) % 7 : 0) + offset) % PRACTICAL_LOTS.length;
  const lot = PRACTICAL_LOTS[lotIndex];

  const RELATION_LABELS: Record<Relation, { vi: string; en: string }> = {
    same: { vi: 'Tự Hòa · Thuận Nhịp', en: 'Harmony · In Sync' },
    'day-feeds': { vi: 'Tương Sinh · Thuận Lợi', en: 'Supportive · Smooth Flow' },
    'you-feed': { vi: 'Sinh Xuất · Giữ Sức', en: 'Draining · Pace Energy' },
    'day-clash': { vi: 'Tương Khắc · Cẩn Trọng', en: 'Friction · Check Details' },
    'you-clash': { vi: 'Khắc Xuất · Chủ Động', en: 'In Control · Stay Poised' },
  };

  const actionTips = {
    work: lot.doTip,
    mindset: lot.avoidTip,
    wellness: lot.wellnessTip,
  };

  if (!profile) {
    return {
      title,
      detail: input.lang === 'vi'
        ? `${lot.summary.vi} (Âm lịch: ${lunar.vi} · Màu hợp ngày: ${dayColor.vi}, hướng ${direction.vi}).`
        : `${lot.summary.en} (Lunar: ${lunar.en} · Day color: ${dayColor.en}, direction ${direction.en}).`,
      note: input.lang === 'vi'
        ? 'Nhập năm sinh bên dưới nếu muốn xem thêm độ hợp/khắc theo tuổi của bạn.'
        : 'Enter your birth year below to see how today aligns with your zodiac sign.',
      accent: dayColor.accent,
      lunarLabel: input.lang === 'vi' ? lunar.vi : lunar.en,
      dayElement: pillar.element,
      lotNumber: lot.number,
      lotRank: lot.rank,
      lotName: lot.name,
      focusWindow: lot.focusWindow,
      luckyColor: dayColor[input.lang === 'vi' ? 'vi' : 'en'],
      luckyColorHex: dayColor.accent,
      auspiciousDirection: input.lang === 'vi' ? direction.vi : direction.en,
      actionTips,
      masterQuotes: MASTER_QUOTES[input.lang === 'vi' ? 'vi' : 'en'],
    };
  }

  const kind = relation(pillar.element, profile.element);
  const line = verdict(
    input.lang,
    kind,
    weekend,
    input.lang === 'vi' ? direction.vi : direction.en,
    input.lang === 'vi' ? COLOR[profile.element].vi : COLOR[profile.element].en,
  );

  return {
    title,
    detail: input.lang === 'vi'
      ? `${lot.summary.vi} Với tuổi ${profile.animal} ${profile.emoji} (${lunar.vi}): ${line}`
      : `${lot.summary.en} For ${profile.animalEn} ${profile.emoji} (${lunar.en}): ${line}`,
    note: '',
    accent: dayColor.accent,
    lunarLabel: input.lang === 'vi' ? lunar.vi : lunar.en,
    dayElement: pillar.element,
    lotNumber: lot.number,
    lotRank: lot.rank,
    lotName: lot.name,
    focusWindow: lot.focusWindow,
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
    actionTips,
    masterQuotes: MASTER_QUOTES[input.lang === 'vi' ? 'vi' : 'en'],
  };
}
