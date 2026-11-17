import React from 'react';
import { Box, Paper, Stack, Typography } from '@mui/material';
import { useLanguage } from '@/lib/language-context';

export interface ChaosCardView {
  id: string;
  name: string;
  description: string;
  rarity: string;
}

const RARITY_COLORS: Record<string, string> = {
  common: '#94a3b8',
  uncommon: '#51cf66',
  rare: '#4dabf7',
  legendary: '#ffd43b',
};

const RARITY_ICONS: Record<string, string> = {
  common: '✦',
  uncommon: '✦✦',
  rare: '★',
  legendary: '★★★',
};

interface ChaosCardOverlayProps {
  card: ChaosCardView | null;
  /** Respect the user's reduced-motion preference. */
  reducedMotion?: boolean;
  /** Vertical offset from the top of the arena (number of px, or MUI responsive object). */
  topOffset?: React.CSSProperties['top'];
}

/**
 * Chaos Card banner (Phase 3.1): a flipping card that announces the active chaos
 * modifier for ~2.5s. Purely presentational — the engine owns the timing; this
 * component just reacts to the current `activeChaosCard` snapshot.
 */
export function ChaosCardOverlay({
  card,
  reducedMotion = false,
  topOffset = 108,
}: ChaosCardOverlayProps): React.JSX.Element | null {
  const { lang } = useLanguage();
  const vi = lang === 'vi';

  // Re-trigger the flip animation whenever a new card id appears.
  const [shownId, setShownId] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (card && card.id !== shownId) {
      setShownId(card.id);
    }
  }, [card, shownId]);

  if (!card) return null;

  const color = RARITY_COLORS[card.rarity] ?? '#4dabf7';
  const stars = RARITY_ICONS[card.rarity] ?? '✦';

  return (
    <Box
      data-testid="happy-club-chaos-overlay"
      sx={{
        position: 'absolute',
        top: topOffset,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 7,
        pointerEvents: 'none',
        maxWidth: '92%',
        perspective: 800,
      }}
    >
      <Box
        key={card.id}
        sx={{
          animation: reducedMotion ? 'none' : 'hcChaosFlip 520ms cubic-bezier(0.2,0.9,0.3,1.2) both',
          transformStyle: 'preserve-3d',
        }}
      >
        <Paper
          elevation={0}
          sx={{
            borderRadius: '16px',
            px: 2.25,
            py: 1.25,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 0.25,
            border: `2px solid ${color}`,
            background: `linear-gradient(135deg, ${color}26 0%, rgba(7,11,20,0.92) 60%)`,
            boxShadow: `0 10px 32px ${color}44, inset 0 1px 0 rgba(255,255,255,0.18)`,
            backdropFilter: 'blur(8px)',
          }}
        >
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography sx={{ fontSize: '1.05rem', color, lineHeight: 1 }}>{stars}</Typography>
            <Typography
              sx={{
                fontWeight: 900,
                fontSize: '0.95rem',
                color,
                letterSpacing: '0.02em',
              }}
            >
              {card.name}
            </Typography>
            <Typography sx={{ fontSize: '1.05rem' }}>🎴</Typography>
          </Stack>
          <Typography
            variant="caption"
            sx={{ textAlign: 'center', maxWidth: 340, opacity: 0.9, fontWeight: 500 }}
          >
            {card.description}
          </Typography>
          <Typography
            variant="caption"
            sx={{ textTransform: 'uppercase', letterSpacing: '0.18em', fontSize: '0.58rem', fontWeight: 800, color }}
          >
            {vi ? 'Thẻ hỗn loạn' : 'Chaos card'} · {card.rarity}
          </Typography>
        </Paper>
      </Box>

      <style>{`
        @keyframes hcChaosFlip {
          0%   { transform: rotateY(-90deg) scale(0.85); opacity: 0; }
          60%  { transform: rotateY(8deg) scale(1.03); opacity: 1; }
          100% { transform: rotateY(0deg) scale(1); opacity: 1; }
        }
      `}</style>
    </Box>
  );
}