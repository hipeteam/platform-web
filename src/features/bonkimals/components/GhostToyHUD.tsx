import React from 'react';
import { Box, Typography, CircularProgress } from '@mui/material';

export interface GhostToyHUDProps {
  hauntCooldownSec: number;
  _onHaunt?: () => void;
  _onBoo?: () => void;
  _onSpectate?: () => void;
}

/**
 * Ghost Toy HUD — hiển thị khi người chơi bị eliminate, làm ghost toy có thể
 * phá rối (haunt) hoặc thì má (boo) người chơi còn sống từ việcцам.
 */
export function GhostToyHUD({
  hauntCooldownSec,
  _onHaunt,
  _onBoo,
}: GhostToyHUDProps): React.JSX.Element {
  const remaining = Math.max(0, Math.ceil(hauntCooldownSec));
  const canHaunt = remaining <= 0;

  return (
    <Box
      data-testid="bonkimals-ghost-toy-hud"
      sx={{
        position: 'absolute',
        bottom: 96,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 30,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1,
        pointerEvents: 'none',
        userSelect: 'none',
        opacity: 0.85,
      }}
    >
      <Box
        sx={{
          width: 110,
          height: 110,
          borderRadius: '50%',
          background: 'rgba(255, 255, 255, 0.1)',
          border: '2px dashed rgba(255, 255, 255, 0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backdropFilter: 'blur(8px)',
        }}
      >
        <Typography variant="h5" sx={{ color: '#ffffff', m: 0 }}>
          👻
        </Typography>
      </Box>

      {canHaunt ? (
        <Typography
          variant="caption"
          sx={{
            fontWeight: 900,
            color: '#FFD43B',
            textShadow: '0 2px 8px rgba(0,0,0,0.6)',
            m: 0,
          }}
        >
          SẴN SÀNG PHÁ RỐI
        </Typography>
      ) : (
        <Box sx={{ width: 100, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.2)', overflow: 'hidden' }}>
          <CircularProgress
            variant="determinate"
            value={Math.round(((hauntCooldownSec - remaining) / Math.max(hauntCooldownSec, 1)) * 100) || 0}
            size={100}
            thickness={4}
            sx={{
              color: '#38bdf8',
              transform: 'rotate(-90deg)',
              ml: -14,
              mt: -14,
            }}
          />
        </Box>
      )}

      <Typography
        variant="caption"
        sx={{
          color: 'rgba(255,255,255,0.85)',
          textShadow: '0 1px 4px rgba(0,0,0,0.5)',
          m: 0,
        }}
      >
        {canHaunt ? (_onHaunt ? 'Bấm để phá rối' : 'Phá rối') : `Còn ${remaining}s`}
      </Typography>
    </Box>
  );
}
