import React from 'react';
import { Box, Chip, Typography } from '@mui/material';
import { useLanguage } from '@/lib/language-context';
import { safeColorHex } from '../theme';
import type { ChaosCardView } from './ChaosCardOverlay';

interface PhaseBannerProps {
  state: string;
  safeColor: string | null;
  /** Pre-computed single-letter label for the safe color (e.g. "R"). */
  safeLabel?: string;
  roundNumber?: number;
  roundWinnerName?: string | null;
  activeChaosCard?: ChaosCardView | null;
  vi?: boolean;
}

/** Announces the safe color (Color Rush) or between-round winner + Chaos Card (Arena). */
export function PhaseBanner({
  state,
  safeColor,
  safeLabel,
  roundNumber,
  roundWinnerName,
  activeChaosCard,
  vi,
}: PhaseBannerProps): React.JSX.Element | null {
  const { lang, t } = useLanguage();
  const isVi = vi ?? lang === 'vi';

  if (state === 'RESOLVE' || state === 'INTER_ROUND') {
    return (
      <Box
        data-testid="bonkimals-round-banner"
        sx={{
          position: 'absolute',
          inset: 0,
          display: 'grid',
          placeItems: 'center',
          zIndex: 6,
          pointerEvents: 'none',
        }}
      >
        <Box
          sx={{
            px: { xs: 3, sm: 4 },
            py: { xs: 1.75, sm: 2.25 },
            borderRadius: 4,
            bgcolor: 'rgba(15,23,42,0.88)',
            border: '2px solid #ffd43b',
            boxShadow: '0 16px 42px rgba(255,212,59,0.35)',
            textAlign: 'center',
            animation: 'hcReveal 260ms cubic-bezier(0.16,1,0.3,1)',
          }}
        >
          <Typography sx={{ color: '#ffd43b', fontWeight: 900, letterSpacing: 1.2, fontSize: '0.78rem' }}>
            {isVi ? `KẾT THÚC HIỆP ${roundNumber ?? ''}` : `ROUND ${roundNumber ?? ''} COMPLETE`}
          </Typography>
          <Typography sx={{ color: '#fff', fontWeight: 900, fontSize: { xs: '1.35rem', sm: '1.75rem' }, mt: 0.4 }}>
            {roundWinnerName
              ? (isVi ? `🏆 ${roundWinnerName} thắng hiệp!` : `🏆 ${roundWinnerName} wins the round!`)
              : (isVi ? '🤝 Hòa hiệp!' : '🤝 Round Draw!')}
          </Typography>
          {activeChaosCard && (
            <Chip
              size="small"
              color="secondary"
              label={`🎴 ${activeChaosCard.name}`}
              sx={{ mt: 1, fontWeight: 800 }}
            />
          )}
        </Box>
        <style>{`@keyframes hcReveal{0%{transform:translateY(8px) scale(.96);opacity:0}100%{transform:translateY(0) scale(1);opacity:1}}`}</style>
      </Box>
    );
  }

  if (state !== 'ANNOUNCE' || !safeColor) return null;
  const hex = safeColorHex(safeColor) ?? '#38bdf8';
  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        zIndex: 6,
        pointerEvents: 'none',
      }}
    >
      <Box
        sx={{
          px: { xs: 3, sm: 4 },
          py: { xs: 1.5, sm: 2 },
          borderRadius: 3,
          bgcolor: 'rgba(2,6,23,0.72)',
          border: `2px solid ${hex}`,
          boxShadow: `0 12px 40px ${hex}66`,
          textAlign: 'center',
          animation: 'hcReveal 260ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        <Typography sx={{ color: '#cbd5e1', fontWeight: 700, letterSpacing: 1, fontSize: { xs: '0.7rem', sm: '0.8rem' } }}>
          {t('MÀU AN TOÀN', 'SAFE COLOR')}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 0.5 }}>
          <Box sx={{ width: 22, height: 22, borderRadius: '6px', bgcolor: hex, border: '2px solid #fff' }} />
          <Typography sx={{ color: '#fff', fontWeight: 900, fontSize: { xs: '1.6rem', sm: '2rem' }, textTransform: 'capitalize' }}>
            {safeColor}
          </Typography>
          <Box
            sx={{
              width: 30,
              height: 30,
              borderRadius: '8px',
              bgcolor: hex,
              color: '#0b1220',
              fontWeight: 900,
              display: 'grid',
              placeItems: 'center',
            }}
          >
            {safeLabel || (safeColor ? safeColor.slice(0, 1).toUpperCase() : '')}
          </Box>
        </Box>
      </Box>
      <style>{`@keyframes hcReveal{0%{transform:translateY(8px) scale(.96);opacity:0}100%{transform:translateY(0) scale(1);opacity:1}}`}</style>
    </Box>
  );
}