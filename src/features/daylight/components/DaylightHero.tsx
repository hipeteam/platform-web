import { useState, useEffect, useMemo } from 'react';
import { Box, Typography, useTheme } from '@mui/material';
import {
  Umbrella as RainIcon,
  DirectionsBike as CommuteIcon,
} from '@mui/icons-material';
import type { CurrentWeather, Language } from '../types/daylight.types';
import { DayFortuneCard } from './DayFortuneCard';
import { lunarDateLabel } from '../services/dayFortune';
import {
  commuteOutlookLine,
  isWeekendRest,
  vietnamWeekday,
  workdayLead,
} from '../services/remainingWorkLine';
import { DaylightQuoteCard } from './DaylightQuoteCard';
import {
  VIRAL_STATUS_PHRASES,
  compactNearRainLine,
  resolveDaylightStage,
} from './hero/daylightHeroUtils';
import { DaylightMascotStage } from './hero/DaylightMascotStage';
import { DaylightReportBanner } from './hero/DaylightReportBanner';
import { semantic, text } from '@/lib/design-tokens';

export { VIRAL_STATUS_PHRASES };

interface DaylightHeroProps {
  lang: Language;
  isDay?: boolean;
  isSkyDark?: boolean;
  weather?: CurrentWeather;
}

const WORK_START_MINUTES = 9 * 60; // 540
const WORK_END_MINUTES = 18 * 60; // 1080
const TOTAL_WORK_SECONDS = (WORK_END_MINUTES - WORK_START_MINUTES) * 60; // 32,400s

export const DaylightHero: React.FC<DaylightHeroProps> = ({
  lang,
  isDay,
  isSkyDark,
  weather,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [currentTime, setCurrentTime] = useState(() => new Date());

  // Daily Report Reminder (17:30 to 18:30 if not done yet today)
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

  const isNightByHour = hours < 6 || hours >= 18;
  const isAtmosphereDark = Boolean(isSkyDark || isDark || isNightByHour || isDay === false);
  const mode = isAtmosphereDark ? 'dark' : 'light';

  let workStatus: 'before' | 'working' | 'after' | 'off';
  let workProgressPercent = 0;
  let countdownSeconds = 0;

  if (isOffDay) {
    workStatus = 'off';
  } else if (minutesPastMidnight < WORK_START_MINUTES) {
    workStatus = 'before';
    const startSec = WORK_START_MINUTES * 60;
    const currentSec = minutesPastMidnight * 60 + seconds;
    countdownSeconds = Math.max(0, startSec - currentSec);
  } else if (minutesPastMidnight >= WORK_END_MINUTES) {
    workStatus = 'after';
    workProgressPercent = 100;
  } else {
    workStatus = 'working';
    const elapsedSec = (minutesPastMidnight - WORK_START_MINUTES) * 60 + seconds;
    workProgressPercent = Math.min(100, Math.max(0, Math.round((elapsedSec / TOTAL_WORK_SECONDS) * 100)));
    const endSec = WORK_END_MINUTES * 60;
    const currentSec = minutesPastMidnight * 60 + seconds;
    countdownSeconds = Math.max(0, endSec - currentSec);
  }

  const currentStage = useMemo(
    () => resolveDaylightStage(minutesPastMidnight, WORK_START_MINUTES, WORK_END_MINUTES),
    [minutesPastMidnight],
  );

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
  const lead = workdayLead(lang, minutesPastMidnight, workStatus, countdownSeconds, weekday);

  const mute = text('secondary', mode);
  const ink = text('primary', mode);
  const lunarWarn = semantic('warning', mode);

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
          isAtmosphereDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.95)'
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
                color: lunarWarn.text,
                fontWeight: 700,
                fontSize: '0.74rem',
                px: 0.7,
                py: 0.1,
                borderRadius: '6px',
                bgcolor: lunarWarn.bg,
                border: `1px solid ${lunarWarn.border}`,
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
        <DaylightMascotStage
          lang={lang}
          currentStage={currentStage}
          isAfter={workStatus === 'after'}
          isAtmosphereDark={isAtmosphereDark}
          workProgressPercent={workProgressPercent}
          detailText={lead.detail}
        />
      )}

      {showReportReminder && (
        <DaylightReportBanner
          lang={lang}
          isAtmosphereDark={isAtmosphereDark}
          onAction={handleReportAction}
        />
      )}
    </Box>
  );
};
