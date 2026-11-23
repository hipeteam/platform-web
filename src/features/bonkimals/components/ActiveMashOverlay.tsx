import React from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';

export interface ActiveMashOverlayProps {
  active: boolean;
  presses: number;
  required: number;
  remaining: number;
  vi?: boolean;
  _onComplete?: () => void;
  _onFail?: () => void;
}

/**
 * Active Mash overlay — hiển thị progress ring khi người chơi đang bị stun/grab
 * và cần nhấn phím nhanh để giãy thoát. Thiết kế tối giản, không chặn tầm nhìn.
 */
export function ActiveMashOverlay({
  active,
  presses,
  required,
  remaining,
  vi = true,
  _onComplete,
  _onFail,
}: ActiveMashOverlayProps): React.JSX.Element | null {
  if (!active) return null;

  const progress = required <= 0 ? 1 : Math.min(1, presses / required);
  const remainingSec = Math.max(0, Math.ceil(remaining));

  return (
    <Box
      data-testid="bonkimals-active-mash-overlay"
      sx={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: 40,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1.5,
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    >
      <Box
        sx={{
          width: 120,
          height: 120,
          borderRadius: '50%',
          border: '4px solid rgba(255, 255, 255, 0.15)',
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CircularProgress
          variant="determinate"
          value={Math.round(progress * 100)}
          size={120}
          thickness={8}
          sx={{
            color: '#FFD43B',
          }}
        />
        <Typography
          variant="h6"
          sx={{
            position: 'absolute',
            fontWeight: 900,
            color: '#ffffff',
            textShadow: '0 2px 8px rgba(0,0,0,0.6)',
            m: 0,
          }}
        >
          {Math.round(progress * 100)}%
        </Typography>
      </Box>

      <Box sx={{ textAlign: 'center' }}>
        <Typography
          variant="subtitle2"
          sx={{
            fontWeight: 900,
            color: '#FFD43B',
            textShadow: '0 2px 8px rgba(0,0,0,0.6)',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            m: 0,
          }}
        >
          {vi ? 'NHẤN NHANH LÊN!' : 'MASH FAST!'}
        </Typography>
        <Typography
          variant="caption"
          sx={{
            color: 'rgba(255,255,255,0.9)',
            textShadow: '0 1px 4px rgba(0,0,0,0.5)',
            mt: 0.5,
            m: 0,
          }}
        >
          {presses} / {required} • {remainingSec}s
        </Typography>
      </Box>
    </Box>
  );
}
