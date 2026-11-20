import React, { useEffect, useState } from 'react';
import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import { useLanguage } from '@/lib/language-context';
import { MEDAL_COLORS } from '../theme';
import { PlushieAvatar, type HCPlushieAccessory } from './PlushieAvatar';
import type { HCPlushieId } from '../types';

export interface PodiumPlacement {
  player_id: string;
  display_name?: string;
  score?: number;
  safe_rounds?: number;
  rank?: number;
  placement?: number;
}

interface ResultsPodiumProps {
  placements: PodiumPlacement[];
  myPlayerId?: string | null;
  /** Override plushie species for all players (for customization). */
  plushieIdOverride?: HCPlushieId | null;
  /** Override body color for all players (for customization). */
  customColor?: string | null;
  /** Accessory equipped on all players (for customization). */
  selectedAccessory?: HCPlushieAccessory;
  /** Show Arena Knockout round-win labels instead of Color Rush safe-round labels. */
  arenaMode?: boolean;
  /** Optional 1-click action callbacks (Phase 5.7.E Interactive Photo-op Podium). */
  onRematch?: () => void;
  onChangeMap?: () => void;
  onBackToLobby?: () => void;
}

function rankOf(item: PodiumPlacement, index: number): number {
  const r = item.rank ?? item.placement;
  return typeof r === 'number' ? r : index + 1;
}

function nameOf(item: PodiumPlacement): string {
  return String(item.display_name ?? item.player_id ?? '');
}

