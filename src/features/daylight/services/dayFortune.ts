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
    name: { vi: 'Thuận Đà Chốt Việc · Bug Tự Tan', en: 'Clear Momentum · Smooth Flow' },
    summary: {
      vi: 'Hôm nay tổ nghề gánh còng lưng, đầu óc sáng láng lạ thường. Việc khó hoặc quyết định quan trọng nên đè ra xử lý ngay buổi sáng kẻo chiều lại lười.',
      en: 'Sharp focus and strong momentum today. Knock out your hardest deliverable before lunch.',
    },
    focusWindow: { vi: '09:00 – 11:00', en: '09:00 – 11:00' },
    doTip: {
      vi: 'Chốt dứt điểm 1–2 đầu việc khoai nhất trước giờ nghỉ trưa; gửi kết quả sớm để ghi điểm xử lý thần tốc.',
      en: 'Close out your 1–2 highest-priority deliverables before lunch and share updates early.',
    },
    avoidTip: {
      vi: 'Né mở 20 tab đọc báo dạo hay lướt group hóng drama; đứt mạch tập trung là chiều cày cuốc trong nước mắt.',
      en: 'Avoid context-switching across minor tasks while your focus is peaking.',
    },
    wellnessTip: {
      vi: 'Uống ngay cốc nước ấm, duỗi thẳng sống lưng; đừng để cột sống cong hơn cả biểu đồ doanh thu.',
      en: 'Start with a glass of water and stretch your back for 3 minutes after finishing your main task.',
    },
  },
  {
    number: 5,
    rank: { vi: 'Trung Cát', en: 'Good Fortune', tone: 'good' },
    name: { vi: 'Gỡ Rối Tơ Vò · Đả Thông Kinh Mạch', en: 'Untangling Knots · Bug Hunting' },
    summary: {
      vi: 'Vận số rất hợp để dọn dẹp task tồn đọng, diệt bug lâu năm hoặc làm sáng tỏ những chỗ "nói mãi mà hai bên vẫn hiểu lệch nhau".',
      en: 'A practical day to clear backlog items, fix lingering issues, or align on unclear requirements.',
    },
    focusWindow: { vi: '09:30 – 11:30', en: '09:30 – 11:30' },
    doTip: {
      vi: 'Chỗ nào mập mờ thì gọi hỏi thẳng 2 phút; chia việc lớn thành từng bước nhỏ rồi chém từng khúc một.',
      en: 'Break complex work into small steps; if stuck for over 30 minutes, ask directly.',
    },
    avoidTip: {
      vi: 'Né ngồi đoán mò yêu cầu rồi tự biên tự diễn; đoán sai 2 phút là tối ngồi sửa lại mất 2 tiếng.',
      en: 'Do not guess vague requirements—spend 2 minutes clarifying to save 2 hours of rework.',
    },
    wellnessTip: {
      vi: 'Nghỉ trưa nhớ rời màn hình, nhai cơm đàng hoàng chứ đừng vừa gõ phím vừa húp mì.',
      en: 'Rest your eyes for 10 minutes at lunch instead of scrolling through your phone while eating.',
    },
  },
  {
    number: 8,
    rank: { vi: 'Đại Cát', en: 'Great Fortune', tone: 'great' },
    name: { vi: 'Hợp Tác Vui Vẻ · Cả Làng Cùng Win', en: 'Smooth Teamwork · Golden Vibe' },
    summary: {
      vi: 'Giao tiếp mượt mà như bôi mỡ, nói gì người ta cũng dễ gật đầu. Rất hợp để trao đổi phương án, xin sếp duyệt đề xuất hoặc nhờ vả đồng nghiệp.',
      en: 'Communication flows naturally today. Great for design reviews, team alignment, or approvals.',
    },
    focusWindow: { vi: '10:00 – 11:30', en: '10:00 – 11:30' },
    doTip: {
      vi: 'Chuẩn bị sẵn 3 gạch đầu dòng ngắn gọn trước khi trình bày; nói trúng tim đen là việc thông suốt ngay.',
      en: 'Prepare 3 concise bullet points before meetings or when asking colleagues for help.',
    },
    avoidTip: {
      vi: 'Né sa đà vào các cuộc họp lan man không hồi kết; thống nhất xong là nhắn tóm tắt lại vào nhóm ngay.',
      en: 'Keep meetings on track and write down agreed action items right after.',
    },
    wellnessTip: {
      vi: 'Rủ đồng nghiệp làm ly trà ít đường, vừa gắn kết tình anh em vừa giúp đầu óc tỉnh táo.',
      en: 'Take a short walk after lunch or switch to low-sugar tea for steady afternoon energy.',
    },
  },
  {
    number: 12,
    rank: { vi: 'Bình Hòa', en: 'Steady Balance', tone: 'steady' },
    name: { vi: 'Chậm Mà Chắc · Né Mọi Cú Lừa', en: 'Steady Steps · Dodge the Traps' },
    summary: {
      vi: 'Nhịp ngày cần sự cẩn trọng, dục tốc là bốc dục. Cứ bình tĩnh kiểm tra kỹ từng chi tiết thì chiều về nhà rung đùi thanh thản.',
      en: 'Accuracy matters more than speed today. Work methodically and double-check details.',
    },
    focusWindow: { vi: '14:00 – 16:00', en: '14:00 – 16:00' },
    doTip: {
      vi: 'Soi kỹ số liệu, đường dẫn, quyền truy cập và test lại cẩn thận trước khi ấn nút gửi bàn giao.',
      en: 'Double-check numbers, links, attachments, or test cases before handing off your work.',
    },
    avoidTip: {
      vi: 'Tuyệt đối né bấm Deploy hoặc gửi file quan trọng lúc 17h30 sát giờ về kẻo ăn trọn combo OT.',
      en: 'Avoid rushing deployments or sending important files right before logging off.',
    },
    wellnessTip: {
      vi: 'Hạ vai xuống, bớt cau mày; sau 15h đừng nạp thêm cà phê kẻo tối đếm cừu tới sáng.',
      en: 'Check your posture, relax your shoulders, and skip late-afternoon caffeine for better sleep.',
    },
  },
  {
    number: 16,
    rank: { vi: 'Thượng Cát', en: 'High Fortune', tone: 'great' },
    name: { vi: 'Đóng Cửa Luyện Công · Một Phát Ăn Ngay', en: 'Deep Focus · Single-Point Win' },
    summary: {
      vi: 'Năng lượng tập trung cực đại. Bật chế độ Do Not Disturb, 90 phút sáng nay có thể giải quyết lượng việc của cả 2 ngày.',
      en: 'Deep-work energy is strong. Mute distractions and you can finish a full day’s core work in one block.',
    },
    focusWindow: { vi: '08:45 – 11:15', en: '08:45 – 11:15' },
    doTip: {
      vi: 'Khóa chat, tắt thông báo, dồn 100% công lực nuốt trọn cục việc khó nhai nhất trong ca sáng.',
      en: 'Block 90 uninterrupted minutes early on to complete your most demanding task.',
    },
    avoidTip: {
      vi: 'Né tiện tay nhận thêm mấy việc "nhờ tí xíu" của người khác khi đang trong dòng tập trung cao độ.',
      en: 'Do not let non-urgent requests interrupt your deep-work block; batch them for later.',
    },
    wellnessTip: {
      vi: 'Làm xong chặng căng nhớ đứng dậy vươn vai nhìn xa 20 giây; máy móc còn nóng máy huống chi con người.',
      en: 'Look away from the screen for 20 seconds after intense sprints and stay hydrated.',
    },
  },
  {
    number: 19,
    rank: { vi: 'Trung Cát', en: 'Good Fortune', tone: 'good' },
    name: { vi: 'Lắng Nghe Quan Sát · Tránh Xa Thị Phi', en: 'Calm Observer · Zero Drama' },
    summary: {
      vi: 'Hôm nay im lặng là vàng, nghe kỹ trước khi gõ phím. Giữ đầu lạnh sẽ giúp bạn né trọn vẹn mấy drama công sở vô thưởng vô phạt.',
      en: 'Listening first and replying second saves time and reveals the simplest solution today.',
    },
    focusWindow: { vi: '13:30 – 15:30', en: '13:30 – 15:30' },
    doTip: {
      vi: 'Đọc kỹ toàn bộ ngữ cảnh tin nhắn/tài liệu trước khi phản hồi; ưu tiên giải pháp đơn giản, dễ làm nhất.',
      en: 'Read the full context before replying, and favor simple, practical solutions.',
    },
    avoidTip: {
      vi: 'Né cãi nhau tay đôi trên nhóm chat chung; gõ qua lại 3 tin nhắn chưa hiểu nhau thì gọi trao đổi nhanh 1 phút.',
      en: 'Skip long chat debates—if 3 messages do not resolve it, hop on a quick call.',
    },
    wellnessTip: {
      vi: 'Hít sâu 3 nhịp khi gặp việc phát sinh; công việc là của công ty còn huyết áp là của chính bạn.',
      en: 'Take 3 slow breaths when surprises pop up, and wrap up on time this evening.',
    },
  },
  {
    number: 24,
    rank: { vi: 'Trung Cát', en: 'Good Fortune', tone: 'good' },
    name: { vi: 'Gọn Gàng Ngăn Nắp · Nhẹ Cả Cõi Lòng', en: 'Order & Clarity · Declutter' },
    summary: {
      vi: 'Trật tự được thiết lập lại. Rất thích hợp để dọn sạch desktop, đóng bớt ticket thừa và lên danh sách việc rõ ràng như ban ngày.',
      en: 'A great day for structure: organize priorities, clean up pending items, and set a clear pace.',
    },
    focusWindow: { vi: '09:00 – 10:30', en: '09:00 – 10:30' },
    doTip: {
      vi: 'Viết ra đúng 3 việc then chốt cần làm hôm nay; việc nào không gấp thì dũng cảm dời sang hôm sau.',
      en: 'Write down exactly 3 must-do items for today and defer what does not need immediate action.',
    },
    avoidTip: {
      vi: 'Né ôm đồm cùng lúc 5 việc để rồi cuối ngày việc nào cũng "đang làm dở dang 50%".',
      en: 'Avoid starting five things at once and ending the day with five half-done tasks.',
    },
    wellnessTip: {
      vi: 'Dọn sạch góc bàn làm việc, bỏ bớt mấy cốc nước cũ; không gian thoáng thì đầu mới thông.',
      en: 'Have a proper lunch away from your keyboard instead of rushing through a snack.',
    },
  },
  {
    number: 27,
    rank: { vi: 'Bình Hòa', en: 'Steady Balance', tone: 'steady' },
    name: { vi: 'Thong Thả Giữ Sức · Hết Giờ Là Phắn', en: 'Pace Yourself · Leave On Time' },
    summary: {
      vi: 'Vận khí bình ổn, làm việc theo nhịp vừa phải. Làm tròn bổn phận, bảo toàn năng lượng và về đúng giờ là chiến thắng vẻ vang.',
      en: 'Energy is steady rather than explosive. Complete your core duties without overextending yourself.',
    },
    focusWindow: { vi: '10:00 – 11:30', en: '10:00 – 11:30' },
    doTip: {
      vi: 'Tập trung hoàn thành việc bắt buộc trong ca; các ý tưởng cải tiến phụ cứ thong thả lên lịch cho ngày mai.',
      en: 'Finish mandatory tasks first and schedule nice-to-have improvements for another day.',
    },
    avoidTip: {
      vi: 'Né nhận "việc gấp bất đắc dĩ" lúc cuối buổi chiều hoặc thức thâu đêm vì mấy cái việc không ai nhớ tới.',
      en: 'Avoid taking on last-minute late-afternoon fire drills or burning midnight oil.',
    },
    wellnessTip: {
      vi: 'Đến giờ tan làm là dứt khoát đóng máy; nghỉ ngơi ngủ đủ giấc mới có sức gánh team lâu dài.',
      en: 'Roll your neck and shoulders mid-afternoon, and head home on time for a full night’s rest.',
    },
  },
];

