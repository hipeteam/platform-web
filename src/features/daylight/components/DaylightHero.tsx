import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Box, Typography, Chip, useTheme, Tooltip, LinearProgress, IconButton } from '@mui/material';
import {
  CalendarToday as CalendarIcon,
  HourglassEmpty as HourglassIcon,
  Celebration as DoneWorkIcon,
  Coffee as CoffeeIcon,
  Casino as DiceIcon,
  AutoAwesome as SparkleIcon,
} from '@mui/icons-material';
import { Language } from '../types/daylight.types';

interface DaylightHeroProps {
  lang: Language;
  isDay?: boolean;
  isSkyDark?: boolean;
}

interface ViralMood {
  vi: string;
  en: string;
  badgeVi: string;
  badgeEn: string;
  emoji: string;
}

const BEFORE_WORK_MOODS: ViralMood[] = [
  {
    vi: 'Cà phê sáng đang ngấm... Còn chút xíu nữa là lên dây cót chiến đấu! ☕',
    en: 'Caffeine loading... Almost ready to conquer the day! ☕',
    badgeVi: 'Nạp năng lượng',
    badgeEn: 'Recharging',
    emoji: '☕',
  },
  {
    vi: 'Tâm hồn còn trên giường nhưng thân xác đã ngồi vào bàn. Cố lên tôi ơi! 🛌',
    en: 'Body at the desk, soul still in bed. You got this! 🛌',
    badgeVi: 'Khởi động',
    badgeEn: 'Warming up',
    emoji: '🛌',
  },
  {
    vi: 'Ăn sáng no nê, hít một hơi thật sâu trước giờ G chạy deadline! 🥐',
    en: 'Hearty breakfast done. Deep breath before sprint time! 🥐',
    badgeVi: 'Sẵn sàng',
    badgeEn: 'Ready',
    emoji: '🥐',
  },
  {
    vi: 'Chill một bài lofi, giữ tâm bất biến giữa dòng đời vạn biến! 🎧',
    en: 'Vibing to lofi beats, keeping calm before the action! 🎧',
    badgeVi: 'Chill sáng',
    badgeEn: 'Morning Chill',
    emoji: '🎧',
  },
  {
    vi: 'Chưa tới 9h thì chưa gõ phím. Đạo lý công sở bất diệt! 🧘',
    en: 'Before 9 AM: strictly observe peace and quiet! 🧘',
    badgeVi: 'Bình tâm',
    badgeEn: 'Zen Mode',
    emoji: '🧘',
  },
];

const WORKING_MORNING_MOODS: ViralMood[] = [
  {
    vi: '🔥 Năng lượng full cây! Bug hôm nay sẽ không sống sót qua tay ta!',
    en: '🔥 100% mana! No bug will survive my keyboard today!',
    badgeVi: 'Chiến thần code',
    badgeEn: 'Code Warrior',
    emoji: '🔥',
  },
  {
    vi: '🚀 Bàn phím gõ tanh tách, task bay vèo vèo! Chạy deadline như một cơn gió!',
    en: '🚀 Typing at lightspeed, crushing tickets one by one!',
    badgeVi: 'Vào guồng',
    badgeEn: 'In The Flow',
    emoji: '🚀',
  },
  {
    vi: '☕ Uống một ngụm cà phê, bug lớn hoá nhỏ, bug nhỏ hoá thành feature!',
    en: '☕ One sip of coffee turns difficult bugs into features!',
    badgeVi: 'Cà phê tỉnh táo',
    badgeEn: 'Caffeinated',
    emoji: '☕',
  },
  {
    vi: '💻 Bình tĩnh tự tin, commit đúng nhánh, không merge nhầm master!',
    en: '💻 Calm and confident: correct branch, zero accidental merges!',
    badgeVi: 'Tập trung',
    badgeEn: 'Focus',
    emoji: '💻',
  },
];

