import { Box } from '@mui/material';
import { WeatherConditionCode } from '../../types/daylight.types';

interface DynamicSkyGradientProps {
  condition: WeatherConditionCode;
  isDay: boolean;
  hours: number;
  lightMode: boolean;
}

export const DynamicSkyGradient: React.FC<DynamicSkyGradientProps> = ({ condition, isDay, hours, lightMode }) => {
  // Determine gradient colors based on combined time of day + weather
  const getSkyBackground = () => {
    if (!isDay || hours < 5 || hours >= 19) {
      if (condition === 'RAIN' || condition === 'HEAVY_RAIN' || condition === 'THUNDERSTORM') {
        return 'linear-gradient(180deg, #070b14 0%, #0d1527 60%, #111e38 100%)';
      }
      return 'linear-gradient(180deg, #050811 0%, #0b1329 55%, #151c38 100%)';
    }

    // Sunrise / Golden Hour (5:30 - 7:30)
    if (hours >= 5 && hours <= 7) {
      return 'linear-gradient(180deg, #fdba74 0%, #fed7aa 35%, #fde047 70%, #fef3c7 100%)';
    }

    // Sunset / Dusk (17:00 - 18:45)
    if (hours >= 17 && hours <= 18) {
      return 'linear-gradient(180deg, #fb7185 0%, #fdba74 40%, #fed7aa 75%, #fef08a 100%)';
    }

    // Rainy or Overcast daytime
    if (condition === 'RAIN' || condition === 'HEAVY_RAIN' || condition === 'THUNDERSTORM') {
      return 'linear-gradient(180deg, #334155 0%, #475569 50%, #64748b 100%)';
    }
    if (condition === 'CLOUDY' || condition === 'FOG') {
      return 'linear-gradient(180deg, #cbd5e1 0%, #e2e8f0 60%, #f1f5f9 100%)';
    }

    // Clear bright daylight (8:00 - 16:30)
    return 'linear-gradient(180deg, #38bdf8 0%, #7dd3fc 45%, #e0f2fe 80%, #f0f9ff 100%)';
  };

  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        background: lightMode && isDay && hours >= 5 && hours < 19
          ? getSkyBackground()
          : `linear-gradient(180deg, rgba(2, 6, 23, 0.36), rgba(2, 6, 23, 0.22)), ${getSkyBackground()}`,
        transition: 'background 1.5s cubic-bezier(0.16, 1, 0.3, 1)',
        zIndex: 0,
      }}
    >
      {/* Sun glow orb or Moon glow orb */}
      <Box
        sx={{
          position: 'absolute',
          top: isDay ? '12%' : '18%',
          right: isDay ? '16%' : '20%',
          width: isDay ? '280px' : '180px',
          height: isDay ? '280px' : '180px',
          borderRadius: '50%',
          background: isDay
            ? 'radial-gradient(circle, rgba(254, 240, 138, 0.45) 0%, rgba(253, 186, 116, 0.15) 50%, rgba(255, 255, 255, 0) 75%)'
            : 'radial-gradient(circle, rgba(224, 231, 255, 0.35) 0%, rgba(147, 197, 253, 0.1) 50%, rgba(0, 0, 0, 0) 75%)',
          filter: 'blur(35px)',
          pointerEvents: 'none',
        }}
      />
    </Box>
  );
};
