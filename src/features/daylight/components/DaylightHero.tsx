import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Box,
  Typography,
  Chip,
  useTheme,
  Tooltip,
  LinearProgress,
  IconButton,
  Button,
  Grid,
  Popover,
  Tabs,
  Tab,
} from '@mui/material';
import {
  CalendarToday as CalendarIcon,
  Pets as MascotIcon,
  Check as CheckIcon,
  CheckCircle as CheckCircleIcon,
  Umbrella as RainIcon,
  DirectionsBike as CommuteIcon,
  Casino as ShuffleIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { CurrentWeather, Language } from '../types/daylight.types';
import {
  MASCOT_THEMES,
  MascotTheme,
  WorkStage,
  StageMascot,
  MascotCategory,
} from '../services/mascotData';
import { ArticulatedRunner } from './ArticulatedRunner';

export {
  MASCOT_THEMES,
  type MascotTheme,
  type WorkStage,
  type StageMascot,
  type MascotCategory,
};

interface DaylightHeroProps {
  lang: Language;
  isDay?: boolean;
  isSkyDark?: boolean;
  weather?: CurrentWeather;
}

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

export const DaylightHero: React.FC<DaylightHeroProps> = ({
  lang,
  isDay,
  isSkyDark,
  weather,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [currentTime, setCurrentTime] = useState(new Date());

  // Daily Report Reminder (17:30 to 18:00 or after 17:30 if not done yet today)
  const todayReportKey = `daylight_daily_report_${currentTime.toISOString().slice(0, 10)}`;
  const [isReportDone, setIsReportDone] = useState<boolean>(() => {
    try {
      const status = localStorage.getItem(todayReportKey);
      return status === 'done' || status === 'dismissed';
    } catch {
      return false;
    }
  });

  // Mascot Theme (Persisted in localStorage or daily deterministic)
  const [themeIndex, setThemeIndex] = useState(() => {
    try {
      const saved = localStorage.getItem('daylight-mascot-theme');
      if (saved) {
        const found = MASCOT_THEMES.findIndex((t) => t.id === saved);
        if (found >= 0) return found;
      }
    } catch {
      // ignore
    }
    const dayOfYear = Math.floor((new Date().getTime() - new Date(new Date().getFullYear(), 0, 1).getTime()) / 86400000);
    return dayOfYear % MASCOT_THEMES.length;
  });

  const handleCycleTheme = useCallback(() => {
    setThemeIndex((prev) => {
      const next = (prev + 1) % MASCOT_THEMES.length;
      try {
        localStorage.setItem('daylight-mascot-theme', MASCOT_THEMES[next].id);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // Mascot Selector Popover state
  const [mascotAnchorEl, setMascotAnchorEl] = useState<HTMLElement | null>(null);
  const [mascotTab, setMascotTab] = useState<MascotCategory>('zodiac');

  const handleOpenMascotMenu = useCallback((event: React.MouseEvent<HTMLElement>) => {
    event.stopPropagation();
    setMascotAnchorEl(event.currentTarget);
  }, []);

  const handleCloseMascotMenu = useCallback(() => {
    setMascotAnchorEl(null);
  }, []);

  const handleSelectTheme = useCallback((themeId: string) => {
    const idx = MASCOT_THEMES.findIndex((t) => t.id === themeId);
    if (idx >= 0) {
      setThemeIndex(idx);
      try {
        localStorage.setItem('daylight-mascot-theme', themeId);
      } catch {
        // ignore
      }
    }
    setMascotAnchorEl(null);
  }, []);

  const handleRandomTheme = useCallback(() => {
    const randomIdx = Math.floor(Math.random() * MASCOT_THEMES.length);
    setThemeIndex(randomIdx);
    try {
      localStorage.setItem('daylight-mascot-theme', MASCOT_THEMES[randomIdx].id);
    } catch {
      // ignore
    }
  }, []);

  // Witty capitalism & workday mood phrase index (click-to-shuffle)
  const [wittyIndex, setWittyIndex] = useState(0);
  const cycleWittyMood = useCallback(() => {
    setWittyIndex((prev) => prev + 1);
  }, []);

  // Click-to-shuffle viral status badge
  const [badgeIndex, setBadgeIndex] = useState(() => {
    const dayOfYear = Math.floor(
      (new Date().getTime() - new Date(new Date().getFullYear(), 0, 1).getTime()) / 86400000
    );
    return dayOfYear;
  });
  const cycleBadgePhrase = useCallback(() => {
    setBadgeIndex((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hours = currentTime.getHours();
  const minutes = currentTime.getMinutes();
  const seconds = currentTime.getSeconds();
  const minutesPastMidnight = hours * 60 + minutes;

  // Atmosphere dark check
  const isNightByHour = hours < 6 || hours >= 18;
  const isAtmosphereDark = Boolean(isSkyDark || isDark || isNightByHour || isDay === false);

  // Workday: 09:00 (540m) to 18:00 (1080m)
  const workStartMinutes = 9 * 60; // 540
  const workEndMinutes = 18 * 60; // 1080
  const totalWorkSeconds = (workEndMinutes - workStartMinutes) * 60; // 32,400s

  let workStatus: 'before' | 'working' | 'after';
  let workProgressPercent = 0;
  let countdownSeconds = 0;

  if (minutesPastMidnight < workStartMinutes) {
    workStatus = 'before';
    workProgressPercent = 0;
    const startSec = workStartMinutes * 60;
    const currentSec = minutesPastMidnight * 60 + seconds;
    countdownSeconds = Math.max(0, startSec - currentSec);
  } else if (minutesPastMidnight >= workEndMinutes) {
    workStatus = 'after';
    workProgressPercent = 100;
    countdownSeconds = 0;
  } else {
    workStatus = 'working';
    const elapsedSec = (minutesPastMidnight - workStartMinutes) * 60 + seconds;
    workProgressPercent = Math.min(100, Math.max(0, Math.round((elapsedSec / totalWorkSeconds) * 100)));
    const endSec = workEndMinutes * 60;
    const currentSec = minutesPastMidnight * 60 + seconds;
    countdownSeconds = Math.max(0, endSec - currentSec);
  }

  const remHours = Math.floor(countdownSeconds / 3600);
  const remMinutes = Math.floor((countdownSeconds % 3600) / 60);
  const remSeconds = countdownSeconds % 60;

  // Work Stage Detection (6 biological work intervals)
  const currentStage: WorkStage = useMemo(() => {
    if (minutesPastMidnight < workStartMinutes) return 'before';
    if (minutesPastMidnight >= workEndMinutes) return 'after';
    if (hours < 11 || (hours === 11 && minutes < 45)) return 'morning';
    if (hours < 13) return 'lunch';
    if (hours < 17 || (hours === 17 && minutes < 0)) return 'afternoon';
    return 'pre_finish';
  }, [minutesPastMidnight, workStartMinutes, workEndMinutes, hours, minutes]);

  const activeTheme = MASCOT_THEMES[themeIndex % MASCOT_THEMES.length] || MASCOT_THEMES[0];
  const activeMascot = activeTheme.stages[currentStage] || activeTheme.stages.morning;

  // Running animation frame alternation
  const [frameIndex, setFrameIndex] = useState(0);

  const activeRunFrames = useMemo(() => {
    return activeMascot.runFrames || activeTheme.runFrames || [activeMascot.emoji];
  }, [activeMascot, activeTheme]);

  useEffect(() => {
    if (activeRunFrames.length <= 1) return;
    const interval = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % activeRunFrames.length);
    }, 360);
    return () => clearInterval(interval);
  }, [activeRunFrames]);

  const currentMascotEmoji = activeRunFrames[frameIndex % activeRunFrames.length] || activeMascot.emoji;
  const isMascotRunning = workStatus === 'working';

  // 17:30 to 18:30 daily report reminder
  const isReportWindow = (hours === 17 && minutes >= 30) || hours === 18;
  const showReportReminder = isReportWindow && !isReportDone;

  const handleReportAction = (action: 'done' | 'dismissed') => {
    setIsReportDone(true);
    try {
      localStorage.setItem(todayReportKey, action);
    } catch {
      // ignore
    }
  };

  const forecast = weather?.forecast;
  const commute = forecast?.commuteForecast;

  // Dynamic greeting based on time of day
  const getGreeting = () => {
    if (hours >= 5 && hours < 11) return lang === 'vi' ? 'Chào buổi sáng' : 'Good Morning';
    if (hours >= 11 && hours < 13) return lang === 'vi' ? 'Chào buổi trưa' : 'Good Midday';
    if (hours >= 13 && hours < 18) return lang === 'vi' ? 'Chào buổi chiều' : 'Good Afternoon';
    if (hours >= 18 && hours < 22) return lang === 'vi' ? 'Chào buổi tối' : 'Good Evening';
    return lang === 'vi' ? 'Chúc bạn đêm an lành' : 'Good Night';
  };

  // Time-of-day dynamic atmospheric icon/emoji
  const getGreetingIcon = () => {
    if (hours >= 5 && hours < 11) return '🌅'; // Bình minh tươi sáng
    if (hours >= 11 && hours < 13) {
      return (hours === 11 || (hours === 12 && minutes < 30)) ? '🍱' : '😴';
    }
    if (hours >= 13 && hours < 18) return '🌤️'; // Nắng chiều êm dịu
    if (hours >= 18 && hours < 22) return '🌆'; // Phố xá hoàng hôn / lên đèn
    return '🌙'; // Đêm tĩnh lặng
  };

  const getSubGreeting = () => {
    if (hours >= 5 && hours < 9) {
      return lang === 'vi'
        ? 'Một tách cà phê nồng nàn, tinh thần sảng khoái sẵn sàng đè bẹp mọi deadline.'
        : 'A warm brew, high spirits, ready to crush every deadline today.';
    } else if (hours >= 9 && (hours < 11 || (hours === 11 && minutes < 45))) {
      return lang === 'vi'
        ? 'Đang trong khung giờ vàng của sự tập trung, code mượt mà không một vết gợn.'
        : 'Prime focus hours: clean code, smooth commits, zero interruptions.';
    } else if (hours >= 11 && hours < 13) {
      if (hours === 11 || (hours === 12 && minutes < 30)) {
        return lang === 'vi'
          ? 'Ăn thật no, nạp thật đẫy mana - trời đánh còn tránh bữa cơm trưa cơ mà!'
          : 'Eat well and recharge your mana - food comes first above all bugs!';
      } else {
        return lang === 'vi'
          ? 'Chợp mắt tí xíu cho não bộ hồi sinh, chiều tỉnh táo combat tiếp.'
          : 'A quick restful nap to reboot the brain for the afternoon battle.';
      }
    } else if (hours >= 13 && hours < 17) {
      return lang === 'vi'
        ? 'Một ly trà sữa sương sương, xốc lại tinh thần vượt qua cơn buồn ngủ buổi chiều.'
        : 'A splash of iced tea to revive the soul and power past the afternoon slump.';
    } else if (hours >= 17 && hours < 18) {
      return lang === 'vi'
        ? 'Gói ghém công việc gọn gàng, chuẩn bị rút lui trong trật tự và danh dự.'
        : 'Wrapping up tasks, preparing an honorable and graceful departure.';
    } else if (hours >= 18 && hours < 22) {
      return lang === 'vi'
        ? 'Đóng laptop, tắt thông báo, bật chế độ tận hưởng cuộc sống riêng thôi nào!'
        : 'Close laptops, mute notifications, and enjoy your well-earned freedom!';
    } else {
      return lang === 'vi'
        ? 'Ngủ sớm để bảo tồn nhan sắc và nơ-ron thần kinh, mai còn sức kiếm tiền tiếp.'
        : 'Sleep early to preserve your sanity and neurons for tomorrow’s adventures.';
    }
  };

  const formattedTime = currentTime.toLocaleTimeString(lang === 'vi' ? 'vi-VN' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const formattedDate = currentTime.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Stage details for the Unified Workday Hub
  const stageInfo = useMemo(() => {
    const timeFormatted = `${remHours > 0 ? `${remHours}h ` : ''}${remMinutes}p ${remSeconds}s`;
    const timeFormattedEn = `${remHours > 0 ? `${remHours}h ` : ''}${remMinutes}m ${remSeconds}s`;

    if (workStatus === 'before') {
      const viPhrases = [
        `⏳ Còn ${timeFormatted} nữa làm nô lệ tư bản`,
        `⏳ Còn ${timeFormatted} nữa cống hiến cho tư bản`,
        `⏳ Còn ${timeFormatted} nữa bán mình cho tư bản`,
        `⏳ Còn ${timeFormatted} tận hưởng tự do trước giờ G`,
        `⏳ Còn ${timeFormatted} nữa điểm danh chấm công`,
      ];
      const enPhrases = [
        `⏳ ${timeFormattedEn} until corporate servitude`,
        `⏳ ${timeFormattedEn} to serve capitalism`,
        `⏳ ${timeFormattedEn} of sweet freedom left`,
        `⏳ ${timeFormattedEn} until clock-in grind`,
      ];

      const beforeList = lang === 'vi' ? VIRAL_STATUS_PHRASES.before.vi : VIRAL_STATUS_PHRASES.before.en;
      return {
        badge: beforeList[badgeIndex % beforeList.length],
        progressText: '0%',
        color: '#d97706',
        bg: isAtmosphereDark ? 'rgba(245, 158, 11, 0.2)' : '#fef3c7',
        border: 'rgba(245, 158, 11, 0.35)',
        countdownText: lang === 'vi'
          ? viPhrases[wittyIndex % viPhrases.length]
          : enPhrases[wittyIndex % enPhrases.length],
      };
    }
    if (workStatus === 'after') {
      const viAfter = [
        '🎉 Đã thoát ly tư bản thành công!',
        '✨ Đã giải cứu bản thân, về nhà thôi!',
        '🍻 Hết giờ làm, xõa thôi anh em!',
        '🛵 Phóng nhanh kẻo kẹt xe anh em ơi!',
      ];
      const enAfter = [
        '🎉 Escaped corporate servitude!',
        '✨ Workday done, sweet freedom unlocked!',
      ];
      const afterList = lang === 'vi' ? VIRAL_STATUS_PHRASES.after.vi : VIRAL_STATUS_PHRASES.after.en;
      return {
        badge: afterList[badgeIndex % afterList.length],
        progressText: '100%',
        color: '#9333ea',
        bg: isAtmosphereDark ? 'rgba(168, 85, 247, 0.25)' : '#f3e8ff',
        border: 'rgba(168, 85, 247, 0.4)',
        countdownText: lang === 'vi'
          ? viAfter[wittyIndex % viAfter.length]
          : enAfter[wittyIndex % enAfter.length],
      };
    }
    // In work hours: pick appropriate viral phrase pool based on specific sub-stage
    let badgeList = VIRAL_STATUS_PHRASES.morning[lang === 'vi' ? 'vi' : 'en'];
    let badgeColor = '#0284c7';
    let badgeBg = isAtmosphereDark ? 'rgba(56, 189, 248, 0.2)' : '#e0f2fe';
    let badgeBorder = 'rgba(56, 189, 248, 0.35)';

    if (hours < 11 || (hours === 11 && minutes < 45)) {
      badgeList = VIRAL_STATUS_PHRASES.morning[lang === 'vi' ? 'vi' : 'en'];
      badgeColor = '#0284c7';
      badgeBg = isAtmosphereDark ? 'rgba(56, 189, 248, 0.2)' : '#e0f2fe';
      badgeBorder = 'rgba(56, 189, 248, 0.35)';
    } else if (hours < 13) {
      if (hours === 11 || (hours === 12 && minutes < 30)) {
        badgeList = VIRAL_STATUS_PHRASES.lunch_eat[lang === 'vi' ? 'vi' : 'en'];
        badgeColor = '#ea580c';
        badgeBg = isAtmosphereDark ? 'rgba(249, 115, 22, 0.2)' : '#ffedd5';
        badgeBorder = 'rgba(249, 115, 22, 0.35)';
      } else {
        badgeList = VIRAL_STATUS_PHRASES.lunch_rest[lang === 'vi' ? 'vi' : 'en'];
        badgeColor = '#7c3aed';
        badgeBg = isAtmosphereDark ? 'rgba(139, 92, 246, 0.2)' : '#f3e8ff';
        badgeBorder = 'rgba(139, 92, 246, 0.35)';
      }
    } else if (hours < 17) {
      badgeList = VIRAL_STATUS_PHRASES.afternoon[lang === 'vi' ? 'vi' : 'en'];
      badgeColor = '#db2777';
      badgeBg = isAtmosphereDark ? 'rgba(236, 72, 153, 0.2)' : '#fce7f3';
      badgeBorder = 'rgba(236, 72, 153, 0.35)';
    } else {
      badgeList = VIRAL_STATUS_PHRASES.pre_finish[lang === 'vi' ? 'vi' : 'en'];
      badgeColor = '#059669';
      badgeBg = isAtmosphereDark ? 'rgba(16, 185, 129, 0.22)' : '#dcfce7';
      badgeBorder = 'rgba(16, 185, 129, 0.35)';
    }

    const viWork = [
      `⏳ Còn ${timeFormatted} nữa thoát ly tư bản`,
      `⏳ Còn ${timeFormatted} nữa được tự do`,
      `⏳ Còn ${timeFormatted} nữa hoàn lương về nhà`,
      `⏳ Còn ${timeFormatted} nữa tắt máy sập nguồn`,
      `⏳ Còn ${timeFormatted} nữa trốn sếp về sớm`,
    ];
    const enWork = [
      `⏳ ${timeFormattedEn} until corporate escape`,
      `⏳ ${timeFormattedEn} until sweet freedom`,
      `⏳ ${timeFormattedEn} until clock-out`,
    ];

    return {
      badge: badgeList[badgeIndex % badgeList.length],
      progressText: `${workProgressPercent}%`,
      color: badgeColor,
      bg: badgeBg,
      border: badgeBorder,
      countdownText: lang === 'vi'
        ? viWork[wittyIndex % viWork.length]
        : enWork[wittyIndex % enWork.length],
    };
  }, [workStatus, workProgressPercent, remHours, remMinutes, remSeconds, hours, minutes, lang, isAtmosphereDark, wittyIndex, badgeIndex]);

  // Clamped percent for mascot positioning (0 to 100%)
  const mascotPositionPercent = Math.max(0, Math.min(100, workProgressPercent));

  return (
    <Box
      sx={{
        mb: 3,
        p: { xs: 2.2, sm: 3 },
        borderRadius: '24px',
        backgroundColor: isAtmosphereDark
          ? 'rgba(15, 23, 42, 0.65)'
          : 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: `1px solid ${
          isAtmosphereDark
            ? 'rgba(255, 255, 255, 0.18)'
            : 'rgba(255, 255, 255, 0.95)'
        }`,
        boxShadow: isAtmosphereDark
          ? '0 12px 36px -4px rgba(0, 0, 0, 0.65)'
          : '0 10px 30px -5px rgba(148, 163, 184, 0.25)',
        transition: 'all 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {/* Unified Header Row: Left (Greeting + Subtitle) | Right (Big Live Clock + Date Chip) */}
      <Box
        sx={{
          display: 'flex',
          alignItems: { xs: 'flex-start', sm: 'center' },
          justifyContent: 'space-between',
          flexDirection: { xs: 'column-reverse', sm: 'row' },
          gap: 2,
          mb: 2.2,
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 800,
              fontSize: { xs: '1.5rem', sm: '1.85rem', md: '2.1rem' },
              color: isAtmosphereDark ? '#ffffff' : '#0f172a',
              letterSpacing: '-0.025em',
              mb: 0.4,
              lineHeight: 1.2,
              textShadow: isAtmosphereDark
                ? '0 2px 14px rgba(0, 0, 0, 0.9)'
                : '0 1px 3px rgba(255, 255, 255, 0.9)',
            }}
          >
            {getGreeting()}{' '}
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                transition: 'transform 0.3s ease',
                cursor: 'default',
                userSelect: 'none',
                '&:hover': { transform: 'scale(1.2) rotate(8deg)' },
              }}
            >
              {getGreetingIcon()}
            </Box>
          </Typography>
          <Typography
            variant="body1"
            noWrap
            title={getSubGreeting()}
            sx={{
              color: isAtmosphereDark ? 'rgba(255, 255, 255, 0.88)' : '#1e293b',
              fontSize: { xs: '0.88rem', md: '0.96rem' },
              fontWeight: isAtmosphereDark ? 500 : 400,
            }}
          >
            {getSubGreeting()}
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: { xs: 'flex-start', sm: 'flex-end' },
            flexShrink: 0,
            gap: 0.6,
          }}
        >
          <Typography
            variant="h3"
            sx={{
              fontWeight: 800,
              fontSize: { xs: '1.8rem', sm: '2.2rem', md: '2.5rem' },
              fontFamily: 'monospace',
              letterSpacing: '-0.03em',
              lineHeight: 1,
              color: isAtmosphereDark ? '#38bdf8' : '#0284c7',
              fontFeatureSettings: '"tnum"',
              textShadow: isAtmosphereDark
                ? '0 0 20px rgba(56, 189, 248, 0.4), 0 2px 4px rgba(0, 0, 0, 0.8)'
                : '0 2px 6px rgba(2, 132, 199, 0.2)',
            }}
          >
            {formattedTime}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, flexWrap: 'wrap', justifyContent: { xs: 'flex-start', sm: 'flex-end' } }}>
            <Chip
              icon={<CalendarIcon sx={{ fontSize: '0.85rem !important' }} />}
              label={formattedDate}
              size="small"
              sx={{
                height: '24px',
                fontWeight: 600,
                fontSize: '0.75rem',
                backgroundColor: isAtmosphereDark
                  ? 'rgba(30, 41, 59, 0.9)'
                  : 'rgba(255, 255, 255, 0.95)',
                color: isAtmosphereDark ? '#cbd5e1' : theme.palette.text.primary,
                border: `1px solid ${isAtmosphereDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(203, 213, 225, 0.95)'}`,
              }}
            />
            
          </Box>
        </Box>
      </Box>

      {/* =========================================================================
          STREAMLINED WORKDAY RHYTHM HUB (TIẾN ĐỘ CA LÀM + LINH VẬT + CẢNH BÁO MƯA)
          ========================================================================= */}
      <Box
        sx={{
          p: { xs: 1.8, sm: 2.2 },
          borderRadius: '18px',
          backgroundColor: isAtmosphereDark
            ? 'rgba(30, 41, 59, 0.72)'
            : 'rgba(241, 245, 249, 0.85)',
          backdropFilter: 'blur(16px)',
          border: `1px solid ${
            isAtmosphereDark
              ? 'rgba(255, 255, 255, 0.16)'
              : 'rgba(203, 213, 225, 0.9)'
          }`,
          boxShadow: isAtmosphereDark
            ? '0 6px 24px -4px rgba(0, 0, 0, 0.45)'
            : '0 4px 16px -2px rgba(148, 163, 184, 0.2)',
        }}
      >
        {/* 1. Stage Badge & Live Countdown Header + Mascot Switcher */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1.2,
            mb: 1.5,
          }}
        >
          <Tooltip
            title={lang === 'vi' ? 'Bấm để đổi câu trạng thái viral! 🎲' : 'Click to shuffle viral status! 🎲'}
            arrow
          >
            <Chip
              label={stageInfo.badge}
              size="small"
              onClick={cycleBadgePhrase}
              sx={{
                fontWeight: 800,
                fontSize: '0.8rem',
                py: 0.4,
                px: 0.8,
                backgroundColor: stageInfo.bg,
                color: stageInfo.color,
                border: `1px solid ${stageInfo.border}`,
                borderRadius: '10px',
                cursor: 'pointer',
                userSelect: 'none',
                transition: 'all 0.2s ease',
                '&:hover': {
                  transform: 'scale(1.05)',
                  boxShadow: isAtmosphereDark
                    ? '0 2px 10px rgba(0, 0, 0, 0.4)'
                    : '0 2px 10px rgba(0, 0, 0, 0.1)',
                },
                '&:active': {
                  transform: 'scale(0.97)',
                },
              }}
            />
          </Tooltip>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Tooltip
              title={lang === 'vi' ? 'Bấm để đổi câu nói hài hước' : 'Click to shuffle funny mood'}
              arrow
            >
              <Typography
                variant="body2"
                role="button"
                tabIndex={0}
                onClick={cycleWittyMood}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && cycleWittyMood()}
                sx={{
                  fontWeight: 700,
                  fontSize: { xs: '0.8rem', sm: '0.86rem' },
                  color: isAtmosphereDark ? '#f1f5f9' : '#0f172a',
                  letterSpacing: '-0.01em',
                  fontFeatureSettings: '"tnum"',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.6,
                  bgcolor: isAtmosphereDark ? 'rgba(15, 23, 42, 0.5)' : 'rgba(255, 255, 255, 0.8)',
                  py: 0.45,
                  px: 1.2,
                  borderRadius: '10px',
                  border: `1px solid ${isAtmosphereDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(226, 232, 240, 0.8)'}`,
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                  userSelect: 'none',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    transform: 'scale(1.02)',
                    borderColor: isAtmosphereDark ? 'rgba(56, 189, 248, 0.4)' : 'rgba(37, 99, 235, 0.4)',
                    bgcolor: isAtmosphereDark ? 'rgba(30, 41, 59, 0.8)' : 'rgba(241, 245, 249, 0.95)',
                  },
                }}
              >
                {stageInfo.countdownText}
              </Typography>
            </Tooltip>

            <Tooltip
              title={
                lang === 'vi'
                  ? `Linh thú: ${activeTheme.themeNameVi} • Bấm để chọn 12 con giáp & thú cute! 🐾`
                  : `Mascot: ${activeTheme.themeNameEn} • Click to choose 12 Zodiac & cute pets! 🐾`
              }
              arrow
            >
              <IconButton
                size="small"
                onClick={handleOpenMascotMenu}
                sx={{
                  p: '5px',
                  color: isAtmosphereDark ? '#38bdf8' : '#0284c7',
                  bgcolor: isAtmosphereDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(2, 132, 199, 0.08)',
                  border: `1px solid ${isAtmosphereDark ? 'rgba(56, 189, 248, 0.3)' : 'rgba(2, 132, 199, 0.2)'}`,
                  '&:hover': {
                    transform: 'scale(1.1)',
                    bgcolor: isAtmosphereDark ? 'rgba(56, 189, 248, 0.22)' : 'rgba(2, 132, 199, 0.15)',
                  },
                }}
                aria-label="choose mascot"
              >
                <MascotIcon sx={{ fontSize: '1rem' }} />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/* 2. Interactive Progress Track with Animated Running Mascot */}
        <Box sx={{ position: 'relative', width: '100%', pt: 4.2, pb: 0.5 }}>
          <Tooltip
            title={`${activeTheme.themeNameVi} • ${activeMascot.nameVi} (${lang === 'vi' ? 'Bấm để đổi linh vật' : 'Click to change mascot'})`}
            arrow
            placement="top"
          >
            <Box
              onClick={handleOpenMascotMenu}
              sx={{
                position: 'absolute',
                left: `calc(${mascotPositionPercent}% + ${(1 - (mascotPositionPercent / 50)) * 18}px)`,
                transform: 'translateX(-50%)',
                top: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                transition: 'left 0.6s cubic-bezier(0.34, 1.56, 0.64, 1), transform 0.2s ease',
                zIndex: 3,
                userSelect: 'none',
                maxWidth: '180px',
                pointerEvents: 'auto',
                cursor: 'pointer',
                '&:hover': {
                  transform: 'translateX(-50%) scale(1.12)',
                },
              }}
            >
              <Box
                sx={{
                  fontSize: '0.66rem',
                  fontWeight: 800,
                  px: 0.8,
                  py: 0.2,
                  borderRadius: '6px',
                  bgcolor: isAtmosphereDark ? 'rgba(15, 23, 42, 0.95)' : '#ffffff',
                  color: isAtmosphereDark ? '#38bdf8' : '#0369a1',
                  border: `1px solid ${isAtmosphereDark ? 'rgba(56, 189, 248, 0.5)' : 'rgba(2, 132, 199, 0.4)'}`,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                  whiteSpace: 'nowrap',
                  mb: 0.4,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.3,
                  transform: mascotPositionPercent < 15
                    ? 'translateX(18%)'
                    : mascotPositionPercent > 85
                    ? 'translateX(-18%)'
                    : 'none',
                  transition: 'transform 0.3s ease',
                }}
              >
                {lang === 'vi' ? activeMascot.soundTextVi : activeMascot.soundTextEn}
              </Box>

              {/* Natural Physical Runner with Decoupled Ground Shadow & Dust */}
              <Box
                sx={{
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {/* 1. Dust Puffs & Wind Streaks behind running paws */}
                {isMascotRunning && (
                  <>
                    <Box
                      sx={{
                        position: 'absolute',
                        left: '-16px',
                        bottom: '4px',
                        fontSize: '0.82rem',
                        lineHeight: 1,
                        pointerEvents: 'none',
                        userSelect: 'none',
                        animation: 'mascotDustPuff 0.68s infinite ease-out',
                        '@keyframes mascotDustPuff': {
                          '0%': {
                            opacity: 0.95,
                            transform: 'translateX(0) scale(0.65) rotate(0deg)',
                          },
                          '100%': {
                            opacity: 0,
                            transform: 'translateX(-15px) scale(1.3) rotate(-18deg)',
                          },
                        },
                      }}
                    >
                      💨
                    </Box>

                    {/* Wind dash streamline */}
                    <Box
                      sx={{
                        position: 'absolute',
                        left: '-20px',
                        top: '32%',
                        width: 14,
                        height: 2,
                        borderRadius: 1,
                        bgcolor: isAtmosphereDark ? 'rgba(56, 189, 248, 0.65)' : 'rgba(2, 132, 199, 0.5)',
                        boxShadow: isAtmosphereDark ? '0 0 6px rgba(56, 189, 248, 0.8)' : 'none',
                        pointerEvents: 'none',
                        animation: 'windStream 0.36s infinite linear',
                        '@keyframes windStream': {
                          '0%': { opacity: 0, transform: 'translateX(8px) scaleX(0.2)' },
                          '40%': { opacity: 0.9, transform: 'translateX(0) scaleX(1)' },
                          '100%': { opacity: 0, transform: 'translateX(-14px) scaleX(1.4)' },
                        },
                      }}
                    />
                  </>
                )}

                {/* 2. Articulated Runner (SVG Vector with realistic 4-limb gallop locomotion) */}
                <Box
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    transition: 'transform 0.2s ease',
                    '&:hover': {
                      transform: 'scale(1.08)',
                    },
                  }}
                >
                  <ArticulatedRunner
                    themeId={activeTheme.id}
                    category={activeTheme.category}
                    isRunning={isMascotRunning}
                    size={70}
                    tooltip={`${activeTheme.themeNameVi} - ${activeMascot.nameVi}`}
                  />
                  {/* Full-body Animal Identity Badge */}
                  <Box
                    sx={{
                      position: 'absolute',
                      top: -6,
                      right: -8,
                      fontSize: '0.86rem',
                      lineHeight: 1,
                      filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.35))',
                      bgcolor: isAtmosphereDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)',
                      borderRadius: '50%',
                      p: '2px 3px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: `1.5px solid ${isAtmosphereDark ? 'rgba(56, 189, 248, 0.4)' : 'rgba(2, 132, 199, 0.3)'}`,
                      pointerEvents: 'none',
                    }}
                  >
                    {activeTheme.icon}
                  </Box>
                </Box>

                {/* 3. Decoupled Ground Shadow Physics on the Progress Track */}
                <Box
                  sx={{
                    width: 32,
                    height: 5,
                    borderRadius: '50%',
                    bgcolor: isAtmosphereDark ? 'rgba(0, 0, 0, 0.7)' : 'rgba(15, 23, 42, 0.4)',
                    mt: '-3px',
                    pointerEvents: 'none',
                    animation: isMascotRunning
                      ? 'shadowPhysics 0.68s infinite cubic-bezier(0.38, 0.04, 0.58, 1)'
                      : 'none',
                    '@keyframes shadowPhysics': {
                      '0%, 100%': {
                        // Ground contact: shadow is wide, dark, sharp
                        transform: 'scaleX(1.2) scaleY(1)',
                        opacity: 0.7,
                        filter: 'blur(0.5px)',
                      },
                      '25%': {
                        // Push-off: shadow begins to shrink
                        transform: 'scaleX(0.85) scaleY(0.85)',
                        opacity: 0.45,
                        filter: 'blur(1.5px)',
                      },
                      '50%': {
                        // Peak air height: shadow shrinks, spreads, and diffuses into distance
                        transform: 'scaleX(0.5) scaleY(0.6)',
                        opacity: 0.2,
                        filter: 'blur(3px)',
                      },
                      '75%': {
                        // Descent: shadow sharpens as distance closes
                        transform: 'scaleX(0.95) scaleY(0.95)',
                        opacity: 0.52,
                        filter: 'blur(1px)',
                      },
                    },
                  }}
                />
              </Box>
            </Box>
          </Tooltip>

          <LinearProgress
            variant="determinate"
            value={workProgressPercent}
            sx={{
              height: 9,
              borderRadius: 4.5,
              backgroundColor: isAtmosphereDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
              '& .MuiLinearProgress-bar': {
                borderRadius: 4.5,
                background: workStatus === 'after'
                  ? 'linear-gradient(90deg, #a855f7 0%, #ec4899 100%)'
                  : 'linear-gradient(90deg, #10b981 0%, #38bdf8 65%, #f59e0b 100%)',
                boxShadow: isAtmosphereDark
                  ? '0 0 12px rgba(56, 189, 248, 0.5)'
                  : '0 0 8px rgba(16, 185, 129, 0.3)',
              },
            }}
          />

          {/* Clean Start and Finish Landmarks (No duplicate center text) */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 0.8 }}>
            <Typography
              variant="caption"
              sx={{
                color: isAtmosphereDark ? '#94a3b8' : '#64748b',
                fontSize: '0.74rem',
                fontWeight: 600,
              }}
            >
              🏢 09:00 {lang === 'vi' ? 'Bắt đầu ca' : 'Start'}
            </Typography>

            <Typography
              variant="caption"
              sx={{
                color: isAtmosphereDark ? '#94a3b8' : '#64748b',
                fontSize: '0.74rem',
                fontWeight: 600,
              }}
            >
              🏠 18:00 {lang === 'vi' ? 'Tan làm' : 'Finish'}
            </Typography>
          </Box>

          {/* Daily Report Reminder Toast Banner (17:30 to 18:00) */}
          {showReportReminder && (
            <Box
              sx={{
                mt: 1.5,
                p: { xs: 1.2, sm: 1.5 },
                borderRadius: '14px',
                background: isAtmosphereDark
                  ? 'linear-gradient(90deg, rgba(245, 158, 11, 0.22), rgba(234, 88, 12, 0.15))'
                  : 'linear-gradient(90deg, #fef3c7, #ffedd5)',
                border: '1px solid rgba(245, 158, 11, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 1.2,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ fontSize: '1.3rem' }}>📝</Box>
                <Box>
                  <Typography
                    variant="subtitle2"
                    sx={{
                      fontWeight: 800,
                      color: isAtmosphereDark ? '#fbbf24' : '#b45309',
                      fontSize: '0.85rem',
                    }}
                  >
                    {lang === 'vi' ? '17:30 rồi! Gửi Daily Report & Cập nhật Task hôm nay' : '5:30 PM! Submit Daily Report & Update Tasks'}
                  </Typography>
                  <Typography variant="caption" sx={{ color: isAtmosphereDark ? '#cbd5e1' : '#475569', display: 'block' }}>
                    {lang === 'vi'
                      ? 'Dành 2 phút cập nhật tiến độ công việc trước khi kết thúc ca làm nhé!'
                      : 'Take 2 mins to log your accomplishments before heading out!'}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<CheckIcon />}
                  onClick={() => handleReportAction('done')}
                  sx={{
                    bgcolor: '#f59e0b',
                    color: '#0f172a',
                    fontWeight: 800,
                    fontSize: '0.75rem',
                    textTransform: 'none',
                    borderRadius: '8px',
                    '&:hover': { bgcolor: '#d97706', color: '#ffffff' },
                  }}
                >
                  {lang === 'vi' ? 'Đã gửi report' : 'Report Done'}
                </Button>
                <Button
                  size="small"
                  variant="text"
                  onClick={() => handleReportAction('dismissed')}
                  sx={{
                    color: isAtmosphereDark ? '#94a3b8' : '#64748b',
                    fontSize: '0.75rem',
                    textTransform: 'none',
                    '&:hover': { color: '#ffffff' },
                  }}
                >
                  {lang === 'vi' ? 'Để sau' : 'Later'}
                </Button>
              </Box>
            </Box>
          )}
        </Box>

        {/* 3. High-Visibility Weather & 18:00 Commute Alerts (2 Columns 50% - 50%) */}
        {forecast && (
          <Grid container spacing={1.5} sx={{ mt: 0.5, pt: 1.5, borderTop: `1px solid ${isAtmosphereDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}` }}>
            {/* Col 1: Quick 1-2 Hours Summary */}
            <Grid item xs={12} md={commute ? 6 : 12}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.2,
                  p: 1.2,
                  height: '100%',
                  borderRadius: '12px',
                  bgcolor: forecast.hasRainSoon
                    ? isAtmosphereDark ? 'rgba(56, 189, 248, 0.12)' : '#e0f2fe'
                    : isAtmosphereDark ? 'rgba(15, 23, 42, 0.45)' : '#f8fafc',
                  border: `1px solid ${
                    forecast.hasRainSoon
                      ? 'rgba(56, 189, 248, 0.35)'
                      : isAtmosphereDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(226, 232, 240, 0.8)'
                  }`,
                }}
              >
                <RainIcon sx={{ fontSize: '1.25rem', color: forecast.hasRainSoon ? '#38bdf8' : '#94a3b8', flexShrink: 0 }} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 0.2 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 800,
                        color: isAtmosphereDark ? '#38bdf8' : '#0369a1',
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      {lang === 'vi' ? 'Dự báo ngắn 1-2 giờ tới:' : 'Next 1-2 Hours:'}
                    </Typography>
                    <Chip
                      size="small"
                      label={lang === 'vi' ? `Mưa ${forecast.rainProbabilityNextHour}%` : `Rain ${forecast.rainProbabilityNextHour}%`}
                      sx={{
                        height: 20,
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        bgcolor: isAtmosphereDark ? 'rgba(56, 189, 248, 0.2)' : '#bae6fd',
                        color: isAtmosphereDark ? '#7dd3fc' : '#0369a1',
                      }}
                    />
                  </Box>
                  <Typography
                    variant="body2"
                    noWrap
                    title={forecast.nextHourSummary[lang]}
                    sx={{
                      fontSize: '0.8rem',
                      color: isAtmosphereDark ? '#f1f5f9' : '#1e293b',
                    }}
                  >
                    {forecast.nextHourSummary[lang]}
                  </Typography>
                </Box>
              </Box>
            </Grid>

            {/* Col 2: Commute Forecast (18:00 Off-work) */}
            {commute && (
              <Grid item xs={12} md={6}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.2,
                    p: 1.2,
                    height: '100%',
                    borderRadius: '12px',
                    bgcolor: isAtmosphereDark ? 'rgba(99, 102, 241, 0.14)' : '#eef2ff',
                    border: `1px solid ${isAtmosphereDark ? 'rgba(99, 102, 241, 0.32)' : 'rgba(199, 210, 254, 0.9)'}`,
                  }}
                >
                  <CommuteIcon sx={{ fontSize: '1.3rem', color: '#818cf8', flexShrink: 0 }} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 0.2 }}>
                      <Typography
                        variant="caption"
                        sx={{
                          fontWeight: 800,
                          color: isAtmosphereDark ? '#a5b4fc' : '#4f46e5',
                          textTransform: 'uppercase',
                          letterSpacing: '0.03em',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {lang === 'vi' ? 'Thời tiết 18h tan làm:' : '18:00 Commute:'}
                      </Typography>
                      <Chip
                        size="small"
                        label={`${commute.temperature}°C • ${commute.conditionText[lang]} (Mưa ${commute.rainProbability}%)`}
                        sx={{
                          height: 20,
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          bgcolor: isAtmosphereDark ? 'rgba(99, 102, 241, 0.25)' : '#e0e7ff',
                          color: isAtmosphereDark ? '#c7d2fe' : '#4338ca',
                        }}
                      />
                    </Box>
                    <Typography
                      variant="body2"
                      noWrap
                      title={commute.advice[lang]}
                      sx={{
                        fontSize: '0.8rem',
                        color: isAtmosphereDark ? '#e2e8f0' : '#334155',
                      }}
                    >
                      {commute.advice[lang]}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
            )}
          </Grid>
        )}
      </Box>

      {/* Mascot Companion Selector Popover */}
      <Popover
        open={Boolean(mascotAnchorEl)}
        anchorEl={mascotAnchorEl}
        onClose={handleCloseMascotMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
        PaperProps={{
          sx: {
            width: 400,
            maxWidth: 'calc(100vw - 32px)',
            maxHeight: 520,
            display: 'flex',
            flexDirection: 'column',
            borderRadius: '16px',
            bgcolor: isAtmosphereDark ? 'rgba(15, 23, 42, 0.96)' : '#ffffff',
            backdropFilter: 'blur(16px)',
            border: `1px solid ${isAtmosphereDark ? 'rgba(56, 189, 248, 0.3)' : 'rgba(2, 132, 199, 0.25)'}`,
            boxShadow: isAtmosphereDark
              ? '0 16px 40px rgba(0, 0, 0, 0.65), 0 0 24px rgba(56, 189, 248, 0.2)'
              : '0 16px 40px rgba(0, 0, 0, 0.15), 0 0 20px rgba(2, 132, 199, 0.1)',
            overflow: 'hidden',
          },
        }}
      >
        {/* Header */}
        <Box
          sx={{
            p: 1.8,
            pb: 1.2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: `1px solid ${isAtmosphereDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
          }}
        >
          <Box>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 800,
                color: isAtmosphereDark ? '#f8fafc' : '#0f172a',
                display: 'flex',
                alignItems: 'center',
                gap: 0.8,
                fontSize: '0.98rem',
              }}
            >
              🐾 {lang === 'vi' ? 'Chọn Linh Vật Đồng Hành' : 'Choose Companion Mascot'}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                color: isAtmosphereDark ? '#94a3b8' : '#64748b',
                display: 'block',
                mt: 0.2,
              }}
            >
              {lang === 'vi'
                ? 'Đồng hành theo dõi tiến độ ca làm việc hằng ngày'
                : 'Your daily companion on the workday progress track'}
            </Typography>
          </Box>
          <IconButton
            size="small"
            onClick={handleCloseMascotMenu}
            sx={{ color: isAtmosphereDark ? '#94a3b8' : '#64748b' }}
            aria-label="close mascot menu"
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>

        {/* Category Tabs */}
        <Tabs
          value={mascotTab}
          onChange={(_, val: MascotCategory) => setMascotTab(val)}
          variant="fullWidth"
          sx={{
            minHeight: 40,
            borderBottom: `1px solid ${isAtmosphereDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
            '& .MuiTab-root': {
              minHeight: 40,
              py: 0.8,
              fontSize: '0.82rem',
              fontWeight: 700,
              textTransform: 'none',
              color: isAtmosphereDark ? '#94a3b8' : '#64748b',
              '&.Mui-selected': {
                color: isAtmosphereDark ? '#38bdf8' : '#0284c7',
              },
            },
            '& .MuiTabs-indicator': {
              backgroundColor: isAtmosphereDark ? '#38bdf8' : '#0284c7',
              height: 3,
              borderRadius: '3px 3px 0 0',
            },
          }}
        >
          <Tab value="zodiac" label={lang === 'vi' ? '🌟 12 Con Giáp (12)' : '🌟 12 Zodiac (12)'} />
          <Tab value="cute" label={lang === 'vi' ? '💖 Thú Cưng Cute (8)' : '💖 Cute Pets (8)'} />
        </Tabs>

        {/* Scrollable list of themes */}
        <Box
          sx={{
            p: 1.5,
            flex: 1,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
          }}
        >
          {MASCOT_THEMES.filter((theme) => theme.category === mascotTab).map((theme) => {
            const isSelected = activeTheme.id === theme.id;
            const currentStageInfo = theme.stages[currentStage] || theme.stages.morning;
            return (
              <Box
                key={theme.id}
                onClick={() => handleSelectTheme(theme.id)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.4,
                  p: 1.2,
                  borderRadius: '12px',
                  cursor: 'pointer',
                  border: `1.5px solid ${
                    isSelected
                      ? isAtmosphereDark
                        ? '#38bdf8'
                        : '#0284c7'
                      : isAtmosphereDark
                      ? 'rgba(255, 255, 255, 0.08)'
                      : 'rgba(0, 0, 0, 0.08)'
                  }`,
                  bgcolor: isSelected
                    ? isAtmosphereDark
                      ? 'rgba(56, 189, 248, 0.16)'
                      : 'rgba(2, 132, 199, 0.08)'
                    : isAtmosphereDark
                    ? 'rgba(255, 255, 255, 0.03)'
                    : 'rgba(248, 250, 252, 0.8)',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    transform: 'translateY(-1px)',
                    borderColor: isAtmosphereDark ? 'rgba(56, 189, 248, 0.5)' : 'rgba(2, 132, 199, 0.4)',
                    bgcolor: isAtmosphereDark ? 'rgba(56, 189, 248, 0.22)' : 'rgba(2, 132, 199, 0.12)',
                  },
                }}
              >
                {/* Animal Icon with Grounded Animation Preview */}
                <Box
                  sx={{
                    width: 44,
                    height: 48,
                    borderRadius: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    bgcolor: isAtmosphereDark ? 'rgba(0, 0, 0, 0.3)' : '#ffffff',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
                    flexShrink: 0,
                    pt: 0.4,
                  }}
                >
                  <Box
                    sx={{
                      fontSize: '1.5rem',
                      lineHeight: 1,
                      transform: 'scaleX(-1)',
                      transformOrigin: '50% 90%',
                      animation: isSelected
                        ? 'cardBiomechanicalRun 0.54s infinite cubic-bezier(0.38, 0.04, 0.58, 1)'
                        : 'cardSubtleFloat 2s infinite ease-in-out',
                      '@keyframes cardBiomechanicalRun': {
                        '0%, 100%': { transform: 'scaleX(-1) translateY(0) rotate(3deg) scale(1.10, 0.90)' },
                        '25%': { transform: 'scaleX(-1) translateY(-4px) rotate(-7deg) scale(0.94, 1.08)' },
                        '50%': { transform: 'scaleX(-1) translateY(-8px) rotate(-3deg) scale(0.98, 1.02)' },
                        '75%': { transform: 'scaleX(-1) translateY(-2px) rotate(1deg) scale(1.02, 0.98)' },
                      },
                      '@keyframes cardSubtleFloat': {
                        '0%, 100%': { transform: 'scaleX(-1) translateY(0)' },
                        '50%': { transform: 'scaleX(-1) translateY(-3px)' },
                      },
                    }}
                  >
                    {currentStageInfo.emoji}
                  </Box>
                  <Box
                    sx={{
                      width: 20,
                      height: 3,
                      borderRadius: '50%',
                      bgcolor: isAtmosphereDark ? 'rgba(0, 0, 0, 0.6)' : 'rgba(15, 23, 42, 0.25)',
                      mt: '1px',
                      animation: isSelected
                        ? 'cardShadowScale 0.54s infinite cubic-bezier(0.38, 0.04, 0.58, 1)'
                        : 'none',
                      '@keyframes cardShadowScale': {
                        '0%, 100%': { transform: 'scaleX(1.15)', opacity: 0.65 },
                        '50%': { transform: 'scaleX(0.55)', opacity: 0.25 },
                      },
                    }}
                  />
                </Box>

                {/* Details */}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 0.3 }}>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: isSelected ? 800 : 700,
                        color: isAtmosphereDark ? '#f8fafc' : '#0f172a',
                        fontSize: '0.88rem',
                      }}
                    >
                      {lang === 'vi' ? theme.themeNameVi : theme.themeNameEn}
                    </Typography>
                  </Box>
                  <Typography
                    variant="caption"
                    sx={{
                      display: 'block',
                      color: isAtmosphereDark ? '#94a3b8' : '#64748b',
                      fontSize: '0.74rem',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {lang === 'vi' ? currentStageInfo.soundTextVi : currentStageInfo.soundTextEn}
                  </Typography>
                </Box>

                {/* Selection Checkmark */}
                {isSelected && (
                  <CheckCircleIcon
                    sx={{
                      fontSize: '1.25rem',
                      color: isAtmosphereDark ? '#38bdf8' : '#0284c7',
                      flexShrink: 0,
                    }}
                  />
                )}
              </Box>
            );
          })}
        </Box>

        {/* Footer Actions */}
        <Box
          sx={{
            p: 1.2,
            px: 1.8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: `1px solid ${isAtmosphereDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
            bgcolor: isAtmosphereDark ? 'rgba(0, 0, 0, 0.2)' : 'rgba(248, 250, 252, 0.8)',
          }}
        >
          <Button
            size="small"
            startIcon={<ShuffleIcon fontSize="small" />}
            onClick={handleRandomTheme}
            sx={{
              textTransform: 'none',
              fontWeight: 700,
              fontSize: '0.78rem',
              color: isAtmosphereDark ? '#38bdf8' : '#0284c7',
            }}
          >
            {lang === 'vi' ? 'Đổi ngẫu nhiên' : 'Random Pick'}
          </Button>
          <Button
            size="small"
            onClick={handleCloseMascotMenu}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '0.78rem',
              color: isAtmosphereDark ? '#94a3b8' : '#64748b',
            }}
          >
            {lang === 'vi' ? 'Đóng' : 'Close'}
          </Button>
        </Box>
      </Popover>
    </Box>
  );
};
