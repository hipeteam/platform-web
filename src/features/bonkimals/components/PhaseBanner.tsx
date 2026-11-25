import React from 'react';
import { Box, Typography } from '@mui/material';
import { useLanguage } from '@/lib/language-context';

interface PhaseBannerProps {
  state: string;
  roundNumber?: number;
  roundWinnerName?: string | null;
  vi?: boolean;
}

/** Announces the between-round winner banner in Party Animals Last Stand. */
export function PhaseBanner({
  state,
  roundNumber,
  roundWinnerName,
  vi,
}: PhaseBannerProps): React.JSX.Element | null {
  const { lang } = useLanguage();
  const isVi = vi ?? lang === 'vi';

  if (state !== 'RESOLVE' && state !== 'INTER_ROUND') return null;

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
            ? (isVi ? `👑 ${roundWinnerName} giành Vương Miện!` : `👑 ${roundWinnerName} claims a Crown!`)
            : (isVi ? '🤝 Hòa hiệp!' : '🤝 Round Draw!')}
        </Typography>
      </Box>
      <style>{`@keyframes hcReveal{0%{transform:translateY(8px) scale(.96);opacity:0}100%{transform:translateY(0) scale(1);opacity:1}}`}</style>
    </Box>
  );
}
