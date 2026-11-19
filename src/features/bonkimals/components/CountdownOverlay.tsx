import React from 'react';
import { Box, Typography } from '@mui/material';
import { useLanguage } from '@/lib/language-context';
import { useReducedMotion } from '../lib/useReducedMotion';
import { sound } from '../lib/sound';

interface CountdownOverlayProps {
  /** Seconds remaining (float). Null when not applicable. */
  remaining: number | null;
  /** Optional brief "BONK!" callout shown right as scramble begins. */
  showBonk?: boolean;
}

/** Big 3 → 2 → 1 → BONK! overlay shown during the COUNTDOWN phase. */
export function CountdownOverlay({ remaining, showBonk = false }: CountdownOverlayProps): React.JSX.Element | null {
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

  const isBonk = showBonk || (value !== null && value === 0 && remaining !== null);
  if (!isBonk && (value == null || value <= 0)) return null;

  const displayText = isBonk ? 'BONK!' : String(value);

  return (
    <Box
      data-testid="bonkimals-countdown-overlay"
      sx={{
        position: 'absolute',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        bgcolor: 'transparent',
        backdropFilter: 'none',
        pointerEvents: 'none',
        zIndex: 6,
      }}
    >
      <Box
        key={displayText}
        sx={{
          textAlign: 'center',
          animation: reduced ? 'none' : 'hcPop 850ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        <Typography
          sx={{
            fontSize: { xs: '4.5rem', sm: '5.5rem', md: '6.5rem' },
            fontWeight: 900,
            lineHeight: 1,
            color: isBonk ? '#ffd43b' : '#ffffff',
            textShadow: isBonk ? '0 8px 32px rgba(255,212,59,0.75)' : '0 6px 28px rgba(56,189,248,0.65)',
          }}
        >
          {displayText}
        </Typography>
        <Typography sx={{ color: '#f8fafc', fontWeight: 800, letterSpacing: 2, mt: 0.5 }}>
          {isBonk ? t('CHIẾN THÔI!', 'FIGHT!') : t('SẮP BẮT ĐẦU', 'GET READY')}
        </Typography>
      </Box>
      {!reduced && (
        <style>{`@keyframes hcPop{0%{transform:scale(.6);opacity:0}45%{transform:scale(1.12);opacity:1}100%{transform:scale(1);opacity:1}}`}</style>
      )}
    </Box>
  );
}