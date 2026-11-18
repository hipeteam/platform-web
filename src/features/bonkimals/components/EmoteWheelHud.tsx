import React from 'react';
import { Box, Button, Chip, Paper, Stack, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';

export interface EmoteSlotDef {
  index: number;
  id: string;
  emoji: string;
  label: string;
  viLabel: string;
}

export const EMOTE_SLOTS: ReadonlyArray<EmoteSlotDef> = [
  { index: 1, id: 'wave', emoji: '👋', label: 'Wave', viLabel: 'Vẫy tay' },
  { index: 2, id: 'dance', emoji: '💃', label: 'Dance', viLabel: 'Nhảy múa' },
  { index: 3, id: 'cheer', emoji: '🎉', label: 'Cheer', viLabel: 'Hoan hô' },
  { index: 4, id: 'laugh', emoji: '😂', label: 'Laugh', viLabel: 'Cười lớn' },
  { index: 5, id: 'bonk', emoji: '💥', label: 'Bonk!', viLabel: 'Cụng đầu!' },
  { index: 6, id: 'flex', emoji: '💪', label: 'Flex', viLabel: 'Gồng cơ' },
];

export interface ActiveEmoteToast {
  id: string;
  playerName: string;
  emoteIndex: number;
}

interface EmoteWheelHudProps {
  open: boolean;
  onSelect: (emoteIndex: number) => void;
  onClose: () => void;
  recentEmote?: ActiveEmoteToast | null;
  vi: boolean;
}

export function resolveEmoteSlot(indexOrId: number | string): EmoteSlotDef {
  if (typeof indexOrId === 'number') {
    return EMOTE_SLOTS.find((s) => s.index === indexOrId) ?? EMOTE_SLOTS[0];
  }
  const clean = indexOrId.toLowerCase();
  return (
    EMOTE_SLOTS.find((s) => s.id === clean || `emote_${s.index}` === clean) ?? EMOTE_SLOTS[0]
  );
}

export function EmoteWheelHud({
  open,
  onSelect,
  onClose,
  recentEmote,
  vi,
}: EmoteWheelHudProps): React.JSX.Element | null {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const toastSlot = recentEmote ? resolveEmoteSlot(recentEmote.emoteIndex) : null;

  return (
    <>
      {toastSlot && recentEmote && (
        <Box
          data-testid="bonkimals-emote-toast"
          sx={{
            position: 'absolute',
            top: { xs: 106, sm: 68 },
            right: { xs: 12, sm: 20 },
            zIndex: 7,
            pointerEvents: 'none',
          }}
        >
          <Chip
            size="small"
            label={`${toastSlot.emoji} ${recentEmote.playerName}: ${vi ? toastSlot.viLabel : toastSlot.label}`}
            sx={{
              fontWeight: 800,
              backdropFilter: 'blur(8px)',
              bgcolor: isDark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.94)',
              border: '1.5px solid #FFD43B',
            }}
          />
        </Box>
      )}

      {open && (
        <Box
          data-testid="bonkimals-emote-wheel"
          sx={{
            position: 'absolute',
            bottom: { xs: 132, sm: 100 },
            right: { xs: 12, sm: 24 },
            zIndex: 9,
            maxWidth: 'calc(100vw - 24px)',
          }}
        >
          <Paper
            elevation={0}
            sx={{
              p: 1.25,
              borderRadius: '20px',
              width: { xs: 256, sm: 280 },
              maxWidth: '100%',
              backdropFilter: 'blur(12px)',
              bgcolor: isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.95)',
              border: isDark ? '1px solid rgba(255,255,255,0.16)' : '1px solid rgba(203,213,225,0.9)',
              boxShadow: '0 16px 40px rgba(15,23,42,0.32)',
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.75 }}>
              <Typography variant="caption" sx={{ fontWeight: 900, textTransform: 'uppercase' }}>
                {vi ? 'Biểu cảm [1-6]' : 'Emote Wheel [1-6]'}
              </Typography>
              <Button size="small" onClick={onClose} sx={{ minWidth: 0, px: 0.75, fontWeight: 800, fontSize: '0.7rem' }}>
                ✕
              </Button>
            </Stack>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 0.6 }}>
              {EMOTE_SLOTS.map((slot) => (
                <Button
                  key={slot.index}
                  size="small"
                  variant="outlined"
                  onClick={() => onSelect(slot.index)}
                  sx={{
                    borderRadius: '12px',
                    flexDirection: 'column',
                    py: 0.6,
                    px: 0.4,
                    minWidth: 0,
                    textTransform: 'none',
                  }}
                >
                  <Typography sx={{ fontSize: '1.15rem', lineHeight: 1 }}>{slot.emoji}</Typography>
                  <Typography sx={{ fontSize: '0.64rem', fontWeight: 800, mt: 0.25 }} noWrap>
                    {slot.index}. {vi ? slot.viLabel : slot.label}
                  </Typography>
                </Button>
              ))}
            </Box>
          </Paper>
        </Box>
      )}
    </>
  );
}
