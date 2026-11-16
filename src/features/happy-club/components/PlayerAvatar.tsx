import React from 'react';
import { Box } from '@mui/material';
import { colorForPlayer, initials } from '../theme';

interface PlayerAvatarProps {
  name: string;
  playerId: string;
  size?: number;
  isYou?: boolean;
  isHost?: boolean;
  online?: boolean;
  dimmed?: boolean;
}

/** Circular avatar with initials + deterministic color. Never color-only. */
export function PlayerAvatar({
  name,
  playerId,
  size = 32,
  isYou = false,
  isHost = false,
  online,
  dimmed = false,
}: PlayerAvatarProps): React.JSX.Element {
  const bg = colorForPlayer(playerId);
  const ring = isYou ? '#22c55e' : isHost ? '#fbbf24' : 'rgba(255,255,255,0.85)';
  return (
    <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <Box
        aria-hidden="true"
        sx={{
          width: '100%',
          height: '100%',
          borderRadius: '50%',
          bgcolor: bg,
          display: 'grid',
          placeItems: 'center',
          color: '#0b1220',
          fontWeight: 800,
          fontSize: Math.round(size * 0.4),
          lineHeight: 1,
          border: `2px solid ${ring}`,
          boxShadow: isYou ? '0 0 0 3px rgba(34,197,94,0.35)' : '0 1px 4px rgba(0,0,0,0.35)',
          opacity: dimmed ? 0.4 : 1,
          userSelect: 'none',
        }}
      >
        {initials(name)}
      </Box>
      {online !== undefined && (
        <Box
          sx={{
            position: 'absolute',
            right: -1,
            bottom: -1,
            width: Math.max(8, size * 0.28),
            height: Math.max(8, size * 0.28),
            borderRadius: '50%',
            bgcolor: online ? '#22c55e' : '#94a3b8',
            border: '2px solid',
            borderColor: 'background.paper',
          }}
        />
      )}
    </Box>
  );
}