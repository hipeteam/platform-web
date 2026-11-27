import { useEffect, useState } from 'react';
import { Box, useTheme } from '@mui/material';
import { DevNexusCosmicBackground } from '@/components/effects/DevNexusCosmicBackground';

interface AmbientAtmosphereProps {
  children?: React.ReactNode;
  disabled?: boolean;
}

export const AmbientAtmosphere: React.FC<AmbientAtmosphereProps> = ({ children, disabled = false }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });

  useEffect(() => {
    if (disabled) return undefined;
    let ticking = false;
    const handleMouseMove = (e: MouseEvent) => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const x = (e.clientX / window.innerWidth) * 100;
          const y = (e.clientY / window.innerHeight) * 100;
          setMousePos({ x, y });
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [disabled]);

  if (disabled) {
    return (
      <Box sx={{ position: 'relative', minHeight: '100vh', width: '100%' }}>
        {children}
      </Box>
    );
  }

  return (
    <Box
      sx={{
        position: 'relative',
        minHeight: '100vh',
        width: '100%',
        bgcolor: theme.palette.background.default,
        background: isDark
          ? 'radial-gradient(ellipse at 15% 15%, #131d2e 0%, #0a101b 60%, #06090f 100%)'
          : 'linear-gradient(135deg, #fdfbf7 0%, #faf6f0 30%, #f4f7fb 70%, #f6f8fb 100%)',
        transition: 'background 0.6s ease',
      }}
    >
      {/* Floating subtle ambient pastel lighting orbs */}
      <Box
        sx={{
          position: 'fixed',
          top: `${mousePos.y * 0.25 - 5}%`,
          left: `${mousePos.x * 0.25 - 5}%`,
          width: '50vw',
          height: '50vw',
          maxWidth: '700px',
          maxHeight: '700px',
          borderRadius: '50%',
          background: isDark
            ? 'radial-gradient(circle, rgba(62, 91, 163, 0.12) 0%, rgba(62, 91, 163, 0) 70%)'
            : 'radial-gradient(circle, rgba(254, 215, 170, 0.35) 0%, rgba(253, 164, 175, 0.18) 45%, rgba(255, 255, 255, 0) 70%)',
          filter: 'blur(70px)',
          pointerEvents: 'none',
          transition: 'top 0.5s cubic-bezier(0.16, 1, 0.3, 1), left 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
          zIndex: 0,
        }}
      />
      <Box
        sx={{
          position: 'fixed',
          bottom: `${(100 - mousePos.y) * 0.2 - 5}%`,
          right: `${(100 - mousePos.x) * 0.2 - 5}%`,
          width: '45vw',
          height: '45vw',
          maxWidth: '650px',
          maxHeight: '650px',
          borderRadius: '50%',
          background: isDark
            ? 'radial-gradient(circle, rgba(13, 148, 136, 0.1) 0%, rgba(14, 165, 233, 0.04) 50%, rgba(0,0,0,0) 70%)'
            : 'radial-gradient(circle, rgba(199, 210, 254, 0.35) 0%, rgba(233, 213, 255, 0.2) 40%, rgba(255,255,255,0) 70%)',
          filter: 'blur(80px)',
          pointerEvents: 'none',
          transition: 'bottom 0.6s cubic-bezier(0.16, 1, 0.3, 1), right 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
          zIndex: 0,
        }}
      />

      {/* DevNexus Interactive Aurora & Data Constellation Canvas */}
      <DevNexusCosmicBackground />

      {/* Children container with solid z-index */}
      <Box sx={{ position: 'relative', zIndex: 1, minHeight: '100vh' }}>
        {children}
      </Box>
    </Box>
  );
};
