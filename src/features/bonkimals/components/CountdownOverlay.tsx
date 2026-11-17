import React from 'react';
import { Box, Typography } from '@mui/material';
import { useLanguage } from '@/lib/language-context';
import { useReducedMotion } from '../lib/useReducedMotion';
import { sound } from '../lib/sound';

interface CountdownOverlayProps {
  /** Seconds remaining (float). Null when not applicable. */
  remaining: number | null;
}

/** Big 3 → 2 → 1 overlay shown during the COUNTDOWN phase. */
export function CountdownOverlay({ remaining }: CountdownOverlayProps): React.JSX.Element | null {
  const { t } = useLanguage();
  const reduced = useReducedMotion();
  const value = remaining == null ? null : Math.ceil(remaining);
  const lastTickRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (value == null) return;
    if (value > 0 && value !== lastTickRef.current) {
      lastTickRef.current = value;
      sound.play('countdown');
    }
  }, [value]);

  if (value == null || value <= 0) return null;

  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        bgcolor: 'rgba(2,6,23,0.55)',
        backdropFilter: 'blur(2px)',
        zIndex: 6,
      }}
    >
      <Box
        key={value}
        sx={{
          textAlign: 'center',
          animation: reduced ? 'none' : 'hcPop 900ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        <Typography
          sx={{
            fontSize: { xs: '4.5rem', sm: '5.5rem', md: '6.5rem' },
            fontWeight: 900,
            lineHeight: 1,
            color: '#ffffff',
            textShadow: '0 6px 28px rgba(56,189,248,0.65)',
          }}
        >
          {value}
        </Typography>
        <Typography sx={{ color: '#e2e8f0', fontWeight: 700, letterSpacing: 2, mt: 0.5 }}>
          {t('SẮP BẮT ĐẦU', 'GET READY')}
        </Typography>
      </Box>
      {!reduced && (
        <style>{`@keyframes hcPop{0%{transform:scale(.6);opacity:0}45%{transform:scale(1.12);opacity:1}100%{transform:scale(1);opacity:1}}`}</style>
      )}
    </Box>
  );
}