import React, { useEffect, useState } from 'react';
import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import { useLanguage } from '@/lib/language-context';
import { MEDAL_COLORS } from '../theme';
import { sound } from '../lib/sound';
import { PlushieAvatar, type HCPlushieAccessory } from './PlushieAvatar';
import type { HCPlushieId } from '../types';

export interface PodiumPlacement {
  player_id: string;
  display_name?: string;
  score?: number;
  safe_rounds?: number;
  rank?: number;
  placement?: number;
  plushie_type?: string;
  color?: string | null;
  accessory?: string;
  title_badge?: string;
}

export interface ResultsPodiumProps {
  placements: PodiumPlacement[];
  myPlayerId?: string | null;
  /** Override plushie species for players missing an individual plushie_type. */
  plushieIdOverride?: HCPlushieId | null;
  /** Override body color for players missing an individual color. */
  customColor?: string | null;
  /** Accessory equipped on players missing an individual accessory. */
  selectedAccessory?: HCPlushieAccessory;
  /** Show Arena Knockout round-win labels instead of Color Rush safe-round labels. */
  arenaMode?: boolean;
  /** Render compact bottom bar layout so the 3D Championship Podium shines unobstructed in the center. */
  compact?: boolean;
  /** Open the Polaroid keepsake frame initially (useful for previews/tests). */
  initialPolaroidOpen?: boolean;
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

/** Assigns fun Party Animals post-match superlative titles keyed by player_id. */
export function computeMatchSuperlatives(
  placements: PodiumPlacement[],
  vi: boolean,
): Record<string, string> {
  const result: Record<string, string> = {};
  if (placements.length === 0) return result;

  const sorted = [...placements].sort((a, b) => rankOf(a, 0) - rankOf(b, 0));
  const champion = sorted[0];
  if (champion) {
    result[champion.player_id] = vi ? '👑 Quán Quân Võ Đài' : '👑 Arena Champion';
  }

  const remaining = sorted.slice(1);
  if (remaining.length > 0) {
    const striker = [...remaining].sort((a, b) => {
      const diff = (b.safe_rounds ?? 0) - (a.safe_rounds ?? 0);
      return diff !== 0 ? diff : rankOf(a, 1) - rankOf(b, 1);
    })[0];
    if (striker) {
      result[striker.player_id] = vi ? '🥊 Tay Đấm Thép' : '🥊 Heavy Striker';
    }

    const survivor = remaining.find((p) => p.player_id !== striker?.player_id);
    if (survivor) {
      result[survivor.player_id] = vi ? '🛡️ Thú Bông Bất Khuất' : '🛡️ Iron Plushie';
    }
  }

  return result;
}

/** Top-3 podium + full placement list for the FINISHED state. */
export function ResultsPodium({
  placements,
  myPlayerId,
  plushieIdOverride,
  customColor,
  selectedAccessory,
  arenaMode = true,
  compact = false,
  initialPolaroidOpen = false,
  onRematch,
  onChangeMap,
  onBackToLobby,
}: ResultsPodiumProps): React.JSX.Element {
  const { lang, t } = useLanguage();
  const vi = lang === 'vi';
  const [flashActive, setFlashActive] = useState(false);
  const [polaroidOpen, setPolaroidOpen] = useState(initialPolaroidOpen);
  const [photoTimestamp, setPhotoTimestamp] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  );

  useEffect(() => {
    if (!flashActive) return undefined;
    const id = window.setTimeout(() => setFlashActive(false), 320);
    return () => window.clearTimeout(id);
  }, [flashActive]);