/** Top-3 podium + full placement list for the FINISHED state. */
export function ResultsPodium({
  placements,
  myPlayerId,
  plushieIdOverride,
  customColor,
  selectedAccessory,
  arenaMode = false,
  onRematch,
  onChangeMap,
  onBackToLobby,
}: ResultsPodiumProps): React.JSX.Element {
  const { t } = useLanguage();
  const [flashActive, setFlashActive] = useState(false);

  useEffect(() => {
    if (!flashActive) return undefined;
    const id = window.setTimeout(() => setFlashActive(false), 320);
    return () => window.clearTimeout(id);
  }, [flashActive]);

  const triggerPhotoOp = () => setFlashActive(true);
  const sorted = [...placements].sort((a, b) => rankOf(a, 0) - rankOf(b, 0));
  const top = sorted.slice(0, 3);
  // Podium visual order: 2nd, 1st, 3rd
  const podiumOrder = [top[1], top[0], top[2]];

  const heights: Record<number, number> = { 1: 96, 2: 72, 3: 56 };
  const badgeForRank = (rank: number): string | null => {
    if (rank === 1) return t('👑 Quán quân', '👑 Champion');
    if (rank === 2) return t('🥈 Á quân', '🥈 Runner-up');
    if (rank === 3) return t('🥉 Hạng 3', '🥉 3rd Place');
    return null;
  };

  return (
    <Box sx={{ mt: 1, position: 'relative' }} data-testid="bonkimals-results-podium">
      {flashActive && (
        <Box
          data-testid="bonkimals-podium-flash"
          sx={{
            position: 'absolute',
            inset: -8,
            borderRadius: 2,
            bgcolor: 'rgba(255,255,255,0.88)',
            pointerEvents: 'none',
            zIndex: 10,
            transition: 'opacity 320ms ease-out',
          }}
        />
      )}
      <Stack direction="row" alignItems="center" justifyContent="center" spacing={1} sx={{ mb: 1.5 }}>
        <Typography sx={{ fontWeight: 900, fontSize: '1.1rem', textAlign: 'center' }}>
          {t('Kết quả cuối', 'Final results')}
        </Typography>
        <Button
          size="small"
          variant="outlined"
          onClick={triggerPhotoOp}
          data-testid="bonkimals-podium-photo-btn"
          sx={{ borderRadius: 999, fontSize: '0.7rem', fontWeight: 800, px: 1.2, py: 0.2, minWidth: 0 }}
        >
          {t('📸 Chụp ảnh', '📸 Photo-op')}
        </Button>
      </Stack>

      {top.length > 0 && (
        <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: { xs: 1.5, sm: 3 }, mb: 2 }}>
          {podiumOrder.map((item, i) => {
            if (!item) return <Box key={`empty-${i}`} sx={{ width: { xs: 72, sm: 96 } }} />;
            const rank = rankOf(item, sorted.indexOf(item));
            const isYou = item.player_id === myPlayerId;
            const medal = MEDAL_COLORS[rank] ?? 'primary.main';
            const badge = badgeForRank(rank);
            return (
              <Stack
                key={item.player_id}
                alignItems="center"
                spacing={0.4}
                sx={{ width: { xs: 76, sm: 104 } }}
              >
                {badge && (
                  <Chip
                    size="small"
                    label={badge}
                    sx={{ height: 18, fontSize: '0.6rem', fontWeight: 900, bgcolor: medal, color: '#0b1220' }}
                  />
                )}
                <PlushieAvatar
                  name={nameOf(item)}
                  playerId={item.player_id}
                  size={rank === 1 ? 48 : 38}
                  isYou={isYou}
                  variant="podium"
                  plushieId={plushieIdOverride}
                  customColor={customColor}
                  accessory={selectedAccessory}
                />
                <Typography noWrap sx={{ maxWidth: '100%', fontWeight: isYou ? 800 : 600, fontSize: '0.8rem' }}>
                  {nameOf(item)}
                </Typography>
                <Typography sx={{ fontWeight: 800, color: 'text.secondary', fontSize: '0.78rem' }}>
                  {item.score ?? 0}
                </Typography>
                <Box
                  sx={{
                    width: '100%',
                    height: heights[rank] ?? 48,
                    borderRadius: '12px 12px 0 0',
                    bgcolor: medal,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'flex-start',
                    pt: 0.75,
                    color: '#0b1220',
                    boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.4)',
                  }}
                >
                  <Typography sx={{ fontWeight: 900, fontSize: '1.1rem', lineHeight: 1 }}>{rank}</Typography>
                </Box>
              </Stack>
            );
          })}
        </Box>
      )}

      <Stack spacing={0.5}>
        {sorted.map((item, i) => {
          const rank = rankOf(item, i);
          const isYou = item.player_id === myPlayerId;
          return (
            <Stack
              key={item.player_id}
              direction="row"
              spacing={1}
              alignItems="center"
              sx={{ p: 1, borderRadius: 1.5, bgcolor: isYou ? 'action.selected' : 'action.hover' }}
            >
              <Typography sx={{ width: 24, fontWeight: 800, color: MEDAL_COLORS[rank] ?? 'text.secondary' }}>
                {rank}
              </Typography>
              <PlushieAvatar name={nameOf(item)} playerId={item.player_id} size={24} isYou={isYou} variant="podium" plushieId={plushieIdOverride} customColor={customColor} accessory={selectedAccessory} />
              <Typography sx={{ flexGrow: 1, fontWeight: isYou ? 800 : 600 }} noWrap>
                {nameOf(item)}
                {isYou ? t(' (Bạn)', ' (You)') : ''}
              </Typography>
              <Typography sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.78rem' }}>
                {arenaMode ? t('Hiệp thắng', 'Wins') : t('An toàn', 'Safe')} {item.safe_rounds ?? 0}
              </Typography>
              <Typography sx={{ fontWeight: 800, minWidth: 40, textAlign: 'right' }}>
                {item.score ?? 0}
              </Typography>
            </Stack>
          );
        })}
      </Stack>

      {(onRematch || onChangeMap || onBackToLobby) && (
        <Stack direction="row" spacing={1} justifyContent="center" flexWrap="wrap" sx={{ mt: 1.5 }}>
          {onRematch && (
            <Button variant="contained" size="small" onClick={onRematch} data-testid="bonkimals-podium-rematch">
              {t('Đấu lại', 'Rematch')}
            </Button>
          )}
          {onChangeMap && (
            <Button variant="outlined" size="small" onClick={onChangeMap} data-testid="bonkimals-podium-changemap">
              {t('Đổi Map', 'Change Map')}
            </Button>
          )}
          {onBackToLobby && (
            <Button variant="text" size="small" onClick={onBackToLobby} data-testid="bonkimals-podium-lobby">
              {t('Về Lobby', 'Back to Lobby')}
            </Button>
          )}
        </Stack>
      )}
    </Box>
  );
}