export const MASTER_QUOTES = {
  vi: [
    'Việc khó đè ra xử trước 11h trưa, cả buổi chiều ngồi rung đùi uống trà.',
    'Họp 5 phút giải quyết dứt điểm còn hơn nhắn 50 tin chat rồi giận hờn vu vơ.',
    'Yêu cầu mập mờ mà không hỏi lại thì sửa bug là cái kết không thể tránh khỏi.',
    'Bận mấy cũng nhớ uống nước, đừng để quả thận làm việc cật lực hơn cả lúc bạn cày deadline.',
    'Hiệu quả là làm dứt điểm 2 việc cốt lõi, không phải mở 30 tab rồi ngồi ngắm màn hình.',
    'Kiểm tra kỹ 1 phút trước khi gửi file, cứu vãn cả buổi tối không phải ăn cơm chan nước mắt.',
    'Ai nhờ việc gấp lúc đang dở tay, cứ bảo: "Xong task này mình xem" — tự khắc việc hết gấp.',
    'Rời màn hình 15 phút lúc ăn trưa, buổi chiều não mới hồi sinh để gánh team.',
    'Deploy vào chiều thứ Sáu là cách nhanh nhất để có một cuối tuần bận rộn trong cay đắng.',
    'Một cái gật đầu dễ dãi lúc 17h30 có thể đổi lấy 3 tiếng OT không người công nhận.',
    'Cột sống là vô giá, deadline có thể dời, nhưng lưng còng thì không thể duỗi thẳng.',
    'Làm hết sức, hết giờ là phắn — giữ sức bền mới là người chiến thắng cuối cùng.',
  ],
  en: [
    'Crush the hardest task before 11 AM, then enjoy a peaceful afternoon.',
    'A 5-minute call saves 50 passive-aggressive Slack messages.',
    'Vague requirements you don’t question will haunt you in production.',
    'Drink water—your kidneys shouldn’t work harder than your CPU.',
    'Productivity is shipping 2 real things, not staring at 30 open browser tabs.',
    'One minute of sanity-checking prevents an entire evening of emergency fixes.',
    'When asked for "a quick favor" mid-flow, say: "Right after this task"—it weeds out fake urgency.',
    'Step away from your screen at lunch so your brain actually reboots.',
    'Never deploy on Friday afternoon unless you love crying on weekends.',
    'Nodding politely at 17:30 is a direct ticket to 3 hours of unpaid overtime.',
    'Your spine is priceless; deadlines can slide, but bad posture is forever.',
    'Work with purpose, log off on time—pacing wins the marathon.',
  ],
};

