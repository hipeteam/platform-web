import React, { useState, useEffect, useMemo } from 'react';
import { Box, Container, Grid, CircularProgress, useTheme } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '@/lib/language-context';
import { fetchLiveWeather } from '../services/weatherApi';
import { calculateSolarTimes } from '../services/solarCalculator';
import {
  UserLocation,
  getStoredLocation,
  getBrowserGeolocation,
  saveStoredLocation,
} from '../services/locationService';
import { DaylightHero } from '../components/DaylightHero';
import { DaylightQuoteCard } from '../components/DaylightQuoteCard';
import { SunOrbitVisualizer } from '../components/SunOrbitVisualizer';
import { WeatherCard } from '../components/WeatherCard';
import { LocationPickerModal } from '../components/LocationPickerModal';
import { WeatherAtmosphereCanvas } from '../components/background/WeatherAtmosphereCanvas';
import { DynamicSkyGradient } from '../components/background/DynamicSkyGradient';

export const DaylightPage: React.FC = () => {
  // Theme & Language context
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { lang } = useLanguage();

  // Location state (saved location or attempt real GPS on first open)
  const [location, setLocation] = useState<UserLocation>(() => getStoredLocation());
  const [isLocationModalOpen, setLocationModalOpen] = useState(false);

  // Listen for open location modal request from Global Topbar
  useEffect(() => {
    const handleOpenModal = () => setLocationModalOpen(true);
    window.addEventListener('devnexus-open-location-modal', handleOpenModal);
    return () => window.removeEventListener('devnexus-open-location-modal', handleOpenModal);
  }, []);

  // Auto-prompt GPS on first run if not yet customized
  useEffect(() => {
    const hasCustomized = localStorage.getItem('daylight-user-location');
    if (!hasCustomized && navigator.geolocation) {
      getBrowserGeolocation()
        .then((realLoc) => {
          setLocation(realLoc);
          saveStoredLocation(realLoc);
          window.dispatchEvent(new CustomEvent('devnexus-location-changed', { detail: realLoc }));
        })
        .catch(() => {
          // Keep default if permission not yet granted
        });
    }
  }, []);

  // Weather Query with TanStack Query (15 mins cache per location)
  const {
    data: weather,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['daylight-weather', location.latitude, location.longitude, location.city],
    queryFn: () => fetchLiveWeather(location.latitude, location.longitude, location.city),
    staleTime: 1000 * 60 * 15,
  });

  // Calculate Real-time Sun data according to actual location coordinates
  const [currentDate, setCurrentDate] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentDate(new Date()), 60000); // Check every minute
    return () => clearInterval(timer);
  }, []);

  const solar = useMemo(
    () => calculateSolarTimes(currentDate, location.latitude, location.longitude),
    [currentDate, location.latitude, location.longitude]
  );

  const conditionCode = weather?.conditionCode || 'CLEAR';
  const isDay = weather?.isDay ?? solar.isDaylight;

  return (
    <Box sx={{ position: 'relative', minHeight: '100vh', width: '100%', overflow: 'hidden' }}>
      {/* 1. Dynamic Atmospheric Sky Gradient */}
      <DynamicSkyGradient condition={conditionCode} isDay={isDay} hours={currentDate.getHours()} />

      {/* 2. Interactive Weather Atmospheric Particle Canvas (Rain/Snow/Stars) */}
      <WeatherAtmosphereCanvas condition={conditionCode} isDay={isDay} />

      {/* 3. Main Dashboard Content Layer */}
      <Container
        maxWidth="lg"
        sx={{
          position: 'relative',
          zIndex: 2,
          py: { xs: 2, md: 4 },
        }}
      >
        {/* Hero with live clock & dynamic greeting */}
        <DaylightHero lang={lang} isDay={isDay} isSkyDark={!isDay || isDark} />

        {/* Featured Inspirational Quote */}
        <DaylightQuoteCard lang={lang} />

        {/* Main Grid: Weather & Sun Orbit Visualizer */}
        <Grid container spacing={3}>
          {/* Real-time Weather Card */}
          <Grid item xs={12} md={6}>
            {weather ? (
              <WeatherCard
                weather={weather}
                lang={lang}
                onRefresh={() => refetch()}
                onOpenLocationPicker={() => setLocationModalOpen(true)}
                isLoading={isFetching}
              />
            ) : (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <CircularProgress size={32} />
              </Box>
            )}
          </Grid>

          {/* Real-time Sun Orbit Visualizer */}
          <Grid item xs={12} md={6}>
            <SunOrbitVisualizer solar={solar} lang={lang} />
          </Grid>
        </Grid>
      </Container>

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
