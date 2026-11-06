import { useState, useEffect, useMemo } from 'react';
import { Box, Grid, useTheme, Card } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '@/lib/language-context';
import { fetchLiveWeather, readCachedWeather, writeCachedWeather } from '../services/weatherApi';
import { calculateSolarTimes } from '../services/solarCalculator';
import {
  UserLocation,
  getStoredLocation,
  saveStoredLocation,
} from '../services/locationService';
import { DaylightHero } from '../components/DaylightHero';
import { WeatherCard } from '../components/WeatherCard';
import { WaterTrackerView } from '../components/utility/WaterTrackerView';
import { EyeErgoView } from '../components/utility/EyeErgoView';
import { DailyGoalsView } from '../components/utility/DailyGoalsView';
import { LocationPickerModal } from '../components/LocationPickerModal';
import { WeatherAtmosphereCanvas } from '../components/background/WeatherAtmosphereCanvas';
import { DynamicSkyGradient } from '../components/background/DynamicSkyGradient';

export const DaylightPage: React.FC = () => {
  // Theme & Language context
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { lang } = useLanguage();

  // Location state (saved location or Tân Sơn Hòa default)
  const [location, setLocation] = useState<UserLocation>(() => getStoredLocation());
  const [isLocationModalOpen, setLocationModalOpen] = useState(false);
  const [goalsCount, setGoalsCount] = useState<number>(3);

  // Listen for location changes from Global Topbar, Modal or other components
  useEffect(() => {
    const handleOpenModal = () => setLocationModalOpen(true);
    const handleLocationChange = (e: Event) => {
      const customEvent = e as CustomEvent<UserLocation>;
      if (customEvent.detail) {
        setLocation(customEvent.detail);
      } else {
        setLocation(getStoredLocation());
      }
    };

    window.addEventListener('devnexus-open-location-modal', handleOpenModal);
    window.addEventListener('devnexus-location-changed', handleLocationChange);
    window.addEventListener('storage', handleLocationChange);

    return () => {
      window.removeEventListener('devnexus-open-location-modal', handleOpenModal);
      window.removeEventListener('devnexus-location-changed', handleLocationChange);
      window.removeEventListener('storage', handleLocationChange);
    };
  }, []);

  const weatherLocationLabel = location.ward
    ? `Phường ${location.ward}, ${location.district || location.city}`
    : location.district || location.city;

  // Weather query: keep the card mounted while fetching; reuse last snapshot so reload does not drop the tab.
  const {
    data: weather,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['weather', location.latitude, location.longitude],
    queryFn: async () => {
      const next = await fetchLiveWeather(location.latitude, location.longitude, weatherLocationLabel);
      writeCachedWeather(location.latitude, location.longitude, next);
      return next;
    },
    placeholderData: (previous) =>
      previous ?? readCachedWeather(location.latitude, location.longitude),
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  // Calculate live Solar positions & civil intervals
  const [currentDate, setCurrentDate] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentDate(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const solar = useMemo(
    () => calculateSolarTimes(currentDate, location.latitude, location.longitude),
    [currentDate, location.latitude, location.longitude]
  );

  const conditionCode = weather?.conditionCode || 'CLEAR';
  const isDay = weather?.isDay ?? solar.isDaylight;

  const vnParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(currentDate);
  const vnMinutes =
    Number(vnParts.find((part) => part.type === 'hour')?.value ?? 0) * 60 +
    Number(vnParts.find((part) => part.type === 'minute')?.value ?? 0);
  const cardFocus: 'water' | 'goals' | 'rest' =
    vnMinutes < 5 * 60 || vnMinutes >= 18 * 60
      ? 'rest'
      : vnMinutes < 9 * 60
        ? 'water'
        : vnMinutes >= 11 * 60 + 45 && vnMinutes < 13 * 60
          ? 'rest'
          : 'goals';

  const cardGlassStyle = {
    borderRadius: '16px',
    backgroundColor: isDark ? 'rgba(17, 27, 46, 0.78)' : 'rgba(255, 255, 255, 0.85)',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.8)'}`,
    boxShadow: isDark
      ? '0 10px 30px -5px rgba(0, 0, 0, 0.5)'
      : '0 8px 25px -4px rgba(148, 163, 184, 0.15)',
    overflow: 'hidden',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    transition: 'all 0.3s ease',
  };

  const emphasize = (target: 'water' | 'goals' | 'rest') =>
    cardFocus === target
      ? {
          boxShadow: isDark
            ? '0 0 0 2px rgba(56, 189, 248, 0.85), 0 10px 30px -5px rgba(0, 0, 0, 0.5)'
            : '0 0 0 2px rgba(2, 132, 199, 0.7), 0 8px 25px -4px rgba(148, 163, 184, 0.15)',
        }
      : {};

  return (
    <Box sx={{ position: 'relative', minHeight: '100vh', width: '100%', overflow: 'hidden' }}>
      {/* 1. Dynamic Atmospheric Sky Gradient */}
      <DynamicSkyGradient condition={conditionCode} isDay={isDay} hours={currentDate.getHours()} />

      {/* 2. Interactive Weather Atmospheric Particle Canvas (Rain/Snow/Stars) */}
      <WeatherAtmosphereCanvas condition={conditionCode} isDay={isDay} />

      {/* 3. Main Dashboard Content Layer (Aligned 100% with Global Header) */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 2,
          pt: { xs: 0.5, md: 1 },
          pb: { xs: 2, md: 3 },
          width: '100%',
        }}
      >
        <DaylightHero
          lang={lang}
          isDay={isDay}
          isSkyDark={!isDay || isDark}
          weather={weather}
        />

        <Grid container spacing={2} sx={{ mb: 2 }} alignItems="stretch">
          {/* Cột Trái 50%: Thời tiết trực tiếp & Chuỗi dự báo xu hướng 24h & 7 ngày */}
          <Grid item xs={12} md={6} sx={{ display: 'flex' }}>
            <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', flex: 1 }}>
              <WeatherCard
                weather={weather}
                lang={lang}
                onRefresh={() => refetch()}
                onOpenLocationPicker={() => setLocationModalOpen(true)}
                isLoading={isFetching}
                locationLabel={weatherLocationLabel}
                goalsCount={goalsCount}
              />
            </Box>
          </Grid>

          {/* Cột Phải 50%: Top 3 Ưu Tiên Hôm Nay (Daily Priorities) */}
          <Grid item xs={12} md={6} sx={{ display: 'flex' }}>
            <Card elevation={0} sx={{ ...cardGlassStyle, ...emphasize('goals'), width: '100%' }}>
              <DailyGoalsView lang={lang} onGoalsCountChange={setGoalsCount} />
            </Card>
          </Grid>
        </Grid>

        <Grid container spacing={2} alignItems="stretch">
          <Grid item xs={12} md={6} sx={{ display: 'flex' }}>
            <Card elevation={0} sx={{ ...cardGlassStyle, ...emphasize('water'), width: '100%' }}>
              <WaterTrackerView lang={lang} />
            </Card>
          </Grid>

          <Grid item xs={12} md={6} sx={{ display: 'flex' }}>
            <Card elevation={0} sx={{ ...cardGlassStyle, ...emphasize('rest'), width: '100%' }}>
              <EyeErgoView lang={lang} />
            </Card>
          </Grid>
        </Grid>
      </Box>

      {/* Location Picker Modal */}
      <LocationPickerModal
        open={isLocationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        currentLocation={location}
        onSelectLocation={(newLoc) => {
          setLocation(newLoc);
          saveStoredLocation(newLoc);
          window.dispatchEvent(new CustomEvent('devnexus-location-changed', { detail: newLoc }));
        }}
        lang={lang}
      />
    </Box>
  );
};

export default DaylightPage;
