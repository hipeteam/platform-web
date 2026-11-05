import { useState, useEffect, useMemo, useCallback } from 'react';
import { Box, Typography, Chip, useTheme, Tooltip, LinearProgress, IconButton, Button, Grid } from '@mui/material';
import {
  CalendarToday as CalendarIcon,
  Pets as MascotIcon,
  Check as CheckIcon,
  Umbrella as RainIcon,
  DirectionsBike as CommuteIcon,
} from '@mui/icons-material';
import { CurrentWeather, Language } from '../types/daylight.types';

interface DaylightHeroProps {
  lang: Language;
  isDay?: boolean;
  isSkyDark?: boolean;
  weather?: CurrentWeather;
}

export type WorkStage = 'before' | 'morning' | 'lunch' | 'afternoon' | 'pre_finish' | 'after';

export interface StageMascot {
  emoji: string;
  nameVi: string;
  nameEn: string;
  soundTextVi: string;
  soundTextEn: string;
}

export interface MascotTheme {
  id: string;
  themeNameVi: string;
  themeNameEn: string;
  stages: Record<WorkStage, StageMascot>;
}

export const MASCOT_THEMES: MascotTheme[] = [
  {
    id: 'cats',
    themeNameVi: 'Boss Mèo Công Sở',
    themeNameEn: 'Office Cat',
    stages: {
      before: {
        emoji: '🥱',
        nameVi: 'Mèo ngái ngủ',
        nameEn: 'Sleepy Cat',
        soundTextVi: 'Ngáp một cái, uống ngụm nước ấm!',
        soundTextEn: 'Big yawn, warm water first!',
      },
      morning: {
        emoji: '💻',
        nameVi: 'Mèo gõ phím',
        nameEn: 'Coding Cat',
        soundTextVi: 'Gõ tanh tách, không sót con bug!',
        soundTextEn: 'Typing fast, squashing bugs!',
      },
      lunch: {
        emoji: '🐟',
        nameVi: 'Mèo no bụng',
        nameEn: 'Lunch Cat',
        soundTextVi: 'Gặm cá no nê, chợp mắt 15p!',
        soundTextEn: 'Yummy lunch, 15m catnap time!',
      },
      afternoon: {
        emoji: '😼',
        nameVi: 'Mèo bứt phá',
        nameEn: 'Focus Cat',
        soundTextVi: 'Đeo kính râm, tăng tốc về đích!',
        soundTextEn: 'Focus mode, sprinting forward!',
      },
      pre_finish: {
        emoji: '🐾',
        nameVi: 'Mèo chuẩn bị về',
        nameEn: 'Pre-Shift Cat',
        soundTextVi: '17:30 rồi, chuẩn bị vù về thôi!',
        soundTextEn: '5:30 PM, wrap it up and get ready!',
      },
      after: {
        emoji: '🛋️',
        nameVi: 'Mèo nằm ườn',
        nameEn: 'Chill Cat',
        soundTextVi: 'Tự do muôn năm! Nghỉ ngơi nào sen ơi!',
        soundTextEn: 'Pure freedom! Time to relax!',
      },
    },
  },
  {
    id: 'corgi',
    themeNameVi: 'Corgi Vui Vẻ',
    themeNameEn: 'Happy Corgi',
    stages: {
      before: {
        emoji: '🐶',
        nameVi: 'Corgi ngóng ngày mới',
        nameEn: 'Morning Corgi',
        soundTextVi: 'Vẫy đuôi đón bình minh tươi tắn!',
        soundTextEn: 'Wagging tail, bright morning!',
      },
      morning: {
        emoji: '🐾',
        nameVi: 'Corgi chăm chỉ',
        nameEn: 'Working Corgi',
        soundTextVi: 'Hăng hái làm việc cùng đồng đội!',
        soundTextEn: 'Eagerly collaborating with team!',
      },
      lunch: {
        emoji: '🍖',
        nameVi: 'Corgi gặm xương',
        nameEn: 'Lunch Corgi',
        soundTextVi: 'Nạp đầy năng lượng, ngon miệng ghê!',
        soundTextEn: 'Recharging tummy with tasty food!',
      },
      afternoon: {
        emoji: '🏃',
        nameVi: 'Corgi nước rút',
        nameEn: 'Sprint Corgi',
        soundTextVi: 'Chân ngắn chạy đua với deadline!',
        soundTextEn: 'Short legs running past deadlines!',
      },
      pre_finish: {
        emoji: '🎒',
        nameVi: 'Corgi đeo ba lô',
        nameEn: 'Packing Corgi',
        soundTextVi: 'Sắp được ra công viên dạo mát rồi!',
        soundTextEn: 'Almost time for an evening stroll!',
      },
      after: {
        emoji: '🎈',
        nameVi: 'Corgi quẩy tung nóc',
        nameEn: 'Party Corgi',
        soundTextVi: 'Tung tăng về nhà, tối nay cực chill!',
        soundTextEn: 'Heading home, sweet evening time!',
      },
    },
  },
  {
    id: 'dev_hero',
    themeNameVi: 'Chiến Thần Công Sở',
    themeNameEn: 'Office Warrior',
    stages: {
      before: {
        emoji: '☕',
        nameVi: 'Cà phê khởi động',
        nameEn: 'Caffeine Fuel',
        soundTextVi: 'Caffeine đang ngấm, sẵn sàng chiến!',
        soundTextEn: 'Caffeine loading, ready to rock!',
      },
      morning: {
        emoji: '⚡',
        nameVi: 'Gõ phím thần tốc',
        nameEn: 'Speedy Typer',
        soundTextVi: 'Commit mượt mà, CI/CD xanh lè!',
        soundTextEn: 'Smooth commit, all green builds!',
      },
      lunch: {
        emoji: '🍱',
        nameVi: 'Hộp cơm tiếp sức',
        nameEn: 'Bento Power',
        soundTextVi: 'Tạm gác bug, ăn no ấm bụng!',
        soundTextEn: 'Step away from screen, enjoy food!',
      },
      afternoon: {
        emoji: '🚀',
        nameVi: 'Tên lửa bứt tốc',
        nameEn: 'Rocket Sprint',
        soundTextVi: 'Bứt phá tốc độ, giải quyết rốt ráo!',
        soundTextEn: 'Blasting tickets before sunset!',
      },
      pre_finish: {
        emoji: '🛵',
        nameVi: 'Nổ máy xe tay ga',
        nameEn: 'Commute Prep',
        soundTextVi: 'Gửi report, lưu file, chuẩn bị lướt!',
        soundTextEn: 'Send report, save files, roll out!',
      },
      after: {
        emoji: '🍻',
        nameVi: 'Nâng ly tự do',
        nameEn: 'Evening Cheer',
        soundTextVi: 'Git push xong, tận hưởng tối trọn vẹn!',
        soundTextEn: 'Git pushed, enjoy your evening!',
      },
    },
  },
  {
    id: 'zen_zoo',
    themeNameVi: 'Muôn Thú An Yên',
    themeNameEn: 'Zen Animals',
    stages: {
      before: {
        emoji: '🦉',
        nameVi: 'Cú mèo sáng sớm',
        nameEn: 'Wise Owl',
        soundTextVi: 'Tâm tĩnh lặng đón ngày mới an lành',
        soundTextEn: 'Calm mind greeting a peaceful day',
      },
      morning: {
        emoji: '🐝',
        nameVi: 'Chú ong cần mẫn',
        nameEn: 'Busy Bee',
        soundTextVi: 'Cần mẫn xây dựng những giá trị đẹp',
        soundTextEn: 'Diligently crafting great things',
      },
      lunch: {
        emoji: '🐼',
        nameVi: 'Gấu trúc thảnh thơi',
        nameEn: 'Zen Panda',
        soundTextVi: 'Ăn chậm nhai kỹ, thảnh thơi nghỉ trưa',
        soundTextEn: 'Mindful bites, resting peacefully',
      },
      afternoon: {
        emoji: '🐆',
        nameVi: 'Báo gấm bứt phá',
        nameEn: 'Swift Leopard',
        soundTextVi: 'Nhanh nhẹn và chuẩn xác từng mục tiêu',
        soundTextEn: 'Swift and precise on every goal',
      },
      pre_finish: {
        emoji: '🦅',
        nameVi: 'Đại bàng về tổ',
        nameEn: 'Homeward Eagle',
        soundTextVi: 'Sải cánh vững vàng hoàn thành ngày dài',
        soundTextEn: 'Soaring high, wrapping up the day',
      },
      after: {
        emoji: '🦦',
        nameVi: 'Rái cá thả trôi',
        nameEn: 'Floating Otter',
        soundTextVi: 'Thả trôi âu lo, bình an buổi tối',
        soundTextEn: 'Floating on calm waters of peace',
      },
    },
  },
];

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

  // Witty capitalism & workday mood phrase index (click-to-shuffle)
  const [wittyIndex, setWittyIndex] = useState(0);
  const cycleWittyMood = useCallback(() => {
    setWittyIndex((prev) => prev + 1);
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
    if (hours < 11 || (hours === 11 && minutes < 30)) return 'morning';
    if (hours < 13 || (hours === 13 && minutes < 30)) return 'lunch';
    if (hours < 17 || (hours === 17 && minutes < 0)) return 'afternoon';
    return 'pre_finish';
  }, [minutesPastMidnight, workStartMinutes, workEndMinutes, hours, minutes]);

  const activeTheme = MASCOT_THEMES[themeIndex % MASCOT_THEMES.length] || MASCOT_THEMES[0];
  const activeMascot = activeTheme.stages[currentStage] || activeTheme.stages.morning;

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
    if (hours >= 11 && hours < 14) return lang === 'vi' ? 'Chào buổi trưa' : 'Good Midday';
    if (hours >= 14 && hours < 18) return lang === 'vi' ? 'Chào buổi chiều' : 'Good Afternoon';
    if (hours >= 18 && hours < 22) return lang === 'vi' ? 'Chào buổi tối' : 'Good Evening';
    return lang === 'vi' ? 'Chúc bạn đêm an lành' : 'Good Night';
  };

  // Time-of-day dynamic atmospheric icon/emoji
  const getGreetingIcon = () => {
    if (hours >= 5 && hours < 11) return '🌅'; // Bình minh tươi sáng
    if (hours >= 11 && hours < 14) return '☀️'; // Nắng trưa rạng rỡ
    if (hours >= 14 && hours < 18) return '🌤️'; // Nắng chiều êm dịu
    if (hours >= 18 && hours < 22) return '🌆'; // Phố xá hoàng hôn / lên đèn
    return '🌙'; // Đêm tĩnh lặng
  };

  const getSubGreeting = () => {
    if (hours >= 5 && hours < 11) {
      return lang === 'vi'
        ? 'Chào ngày mới tràn đầy cảm hứng, năng lượng tích cực và những khởi đầu thuận lợi.'
        : 'A fresh morning filled with positive energy, inspiration, and bright beginnings.';
    } else if (hours >= 11 && hours < 14) {
      return lang === 'vi'
        ? 'Trạm dừng chân thư thái để nạp lại năng lượng cho buổi chiều bứt phá.'
        : 'A peaceful pause to recharge your mind and body for a productive afternoon.';
    } else if (hours >= 14 && hours < 18) {
      return lang === 'vi'
        ? 'Vững vàng hoàn thành mục tiêu, lưu giữ trọn vẹn giá trị của ngày làm việc.'
        : 'Focus and stride forward, making every working hour count toward your goals.';
    } else if (hours >= 18 && hours < 22) {
      return lang === 'vi'
        ? 'Gác lại mọi âu lo công việc, trở về với an yên và tận hưởng trọn vẹn buổi tối của bạn.'
        : 'Leave the workday behind, unwind peacefully, and enjoy your evening.';
    } else {
      return lang === 'vi'
        ? 'Không gian tĩnh lặng để vỗ về tâm trí, tái tạo năng lượng cho ngày mai tươi sáng.'
        : 'A quiet haven to rest your mind and replenish strength for a brand new tomorrow.';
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

      return {
        badge: lang === 'vi' ? '☕ Khởi động ngày mới' : '☕ Morning Pre-Shift',
        progressText: '0%',
        color: '#f59e0b',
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
      ];
      const enAfter = [
        '🎉 Escaped corporate servitude!',
        '✨ Workday done, sweet freedom unlocked!',
      ];
      return {
        badge: lang === 'vi' ? '🎉 Đã tan ca' : '🎉 Off-Work',
        progressText: '100%',
        color: '#c084fc',
        bg: isAtmosphereDark ? 'rgba(168, 85, 247, 0.25)' : '#f3e8ff',
        border: 'rgba(168, 85, 247, 0.4)',
        countdownText: lang === 'vi'
          ? viAfter[wittyIndex % viAfter.length]
          : enAfter[wittyIndex % enAfter.length],
      };
    }
    // In work hours
    let stageTitle = lang === 'vi' ? '🔥 Vào guồng cày task' : '🔥 In The Flow';
    if (hours < 11 || (hours === 11 && minutes < 30)) {
      stageTitle = lang === 'vi' ? '🔥 Chiến thần buổi sáng' : '🔥 Morning Focus';
    } else if (hours < 13 || (hours === 13 && minutes < 30)) {
      stageTitle = lang === 'vi' ? '🍱 Nạp mana cơm trưa' : '🍱 Lunch Recharge';
    } else if (hours < 17) {
      stageTitle = lang === 'vi' ? '🧋 Vượt ải buổi chiều' : '🧋 Afternoon Sprint';
    } else {
      stageTitle = lang === 'vi' ? '🏃‍♂️ Nước rút tan ca' : '🏃‍♂️ Final Countdown';
    }

    const viWork = [
      `⏳ Còn ${timeFormatted} nữa thoát ly tư bản`,
      `⏳ Còn ${timeFormatted} nữa được tự do`,
      `⏳ Còn ${timeFormatted} nữa hoàn lương về nhà`,
      `⏳ Còn ${timeFormatted} nữa tắt máy sập nguồn`,
    ];
    const enWork = [
      `⏳ ${timeFormattedEn} until corporate escape`,
      `⏳ ${timeFormattedEn} until sweet freedom`,
      `⏳ ${timeFormattedEn} until clock-out`,
    ];

    return {
      badge: `${stageTitle} • ${workProgressPercent}%`,
      progressText: `${workProgressPercent}%`,
      color: '#10b981',
      bg: isAtmosphereDark ? 'rgba(16, 185, 129, 0.22)' : '#dcfce7',
      border: 'rgba(16, 185, 129, 0.35)',
      countdownText: lang === 'vi'
        ? viWork[wittyIndex % viWork.length]
        : enWork[wittyIndex % enWork.length],
    };
  }, [workStatus, workProgressPercent, remHours, remMinutes, remSeconds, hours, minutes, lang, isAtmosphereDark, wittyIndex]);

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
          <Chip
            label={stageInfo.badge}
            size="small"
            sx={{
              fontWeight: 800,
              fontSize: '0.8rem',
              py: 0.4,
              px: 0.6,
              backgroundColor: stageInfo.bg,
              color: stageInfo.color,
              border: `1px solid ${stageInfo.border}`,
              borderRadius: '10px',
            }}
          />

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
                  ? `Bộ linh vật: ${activeTheme.themeNameVi} • Bấm đổi linh vật! 🐾`
                  : `Mascot theme: ${activeTheme.themeNameEn} • Click to switch! 🐾`
              }
              arrow
            >
              <IconButton
                size="small"
                onClick={handleCycleTheme}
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
                aria-label="cycle mascot"
              >
                <MascotIcon sx={{ fontSize: '1rem' }} />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/* 2. Interactive Progress Track with Animated Running Mascot */}
        <Box sx={{ position: 'relative', width: '100%', pt: 4.2, pb: 0.5 }}>
          <Tooltip
            title={`${activeTheme.themeNameVi} • ${activeMascot.nameVi}`}
            arrow
            placement="top"
          >
            <Box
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

              <Box
                sx={{
                  fontSize: '1.55rem',
                  lineHeight: 1,
                  filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.35))',
                  transition: 'all 0.3s ease',
                  transform: workStatus === 'working' ? 'translateY(-2px)' : 'none',
                }}
              >
                {activeMascot.emoji}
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
    </Box>
  );
};
