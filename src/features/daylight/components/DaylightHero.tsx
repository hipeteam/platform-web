import { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Typography,
  useTheme,
  Button,
} from '@mui/material';
import {
  Check as CheckIcon,
  Umbrella as RainIcon,
  DirectionsBike as CommuteIcon,
} from '@mui/icons-material';
import { CurrentWeather, Language } from '../types/daylight.types';
import { DayFortuneCard } from './DayFortuneCard';
import { lunarDateLabel } from '../services/dayFortune';
import { commuteOutlookLine, isWeekendRest, vietnamWeekday, workdayLead } from '../services/remainingWorkLine';
import { WorkdayChase } from './WorkdayChase';
import { DaylightQuoteCard } from './DaylightQuoteCard';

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

type DaylightStage = 'before' | 'preparation' | 'morning' | 'lunch_prepare' | 'lunch_eat' | 'lunch_nap' | 'afternoon' | 'pre_finish' | 'after';

function stageBarFill(stage: DaylightStage, isAfter: boolean, dark: boolean) {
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

function compactNearRainLine(lang: Language, rainPct: number, hasRainSoon: boolean): string {
  if (lang === 'vi') {
    if (rainPct >= 70) return `Trong 1–2 giờ nữa khả năng mưa rào khá cao (${rainPct}%).`;
    if (hasRainSoon || rainPct >= 40) return `Trong 1–2 giờ nữa có thể mưa nhẹ rải rác (${rainPct}%).`;
    return 'Trong 1–2 giờ nữa trời khô, chưa thấy mưa.';
  }
  if (rainPct >= 70) return `Rain looks likely over the next 1–2 hours (${rainPct}%).`;
  if (hasRainSoon || rainPct >= 40) return `A little scattered rain is possible in the next 1–2 hours (${rainPct}%).`;
  return 'The next 1–2 hours look dry.';
}

const WORKDAY_MARKS = [
  { at: 0, vi: 'Vào ca', en: 'Start', time: '09:00' },
  { at: 30.6, vi: 'Nghỉ trưa', en: 'Lunch', time: '11:45' },
  { at: 44.4, vi: 'Dậy cống hiến', en: 'Lunch ends', time: '13:00' },
  { at: 88.9, vi: 'Nước rút', en: 'Final push', time: '17:00' },
  { at: 100, vi: 'Tan làm', en: 'Finish', time: '18:00' },
] as const;

export const DaylightHero: React.FC<DaylightHeroProps> = ({
  lang,
  isDay,
  isSkyDark,
  weather,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [currentTime, setCurrentTime] = useState(() => new Date());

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

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Use the user's intended Vietnam workday regardless of the computer's configured timezone.
  const vietnamTimeParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(currentTime);
  const hours = Number(vietnamTimeParts.find((part) => part.type === 'hour')?.value ?? 0);
  const minutes = Number(vietnamTimeParts.find((part) => part.type === 'minute')?.value ?? 0);
  const seconds = Number(vietnamTimeParts.find((part) => part.type === 'second')?.value ?? 0);
  const minutesPastMidnight = hours * 60 + minutes;
  const weekday = vietnamWeekday(currentTime);
  const isOffDay = isWeekendRest(weekday);

  // Atmosphere dark check
  const isNightByHour = hours < 6 || hours >= 18;
  const isAtmosphereDark = Boolean(isSkyDark || isDark || isNightByHour || isDay === false);

  // Workday: 09:00 (540m) to 18:00 (1080m)
  const workStartMinutes = 9 * 60; // 540
  const workEndMinutes = 18 * 60; // 1080
  const totalWorkSeconds = (workEndMinutes - workStartMinutes) * 60; // 32,400s

  let workStatus: 'before' | 'working' | 'after' | 'off';
  let workProgressPercent = 0;
  let countdownSeconds = 0;

  if (isOffDay) {
    workStatus = 'off';
    workProgressPercent = 0;
    countdownSeconds = 0;
  } else if (minutesPastMidnight < workStartMinutes) {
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

  // Lunch has three visible phases while work progress keeps its original 09:00–18:00 scale.
  const currentStage = useMemo<'before' | 'preparation' | 'morning' | 'lunch_prepare' | 'lunch_eat' | 'lunch_nap' | 'afternoon' | 'pre_finish' | 'after'>(() => {
    if (minutesPastMidnight < 8 * 60) return 'before';
    if (minutesPastMidnight < workStartMinutes) return 'preparation';
    if (minutesPastMidnight >= workEndMinutes) return 'after';
    if (minutesPastMidnight < 11 * 60 + 45) return 'morning';
    if (minutesPastMidnight < 12 * 60) return 'lunch_prepare';
    if (minutesPastMidnight < 12 * 60 + 30) return 'lunch_eat';
    if (minutesPastMidnight < 13 * 60) return 'lunch_nap';
    if (hours < 17 || (hours === 17 && minutes < 0)) return 'afternoon';
    return 'pre_finish';
  }, [minutesPastMidnight, workStartMinutes, workEndMinutes, hours, minutes]);

  // 17:30 to 18:30 daily report reminder
  const isReportWindow = (hours === 17 && minutes >= 30) || hours === 18;
  const showReportReminder = isReportWindow && !isReportDone && !isOffDay;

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

  const formattedTime = currentTime.toLocaleTimeString(lang === 'vi' ? 'vi-VN' : 'en-US', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const formattedDate = currentTime.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const formattedDateCompact = currentTime.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const lunarLabel = lunarDateLabel(currentTime);

  // Clamp the scene progress so the shared human/dog marker stays on the track.
  const mascotPositionPercent = Math.max(0, Math.min(100, workProgressPercent));
  const chaseSceneSize = 112;
  const mascotPosition = `calc(${chaseSceneSize / 2}px + ${mascotPositionPercent}% - ${mascotPositionPercent * (chaseSceneSize / 100)}px)`;

  const lead = workdayLead(lang, minutesPastMidnight, workStatus, countdownSeconds, weekday);

  const mute = isAtmosphereDark ? 'rgba(226, 232, 240, 0.78)' : '#475569';
  const ink = isAtmosphereDark ? '#f8fafc' : '#0f172a';

  return (
    <Box
      sx={{
        mb: 2,
        p: { xs: 1.6, sm: 2 },
        borderRadius: '16px',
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
          gap: 1.5,
          mb: 0.85,
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 800,
              fontSize: { xs: '1.4rem', sm: '1.7rem' },
              color: ink,
              letterSpacing: '-0.03em',
              lineHeight: 1.15,
            }}
          >
            {lead.title}{' '}
            <Box component="span" sx={{ display: 'inline-block' }}>
              {lead.icon}
            </Box>
            <Box
              component="span"
              sx={{
                display: 'block',
                mt: 0.45,
                fontSize: { xs: '0.92rem', sm: '1.02rem' },
                fontWeight: 700,
                lineHeight: 1.35,
                color: mute,
              }}
            >
              {lead.detail}
            </Box>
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
          {/* Hàng 1: Giờ đồng hồ + Nút Gieo Quẻ nằm ngang cân đối */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
            <Typography
              variant="h3"
              sx={{
                fontWeight: 800,
                fontSize: { xs: '1.6rem', sm: '1.95rem' },
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                letterSpacing: '-0.03em',
                lineHeight: 1,
                color: ink,
                fontFeatureSettings: '"tnum"',
              }}
            >
              {formattedTime}
            </Typography>
            <DayFortuneCard lang={lang} variant="badge" />
          </Box>

          {/* Hàng 2: Lịch tây + Lịch âm rút gọn tinh tế */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.7,
              flexWrap: 'nowrap',
              justifyContent: { xs: 'flex-start', sm: 'flex-end' },
            }}
            title={`${formattedDate} · Âm lịch: ${lunarLabel.vi}`}
          >
            <Typography
              variant="caption"
              sx={{
                color: mute,
                fontWeight: 650,
                fontSize: '0.78rem',
                whiteSpace: 'nowrap',
              }}
            >
              {formattedDateCompact}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                color: isAtmosphereDark ? '#fbbf24' : '#b45309',
                fontWeight: 700,
                fontSize: '0.74rem',
                px: 0.7,
                py: 0.1,
                borderRadius: '6px',
                bgcolor: isAtmosphereDark ? 'rgba(251, 191, 36, 0.12)' : 'rgba(245, 158, 11, 0.1)',
                border: `1px solid ${isAtmosphereDark ? 'rgba(251, 191, 36, 0.25)' : 'rgba(245, 158, 11, 0.25)'}`,
                whiteSpace: 'nowrap',
              }}
            >
              🌙 {lang === 'vi' ? `${lunarLabel.vi} ÂL` : lunarLabel.en}
            </Typography>
          </Box>
        </Box>
      </Box>

      {forecast && (
        <Box
          sx={{
            mb: 1,
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            gap: { xs: 0.35, sm: 2.5 },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.8, flex: 1, minWidth: 0 }}>
            <RainIcon sx={{ fontSize: '1.05rem', color: mute, mt: '2px', flexShrink: 0 }} />
            <Typography
              variant="body2"
              title={forecast.nextHourSummary[lang]}
              sx={{ fontSize: '0.82rem', fontWeight: 500, color: mute, lineHeight: 1.45 }}
            >
              {compactNearRainLine(lang, forecast.rainProbabilityNextHour, forecast.hasRainSoon)}
            </Typography>
          </Box>
          {commute && (
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.8, flex: 1, minWidth: 0 }}>
              <CommuteIcon sx={{ fontSize: '1.05rem', color: mute, mt: '2px', flexShrink: 0 }} />
              <Typography
                variant="body2"
                title={commute.advice[lang]}
                sx={{
                  fontSize: '0.82rem',
                  fontWeight: hours >= 16 ? 650 : 500,
                  color: hours >= 16 ? ink : mute,
                  lineHeight: 1.45,
                }}
              >
                {commuteOutlookLine(
                  lang,
                  minutesPastMidnight,
                  commute.temperature,
                  commute.rainProbability,
                  commute.rainProbability >= 40 || /mưa|rain|umbrella|áo mưa/i.test(`${commute.advice.vi} ${commute.advice.en}`),
                  isOffDay,
                )}
              </Typography>
            </Box>
          )}
        </Box>
      )}

      <Box sx={{ display: { xs: 'block', lg: 'none' }, mb: 1 }}>
        <DaylightQuoteCard lang={lang} variant="inline" />
      </Box>

      {!isOffDay && (
      <Box sx={{ position: 'relative', width: '100%', pt: 5.4, pb: 0.25 }}>
        <Box
          role="img"
          aria-label={lang === 'vi' ? 'Chó đuổi theo người chạy trên tiến độ ca làm' : 'Dog chasing a person along the workday progress'}
          sx={{ position: 'absolute', left: mascotPosition, top: 0, transform: 'translateX(-50%)', zIndex: 3, pointerEvents: 'none', transition: 'left 1s cubic-bezier(.22,1,.36,1)' }}
        >
          <WorkdayChase stage={currentStage} dark={isAtmosphereDark} size={chaseSceneSize} />
        </Box>

        <Box
          role="progressbar"
          aria-label={lang === 'vi' ? 'Tiến độ ca làm việc' : 'Workday progress'}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={workProgressPercent}
          aria-valuetext={lead.detail}
          sx={{
            height: 26,
            position: 'relative',
            borderRadius: 99,
            overflow: 'hidden',
            bgcolor: isAtmosphereDark ? 'rgba(255,255,255,.13)' : 'rgba(15,23,42,.09)',
            boxShadow: 'inset 0 1px 3px rgba(15,23,42,.12)',
          }}
        >
          <Box sx={{ position: 'absolute', inset: 0, width: `${workProgressPercent}%`, borderRadius: 99, overflow: 'hidden', transition: 'width 1s cubic-bezier(.22,1,.36,1)', ...stageBarFill(currentStage, workStatus === 'after', isAtmosphereDark) }} />
          {WORKDAY_MARKS.map((mark) => (
            <Box
              key={mark.time}
              sx={{
                position: 'absolute',
                left: `${mark.at}%`,
                top: '50%',
                width: 3,
                height: 14,
                borderRadius: 2,
                transform: 'translate(-50%,-50%)',
                zIndex: 1,
                bgcolor: mark.at <= workProgressPercent
                  ? 'rgba(255,255,255,.92)'
                  : (isAtmosphereDark ? 'rgba(255,255,255,.42)' : 'rgba(71,85,105,.42)'),
              }}
            />
          ))}
        </Box>

        <Box sx={{ position: 'relative', mt: 0.7, height: 34 }}>
          {WORKDAY_MARKS.map((mark, index) => {
            const prev = WORKDAY_MARKS[index - 1];
            const next = WORKDAY_MARKS[index + 1];
            const gapPrev = prev ? mark.at - prev.at : 100;
            const gapNext = next ? next.at - mark.at : 100;
            const origin: 'left' | 'center' | 'right' = index === 0
              ? 'left'
              : index === WORKDAY_MARKS.length - 1
                ? 'right'
                : gapNext < 16 && gapPrev > gapNext
                  ? 'right'
                  : gapPrev < 16 && gapNext > gapPrev
                    ? 'left'
                    : 'center';
            const nudge = origin === 'right' && gapNext < 16 ? 12 : origin === 'left' && gapPrev < 16 ? 12 : 0;
            return (
              <Box
                key={mark.time}
                sx={{
                  position: 'absolute',
                  left: nudge ? `calc(${mark.at}% ${origin === 'right' ? '-' : '+'} ${nudge}px)` : `${mark.at}%`,
                  top: 0,
                  transform: origin === 'left' ? 'none' : origin === 'right' ? 'translateX(-100%)' : 'translateX(-50%)',
                  textAlign: origin,
                  whiteSpace: 'nowrap',
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    display: 'block',
                    fontWeight: 800,
                    fontSize: { xs: '.58rem', sm: '.68rem' },
                    lineHeight: 1.25,
                    color: mark.at <= workProgressPercent
                      ? (isAtmosphereDark ? '#e2e8f0' : '#334155')
                      : (isAtmosphereDark ? '#94a3b8' : '#64748b'),
                  }}
                >
                  {lang === 'vi' ? mark.vi : mark.en}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ display: 'block', fontSize: { xs: '.55rem', sm: '.64rem' }, color: isAtmosphereDark ? '#94a3b8' : '#64748b' }}
                >
                  {mark.time}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </Box>
      )}
          {/* Daily Report Reminder Toast Banner (17:30 to 18:00, weekdays) */}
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

  );
};
