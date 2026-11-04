import React, { useState, useEffect } from 'react';
import { Box, Typography, Chip, useTheme, Tooltip, LinearProgress } from '@mui/material';
import {
  AccessTime as ClockIcon,
  CalendarToday as CalendarIcon,
  HourglassEmpty as HourglassIcon,
  WorkOutline as WorkIcon,
  Celebration as DoneWorkIcon,
  Coffee as CoffeeIcon,
} from '@mui/icons-material';
import { Language } from '../types/daylight.types';

interface DaylightHeroProps {
  lang: Language;
}

export const DaylightHero: React.FC<DaylightHeroProps> = ({ lang }) => {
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

  // 1. Day Progress (0h to 24h = 1440 minutes)
  const dayProgressPercent = Math.round((minutesPastMidnight / 1440) * 100);

  // 2. Workday Progress (9h00 = 540m, 18h00 = 1080m => Total = 540m)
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
    <Box sx={{ mb: 4 }}>
      {/* Date & Progress Tags */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, flexWrap: 'wrap', mb: 1.5 }}>
        {/* Calendar Chip */}
        <Chip
          icon={<CalendarIcon sx={{ fontSize: '0.95rem !important' }} />}
          label={formattedDate}
          size="small"
          sx={{
            fontWeight: 600,
            fontSize: '0.8rem',
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.75)',
            backdropFilter: 'blur(10px)',
            color: isDark ? '#ffffff' : theme.palette.text.primary,
            border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(203, 213, 225, 0.8)'}`,
          }}
        />

        {/* 24-Hour Day Progress Chip */}
        <Tooltip
          title={
            lang === 'vi'
              ? 'Tiến độ 24 giờ trong ngày (tính từ 00:00 đến 23:59)'
              : '24-hour day completion (from 00:00 to 23:59)'
          }
          arrow
        >
          <Chip
            icon={<ClockIcon sx={{ fontSize: '0.95rem !important' }} />}
            label={`${lang === 'vi' ? 'Tiến độ ngày' : 'Day Progress'}: ${dayProgressPercent}%`}
            size="small"
            sx={{
              fontWeight: 600,
              fontSize: '0.8rem',
              backgroundColor: isDark ? 'rgba(96, 165, 250, 0.2)' : 'rgba(62, 91, 163, 0.12)',
              color: isDark ? '#93c5fd' : '#2563eb',
              border: `1px solid ${isDark ? 'rgba(96, 165, 250, 0.35)' : 'rgba(62, 91, 163, 0.2)'}`,
            }}
          />
        </Tooltip>

        {/* 8-Hour Workday Progress & Countdown */}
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
                  ? `Giờ làm: Chưa bắt đầu (0%) • Còn ${timeToStartHours > 0 ? `${timeToStartHours}h ` : ''}${timeToStartMins}p vào ca`
                  : `Work: Not Started (0%) • Starts in ${timeToStartHours > 0 ? `${timeToStartHours}h ` : ''}${timeToStartMins}m`
              }
              size="small"
              sx={{
                fontWeight: 700,
                fontSize: '0.8rem',
                backgroundColor: isDark ? 'rgba(245, 158, 11, 0.18)' : '#fef3c7',
                color: isDark ? '#fbbf24' : '#b45309',
                border: `1px solid ${isDark ? 'rgba(245, 158, 11, 0.35)' : 'rgba(217, 119, 6, 0.3)'}`,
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
                  ? `Giờ làm: ${workProgressPercent}% • ⏳ Còn ${remainingWorkHours}h ${remainingWorkMins}p nữa tan làm`
                  : `Work: ${workProgressPercent}% • ⏳ ${remainingWorkHours}h ${remainingWorkMins}m until off-work`
              }
              size="small"
              sx={{
                fontWeight: 700,
                fontSize: '0.8rem',
                backgroundColor: isDark ? 'rgba(16, 185, 129, 0.2)' : '#dcfce7',
                color: isDark ? '#34d399' : '#047857',
                border: `1px solid ${isDark ? 'rgba(16, 185, 129, 0.4)' : 'rgba(5, 150, 105, 0.3)'}`,
                boxShadow: isDark ? '0 0 10px rgba(16, 185, 129, 0.15)' : '0 2px 6px rgba(16, 185, 129, 0.12)',
              }}
            />
          </Tooltip>
        )}

        {workStatus === 'after' && (
          <Tooltip
            title={
              lang === 'vi'
                ? 'Đã qua 18:00! Giờ làm việc đã hoàn tất 100%. Chúc bạn một buổi tối thư giãn tuyệt vời!'
                : 'Past 18:00! Workday 100% completed. Have a wonderful relaxing evening!'
            }
            arrow
          >
            <Chip
              icon={<DoneWorkIcon sx={{ fontSize: '0.95rem !important', color: '#a855f7 !important' }} />}
              label={
                lang === 'vi'
                  ? 'Đã tan làm (100%) • Chúc bạn buổi tối vui vẻ! 🎉'
                  : 'Off-Work (100%) • Enjoy your evening! 🎉'
              }
              size="small"
              sx={{
                fontWeight: 700,
                fontSize: '0.8rem',
                backgroundColor: isDark ? 'rgba(168, 85, 247, 0.2)' : '#f3e8ff',
                color: isDark ? '#c084fc' : '#7e22ce',
                border: `1px solid ${isDark ? 'rgba(168, 85, 247, 0.35)' : 'rgba(147, 51, 234, 0.25)'}`,
              }}
            />
          </Tooltip>
        )}
      </Box>

      {/* Mini Visual Workday Progress Bar during active work hours */}
      {workStatus === 'working' && (
        <Box sx={{ maxWidth: 420, mb: 1.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
            <Typography variant="caption" sx={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: '0.72rem', fontWeight: 600 }}>
              09:00 {lang === 'vi' ? 'Vào ca' : 'Start'}
            </Typography>
            <Typography variant="caption" sx={{ color: isDark ? '#34d399' : '#059669', fontSize: '0.75rem', fontWeight: 700 }}>
              {lang === 'vi' ? `Đã hoàn thành ${workProgressPercent}% ca làm` : `${workProgressPercent}% completed`}
            </Typography>
            <Typography variant="caption" sx={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: '0.72rem', fontWeight: 600 }}>
              18:00 {lang === 'vi' ? 'Tan làm' : 'End'}
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={workProgressPercent}
            sx={{
              height: 6,
              borderRadius: 3,
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)',
              '& .MuiLinearProgress-bar': {
                borderRadius: 3,
                background: 'linear-gradient(90deg, #10b981 0%, #3b82f6 100%)',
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
              fontWeight: 700,
              fontSize: { xs: '1.4rem', sm: '1.8rem', md: '2.1rem' },
              color: isDark ? '#ffffff' : theme.palette.text.primary,
              letterSpacing: '-0.02em',
              mb: 0.5,
            }}
          >
            {getGreeting()} ✨
          </Typography>
          <Typography
            variant="body1"
            sx={{
              color: isDark ? '#f1f5f9' : '#1e293b',
              fontSize: { xs: '0.9rem', md: '1rem' },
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
            color: isDark ? '#ffffff' : theme.palette.text.primary,
            fontFeatureSettings: '"tnum"',
            textShadow: isDark
              ? '0 4px 20px rgba(0, 0, 0, 0.6)'
              : '0 4px 20px rgba(148, 163, 184, 0.25)',
          }}
        >
          {formattedTime}
        </Typography>
      </Box>
    </Box>
  );
};
