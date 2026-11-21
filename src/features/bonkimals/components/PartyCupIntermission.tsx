import React from 'react';
import { Box, Paper, Typography, CircularProgress } from '@mui/material';

export interface PartyCupIntermissionProps {
  active: boolean;
  currentRound: number;
  maxRounds: number;
  nextRoundSec: number;
  onSkip?: () => void;
  vi?: boolean;
}

/**
 * Party Cup intermission screen — hiển thị giữa các hiệp, đếm ngược đến hiệp tiếp theo.
 */
export function PartyCupIntermission({
  active,
  currentRound,
  maxRounds,
  nextRoundSec,
  onSkip,
  vi = false,
}: PartyCupIntermissionProps): React.JSX.Element | null {
  if (!active) return null;

  const remaining = Math.max(0, Math.ceil(nextRoundSec));
  const progress = maxRounds <= 0 ? 1 : Math.min(1, currentRound / maxRounds);

  return (
    <Box
      data-testid="bonkimals-party-cup-intermission"
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        pointerEvents: 'none',
        userSelect: 'none',
        backdropFilter: 'blur(8px)',
        background: 'rgba(7, 11, 20, 0.55)',
      }}
    >
      <Paper sx={{ p: 3, borderRadius: 2, textAlign: 'center', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.2)' }}>
        <Typography variant="h6" sx={{ fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#FFD43B', m: 0 }}>
          {vi ? 'GIẢI MƯA GIỮA' : 'INTERMISSION'}
        </Typography>
        <Typography variant="subtitle1" sx={{ mt: 1, m: 0 }}>
          {vi ? `Hiệp ${currentRound} của ${maxRounds}` : `Round ${currentRound} of ${maxRounds}`}
        </Typography>
        <Box sx={{ mt: 2, width: 200, height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.15)', overflow: 'hidden' }}>
          <CircularProgress
            variant="determinate"
            value={Math.round(progress * 100)}
            size={200}
            thickness={6}
            sx={{ color: '#38bdf8', transform: 'rotate(-90deg)', ml: -28, mt: -28 }}
          />
        </Box>
        <Typography variant="caption" sx={{ mt: 1.5, color: 'rgba(255,255,255,0.85)', m: 0 }}>
          {vi ? `Hiệp tiếp theo sau ${remaining}s` : `Next round in ${remaining}s`}
        </Typography>
        {onSkip && (
          <Typography
            variant="caption"
            sx={{ mt: 1, color: 'rgba(255,255,255,0.6)', cursor: 'pointer', m: 0, userSelect: 'none' }}
            onClick={(e) => { e.stopPropagation(); onSkip(); }}
          >
            {vi ? 'Bỏ qua' : 'Skip'}
          </Typography>
        )}
      </Paper>
    </Box>
  );
}
