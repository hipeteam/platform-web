import React, { useState, useEffect } from 'react';
import { Box, Typography, Chip, useTheme } from '@mui/material';
import { AccessTime as ClockIcon, CalendarToday as CalendarIcon } from '@mui/icons-material';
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

  // Calculate day progress percentage (0 - 100%)
  const minutesPast = currentTime.getHours() * 60 + currentTime.getMinutes();
  const dayProgressPercent = Math.round((minutesPast / 1440) * 100);

  return (
    <Box sx={{ mb: 4 }}>
      {/* Date & Day Progress Tag */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mb: 1.5 }}>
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