  const triggerPhotoOp = () => {
    sound.play('camera_shutter');
    setFlashActive(true);
    setPhotoTimestamp(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    setPolaroidOpen((prev) => !prev);
  };

  const sorted = [...placements].sort((a, b) => rankOf(a, 0) - rankOf(b, 0));
  const superlatives = computeMatchSuperlatives(sorted, vi);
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

  const podiumStageContent = (
    <>
      {top.length > 0 && (
        <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: { xs: 1.25, sm: 2.5 }, mb: 2 }}>
          {podiumOrder.map((item, i) => {
            if (!item) return <Box key={`empty-${i}`} sx={{ width: { xs: 72, sm: 96 } }} />;
            const rank = rankOf(item, sorted.indexOf(item));
            const isYou = item.player_id === myPlayerId;
            const medal = MEDAL_COLORS[rank] ?? 'primary.main';
            const badge = badgeForRank(rank);
            const superlative = item.title_badge ?? superlatives[item.player_id] ?? null;
            const itemPlushieId = (item.plushie_type as HCPlushieId | undefined) ?? plushieIdOverride;
            const itemColor = item.color ?? customColor;
            const itemAccessory = (item.accessory as HCPlushieAccessory | undefined) ?? selectedAccessory;
            return (
              <Stack
                key={item.player_id}
                alignItems="center"
                spacing={0.4}
                sx={{ width: { xs: 82, sm: 112 } }}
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
                  plushieId={itemPlushieId}
                  customColor={itemColor}
                  accessory={itemAccessory}
                />
                <Typography noWrap sx={{ maxWidth: '100%', fontWeight: isYou ? 800 : 600, fontSize: '0.8rem' }}>
                  {nameOf(item)}
                </Typography>
                {superlative && (
                  <Typography
                    variant="caption"
                    data-testid={`podium-superlative-${item.player_id}`}
                    sx={{
                      fontSize: '0.62rem',
                      fontWeight: 800,
                      color: 'primary.main',
                      textAlign: 'center',
                      lineHeight: 1.15,
                    }}
                    noWrap
                  >
                    {superlative}
                  </Typography>
                )}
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
    </>
  );

  if (compact) {
    return (
      <Box data-testid="bonkimals-results-podium">
        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap justifyContent="center">
          {sorted.slice(0, 6).map((item, i) => {
            const rank = rankOf(item, i);
            const isYou = item.player_id === myPlayerId;
            const medal = MEDAL_COLORS[rank];
            const itemPlushieId = (item.plushie_type as HCPlushieId | undefined) ?? plushieIdOverride;
            const itemColor = item.color ?? customColor;
            const itemAccessory = (item.accessory as HCPlushieAccessory | undefined) ?? selectedAccessory;
            return (
              <Stack
                key={item.player_id}
                direction="row"
                spacing={1}
                alignItems="center"
                sx={{
                  px: 1.25,
                  py: 0.55,
                  borderRadius: '999px',
                  bgcolor: isYou ? 'action.selected' : 'action.hover',
                  border: rank === 1 ? '1.5px solid #fbbf24' : '1px solid transparent',
                }}
              >
                <Typography sx={{ fontWeight: 900, fontSize: '0.78rem', color: medal ?? 'text.secondary', flexShrink: 0, mr: 0.25 }}>
                  #{rank}
                </Typography>
                <Box sx={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center' }}>
                  <PlushieAvatar
                    name={nameOf(item)}
                    playerId={item.player_id}
                    size={22}
                    isYou={isYou}
                    variant="podium"
                    plushieId={itemPlushieId}
                    customColor={itemColor}
                    accessory={itemAccessory}
                  />
                </Box>
                <Typography sx={{ fontWeight: isYou ? 900 : 700, fontSize: '0.78rem', maxWidth: 96 }} noWrap>
                  {nameOf(item)}
                </Typography>
                <Chip
                  size="small"
                  label={`${item.safe_rounds ?? 0} 👑`}
                  sx={{ height: 20, fontWeight: 900, fontSize: '0.68rem' }}
                />
              </Stack>
            );
          })}
        </Stack>
      </Box>
    );
  }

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
          variant={polaroidOpen ? 'contained' : 'outlined'}
          onClick={triggerPhotoOp}
          data-testid="bonkimals-podium-photo-btn"
          sx={{ borderRadius: 999, fontSize: '0.7rem', fontWeight: 800, px: 1.2, py: 0.2, minWidth: 0 }}
        >
          {t('📸 Chụp ảnh', '📸 Photo-op')}
        </Button>
      </Stack>

      {polaroidOpen ? (
        <Box
          data-testid="bonkimals-podium-polaroid-frame"
          sx={{
            p: { xs: 1.5, sm: 2 },
            pb: { xs: 2.25, sm: 2.75 },
            mb: 2,
            borderRadius: 2,
            bgcolor: '#f8fafc',
            color: '#0f172a',
            border: '2px solid #e2e8f0',
            boxShadow: '0 14px 32px rgba(15, 23, 42, 0.28)',
          }}
        >
          <Box
            sx={{
              p: 1.25,
              borderRadius: 1.5,
              bgcolor: 'rgba(15, 23, 42, 0.05)',
              border: '1px solid rgba(148, 163, 184, 0.28)',
            }}
          >
            {podiumStageContent}
          </Box>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1.25, px: 0.5 }}>
            <Typography sx={{ fontWeight: 900, fontSize: '0.78rem', color: '#0f172a', letterSpacing: '0.02em' }}>
              {t('📸 Kỷ niệm Võ Đài Bonkimals', '📸 Bonkimals Podium Snapshot')}
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569' }}>
              {photoTimestamp}
            </Typography>
          </Stack>
        </Box>
      ) : (
        podiumStageContent
      )}

      <Stack spacing={0.5}>
        {sorted.map((item, i) => {
          const rank = rankOf(item, i);
          const isYou = item.player_id === myPlayerId;
          const superlative = item.title_badge ?? superlatives[item.player_id] ?? null;
          const itemPlushieId = (item.plushie_type as HCPlushieId | undefined) ?? plushieIdOverride;
          const itemColor = item.color ?? customColor;
          const itemAccessory = (item.accessory as HCPlushieAccessory | undefined) ?? selectedAccessory;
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
              <PlushieAvatar
                name={nameOf(item)}
                playerId={item.player_id}
                size={24}
                isYou={isYou}
                variant="podium"
                plushieId={itemPlushieId}
                customColor={itemColor}
                accessory={itemAccessory}
              />
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: isYou ? 800 : 600 }} noWrap>
                  {nameOf(item)}
                  {isYou ? t(' (Bạn)', ' (You)') : ''}
                </Typography>
                {superlative && (
                  <Typography variant="caption" sx={{ display: 'block', fontSize: '0.66rem', fontWeight: 700, color: 'primary.main' }} noWrap>
                    {superlative}
                  </Typography>
                )}
              </Box>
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