const WORKING_LUNCH_MOODS: ViralMood[] = [
  {
    vi: '🍱 Bụng réo chuông báo động! Tạm gác bug, nạp mana cơm trưa thôi!',
    en: '🍱 Lunch bell ringing! Step away from the screen, refuel time!',
    badgeVi: 'Nạp mana cơm trưa',
    badgeEn: 'Lunch Break',
    emoji: '🍱',
  },
  {
    vi: '😴 15 phút chợp mắt bằng 3 ly cà phê! Ngủ một giấc lấy lại 100% phong độ!',
    en: '😴 A 15-min power nap equals three espressos. Sweet recharge!',
    badgeVi: 'Nghỉ ngơi lấy sức',
    badgeEn: 'Power Nap',
    emoji: '😴',
  },
  {
    vi: '🍜 "Có thực mới vực được task" - Ăn trưa thật ngon miệng nhé đồng chí!',
    en: '🍜 Good food fuels great work! Enjoy your meal!',
    badgeVi: 'Ăn trưa ngon miệng',
    badgeEn: 'Food Therapy',
    emoji: '🍜',
  },
];

const WORKING_AFTERNOON_MOODS: ViralMood[] = [
  {
    vi: '🧋 Triệu hồi ly trà sữa 70% đường 100% đá để hồi sinh năng lượng chiều!',
    en: '🧋 Boba milk tea summoned! Instant afternoon revive!',
    badgeVi: 'Cứu cánh trà sữa',
    badgeEn: 'Boba Boost',
    emoji: '🧋',
  },
  {
    vi: '💪 Đã vượt qua nửa chặng đường! Cố lên đồng chí, vạch đích 18:00 đang vẫy gọi!',
    en: '💪 Halfway mark conquered! Keep pushing, 18:00 is on the horizon!',
    badgeVi: 'Vững tay chèo',
    badgeEn: 'Halfway There',
    emoji: '💪',
  },
  {
    vi: '🎯 Tập trung cao độ - Giải quyết nốt task tồn để chiều về không vướng bận!',
    en: '🎯 Deep focus zone - wrap up today so evening is completely worry-free!',
    badgeVi: 'Tập trung cao độ',
    badgeEn: 'Deep Focus',
    emoji: '🎯',
  },
  {
    vi: '⚡ Vượt qua cơn buồn ngủ đầu chiều là bạn đã thắng 50% trận chiến hôm nay!',
    en: '⚡ Beat the 2 PM slump and you have already won half the day!',
    badgeVi: 'Vượt ải buồn ngủ',
    badgeEn: 'Stay Sharp',
    emoji: '⚡',
  },
];

const WORKING_RUSH_MOODS: ViralMood[] = [
  {
    vi: '🏃‍♂️💨 Balo đã kéo khoá, tab đã dọn sẵn! Đếm ngược từng giây về với tự do!',
    en: '🏃‍♂️💨 Bag packed, tabs closed! Counting every second to freedom!',
    badgeVi: 'Chế độ đếm ngược',
    badgeEn: 'Final Countdown',
    emoji: '🏃‍♂️',
  },
  {
    vi: '🛵 Tiếng pô xe về nhà đang ngân vang trong tâm trí! 18:00 thẳng tiến!',
    en: '🛵 Freedom is knocking on the door! Almost 18:00!',
    badgeVi: 'Nước rút',
    badgeEn: 'Home Run',
    emoji: '🛵',
  },
  {
    vi: '⚡ Luật ngầm công sở: Tuyệt đối không deploy hay nhận task mới 30 phút cuối ngày!',
    en: '⚡ Office rule #1: Never deploy or take new tasks in the last 30 minutes!',
    badgeVi: 'Giữ bình tĩnh',
    badgeEn: 'Stay Cool',
    emoji: '⚡',
  },
];

