import React from 'react';
import { Box, Chip, Typography } from '@mui/material';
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

const SLOT_COUNT = 6;
const RADIUS = 70;
const CENTER_SIZE = 56;
const BUTTON_SIZE = 48;

function angleForIndex(index: number): number {
  const start = -Math.PI / 2;
  return start + (index - 1) * (2 * Math.PI / SLOT_COUNT);
}

function polarToCartesian(angle: number, radius: number): { x: number; y: number } {
  return {
    x: Math.round(Math.cos(angle) * radius * 100) / 100,
    y: Math.round(Math.sin(angle) * radius * 100) / 100,
  };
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
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);

  const toastSlot = recentEmote ? resolveEmoteSlot(recentEmote.emoteIndex) : null;

  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (!open) return;
      const key = e.key;
      if (key >= '1' && key <= '6') {
        e.preventDefault();
        onSelect(parseInt(key, 10));
      } else if (key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onSelect, onClose]);

  return (
    <>
      {toastSlot && recentEmote && (
        <Box
          data-testid="bonkimals-emote-toast"
          sx={{
            position: 'absolute',
            top: { xs: 102, sm: 58 },
            left: '50%',
            transform: 'translateX(-50%)',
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
            width: RADIUS * 2 + CENTER_SIZE + 16,
            height: RADIUS * 2 + CENTER_SIZE + 16,
            pointerEvents: 'auto',
          }}
        >
          <svg
            viewBox={`${-RADIUS - CENTER_SIZE / 2} ${-RADIUS - CENTER_SIZE / 2} ${RADIUS * 2 + CENTER_SIZE} ${RADIUS * 2 + CENTER_SIZE}`}
            width="100%"
            height="100%"
            style={{ pointerEvents: 'none' }}
          >
            <defs>
              <clipPath id="center-clip">
                <circle cx={0} cy={0} r={CENTER_SIZE / 2} />
              </clipPath>
            </defs>
            {EMOTE_SLOTS.map((slot) => {
              const angle = angleForIndex(slot.index);
              const { x, y } = polarToCartesian(angle, RADIUS);
              const isHovered = hoveredIndex === slot.index;
              return (
                <g
                  key={slot.index}
                  transform={`translate(${x}, ${y})`}
                  style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                  onMouseEnter={() => setHoveredIndex(slot.index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onClick={() => onSelect(slot.index)}
                >
                  <circle
                    r={BUTTON_SIZE / 2}
                    fill={isDark ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.98)'}
                    stroke={isHovered ? '#FFD43B' : isDark ? 'rgba(255,255,255,0.2)' : 'rgba(203,213,225,0.9)'}
                    strokeWidth={isHovered ? 3 : 1.5}
                    filter="drop-shadow(0 4px 12px rgba(15,23,42,0.25))"
                  />
                  <text
                    x="0"
                    y="2"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="20"
                    pointerEvents="none"
                  >
                    {slot.emoji}
                  </text>
                  <text
                    x="0"
                    y={BUTTON_SIZE / 2 + 10}
                    textAnchor="middle"
                    dominantBaseline="hanging"
                    fontSize="9"
                    fontWeight="800"
                    fill={isDark ? '#e2e8f0' : '#1e293b'}
                    pointerEvents="none"
                  >
                    {slot.index}
                  </text>
                </g>
              );
            })}
          </svg>

          <Box
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: CENTER_SIZE,
              height: CENTER_SIZE,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: isDark ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.98)',
              border: isDark ? '1px solid rgba(255,255,255,0.2)' : '1px solid rgba(203,213,225,0.9)',
              boxShadow: '0 4px 16px rgba(15,23,42,0.2)',
              pointerEvents: 'auto',
            }}
            onClick={onClose}
          >
            <Typography
              variant="caption"
              sx={{
                fontWeight: 900,
                textTransform: 'uppercase',
                fontSize: '0.62rem',
                color: isDark ? '#94a3b8' : '#64748b',
                pointerEvents: 'none',
              }}
            >
              {vi ? 'ĐÓNG' : 'CLOSE'}
            </Typography>
          </Box>
        </Box>
      )}
    </>
  );
}