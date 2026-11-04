import React from 'react';
import { Card, CardContent, Typography, Box, useTheme, Chip, IconButton, Tooltip } from '@mui/material';
import {
  Air as WindIcon,
  WaterDrop as HumidityIcon,
  WbSunny as UvIcon,
  Refresh as RefreshIcon,
  LocationOn as LocationIcon,
  EditLocationAlt as ChangeLocationIcon,
  DirectionsBike as CommuteIcon,
  Umbrella as RainIcon,
  InfoOutlined as InfoIcon,
} from '@mui/icons-material';
import { CurrentWeather, Language } from '../types/daylight.types';

interface WeatherCardProps {
  weather: CurrentWeather;
  lang: Language;
  onRefresh?: () => void;
  onOpenLocationPicker?: () => void;
  isLoading?: boolean;
}

export const WeatherCard: React.FC<WeatherCardProps> = ({
  weather,
  lang,
  onRefresh,
  onOpenLocationPicker,
  isLoading,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const forecast = weather.forecast;
  const commute = forecast?.commuteForecast;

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
        {/* Header with Location & Refresh & Change Location */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Box
            onClick={onOpenLocationPicker}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.8,
              cursor: 'pointer',
              p: 0.5,
              borderRadius: '8px',
              transition: 'all 0.2s ease',
              '&:hover': {
                bgcolor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
              },
            }}
          >
            <LocationIcon sx={{ color: '#0d9488', fontSize: '1.25rem' }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
              {weather.locationName}
            </Typography>
            <Tooltip title={lang === 'vi' ? 'Đổi vị trí / Bật GPS' : 'Change Location / GPS'}>
              <ChangeLocationIcon sx={{ fontSize: '1rem', color: theme.palette.text.secondary }} />
            </Tooltip>
            <Chip
              label={lang === 'vi' ? 'Trực tiếp' : 'Live'}
              size="small"
              sx={{
                fontWeight: 700,
                fontSize: '0.65rem',
                height: 20,
                bgcolor: isDark ? 'rgba(16, 185, 129, 0.2)' : '#dcfce7',
                color: '#10b981',
              }}
            />
          </Box>

          <Tooltip title={lang === 'vi' ? 'Làm mới thời tiết' : 'Refresh Weather'}>
            <IconButton
              size="small"
              onClick={onRefresh}
              disabled={isLoading}
              sx={{ color: isDark ? '#e2e8f0' : '#334155' }}
            >
              <RefreshIcon sx={{ fontSize: '1.1rem' }} />
            </IconButton>
          </Tooltip>
        </Box>

        {/* Temperature & Condition Text */}
        <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', my: 1.5 }}>
          <Box>
            <Typography
              variant="h2"
              sx={{
                fontWeight: 800,
                fontSize: { xs: '2.8rem', sm: '3.4rem' },
                lineHeight: 1,
                color: isDark ? '#ffffff' : '#0f172a',
                fontFeatureSettings: '"tnum"',
              }}
            >
              {weather.temperature}°C
            </Typography>
            <Typography
              variant="body2"
              sx={{
                color: isDark ? '#e2e8f0' : '#334155',
                mt: 0.5,
              }}
            >
              {lang === 'vi' ? 'Cảm nhận như' : 'Feels like'} {weather.feelsLike}°C
            </Typography>
          </Box>

          <Box sx={{ textAlign: 'right' }}>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 700,
                color: isDark ? '#5eead4' : '#0d9488',
                fontSize: '1rem',
              }}
            >
              {weather.conditionText[lang]}
            </Typography>
            <Typography variant="caption" sx={{ color: isDark ? '#e2e8f0' : '#334155', display: 'block' }}>
              {lang === 'vi' ? 'Cập nhật' : 'Updated'}: {weather.lastUpdated}
            </Typography>
          </Box>
        </Box>

        {/* 3 Metric Pills */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 1.2,
            mt: 2,
            pt: 2,
            borderTop: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(226, 232, 240, 0.8)'}`,
          }}
        >
          <Box sx={{ textAlign: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.4, mb: 0.3 }}>
              <HumidityIcon sx={{ fontSize: '0.95rem', color: '#38bdf8' }} />
              <Typography variant="caption" sx={{ color: isDark ? '#e2e8f0' : '#334155' }}>
                {lang === 'vi' ? 'Độ ẩm' : 'Humidity'}
              </Typography>
            </Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
              {weather.humidity}%
            </Typography>
          </Box>

          <Box sx={{ textAlign: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.4, mb: 0.3 }}>
              <WindIcon sx={{ fontSize: '0.95rem', color: '#818cf8' }} />
              <Typography variant="caption" sx={{ color: isDark ? '#e2e8f0' : '#334155' }}>
                {lang === 'vi' ? 'Gió' : 'Wind'}
              </Typography>
            </Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
              {weather.windSpeed} km/h
            </Typography>
          </Box>

          <Box sx={{ textAlign: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.4, mb: 0.3 }}>
              <UvIcon sx={{ fontSize: '0.95rem', color: '#f59e0b' }} />
              <Typography variant="caption" sx={{ color: isDark ? '#e2e8f0' : '#334155' }}>
                {lang === 'vi' ? 'Chỉ số UV' : 'UV Index'}
              </Typography>
            </Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a' }}>
              {weather.uvIndex}
            </Typography>
          </Box>
        </Box>

        {/* Short-Term & Commute Forecast Box */}
        {forecast && (
          <Box
            sx={{
              mt: 2.2,
              pt: 2,
              borderTop: `1px dashed ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(203, 213, 225, 0.8)'}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 1.2,
            }}
          >
            {/* 1. Next 1-2 Hours Quick Forecast */}
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                p: 1.2,
                borderRadius: '12px',
                bgcolor: forecast.hasRainSoon
                  ? isDark
                    ? 'rgba(56, 189, 248, 0.12)'
                    : '#e0f2fe'
                  : isDark
                  ? 'rgba(255, 255, 255, 0.04)'
                  : '#f8fafc',
                border: `1px solid ${
                  forecast.hasRainSoon
                    ? isDark
                      ? 'rgba(56, 189, 248, 0.3)'
                      : 'rgba(56, 189, 248, 0.3)'
                    : isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : 'rgba(226, 232, 240, 0.8)'
                }`,
              }}
            >
              <RainIcon
                sx={{
                  fontSize: '1.2rem',
                  color: forecast.hasRainSoon ? '#0284c7' : isDark ? '#94a3b8' : '#64748b',
                }}
              />
              <Box sx={{ flex: 1 }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: isDark ? '#38bdf8' : '#0369a1', display: 'block' }}>
                  {lang === 'vi' ? 'Dự báo ngắn 1-2 giờ tới:' : 'Next 1-2 Hours Forecast:'}
                </Typography>
                <Typography variant="body2" sx={{ fontSize: '0.8rem', color: isDark ? '#f1f5f9' : '#1e293b' }}>
                  {forecast.nextHourSummary[lang]}
                </Typography>
              </Box>
            </Box>

            {/* 2. Commute Forecast (18:00 Off-work) */}
            {commute && (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 1.2,
                  p: 1.2,
                  borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(99, 102, 241, 0.12)' : '#eef2ff',
                  border: `1px solid ${isDark ? 'rgba(99, 102, 241, 0.28)' : 'rgba(199, 210, 254, 0.9)'}`,
                }}
              >
                <CommuteIcon sx={{ fontSize: '1.3rem', color: '#6366f1', mt: 0.2 }} />
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', mb: 0.3 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 800,
                        color: isDark ? '#818cf8' : '#4f46e5',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      {lang === 'vi' ? 'Thời tiết lúc 18h tan làm:' : '18:00 Commute Forecast:'}
                    </Typography>
                    <Chip
                      size="small"
                      label={`${commute.temperature}°C • ${commute.conditionText[lang]} (Mưa ${commute.rainProbability}%)`}
                      sx={{
                        height: 20,
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        bgcolor: isDark ? 'rgba(99, 102, 241, 0.25)' : '#e0e7ff',
                        color: isDark ? '#c7d2fe' : '#4338ca',
                      }}
                    />
                  </Box>
                  <Typography variant="body2" sx={{ fontSize: '0.8rem', color: isDark ? '#e2e8f0' : '#334155', lineHeight: 1.4 }}>
                    {commute.advice[lang]}
                  </Typography>
                </Box>
              </Box>
            )}
          </Box>
        )}
      </CardContent>
    </Card>
  );
};