export const LOT_ACCEPT_LABELS = {
  vi: [
    '🎋 Đã Nhận Quẻ · Vào Việc Thôi!',
    '🚀 Chốt Kèo · Hôm Nay Mượt Mà!',
    '☕ Bỏ Bụng Lời Dặn · Hết Giờ Là Về',
    '🔥 Triển Khai Luôn · Sếp Khen Tới Tấp',
    '🧘 Quẻ Chuẩn Đét · Giữ Vững Cột Sống',
    '🍵 Nhận Lộc Đầu Ngày · Tươi Không Cần Tưới',
    '👍 Quẻ Này Hợp Gu · Chinh Phục Deadline',
    '✨ Khắc Cốt Ghi Tâm · Chiến Thôi!',
  ],
  en: [
    '🎋 Got the Lot · Let’s Roll!',
    '🚀 Locked In · Smooth Sailing!',
    '☕ Advice Taken · Home On Time',
    '🔥 Let’s Ship · High Velocity',
    '🧘 Spot On · Protect the Spine',
    '🍵 Good Omens · Fresh Energy',
    '👍 Matches My Vibe · Beat Deadlines',
    '✨ Noted & Ready · Let’s Do This!',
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
        ? 'Tuổi hợp ngày như cá gặp nước, cuối tuần cứ thong thả sạc pin, việc đời để thứ Hai tính.'
        : 'Tuổi hợp ngày, tổ nghề độ mượt mà; tập trung dứt điểm việc chính là chiều thảnh thơi rung đùi.';
    }
    if (kind === 'day-feeds') {
      return weekend
        ? `Ngày tương sinh nâng đỡ tuổi bạn. Lượn sang hướng ${direction} đổi gió là vận đỏ như son.`
        : 'Ngày tương sinh nâng đỡ, quý nhân trợ lực; chốt việc hay đi deal lương/deal task đều cực kỳ sáng cửa.';
    }
    if (kind === 'you-feed') {
      return weekend
        ? 'Hôm nay dễ hao sức, cuối tuần bớt ôm việc bao đồng để bảo toàn năng lượng.'
        : 'Ngày dễ hao sức tụt pin; cứ làm tròn việc chính rồi chiều rút lui đúng giờ, đừng nhận thêm task lạ.';
    }
    if (kind === 'day-clash') {
      return `Ngày hơi lệch nhịp với tuổi một tẹo. Cứ làm chậm mà chắc, soi kỹ chi tiết kẻo dính bẫy, diện tông màu ${yourColor} để hóa giải nhé.`;
    }
    return weekend
      ? 'Chủ động làm chủ ngày nghỉ; bớt bàn chuyện công việc, giữ nụ cười trên môi là an lành.'
      : 'Bạn làm chủ tình thế hôm nay; cứ tự tin chốt việc gọn gàng và né mấy cuộc tranh luận drama vô bổ.';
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
    same: { vi: 'Tự Hòa · Hợp Rơ', en: 'Harmony · In Sync' },
    'day-feeds': { vi: 'Tương Sinh · Trời Độ', en: 'Supportive · Smooth Flow' },
    'you-feed': { vi: 'Sinh Xuất · Dưỡng Sức', en: 'Draining · Pace Energy' },
    'day-clash': { vi: 'Tương Khắc · Né Bẫy', en: 'Friction · Check Details' },
    'you-clash': { vi: 'Khắc Xuất · Làm Chủ', en: 'In Control · Stay Poised' },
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
