import { useState, useEffect, useMemo } from 'react';
import { Box, Grid, CircularProgress, useTheme, Card } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '@/lib/language-context';
import { fetchLiveWeather } from '../services/weatherApi';
import { calculateSolarTimes } from '../services/solarCalculator';
import {
  UserLocation,
  getStoredLocation,
  saveStoredLocation,
} from '../services/locationService';
import { DaylightHero } from '../components/DaylightHero';
import { DaylightQuoteCard } from '../components/DaylightQuoteCard';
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

  // Weather query using TanStack Query
  const {
    data: weather,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['weather', location.latitude, location.longitude],
    queryFn: () => fetchLiveWeather(location.latitude, location.longitude, location.ward ? `Phường ${location.ward}, ${location.district || location.city}` : (location.district || location.city)),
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

  const cardGlassStyle = {
    borderRadius: '24px',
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
        {/* Mobile/Tablet Quote Banner (On lg+ desktops, Quote is embedded in the Global Topbar) */}
        <Box sx={{ display: { xs: 'block', lg: 'none' } }}>
          <DaylightQuoteCard lang={lang} variant="banner" />
        </Box>

        {/* Tầng 1: Hero chào ngày mới, đồng hồ lớn, vị trí & thanh tiến độ ca làm việc với mascot */}
        <DaylightHero
          lang={lang}
          isDay={isDay}
          isSkyDark={!isDay || isDark}
          weather={weather}
        />

        {/* Tầng 2: Core Workspace Dashboard (Thời Tiết Đa Năng 6/12 & Top 3 Ưu Tiên 6/12 - Cân xứng hoàn hảo) */}
        <Grid container spacing={3} sx={{ mb: 3 }} alignItems="stretch">
          {/* Cột Trái 50%: Thời tiết trực tiếp & Chuỗi dự báo xu hướng 24h & 7 ngày */}
          <Grid item xs={12} md={6} sx={{ display: 'flex' }}>
            <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', flex: 1 }}>
              {weather ? (
                <WeatherCard
                  weather={weather}
                  lang={lang}
                  onRefresh={() => refetch()}
                  onOpenLocationPicker={() => setLocationModalOpen(true)}
                  isLoading={isFetching}
                  goalsCount={goalsCount}
                />
              ) : (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', minHeight: 300 }}>
                  <CircularProgress size={32} />
                </Box>
              )}
            </Box>
          </Grid>

          {/* Cột Phải 50%: Top 3 Ưu Tiên Hôm Nay (Daily Priorities) */}
          <Grid item xs={12} md={6} sx={{ display: 'flex' }}>
            <Card elevation={0} sx={{ ...cardGlassStyle, width: '100%' }}>
              <DailyGoalsView lang={lang} onGoalsCountChange={setGoalsCount} />
            </Card>
          </Grid>
        </Grid>

        {/* Tầng 3: Health & Wellness (Uống Nước 50% & Trạm Phục Hồi Sức Khỏe Công Sở 50% - Cân xứng) */}
        <Grid container spacing={3} alignItems="stretch">
          {/* Cột Trái 50%: Nhắc nhở & Theo dõi nước uống (Custom được cỡ ly) */}
          <Grid item xs={12} md={6} sx={{ display: 'flex' }}>
            <Card elevation={0} sx={{ ...cardGlassStyle, width: '100%' }}>
              <WaterTrackerView lang={lang} />
            </Card>
          </Grid>

          {/* Cột Phải 50%: Trạm phục hồi: Mắt 20-20-20, Hít thở 4-7-8, Giãn cơ 5 bước, Công thái học */}
          <Grid item xs={12} md={6} sx={{ display: 'flex' }}>
            <Card elevation={0} sx={{ ...cardGlassStyle, width: '100%' }}>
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
