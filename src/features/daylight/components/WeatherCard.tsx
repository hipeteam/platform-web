import { useState } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  useTheme,
  Chip,
  IconButton,
  Tooltip,
  Skeleton,
} from '@mui/material';
import {
  Air as WindIcon,
  WaterDrop as HumidityIcon,
  WbSunny as UvIcon,
  Refresh as RefreshIcon,
  LocationOn as LocationIcon,
  KeyboardArrowDown as ArrowDownIcon,
  KeyboardArrowUp as ArrowUpIcon,
  AccessTime as HourlyIcon,
  CalendarMonth as DailyIcon,
} from '@mui/icons-material';
import { CurrentWeather, Language, WeatherConditionCode } from '../types/daylight.types';
import { semantic, text } from '@/lib/design-tokens';

interface WeatherCardProps {
  weather?: CurrentWeather;
  lang: Language;
  onRefresh?: () => void;
  onOpenLocationPicker?: () => void;
  isLoading?: boolean;
  locationLabel?: string;
  goalsCount?: number;
}

const CONDITION_EMOJIS: Record<WeatherConditionCode, string> = {
  CLEAR: '☀️',
  PARTLY_CLOUDY: '⛅',
  CLOUDY: '☁️',
  FOG: '🌫️',
  RAIN: '🌧️',
  HEAVY_RAIN: '⛈️',
  THUNDERSTORM: '🌩️',
  SNOW: '❄️',
};

const CONDITION_NAMES: Record<WeatherConditionCode, { vi: string; en: string }> = {
  CLEAR: { vi: 'Trời quang', en: 'Clear' },
  PARTLY_CLOUDY: { vi: 'Ít mây', en: 'Partly Cloudy' },
  CLOUDY: { vi: 'Nhiều mây', en: 'Cloudy' },
  FOG: { vi: 'Sương mù', en: 'Fog' },
  RAIN: { vi: 'Có mưa', en: 'Rain' },
  HEAVY_RAIN: { vi: 'Mưa to', en: 'Heavy Rain' },
  THUNDERSTORM: { vi: 'Dông bão', en: 'Thunderstorm' },
  SNOW: { vi: 'Tuyết', en: 'Snow' },
};