const AFTER_WORK_MOODS: ViralMood[] = [
  {
    vi: '🛵💨 Chấm công cái ting, biến mất với tốc độ ánh sáng! Về nhà thôi anh em!',
    en: '🛵💨 Clocked out at lightspeed! Time to head home and chill!',
    badgeVi: 'Hạ cánh an toàn',
    badgeEn: 'Safely Landed',
    emoji: '🛵',
  },
  {
    vi: '🛋️ Bật chế độ "Out of Office" tâm hồn. Tối nay không OT, quẩy thôi! 🎉',
    en: '🛋️ Mental "Out of Office" activated. Zero OT, pure relaxation! 🎉',
    badgeVi: 'Tối chill hết nấc',
    badgeEn: 'Pure Chill',
    emoji: '🛋️',
  },
  {
    vi: '🎮 Đóng laptop, gấp deadline lại. Giờ là lúc làm "hoàng thượng" của chính mình!',
    en: '🎮 Laptop closed, tickets shelved. Time to be the king of my night!',
    badgeVi: 'Tự do muôn năm',
    badgeEn: 'Freedom Time',
    emoji: '🎮',
  },
  {
    vi: '🍜 Task thì còn đó, nhưng bụng đói rồi! Về ăn cơm nóng ấm bụng nào! 🍲',
    en: '🍜 Work is infinite, dinner is now! Warm meals and good vibes! 🍲',
    badgeVi: 'Ấm bụng về nhà',
    badgeEn: 'Dinner Call',
    emoji: '🍜',
  },
  {
    vi: '🍻 Git commit, git push, git out of office! Chúc bạn buổi tối cực chill! ✨',
    en: '🍻 Git commit, git push, git outta here! Have a fantastic evening! ✨',
    badgeVi: 'Hoàn thành ngày dài',
    badgeEn: 'Mission Complete',
    emoji: '🍻',
  },
  {
    vi: '🌙 8 tiếng cống hiến trọn vẹn! Bạn đã làm rất tốt hôm nay, tự thưởng cho mình nhé!',
    en: '🌙 8 solid hours delivered! You did great today, treat yourself!',
    badgeVi: 'Tự thưởng bản thân',
    badgeEn: 'Well Deserved',
    emoji: '🌙',
  },
];

