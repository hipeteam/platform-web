import React from 'react';
import { Card, CardContent, Typography, Box, useTheme, Chip } from '@mui/material';
import { DarkMode as MoonIcon } from '@mui/icons-material';
import { MoonInfo, Language } from '../types/daylight.types';

interface MoonPhaseCardProps {
  moon: MoonInfo;
  lang: Language;
}

export const MoonPhaseCard: React.FC<MoonPhaseCardProps> = ({ moon, lang }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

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
            <MoonIcon sx={{ color: '#818cf8', fontSize: '1.3rem' }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
              {lang === 'vi' ? 'Thiên văn & Mặt trăng' : 'Astronomy & Moon'}
            </Typography>
          </Box>
          <Chip
            label={`${moon.illumination}% ${lang === 'vi' ? 'chiếu sáng' : 'illumination'}`}
            size="small"
            sx={{
              fontWeight: 700,
              fontSize: '0.72rem',
              bgcolor: isDark ? 'rgba(129, 140, 248, 0.2)' : '#e0e7ff',
              color: isDark ? '#c7d2fe' : '#4338ca',
            }}
          />
        </Box>

        {/* Big Moon Phase display */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, my: 1.5 }}>
          <Box
            sx={{
              fontSize: '3.6rem',
              lineHeight: 1,
              filter: 'drop-shadow(0 4px 12px rgba(129, 140, 248, 0.35))',
            }}
          >
            {moon.phaseIcon}
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a' }}>
              {moon.phaseName[lang]}
            </Typography>
            <Typography variant="caption" sx={{ color: isDark ? '#e2e8f0' : '#334155', display: 'block', mt: 0.3 }}>
              {lang === 'vi'
                ? 'Chu kỳ giao hội 29.53 ngày'
                : 'Synodic orbital lunar cycle'}
            </Typography>
          </Box>
        </Box>

        {/* Footer info */}
        <Box
          sx={{
            pt: 2,
            borderTop: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(226, 232, 240, 0.8)'}`,
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <Typography variant="caption" sx={{ color: isDark ? '#e2e8f0' : '#334155' }}>
            {lang === 'vi' ? 'Quan sát bầu trời' : 'Sky Observation'}
          </Typography>
          <Typography variant="caption" sx={{ fontWeight: 600, color: isDark ? '#c7d2fe' : '#4f46e5' }}>
            {moon.illumination > 75
              ? lang === 'vi' ? 'Đêm trăng sáng rõ' : 'Bright moonlit night'
              : lang === 'vi' ? 'Thích hợp ngắm sao' : 'Ideal for stargazing'}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
};
