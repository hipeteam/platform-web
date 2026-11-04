import React, { useState, useEffect } from 'react';
import { Box, Typography, Chip, useTheme, Tooltip, LinearProgress } from '@mui/material';
import {
  CalendarToday as CalendarIcon,
  HourglassEmpty as HourglassIcon,
  Celebration as DoneWorkIcon,
  Coffee as CoffeeIcon,
} from '@mui/icons-material';
import { Language } from '../types/daylight.types';

interface DaylightHeroProps {
  lang: Language;
  isDay?: boolean;
  isSkyDark?: boolean;
}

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
  const minutesPastMidnight = hours * 60 + minutes;

  // Determine whether current background atmosphere is dark (nighttime, stormy, or dark theme)
  const isNightByHour = hours < 6 || hours >= 18;
  const isAtmosphereDark = isSkyDark ?? (isDark || (isDay !== undefined ? !isDay : isNightByHour));

  // Workday Progress (9h00 = 540m, 18h00 = 1080m => Total = 540m / 8 tiếng làm việc chuẩn)
  const workStartMinutes = 9 * 60; // 540
  const workEndMinutes = 18 * 60; // 1080
  const totalWorkMinutes = workEndMinutes - workStartMinutes; // 540 mins

  let workStatus: 'before' | 'working' | 'after';
  let workProgressPercent = 0;
  let remainingWorkHours = 0;
  let remainingWorkMins = 0;
  let timeToStartHours = 0;
  let timeToStartMins = 0;

  if (minutesPastMidnight < workStartMinutes) {
    workStatus = 'before';
    workProgressPercent = 0;
    const diff = workStartMinutes - minutesPastMidnight;
    timeToStartHours = Math.floor(diff / 60);
    timeToStartMins = diff % 60;
  } else if (minutesPastMidnight >= workEndMinutes) {
    workStatus = 'after';
    workProgressPercent = 100;
  } else {
    workStatus = 'working';
    const elapsedWork = minutesPastMidnight - workStartMinutes;
    workProgressPercent = Math.min(100, Math.max(0, Math.round((elapsedWork / totalWorkMinutes) * 100)));
    const remaining = workEndMinutes - minutesPastMidnight;
    remainingWorkHours = Math.floor(remaining / 60);
    remainingWorkMins = remaining % 60;
  }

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
          ? 'rgba(15, 23, 42, 0.55)'
          : 'rgba(255, 255, 255, 0.75)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: `1px solid ${
          isAtmosphereDark
            ? 'rgba(255, 255, 255, 0.16)'
            : 'rgba(255, 255, 255, 0.9)'
        }`,
        boxShadow: isAtmosphereDark
          ? '0 12px 32px -4px rgba(0, 0, 0, 0.55)'
          : '0 10px 30px -5px rgba(148, 163, 184, 0.22)',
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
              ? 'rgba(30, 41, 59, 0.85)'
              : 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(10px)',
            color: isAtmosphereDark ? '#ffffff' : theme.palette.text.primary,
            border: `1px solid ${isAtmosphereDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(203, 213, 225, 0.95)'}`,
            boxShadow: isAtmosphereDark ? '0 2px 8px rgba(0,0,0,0.3)' : '0 1px 4px rgba(0,0,0,0.06)',
          }}
        />

        {/* 8-Hour Workday Progress & Countdown (0% lúc 9h, 100% lúc 18h) */}
        {workStatus === 'before' && (
          <Tooltip
            title={
              lang === 'vi'
                ? `Ca làm việc bắt đầu lúc 09:00. Còn ${timeToStartHours > 0 ? `${timeToStartHours}h ` : ''}${timeToStartMins}p nữa bắt đầu.`
                : `Workday starts at 09:00. Starts in ${timeToStartHours > 0 ? `${timeToStartHours}h ` : ''}${timeToStartMins}m.`
            }
            arrow
          >
            <Chip
              icon={<CoffeeIcon sx={{ fontSize: '0.95rem !important', color: '#f59e0b !important' }} />}
              label={
                lang === 'vi'
                  ? `Chưa bắt đầu làm việc (0%) • Còn ${timeToStartHours > 0 ? `${timeToStartHours}h ` : ''}${timeToStartMins}p vào ca`
                  : `Work: Not Started (0%) • Starts in ${timeToStartHours > 0 ? `${timeToStartHours}h ` : ''}${timeToStartMins}m`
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

        {workStatus === 'working' && (
          <Tooltip
            title={
              lang === 'vi'
                ? `Ca làm việc 09:00 - 18:00 (Tiến độ: ${workProgressPercent}%). Đếm ngược tới 18:00 tan làm!`
                : `Working hours 09:00 - 18:00 (Progress: ${workProgressPercent}%). Countdown to 18:00 departure!`
            }
            arrow
          >
            <Chip
              icon={<HourglassIcon sx={{ fontSize: '0.95rem !important', color: '#10b981 !important' }} />}
              label={
                lang === 'vi'
                  ? `Tiến độ làm việc: ${workProgressPercent}% • ⏳ Còn ${remainingWorkHours}h ${remainingWorkMins}p nữa tan làm (18:00)`
                  : `Work Progress: ${workProgressPercent}% • ⏳ ${remainingWorkHours}h ${remainingWorkMins}m until off-work (18:00)`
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

        {workStatus === 'after' && (
          <Tooltip
            title={
              lang === 'vi'
                ? 'Đã qua 18:00! Giờ làm việc đã kết thúc 100%. Chúc bạn một buổi tối thư giãn tuyệt vời!'
                : 'Past 18:00! Workday completed 100%. Have a wonderful relaxing evening!'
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
        <Box sx={{ maxWidth: 440, mb: 2 }}>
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
              height: 6,
              borderRadius: 3,
              backgroundColor: isAtmosphereDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
              '& .MuiLinearProgress-bar': {
                borderRadius: 3,
                background: 'linear-gradient(90deg, #10b981 0%, #38bdf8 100%)',
              },
            }}
          />
        </Box>
      )}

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
            {lang === 'vi'
              ? 'Khoảnh khắc tĩnh tại để tái tạo năng lượng và mở rộng tầm nhìn.'
              : 'A serene space to refresh your perspective and breathe.'}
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