export const DaylightHero: React.FC<DaylightHeroProps> = ({ lang, isDay, isSkyDark }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hours = currentTime.getHours();
  const minutes = currentTime.getMinutes();
  const seconds = currentTime.getSeconds();
  const minutesPastMidnight = hours * 60 + minutes;

  // Determine whether current background atmosphere is dark (nighttime, stormy, or dark theme)
  const isNightByHour = hours < 6 || hours >= 18;
  const isAtmosphereDark = Boolean(isSkyDark || isDark || isNightByHour || isDay === false);

  // Workday Progress (9h00 = 540m, 18h00 = 1080m => Total = 540m / 8 tiếng làm việc chuẩn)
  const workStartMinutes = 9 * 60; // 540
  const workEndMinutes = 18 * 60; // 1080
  const totalWorkSeconds = (workEndMinutes - workStartMinutes) * 60; // 32,400 seconds

  let workStatus: 'before' | 'working' | 'after';
  let workProgressPercent = 0;

  // Exact countdown calculations in seconds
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

  // Active pool of viral moods based on hour
  const currentMoodPool = useMemo(() => {
    if (workStatus === 'before') {
      return BEFORE_WORK_MOODS;
    }
    if (workStatus === 'after') {
      return AFTER_WORK_MOODS;
    }
    // During work hours: sub-divided for comedic precision
    if (hours < 11 || (hours === 11 && minutes < 30)) {
      return WORKING_MORNING_MOODS;
    }
    if (hours < 13 || (hours === 13 && minutes < 30)) {
      return WORKING_LUNCH_MOODS;
    }
    if (hours < 17) {
      return WORKING_AFTERNOON_MOODS;
    }
    return WORKING_RUSH_MOODS;
  }, [workStatus, hours, minutes]);

  // Random viral mood index with shuffle button
  const [moodIndex, setMoodIndex] = useState(() => Math.floor(Math.random() * currentMoodPool.length));

  const handleShuffleMood = useCallback(() => {
    setMoodIndex((prev) => {
      let next = Math.floor(Math.random() * currentMoodPool.length);
      if (currentMoodPool.length > 1 && next === prev) {
        next = (prev + 1) % currentMoodPool.length;
      }
      return next;
    });
  }, [currentMoodPool.length]);

  const activeMood = currentMoodPool[moodIndex % currentMoodPool.length] || currentMoodPool[0];

  // Dynamic greeting based on user's current time of day
  const getGreeting = () => {
    if (hours >= 5 && hours < 11) {
      return lang === 'vi' ? 'Chào buổi sáng' : 'Good Morning';
    } else if (hours >= 11 && hours < 14) {
      return lang === 'vi' ? 'Chào buổi trưa' : 'Good Midday';
    } else if (hours >= 14 && hours < 18) {
      return lang === 'vi' ? 'Chào buổi chiều' : 'Good Afternoon';
    } else if (hours >= 18 && hours < 22) {
      return lang === 'vi' ? 'Chào buổi tối' : 'Good Evening';
    } else {
      return lang === 'vi' ? 'Chúc bạn đêm an lành' : 'Good Night';
    }
  };

  // Dynamic meaningful message based on time of day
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

  return (
    <Box
      sx={{
        mb: 3.5,
        p: { xs: 2.2, sm: 3, md: 3.5 },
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
      {/* Date & Work Status Tag */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, flexWrap: 'wrap', mb: 2 }}>
        {/* Calendar Chip */}
        <Chip
          icon={<CalendarIcon sx={{ fontSize: '0.95rem !important' }} />}
          label={formattedDate}
          size="small"
          sx={{
            fontWeight: 600,
            fontSize: '0.8rem',
            backgroundColor: isAtmosphereDark
              ? 'rgba(30, 41, 59, 0.9)'
              : 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(10px)',
            color: isAtmosphereDark ? '#ffffff' : theme.palette.text.primary,
            border: `1px solid ${isAtmosphereDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(203, 213, 225, 0.95)'}`,
            boxShadow: isAtmosphereDark ? '0 2px 8px rgba(0,0,0,0.3)' : '0 1px 4px rgba(0,0,0,0.06)',
          }}
        />

        {/* 1. TRƯỚC 9:00: Chưa bắt đầu làm việc (0%) kèm bộ đếm Còn Xh Yp nữa vào ca */}
        {workStatus === 'before' && (
          <Tooltip
            title={
              lang === 'vi'
                ? `Ca làm việc bắt đầu lúc 09:00. Đang sạc năng lượng! Còn ${remHours > 0 ? `${remHours}h ` : ''}${remMinutes}p ${remSeconds}s nữa vào ca.`
                : `Workday starts at 09:00. Powering up! Starts in ${remHours > 0 ? `${remHours}h ` : ''}${remMinutes}m ${remSeconds}s.`
            }
            arrow
          >
            <Chip
              icon={<CoffeeIcon sx={{ fontSize: '0.95rem !important', color: '#f59e0b !important' }} />}
              label={
                lang === 'vi'
                  ? `Chưa bắt đầu làm việc (0%) • Còn ${remHours > 0 ? `${remHours}h ` : ''}${remMinutes}p nữa vào ca`
                  : `Work: Not Started (0%) • Starts in ${remHours > 0 ? `${remHours}h ` : ''}${remMinutes}m`
              }
              size="small"
              sx={{
                fontWeight: 700,
                fontSize: '0.8rem',
                backgroundColor: isAtmosphereDark ? 'rgba(245, 158, 11, 0.25)' : '#fef3c7',
                color: isAtmosphereDark ? '#fef08a' : '#b45309',
                border: `1px solid ${isAtmosphereDark ? 'rgba(251, 191, 36, 0.45)' : 'rgba(217, 119, 6, 0.35)'}`,
                boxShadow: isAtmosphereDark ? '0 2px 8px rgba(245, 158, 11, 0.25)' : 'none',
              }}
            />
          </Tooltip>
        )}

        {/* 2. TỪ 9:00 ĐẾN 18:00: Tiến độ làm việc: X% kèm đồng hồ cát ⏳ và đếm ngược thời gian tan làm */}
        {workStatus === 'working' && (
          <Tooltip
            title={
              lang === 'vi'
                ? `Ca làm việc 09:00 - 18:00 (Tiến độ: ${workProgressPercent}%). Đếm ngược: còn ${remHours} giờ ${remMinutes} phút ${remSeconds}s tới 18:00 tan làm!`
                : `Working hours 09:00 - 18:00 (Progress: ${workProgressPercent}%). Countdown: ${remHours}h ${remMinutes}m ${remSeconds}s until 18:00 departure!`
            }
            arrow
          >
            <Chip
              icon={<HourglassIcon sx={{ fontSize: '0.95rem !important', color: '#10b981 !important' }} />}
              label={
                lang === 'vi'
                  ? `Tiến độ làm việc: ${workProgressPercent}% • ⏳ Còn ${remHours > 0 ? `${remHours} giờ ` : ''}${remMinutes} phút ${remSeconds}s nữa tan làm (18:00)`
                  : `Work Progress: ${workProgressPercent}% • ⏳ ${remHours > 0 ? `${remHours}h ` : ''}${remMinutes}m ${remSeconds}s until off-work (18:00)`
              }
              size="small"
              sx={{
                fontWeight: 700,
                fontSize: '0.8rem',
                backgroundColor: isAtmosphereDark ? 'rgba(16, 185, 129, 0.25)' : '#dcfce7',
                color: isAtmosphereDark ? '#6ee7b7' : '#047857',
                border: `1px solid ${isAtmosphereDark ? 'rgba(16, 185, 129, 0.45)' : 'rgba(5, 150, 105, 0.35)'}`,
                boxShadow: isAtmosphereDark ? '0 0 12px rgba(16, 185, 129, 0.3)' : '0 2px 6px rgba(16, 185, 129, 0.15)',
              }}
            />
          </Tooltip>
        )}

        {/* 3. SAU 18:00: Đã kết thúc giờ làm việc (100%) • Chúc bạn buổi tối vui vẻ! 🎉 */}
        {workStatus === 'after' && (
          <Tooltip
            title={
              lang === 'vi'
                ? 'Đã qua 18:00! Giờ làm việc đã kết thúc 100%. Chúc bạn một buổi tối thư giãn tuyệt vời, không vướng bận deadline!'
                : 'Past 18:00! Workday completed 100%. Have a wonderful relaxing evening free of deadlines!'
            }
            arrow
          >
            <Chip
              icon={<DoneWorkIcon sx={{ fontSize: '0.95rem !important', color: '#c084fc !important' }} />}
              label={
                lang === 'vi'
                  ? 'Đã kết thúc giờ làm việc (100%) • Chúc bạn buổi tối vui vẻ! 🎉'
                  : 'Workday Ended (100%) • Enjoy your evening! 🎉'
              }
              size="small"
              sx={{
                fontWeight: 700,
                fontSize: '0.8rem',
                backgroundColor: isAtmosphereDark ? 'rgba(168, 85, 247, 0.28)' : '#f3e8ff',
                color: isAtmosphereDark ? '#e9d5ff' : '#7e22ce',
                border: `1px solid ${isAtmosphereDark ? 'rgba(168, 85, 247, 0.45)' : 'rgba(147, 51, 234, 0.3)'}`,
                boxShadow: isAtmosphereDark ? '0 2px 10px rgba(168, 85, 247, 0.25)' : 'none',
              }}
            />
          </Tooltip>
        )}
      </Box>

      {/* Visual Workday Progress Bar during active work hours */}
      {workStatus === 'working' && (
        <Box sx={{ maxWidth: 480, mb: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
            <Typography
              variant="caption"
              sx={{
                color: isAtmosphereDark ? '#cbd5e1' : '#64748b',
                fontSize: '0.72rem',
                fontWeight: 600,
                textShadow: isAtmosphereDark ? '0 1px 4px rgba(0,0,0,0.8)' : 'none',
              }}
            >
              09:00 {lang === 'vi' ? 'Bắt đầu' : 'Start'}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                color: isAtmosphereDark ? '#34d399' : '#059669',
                fontSize: '0.75rem',
                fontWeight: 700,
                textShadow: isAtmosphereDark ? '0 1px 4px rgba(0,0,0,0.8)' : 'none',
              }}
            >
              {lang === 'vi' ? `Đã hoàn thành ${workProgressPercent}% ca làm` : `${workProgressPercent}% completed`}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                color: isAtmosphereDark ? '#cbd5e1' : '#64748b',
                fontSize: '0.72rem',
                fontWeight: 600,
                textShadow: isAtmosphereDark ? '0 1px 4px rgba(0,0,0,0.8)' : 'none',
              }}
            >
              18:00 {lang === 'vi' ? 'Tan làm' : 'End'}
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={workProgressPercent}
            sx={{
              height: 7,
              borderRadius: 3.5,
              backgroundColor: isAtmosphereDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
              '& .MuiLinearProgress-bar': {
                borderRadius: 3.5,
                background: 'linear-gradient(90deg, #10b981 0%, #38bdf8 100%)',
              },
            }}
          />
        </Box>
      )}

      {/* 4. VIRAL OFFICE MOOD / VIBE CÔNG SỞ GEN Z NGẪU NHIÊN VUI NHỘN */}
      <Box
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 1.2,
          p: '6px 14px',
          mb: 2.2,
          borderRadius: '16px',
          backgroundColor: isAtmosphereDark
            ? 'rgba(30, 41, 59, 0.75)'
            : 'rgba(241, 245, 249, 0.9)',
          backdropFilter: 'blur(12px)',
          border: `1px solid ${
            isAtmosphereDark
              ? 'rgba(255, 255, 255, 0.15)'
              : 'rgba(203, 213, 225, 0.8)'
          }`,
          boxShadow: isAtmosphereDark
            ? '0 4px 16px rgba(0, 0, 0, 0.3)'
            : '0 2px 8px rgba(148, 163, 184, 0.15)',
          maxWidth: '100%',
          flexWrap: 'wrap',
        }}
      >
        <Chip
          icon={<SparkleIcon sx={{ fontSize: '0.85rem !important', color: '#ec4899 !important' }} />}
          label={lang === 'vi' ? activeMood.badgeVi : activeMood.badgeEn}
          size="small"
          sx={{
            height: '22px',
            fontSize: '0.72rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            backgroundColor: isAtmosphereDark ? 'rgba(236, 72, 153, 0.2)' : 'rgba(236, 72, 153, 0.12)',
            color: isAtmosphereDark ? '#f472b6' : '#db2777',
            border: '1px solid rgba(236, 72, 153, 0.35)',
          }}
        />

        <Typography
          variant="body2"
          sx={{
            fontWeight: 600,
            fontSize: { xs: '0.82rem', sm: '0.88rem' },
            color: isAtmosphereDark ? '#f1f5f9' : '#1e293b',
            letterSpacing: '-0.01em',
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
          }}
        >
          {lang === 'vi' ? activeMood.vi : activeMood.en}
        </Typography>

        <Tooltip
          title={lang === 'vi' ? 'Đổi câu vui nhộn khác 🎲' : 'Shuffle fun quote 🎲'}
          arrow
        >
          <IconButton
            size="small"
            onClick={handleShuffleMood}
            sx={{
              p: '3px',
              ml: 'auto',
              color: isAtmosphereDark ? '#94a3b8' : '#64748b',
              transition: 'all 0.2s ease',
              '&:hover': {
                color: '#ec4899',
                transform: 'rotate(45deg) scale(1.15)',
                backgroundColor: isAtmosphereDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
              },
            }}
            aria-label="shuffle mood"
          >
            <DiceIcon sx={{ fontSize: '1.05rem' }} />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Greeting and Big Time Clock */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', md: 'flex-end' },
          flexDirection: { xs: 'column', md: 'row' },
          gap: 2,
        }}
      >
        <Box>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 800,
              fontSize: { xs: '1.5rem', sm: '1.9rem', md: '2.2rem' },
              color: isAtmosphereDark ? '#ffffff' : '#0f172a',
              letterSpacing: '-0.025em',
              mb: 0.5,
              textShadow: isAtmosphereDark
                ? '0 2px 14px rgba(0, 0, 0, 0.9), 0 1px 3px rgba(0, 0, 0, 0.9)'
                : '0 1px 3px rgba(255, 255, 255, 0.9)',
            }}
          >
            {getGreeting()} ✨
          </Typography>
          <Typography
            variant="body1"
            sx={{
              color: isAtmosphereDark ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
              fontSize: { xs: '0.9rem', md: '1rem' },
              fontWeight: isAtmosphereDark ? 500 : 400,
              textShadow: isAtmosphereDark
                ? '0 1px 8px rgba(0, 0, 0, 0.9)'
                : '0 1px 2px rgba(255, 255, 255, 0.8)',
            }}
          >
            {getSubGreeting()}
          </Typography>
        </Box>

        {/* Live Digits Clock */}
        <Typography
          variant="h2"
          sx={{
            fontWeight: 800,
            fontSize: { xs: '2.4rem', sm: '3.2rem', md: '3.8rem' },
            fontFamily: 'monospace',
            letterSpacing: '-0.03em',
            lineHeight: 1,
            color: isAtmosphereDark ? '#ffffff' : '#0f172a',
            fontFeatureSettings: '"tnum"',
            textShadow: isAtmosphereDark
              ? '0 4px 24px rgba(0, 0, 0, 0.95), 0 2px 6px rgba(0, 0, 0, 0.9)'
              : '0 2px 10px rgba(255, 255, 255, 0.95)',
          }}
        >
          {formattedTime}
        </Typography>
      </Box>
    </Box>
  );
};
