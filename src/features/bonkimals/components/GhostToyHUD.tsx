import React from 'react';
import { Box, Button, CircularProgress, Stack, Typography } from '@mui/material';

export interface GhostToyHUDProps {
  hauntCooldownSec: number;
  maxCooldownSec?: number;
  vi?: boolean;
  spectatedPlayerName?: string | null;
  onHaunt?: () => void;
  onBoo?: () => void;
  onSpectate?: () => void;
  _onHaunt?: () => void;
  _onBoo?: () => void;
  _onSpectate?: () => void;
}

export function computeCooldownProgress(hauntCooldownSec: number, maxCooldownSec = 5): number {
  const max = Math.max(0.1, maxCooldownSec);
  const clamped = Math.max(0, Math.min(max, hauntCooldownSec));
  return Math.round((1 - clamped / max) * 100);
}

/**
 * Ghost Toy HUD — hiển thị khi người chơi bị eliminate, cho phép phá rối (haunt),
 * hù dọa (boo), và chuyển camera khán giả (spectate) trực tiếp qua click/tap hoặc phím tắt.
 */
export function GhostToyHUD({
  hauntCooldownSec,
  maxCooldownSec = 5,
  vi = true,
  spectatedPlayerName,
  onHaunt,
  onBoo,
  onSpectate,
  _onHaunt,
  _onBoo,
  _onSpectate,
}: GhostToyHUDProps): React.JSX.Element {
  const remaining = Math.max(0, Math.ceil(hauntCooldownSec));
  const canHaunt = remaining <= 0;
  const cooldownProgress = computeCooldownProgress(hauntCooldownSec, maxCooldownSec);
  const handleHaunt = onHaunt ?? _onHaunt;
  const handleBoo = onBoo ?? _onBoo;
  const handleSpectate = onSpectate ?? _onSpectate;
  const spectateLabel = spectatedPlayerName?.trim() || (vi ? 'Tự do' : 'Free');

  return (
    <Box
      data-testid="bonkimals-ghost-toy-hud"
      sx={{
        position: 'absolute',
        bottom: { xs: 76, sm: 92 },
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 30,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1,
        pointerEvents: 'none',
        userSelect: 'none',
        maxWidth: '94vw',
      }}
    >
      <Box
        sx={{
          width: 68,
          height: 68,
          borderRadius: '50%',
          background: 'rgba(15, 23, 42, 0.56)',
          border: '2px dashed rgba(255, 255, 255, 0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backdropFilter: 'blur(8px)',
          position: 'relative',
        }}
      >
        {!canHaunt && (
          <CircularProgress
            variant="determinate"
            value={cooldownProgress}
            size={64}
            thickness={3.5}
            sx={{
              position: 'absolute',
              color: '#38bdf8',
            }}
          />
        )}
        <Typography variant="h5" sx={{ color: '#ffffff', m: 0 }}>
          👻
        </Typography>
      </Box>

      <Typography
        variant="caption"
        sx={{
          fontWeight: 900,
          color: canHaunt ? '#FFD43B' : 'rgba(248, 250, 252, 0.9)',
          textShadow: '0 2px 8px rgba(0,0,0,0.65)',
          m: 0,
        }}
      >
        {canHaunt
          ? (vi ? 'SẴN SÀNG PHÁ RỐI' : 'READY TO HAUNT')
          : (vi ? `Hồi chiêu phá rối: ${remaining}s` : `Haunt cooldown: ${remaining}s`)}
      </Typography>

      <Stack
        direction="row"
        flexWrap="wrap"
        justifyContent="center"
        gap={0.75}
        sx={{
          pointerEvents: 'auto',
          px: 1.25,
          py: 0.75,
          borderRadius: 2.5,
          bgcolor: 'rgba(15, 23, 42, 0.84)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          backdropFilter: 'blur(10px)',
        }}
      >
        <Button
          type="button"
          size="small"
          variant="contained"
          disabled={!canHaunt}
          data-testid="ghost-hud-haunt-btn"
          onClick={() => handleHaunt?.()}
          sx={{
            borderRadius: 2,
            fontWeight: 800,
            fontSize: '0.75rem',
            textTransform: 'none',
            bgcolor: '#f59e0b',
            color: '#0f172a',
            '&:hover': { bgcolor: '#fbbf24' },
            '&.Mui-disabled': {
              bgcolor: 'rgba(148, 163, 184, 0.35)',
              color: 'rgba(248, 250, 252, 0.72)',
            },
          }}
        >
          {canHaunt
            ? (vi ? '👻 Phá rối [Space]' : '👻 Haunt [Space]')
            : (vi ? `👻 Phá rối (${remaining}s)` : `👻 Haunt (${remaining}s)`)}
        </Button>

        <Button
          type="button"
          size="small"
          variant="outlined"
          data-testid="ghost-hud-boo-btn"
          onClick={() => handleBoo?.()}
          sx={{
            borderRadius: 2,
            fontWeight: 800,
            fontSize: '0.75rem',
            textTransform: 'none',
            color: '#f8fafc',
            borderColor: 'rgba(248, 250, 252, 0.35)',
            '&:hover': {
              borderColor: '#38bdf8',
              bgcolor: 'rgba(56, 189, 248, 0.14)',
            },
          }}
        >
          {vi ? '😱 Hù dọa [E]' : '😱 Boo [E]'}
        </Button>

        <Button
          type="button"
          size="small"
          variant="outlined"
          data-testid="ghost-hud-spectate-btn"
          onClick={() => handleSpectate?.()}
          sx={{
            borderRadius: 2,
            fontWeight: 800,
            fontSize: '0.75rem',
            textTransform: 'none',
            color: '#e0f2fe',
            borderColor: 'rgba(56, 189, 248, 0.45)',
            '&:hover': {
              borderColor: '#7dd3fc',
              bgcolor: 'rgba(56, 189, 248, 0.16)',
            },
          }}
        >
          {vi ? `🎥 Đang xem: ${spectateLabel} • Đổi [C]` : `🎥 Spectating: ${spectateLabel} • Switch [C]`}
        </Button>
      </Stack>
    </Box>
  );
}