export const WeatherCard: React.FC<WeatherCardProps> = ({
  weather,
  lang,
  onRefresh,
  onOpenLocationPicker,
  isLoading,
  locationLabel,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const forecast = weather?.forecast;
  const hourly = forecast?.hourlyItems ?? [];
  const daily = forecast?.dailyItems ?? [];

  // Determine min and max for daily bar width
  const allMins = daily.map((d) => d.tempMin);
  const allMaxs = daily.map((d) => d.tempMax);
  const minTemp = allMins.length > 0 ? Math.min(...allMins) : 22;
  const maxTemp = allMaxs.length > 0 ? Math.max(...allMaxs) : 36;
  const tempSpan = Math.max(1, maxTemp - minTemp);

  // User toggleable collapse / expand for daily forecast
  const [isExpanded, setIsExpanded] = useState<boolean>(() => {
    try {
      return localStorage.getItem('daylight-weather-expanded') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleExpand = () => {
    setIsExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('daylight-weather-expanded', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const visibleDays = isExpanded ? daily : daily.slice(0, 3);

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: '16px',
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
        transition: 'all 0.3s ease',
      }}
    >
      <CardContent
        sx={{
          p: { xs: 2, sm: 2.2 },
          '&:last-child': { pb: { xs: 2, sm: 2.2 } },
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 1.6,
        }}
      >
        {/* 1. Top Header: Location, Live Tag, Refresh */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'nowrap', gap: 1 }}>
          <Tooltip
            title={
              lang === 'vi'
                ? 'Bấm để đổi phường/quận hoặc lấy tọa độ GPS vệ tinh'
                : 'Click to switch ward/district or use satellite GPS'
            }
            arrow
          >
            <Box
              role="button"
              tabIndex={0}
              onClick={onOpenLocationPicker}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpenLocationPicker?.()}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.8,
                cursor: 'pointer',
                px: 1.4,
                py: 0.65,
                borderRadius: '12px',
                bgcolor: isDark ? 'rgba(13, 148, 136, 0.15)' : 'rgba(13, 148, 136, 0.08)',
                border: `1px solid ${isDark ? 'rgba(45, 212, 191, 0.35)' : 'rgba(13, 148, 136, 0.25)'}`,
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                minWidth: 0,
                '&:hover': {
                  transform: 'translateY(-1px)',
                  bgcolor: isDark ? 'rgba(13, 148, 136, 0.25)' : 'rgba(13, 148, 136, 0.15)',
                  borderColor: isDark ? '#2dd4bf' : '#0d9488',
                  boxShadow: '0 2px 10px rgba(13, 148, 136, 0.2)',
                },
              }}
            >
              <LocationIcon sx={{ color: isDark ? '#2dd4bf' : '#0d9488', fontSize: '1.2rem', flexShrink: 0 }} />
              <Typography
                variant="subtitle2"
                noWrap
                sx={{
                  fontWeight: 800,
                  color: isDark ? '#ffffff' : '#0f172a',
                  fontSize: { xs: '0.85rem', sm: '0.92rem' },
                }}
              >
                {weather?.locationName || locationLabel || (lang === 'vi' ? 'Đang xác định vị trí' : 'Locating…')}
              </Typography>
              <ArrowDownIcon
                sx={{
                  fontSize: '1.05rem',
                  color: isDark ? '#2dd4bf' : '#0d9488',
                  opacity: 0.8,
                  flexShrink: 0,
                }}
              />
              <Chip
                label={
                  weather
                    ? lang === 'vi'
                      ? 'Trực tiếp'
                      : 'Live'
                    : lang === 'vi'
                      ? 'Đang tải'
                      : 'Loading'
                }
                size="small"
                sx={{
                  fontWeight: 800,
                  fontSize: '0.65rem',
                  height: 20,
                  flexShrink: 0,
                  bgcolor: semantic('success', isDark ? 'dark' : 'light').bg,
                  color: semantic('success', isDark ? 'dark' : 'light').text,
                  border: `1px solid ${semantic('success', isDark ? 'dark' : 'light').border}`,
                }}
              />
            </Box>
          </Tooltip>

          <Tooltip title={lang === 'vi' ? 'Làm mới thời tiết' : 'Refresh Weather'} describeChild>
            <span>
            <IconButton
              size="small"
              aria-label={lang === 'vi' ? 'Làm mới thời tiết' : 'Refresh Weather'}
              onClick={onRefresh}
              disabled={isLoading}
              sx={{
                color: isDark ? '#e2e8f0' : '#334155',
                bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)',
                flexShrink: 0,
              }}
            >
              <RefreshIcon sx={{ fontSize: '1.1rem' }} />
            </IconButton>
            </span>
          </Tooltip>
        </Box>

        {/* 2. Current Weather Overview Banner */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 2,
            p: 1.8,
            borderRadius: '16px',
            bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(241, 245, 249, 0.7)',
            border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(226, 232, 240, 0.8)'}`,
          }}
        >
          {!weather ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.8, width: '100%' }}>
              <Skeleton variant="rounded" width={92} height={52} />
              <Box sx={{ flex: 1 }}>
                <Skeleton width="48%" height={22} />
                <Skeleton width="36%" height={16} />
              </Box>
            </Box>
          ) : (
          <>
          {/* Temperature & Condition */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.8 }}>
            <Typography
              variant="h2"
              sx={{
                fontWeight: 900,
                fontSize: { xs: '2.6rem', sm: '3.2rem' },
                lineHeight: 1,
                color: isDark ? '#ffffff' : '#0f172a',
                fontFeatureSettings: '"tnum"',
              }}
            >
              {weather.temperature}°C
            </Typography>
            <Box>
              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: 800,
                  color: isDark ? '#5eead4' : '#0f766e',
                  fontSize: '1rem',
                  lineHeight: 1.2,
                }}
              >
                {weather.conditionText[lang]}
              </Typography>
              <Typography variant="caption" sx={{ color: text('muted', isDark ? 'dark' : 'light'), fontWeight: 600 }}>
                {lang === 'vi' ? 'Cảm nhận như' : 'Feels like'} {weather.feelsLike}°C
              </Typography>
            </Box>
          </Box>

          {/* 3 Compact Metrics: Humidity, Wind, UV */}
          <Box sx={{ display: 'flex', gap: { xs: 1.5, sm: 2.2 }, flexWrap: 'wrap' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.7 }}>
              <HumidityIcon sx={{ fontSize: '1.15rem', color: semantic('info', isDark ? 'dark' : 'light').text }} />
              <Box>
                <Typography variant="caption" sx={{ color: text('muted', isDark ? 'dark' : 'light'), display: 'block', fontSize: '0.68rem', lineHeight: 1.1 }}>
                  {lang === 'vi' ? 'Độ ẩm' : 'Humidity'}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 800, color: text('primary', isDark ? 'dark' : 'light'), fontSize: '0.85rem' }}>
                  {weather.humidity}%
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.7 }}>
              <WindIcon sx={{ fontSize: '1.15rem', color: '#818cf8' }} />
              <Box>
                <Typography variant="caption" sx={{ color: text('muted', isDark ? 'dark' : 'light'), display: 'block', fontSize: '0.68rem', lineHeight: 1.1 }}>
                  {lang === 'vi' ? 'Gió' : 'Wind'}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 800, color: text('primary', isDark ? 'dark' : 'light'), fontSize: '0.85rem' }}>
                  {weather.windSpeed} km/h
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.7 }}>
              <UvIcon sx={{ fontSize: '1.15rem', color: semantic('warning', isDark ? 'dark' : 'light').text }} />
              <Box>
                <Typography variant="caption" sx={{ color: text('muted', isDark ? 'dark' : 'light'), display: 'block', fontSize: '0.68rem', lineHeight: 1.1 }}>
                  {lang === 'vi' ? 'Chỉ số UV' : 'UV Index'}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 800, color: text('primary', isDark ? 'dark' : 'light'), fontSize: '0.85rem' }}>
                  {weather.uvIndex}
                </Typography>
              </Box>
            </Box>
          </Box>
          </>
          )}
        </Box>

        {/* 3. Hourly 24h Strip View (Always visible) */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
            <Typography
              variant="caption"
              sx={{
                fontWeight: 800,
                color: semantic('info', isDark ? 'dark' : 'light').text,
                display: 'flex',
                alignItems: 'center',
                gap: 0.6,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              <HourlyIcon sx={{ fontSize: '0.95rem' }} />
              {lang === 'vi' ? 'Diễn biến 24 giờ tới' : 'Next 24 Hours'}
            </Typography>
            <Typography variant="caption" sx={{ color: text('muted', isDark ? 'dark' : 'light'), fontSize: '0.7rem' }}>
              {lang === 'vi' ? 'Kéo ngang để xem thêm →' : 'Scroll horizontally →'}
            </Typography>
          </Box>

          <Box
            sx={{
              display: 'flex',
              gap: 1,
              overflowX: 'auto',
              pb: 1,
              pt: 0.2,
              '::-webkit-scrollbar': { height: '5px' },
              '::-webkit-scrollbar-track': { backgroundColor: 'rgba(255, 255, 255, 0.04)', borderRadius: '3px' },
              '::-webkit-scrollbar-thumb': { backgroundColor: 'rgba(56, 189, 248, 0.3)', borderRadius: '3px' },
            }}
          >
            {!weather ? (
              <Box sx={{ py: 1.5, display: 'flex', gap: 1, width: '100%' }}>
                {Array.from({ length: 6 }).map((_, idx) => (
                  <Skeleton key={idx} variant="rounded" width={68} height={88} sx={{ flexShrink: 0 }} />
                ))}
              </Box>
            ) : hourly.length === 0 ? (
              <Box sx={{ py: 1.5, textAlign: 'center', width: '100%', color: text('muted', isDark ? 'dark' : 'light') }}>
                {lang === 'vi' ? 'Đang cập nhật số liệu giờ...' : 'Loading hourly forecast...'}
              </Box>
            ) : (
              hourly.map((item, idx) => {
                const isCommute = item.hour === 18 || item.hour === 17;
                const emoji = CONDITION_EMOJIS[item.conditionCode] || '🌤️';
                return (
                  <Box
                    key={idx}
                    sx={{
                      minWidth: '68px',
                      py: 0.9,
                      px: 0.8,
                      borderRadius: '12px',
                      textAlign: 'center',
                      backgroundColor: isCommute ? (isDark ? 'rgba(99, 102, 241, 0.16)' : '#e0e7ff') : (isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc'),
                      border: isCommute ? (isDark ? '1px solid rgba(99, 102, 241, 0.4)' : '1px solid #c7d2fe') : (isDark ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid #e2e8f0'),
                      flexShrink: 0,
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        backgroundColor: 'rgba(56, 189, 248, 0.15)',
                        borderColor: 'rgba(56, 189, 248, 0.4)',
                      },
                    }}
                  >
                    <Typography variant="caption" sx={{ color: text('muted', isDark ? 'dark' : 'light'), fontSize: '0.68rem', fontWeight: 600, display: 'block' }}>
                      {item.timeLabel}
                    </Typography>
                    <Typography sx={{ fontSize: '1.25rem', my: 0.2 }}>
                      {emoji}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800, color: text('primary', isDark ? 'dark' : 'light'), fontSize: '0.82rem' }}>
                      {item.temp}°
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        color: item.rainProb > 0 ? semantic('info', isDark ? 'dark' : 'light').text : text('muted', isDark ? 'dark' : 'light'),
                        fontSize: '0.64rem',
                        fontWeight: item.rainProb > 0 ? 700 : 400,
                        display: 'block',
                      }}
                    >
                      {item.rainProb > 0 ? `💧${item.rainProb}%` : '—'}
                    </Typography>
                  </Box>
                );
              })
            )}
          </Box>
        </Box>

        {/* 4. Multi-Day Forecast (Tự động hiển thị thêm ngày khi tăng task, bỏ hoàn toàn scroll) */}
        <Box sx={{ display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.8 }}>
            <Typography
              variant="caption"
              sx={{
                fontWeight: 800,
                color: isDark ? '#a5b4fc' : '#4f46e5',
                display: 'flex',
                alignItems: 'center',
                gap: 0.6,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              <DailyIcon sx={{ fontSize: '0.95rem' }} />
              {lang === 'vi' ? `Dự báo ${visibleDays.length} ngày tới` : `${visibleDays.length}-Day Forecast`}
            </Typography>

            {daily.length > 3 && (
              <Box
                role="button"
                tabIndex={0}
                onClick={handleToggleExpand}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleToggleExpand()}
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.3,
                  cursor: 'pointer',
                  userSelect: 'none',
                  color: semantic('info', isDark ? 'dark' : 'light').text,
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  py: 0.25,
                  px: 0.8,
                  borderRadius: '6px',
                  bgcolor: semantic('info', isDark ? 'dark' : 'light').bg,
                  border: `1px solid ${semantic('info', isDark ? 'dark' : 'light').border}`,
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: isDark ? 'rgba(56, 189, 248, 0.2)' : 'rgba(2, 132, 199, 0.15)',
                    transform: 'translateY(-1px)',
                  },
                }}
              >
                {isExpanded
                  ? (lang === 'vi' ? 'Thu gọn (3 ngày)' : 'Collapse (3 days)')
                  : (lang === 'vi' ? 'Mở rộng (7 ngày)' : 'Expand (7 days)')}
                {isExpanded ? (
                  <ArrowUpIcon sx={{ fontSize: '0.95rem' }} />
                ) : (
                  <ArrowDownIcon sx={{ fontSize: '0.95rem' }} />
                )}
              </Box>
            )}
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            {!weather ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <Skeleton key={idx} variant="rounded" height={44} />
              ))
            ) : (
            visibleDays.map((day, idx) => {
              const emoji = CONDITION_EMOJIS[day.conditionCode] || '🌤️';
              const leftOffset = Math.max(0, ((day.tempMin - minTemp) / tempSpan) * 100);
              const barWidth = Math.max(12, ((day.tempMax - day.tempMin) / tempSpan) * 100);

              return (
                <Box
                  key={idx}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    py: 0.7,
                    px: { xs: 0.9, sm: 1.4 },
                    borderRadius: '10px',
                    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
                    border: isDark ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid #e2e8f0',
                    gap: { xs: 0.6, sm: 1.2 },
                    minWidth: 0,
                  }}
                >
                  <Typography
                    variant="body2"
                    noWrap
                    sx={{
                      width: { xs: 56, sm: 80 },
                      fontWeight: idx === 0 ? 800 : 600,
                      color: idx === 0 ? semantic('info', isDark ? 'dark' : 'light').text : text('primary', isDark ? 'dark' : 'light'),
                      fontSize: { xs: '0.74rem', sm: '0.8rem' },
                      flexShrink: 0,
                    }}
                  >
                    {day.dayLabel}
                  </Typography>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, width: { xs: 'auto', sm: 110 }, flexShrink: 0 }}>
                    <Typography sx={{ fontSize: '1.1rem', lineHeight: 1 }}>{emoji}</Typography>
                    <Typography
                      variant="caption"
                      noWrap
                      sx={{
                        display: { xs: 'none', sm: 'inline' },
                        color: text('muted', isDark ? 'dark' : 'light'),
                        fontSize: '0.72rem',
                      }}
                    >
                      {CONDITION_NAMES[day.conditionCode]?.[lang] || day.conditionCode}
                    </Typography>
                  </Box>

                  {/* Temperature Range Bar */}
                  <Box sx={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 0.8 } }}>
                    <Typography variant="caption" sx={{ color: text('muted', isDark ? 'dark' : 'light'), width: { xs: 20, sm: 24 }, textAlign: 'right', fontSize: '0.74rem', flexShrink: 0 }}>
                      {day.tempMin}°
                    </Typography>
                    <Box sx={{ flex: 1, minWidth: 24, height: 6, borderRadius: 3, backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0', position: 'relative' }}>
                      <Box
                        sx={{
                          position: 'absolute',
                          left: `${leftOffset}%`,
                          width: `${barWidth}%`,
                          height: '100%',
                          borderRadius: 3,
                          background: 'linear-gradient(90deg, #38bdf8, #f59e0b)',
                        }}
                      />
                    </Box>
                    <Typography variant="caption" sx={{ color: text('primary', isDark ? 'dark' : 'light'), fontWeight: 800, width: { xs: 20, sm: 24 }, fontSize: '0.74rem', flexShrink: 0 }}>
                      {day.tempMax}°
                    </Typography>
                  </Box>

                  <Box sx={{ width: { xs: 36, sm: 44 }, textAlign: 'right', flexShrink: 0 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        color: day.rainProbMax > 0 ? semantic('info', isDark ? 'dark' : 'light').text : text('muted', isDark ? 'dark' : 'light'),
                        fontWeight: day.rainProbMax > 0 ? 700 : 400,
                        fontSize: '0.7rem',
                      }}
                    >
                      {day.rainProbMax > 0 ? `💧${day.rainProbMax}%` : '—'}
                    </Typography>
                  </Box>
                </Box>
              );
            })
            )}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
};
