import React from 'react';
import { Card, CardContent, Typography, Box, useTheme, Chip } from '@mui/material';
import {
  WbSunny as SunIcon,
  WbTwilight as TwilightIcon,
  NightsStay as NightIcon,
} from '@mui/icons-material';
import { SolarTimes, Language } from '../types/daylight.types';

interface SunOrbitVisualizerProps {
  solar: SolarTimes;
  lang: Language;
}

export const SunOrbitVisualizer: React.FC<SunOrbitVisualizerProps> = ({ solar, lang }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const formatTime = (date: Date) =>
    date.toLocaleTimeString(lang === 'vi' ? 'vi-VN' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

  // Calculate coordinates on an SVG arc (width: 320, height: 140)
  // Arc path: from (20, 120) curved up to (160, 20) down to (300, 120)
  const progress = Math.max(0, Math.min(1, solar.dayProgress));
  // Parametric quadratic bezier curve estimation
  const t = progress;
  const p0 = { x: 30, y: 120 };
  const p1 = { x: 160, y: 15 };
  const p2 = { x: 290, y: 120 };

  const sunX = (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x;
  const sunY = (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y;

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: '20px',
        backgroundColor: isDark ? 'rgba(17, 27, 46, 0.78)' : 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.8)'}`,
        boxShadow: isDark
          ? '0 10px 30px -5px rgba(0, 0, 0, 0.5)'
          : '0 8px 25px -4px rgba(148, 163, 184, 0.15)',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <SunIcon sx={{ color: '#f59e0b', fontSize: '1.3rem' }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
              {lang === 'vi' ? 'Quỹ đạo Mặt trời' : 'Solar Trajectory'}
            </Typography>
          </Box>
          <Chip
            icon={solar.isDaylight ? <TwilightIcon sx={{ fontSize: '0.9rem !important' }} /> : <NightIcon sx={{ fontSize: '0.9rem !important' }} />}
            label={
              solar.isDaylight
                ? lang === 'vi'
                  ? `Còn ${Math.floor(solar.remainingDaylightMinutes / 60)}h ${solar.remainingDaylightMinutes % 60}p tới hoàng hôn`
                  : `${Math.floor(solar.remainingDaylightMinutes / 60)}h ${solar.remainingDaylightMinutes % 60}m until sunset`
                : lang === 'vi'
                ? 'Trời tối (Mặt trời đã lặn)'
                : 'Nighttime (Sun has set)'
            }
            size="small"
            sx={{
              fontWeight: 700,
              fontSize: '0.72rem',
              bgcolor: solar.isDaylight ? (isDark ? 'rgba(245, 158, 11, 0.2)' : '#fef3c7') : isDark ? 'rgba(99, 102, 241, 0.2)' : '#e0e7ff',
              color: solar.isDaylight ? '#d97706' : isDark ? '#a5b4fc' : '#4338ca',
            }}
          />
        </Box>

        {/* Orbit Arc SVG Visualization */}
        <Box sx={{ width: '100%', height: 140, position: 'relative', my: 1 }}>
          <svg viewBox="0 0 320 140" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
            <defs>
              <linearGradient id="orbitLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.4" />
                <stop offset="50%" stopColor="#fbbf24" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#ea580c" stopOpacity="0.4" />
              </linearGradient>
            </defs>

            {/* Dotted Orbit Arc */}
            <path
              d="M 30,120 Q 160,15 290,120"
              fill="none"
              stroke={isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(0, 0, 0, 0.12)'}
              strokeWidth="2.5"
              strokeDasharray="4 4"
            />

            {/* Traveled Arc */}
            {solar.isDaylight && (
              <path
                d={`M 30,120 Q ${(30 + sunX) / 2},${(120 + sunY) / 2} ${sunX},${sunY}`}
                fill="none"
                stroke="url(#orbitLineGrad)"
                strokeWidth="3.5"
              />
            )}

            {/* Horizon Base Line */}
            <line
              x1="10"
              y1="120"
              x2="310"
              y2="120"
              stroke={isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.08)'}
              strokeWidth="1.5"
            />

            {/* Sun Body Point */}
            {solar.isDaylight ? (
              <g transform={`translate(${sunX}, ${sunY})`}>
                <circle r="14" fill="rgba(245, 158, 11, 0.25)" />
                <circle r="9" fill="#f59e0b" />
                <circle r="6" fill="#fef08a" />
              </g>
            ) : (
              <g transform="translate(160, 120)">
                <circle r="8" fill={isDark ? '#64748b' : isDark ? '#e2e8f0' : '#334155'} opacity="0.5" />
              </g>
            )}

            {/* Sunrise Point Marker */}
            <circle cx="30" cy="120" r="4" fill="#fbbf24" />
            {/* Sunset Point Marker */}
            <circle cx="290" cy="120" r="4" fill="#ea580c" />
          </svg>
        </Box>

        {/* Timestamps Footer */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
          <Box>
            <Typography variant="caption" sx={{ color: isDark ? '#e2e8f0' : '#334155', display: 'block' }}>
              {lang === 'vi' ? 'Bình minh' : 'Sunrise'}
            </Typography>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
              {formatTime(solar.sunrise)}
            </Typography>
          </Box>

          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="caption" sx={{ color: isDark ? '#e2e8f0' : '#334155', display: 'block' }}>
              {lang === 'vi' ? 'Thiên đỉnh' : 'Solar Noon'}
            </Typography>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
              {formatTime(solar.solarNoon)}
            </Typography>
          </Box>

          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="caption" sx={{ color: isDark ? '#e2e8f0' : '#334155', display: 'block' }}>
              {lang === 'vi' ? 'Hoàng hôn' : 'Sunset'}
            </Typography>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
              {formatTime(solar.sunset)}
            </Typography>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
};
