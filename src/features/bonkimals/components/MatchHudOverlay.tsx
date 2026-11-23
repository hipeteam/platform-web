import React from 'react';
import { Box, Button, Chip, Dialog, DialogContent, DialogTitle, Paper, Stack, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import type { BonkimalsAction } from '../hooks/useBonkimalsSocket';
import { useDeviceInputMode, type DeviceInputMode } from '../hooks/useDeviceInputMode';
import { COLOR_RUSH_SHAPE_ICONS, GUMMY_TILE_COLORS, PLUSHIES, normalizeAccessoryForAvatar, type HCSocketAccessoryId } from '../theme';
import { BMInputFlags, type PartyCupStanding } from '../transport/roomSnapshot';
import { HC_WEAPONS, type HCEnginePlayer, type HCGameMode, type HCPlushieId } from '../types';
import { AnimationDebugPanel, isDebugAnimUrlEnabled } from './AnimationDebugPanel';
import { ChaosCardOverlay, type ChaosCardView } from './ChaosCardOverlay';
import { CountdownOverlay } from './CountdownOverlay';
import { DesktopKeyHints } from './DesktopKeyHints';
import { EmoteWheelHud, type ActiveEmoteToast } from './EmoteWheelHud';
import { GhostToyHUD } from './GhostToyHUD';
import { PartyCupManager } from './PartyCupManager';
import { PhaseBanner } from './PhaseBanner';
import { ResultsPodium, type PodiumPlacement } from './ResultsPodium';
import { StaminaRingHud } from './StaminaRingHud';
import { VirtualJoystick } from './VirtualJoystick';

export interface KillFeedItem {
  id: string;
  victimId: string;
  victimName: string;
  killerId?: string | null;
  killerName?: string | null;
  cause: 'ring_out' | 'bonk' | 'hazard' | 'weapon';
  timestamp: number;
}

export interface MatchHudSnapshot {
  mode: HCGameMode;
  partyCupMode?: boolean;
  phase: string;
  roundNumber: number;
  maxRounds: number;
  safeColor: string | null;
  safeIcon?: string | null;
  remainingSec: number;
  chaosCard: string | null;
  activeChaosCard?: ChaosCardView | null;
  mash?: { presses: number; required: number; remaining: number } | null;
  eliminated?: boolean;
  hauntCooldownSec?: number;
  stamina: number;
  maxStamina: number;
  dizzy: number;
  koRemaining: number;
  heldItem: string | null;
  heldItemUses?: number | null;
  heldItemMaxUses?: number | null;
  bombFuseSec?: number | null;
  hazardTelegraph?: { labelVi: string; labelEn: string; severity: 'warning' | 'error' } | null;
  grabLeft: boolean;
  grabRight: boolean;
  teamScores?: [number, number];
  giantCandyHolders?: number;
  zoneShrinkPercent?: number;
  waterAlert?: boolean;
  partyCupStandings?: PartyCupStanding[];
  placements: PodiumPlacement[];
  killFeed?: KillFeedItem[];
  roundWinnerName?: string | null;
  roundWinnerId?: string | null;
  aliveCount?: number;
  totalCount?: number;
  countdownSec?: number | null;
  playerRoster?: Array<{
    id: string;
    name: string;
    plushieId: string;
    score: number;
    roundWins: number;
    eliminated: boolean;
    dizzy: number;
    isBot?: boolean;
  }>;
}

export interface MatchHudOverlayProps {
  vi: boolean;
  hud: MatchHudSnapshot;
  meId: string | null;
  busy: string | null;
  skillsEnabled: boolean;
  reducedMotion: boolean;
  selectedPlushieId: string;
  selectedColor: string | null;
  selectedAccessory: HCSocketAccessoryId;
  emoteWheelOpen: boolean;
  recentEmote: ActiveEmoteToast | null;
  chargeProgress: number;
  inputModeOverride?: DeviceInputMode;
  compact?: boolean;
  highContrast?: boolean;
  spectatedPlayerName?: string | null;
  onCycleSpectate?: () => void;
  onJoystickMove: (dx: number, dy: number) => void;
  onTriggerAction: (action: BonkimalsAction) => void;
  onHoldAction: (flag: number, pressed: boolean) => void;
  onToggleEmoteWheel: () => void;
  onSelectEmote: (idx: number) => void;
  onCloseEmoteWheel: () => void;
  onQuickRematch: () => void;
  onRestart: () => void;
  onBackToLobby: () => void;
}

export function formatHudTimerLabel(phase: string, remainingSec: number): string {
  if (phase === 'WAITING' || (phase === 'COUNTDOWN' && remainingSec <= 0)) {
    return '--';
  }
  return `${Math.max(0, Math.ceil(remainingSec))}s`;
}

export function MatchHudOverlay(props: MatchHudOverlayProps): React.JSX.Element {
  const {
    vi, hud, meId, busy, skillsEnabled, reducedMotion,
    selectedPlushieId, selectedColor, selectedAccessory,
    emoteWheelOpen, recentEmote, chargeProgress, inputModeOverride,
    compact, highContrast, spectatedPlayerName, onCycleSpectate,
    onJoystickMove, onTriggerAction, onHoldAction,
    onToggleEmoteWheel, onSelectEmote, onCloseEmoteWheel,
    onQuickRematch, onRestart, onBackToLobby,
  } = props;

  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [cupOpen, setCupOpen] = React.useState(false);
  const detectedInputMode = useDeviceInputMode();
  const isTouchMode = (inputModeOverride ?? detectedInputMode) === 'touch';
  const showAnimDebug = Boolean(import.meta.env.DEV && isDebugAnimUrlEnabled());

  const prevPhaseRef = React.useRef<string>(hud.phase);
  const [showBonk, setShowBonk] = React.useState(false);
  React.useEffect(() => {
    const prev = prevPhaseRef.current;
    prevPhaseRef.current = hud.phase;
    if (prev === 'COUNTDOWN' && hud.phase === 'SCRAMBLE') {
      setShowBonk(true);
      const t = setTimeout(() => setShowBonk(false), 850);
      return () => clearTimeout(t);
    }
    if (hud.phase === 'COUNTDOWN' || hud.phase === 'FINISHED') {
      setShowBonk(false);
    }
    return undefined;
  }, [hud.phase]);

  const panelSx = {
    borderRadius: '20px',
    backdropFilter: 'blur(12px)',
    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.86)' : 'rgba(255, 255, 255, 0.92)',
    border: isDark ? '1px solid rgba(255, 255, 255, 0.14)' : '1px solid rgba(203, 213, 225, 0.88)',
    boxShadow: isDark ? '0 16px 40px rgba(0, 0, 0, 0.42)' : '0 16px 40px rgba(15, 23, 42, 0.12)',
  };

  const shapeMeta = hud.safeIcon ? COLOR_RUSH_SHAPE_ICONS[hud.safeIcon] : undefined;
  const colorKey = hud.safeColor ?? shapeMeta?.colorKey ?? null;
  const safeMeta = colorKey ? GUMMY_TILE_COLORS[colorKey] : null;
  const safeGlyph = shapeMeta?.glyph ?? safeMeta?.icon ?? '';
  const safeShapeName = shapeMeta ? (vi ? shapeMeta.viLabel : shapeMeta.label) : '';

  const cupPlayers: HCEnginePlayer[] = (hud.partyCupStandings ?? []).map((s) => ({
    player_id: s.player_id,
    display_name: s.name,
    x: 0,
    y: 0,
    score: s.total_score,
    safe_rounds: s.crowns,
    connected: true,
  }));

  const touchBtnSx = {
    borderRadius: '999px',
    fontWeight: 800,
    minWidth: { xs: 44, sm: 62 },
    px: { xs: 0.75, sm: 1.4 },
    py: { xs: 0.45, sm: 0.65 },
    fontSize: { xs: '0.68rem', sm: '0.78rem' },
    lineHeight: 1.1,
    whiteSpace: 'nowrap',
  };

  return (
    <>
      {/* Top-Center Match Banner */}
      <Box sx={{ position: 'absolute', top: { xs: 54, sm: 14 }, left: '50%', transform: 'translateX(-50%)', zIndex: 5, pointerEvents: 'none', maxWidth: 'calc(100vw - 16px)' }}>
        <Stack spacing={0.5} alignItems="center">
          <Paper
            elevation={0}
            sx={{
              ...panelSx, borderRadius: '999px', px: { xs: 1.25, sm: 2 }, py: 0.5,
              display: 'flex', alignItems: 'center', gap: { xs: 0.75, sm: 1.25 }, pointerEvents: 'auto', flexWrap: 'wrap', justifyContent: 'center',
            }}
          >
            <Typography sx={{ fontWeight: 800, fontSize: { xs: '0.74rem', sm: '0.84rem' } }}>
              {vi ? `Hiệp ${hud.roundNumber}/${hud.maxRounds}` : `R${hud.roundNumber}/${hud.maxRounds}`}
            </Typography>

            {hud.mode === 'color_rush' && (safeMeta || safeGlyph) && (
              <Chip
                data-testid="bonkimals-colorblind-badge"
                size="small"
                label={`${safeGlyph} ${colorKey ? colorKey.toUpperCase() : ''}${safeShapeName ? ` · ${safeShapeName}` : ''}`}
                sx={{
                  fontWeight: 900, fontSize: '0.72rem',
                  bgcolor: highContrast ? '#ffffff' : (safeMeta?.surface ?? '#FFD43B'),
                  color: '#0b1220',
                  border: highContrast ? '2.5px solid #000000' : '1.5px solid #ffffff',
                }}
              />
            )}

            {hud.mode === 'gummy_candy_rush' && (
              <Chip
                data-testid="bonkimals-team-score-bar"
                size="small"
                label={`🔴 ${hud.teamScores?.[0] ?? 0} : ${hud.teamScores?.[1] ?? 0} 🔵`}
                sx={{ fontWeight: 900, fontSize: '0.75rem' }}
              />
            )}

            {hud.mode === 'plushie_knockout' && (hud.waterAlert || (hud.zoneShrinkPercent ?? 0) > 5) && (
              <Chip
                data-testid="bonkimals-ko-zone-alert"
                size="small"
                color={hud.waterAlert ? 'info' : 'warning'}
                label={hud.waterAlert
                  ? (vi ? '🌊 Nước dâng!' : '🌊 Rising Water!')
                  : (vi ? `⚠️ Vòng thu ${hud.zoneShrinkPercent}%` : `⚠️ Zone -${hud.zoneShrinkPercent}%`)}
                sx={{
                  fontWeight: 900, fontSize: '0.7rem',
                  ...(highContrast && {
                    bgcolor: '#ffffff',
                    color: '#b91c1c',
                    border: '2.5px solid #b91c1c',
                  }),
                }}
              />
            )}

            {hud.partyCupMode && hud.mode !== 'plushie_knockout' && (
              <Chip
                data-testid="bonkimals-party-cup-btn"
                size="small"
                color="warning"
                label={`👑 ${vi ? 'Cúp' : 'Cup'} (${hud.partyCupStandings?.[0]?.crowns ?? 0})`}
                onClick={() => setCupOpen(true)}
                sx={{ fontWeight: 900, fontSize: '0.7rem', cursor: 'pointer' }}
              />
            )}

            {hud.mode === 'plushie_knockout' && hud.remainingSec <= 30 && hud.remainingSec > 0 && (
              <Chip
                data-testid="bonkimals-sudden-death-badge"
                size="small"
                color="error"
                label={vi ? '🔥 TỬ CHIẾN' : '🔥 SUDDEN DEATH'}
                sx={{ fontWeight: 900, fontSize: '0.7rem' }}
              />
            )}

            {typeof hud.aliveCount === 'number' && typeof hud.totalCount === 'number' && hud.totalCount > 0 && (
              <Chip
                size="small"
                label={`${hud.aliveCount}/${hud.totalCount}`}
                color="success"
                variant="outlined"
                sx={{
                  display: { xs: 'inline-flex', sm: 'none' },
                  height: 20,
                  fontWeight: 900,
                  fontSize: '0.66rem',
                }}
              />
            )}

            <Typography
              sx={{
                fontWeight: 900,
                fontSize: { xs: '0.84rem', sm: '0.96rem' },
                color: hud.phase === 'SCRAMBLE' && hud.remainingSec <= 30 && hud.remainingSec > 0
                  ? 'error.main'
                  : 'primary.main',
              }}
            >
              {formatHudTimerLabel(hud.phase, hud.remainingSec)}
            </Typography>
          </Paper>

          {hud.hazardTelegraph && hud.phase !== 'FINISHED' && (
            <Chip
              data-testid="hud-hazard-telegraph-banner"
              size="small"
              color={hud.hazardTelegraph.severity}
              label={vi ? hud.hazardTelegraph.labelVi : hud.hazardTelegraph.labelEn}
              sx={{
                fontWeight: 900,
                fontSize: '0.75rem',
                border: '1.5px solid rgba(255,255,255,0.45)',
                boxShadow: reducedMotion ? 'none' : '0 4px 16px rgba(239, 68, 68, 0.45)',
              }}
            />
          )}

          {hud.mode === 'gummy_candy_rush' && (hud.giantCandyHolders ?? 0) > 0 && (
            <Chip
              data-testid="bonkimals-giant-candy-banner"
              size="small"
              color={(hud.giantCandyHolders ?? 0) >= 2 ? 'success' : 'warning'}
              label={(hud.giantCandyHolders ?? 0) >= 2
                ? (vi ? '🍬 2 người đang khiêng Kẹo Khổng Lồ!' : '🍬 2-Player Giant Candy Carry!')
                : (vi ? '🍬 1/2 người đang kéo kẹo — hỗ trợ ngay!' : '🍬 1/2 Carrying Candy — Help Pull!')}
              sx={{ fontWeight: 900 }}
            />
          )}
        </Stack>
      </Box>

      {/* Top-Left Live Scoreboard */}
      {!compact && hud.phase !== 'FINISHED' && ((hud.playerRoster && hud.playerRoster.length > 0) || hud.placements.length > 0) && (
        <Paper
          data-testid="bonkimals-live-scoreboard"
          elevation={0}
          sx={{
            ...panelSx,
            display: { xs: 'none', sm: 'block' },
            position: 'absolute',
            top: { xs: 56, sm: 54 },
            left: 10,
            zIndex: 5,
            px: 1.1,
            py: 0.75,
            width: { xs: 146, sm: 188 },
            pointerEvents: 'none',
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.4 }}>
            <Typography sx={{ fontSize: '0.66rem', fontWeight: 900, letterSpacing: '0.04em', color: 'text.secondary' }}>
              {vi ? 'ĐẤU TRƯỜNG' : 'ARENA'}
            </Typography>
            {typeof hud.aliveCount === 'number' && typeof hud.totalCount === 'number' && (
              <Typography sx={{ fontSize: '0.66rem', fontWeight: 900, color: 'success.main' }}>
                {hud.aliveCount}/{hud.totalCount}
              </Typography>
            )}
          </Stack>
          <Stack spacing={0.35}>
            {(hud.playerRoster && hud.playerRoster.length > 0
              ? hud.playerRoster
              : hud.placements.map((p) => ({
                  id: p.player_id,
                  name: p.display_name ?? p.player_id,
                  plushieId: 'bo',
                  score: p.score ?? 0,
                  roundWins: p.safe_rounds ?? 0,
                  eliminated: false,
                  dizzy: 0,
                }))
            ).slice(0, 6).map((row) => {
              const isMe = row.id === meId;
              const pl = PLUSHIES.find((p) => p.id === row.plushieId) ?? PLUSHIES[0];
              return (
                <Stack
                  key={row.id}
                  direction="row"
                  alignItems="center"
                  spacing={0.5}
                  sx={{
                    opacity: row.eliminated ? 0.5 : 1,
                    bgcolor: isMe ? (isDark ? 'rgba(56,189,248,0.16)' : 'rgba(3,105,161,0.1)') : 'transparent',
                    borderRadius: 1,
                    px: 0.4,
                    py: 0.15,
                  }}
                >
                  <Typography sx={{ fontSize: '0.78rem', lineHeight: 1 }}>{pl.emoji}</Typography>
                  <Typography sx={{ fontSize: '0.68rem', fontWeight: isMe ? 900 : 700, flexGrow: 1, textDecoration: row.eliminated ? 'line-through' : 'none' }} noWrap>
                    {row.name}
                  </Typography>
                  <Typography sx={{ fontSize: '0.68rem', fontWeight: 900, color: row.eliminated ? 'error.main' : 'warning.main' }}>
                    {row.eliminated ? 'KO' : `${row.roundWins}🏆`}
                  </Typography>
                </Stack>
              );
            })}
          </Stack>
        </Paper>
      )}

      {/* Top-Right Kill-Feed Toasts */}
      {!compact && hud.phase !== 'FINISHED' && hud.killFeed && hud.killFeed.length > 0 && (
        <Stack
          data-testid="bonkimals-kill-feed"
          spacing={0.5}
          alignItems="flex-end"
          sx={{
            position: 'absolute',
            top: { xs: 56, sm: 54 },
            right: 10,
            zIndex: 5,
            pointerEvents: 'none',
            maxWidth: { xs: 170, sm: 240 },
          }}
        >
          {hud.killFeed.slice(-4).map((kf) => {
            const causeIcon = kf.cause === 'weapon' ? '🔨' : kf.cause === 'hazard' ? '⚠️' : kf.cause === 'ring_out' ? '🌊' : '💥';
            return (
              <Paper
                key={kf.id}
                elevation={0}
                sx={{
                  ...panelSx,
                  borderRadius: '999px',
                  px: 1.1,
                  py: 0.3,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5,
                }}
              >
                <Typography sx={{ fontSize: '0.7rem', fontWeight: 800 }} noWrap>
                  {kf.killerName ? `${kf.killerName} ${causeIcon} ${kf.victimName}` : `${causeIcon} ${kf.victimName} KO`}
                </Typography>
              </Paper>
            );
          })}
        </Stack>
      )}

      <CountdownOverlay
        remaining={hud.phase === 'COUNTDOWN' ? (hud.countdownSec ?? hud.remainingSec) : null}
        showBonk={showBonk}
      />

      {!compact && (
        <PhaseBanner
          state={hud.phase}
          safeColor={hud.safeColor}
          safeLabel={safeGlyph || (colorKey ? colorKey.slice(0, 1).toUpperCase() : '')}
          roundNumber={hud.roundNumber}
          roundWinnerName={hud.roundWinnerName}
          activeChaosCard={hud.activeChaosCard}
          vi={vi}
        />
      )}

      {!compact && <ChaosCardOverlay card={hud.activeChaosCard ?? null} reducedMotion={reducedMotion} topOffset={74} />}

      {showAnimDebug && <AnimationDebugPanel />}

      {hud.phase !== 'FINISHED' && !hud.eliminated && (
        <StaminaRingHud
          stamina={hud.stamina}
          maxStamina={hud.maxStamina}
          dizzy={hud.dizzy}
          koRemaining={hud.koRemaining}
          heldItem={hud.heldItem}
          grabLeft={hud.grabLeft}
          grabRight={hud.grabRight}
          chargeProgress={chargeProgress}
          vi={vi}
        />
      )}

      {/* Tactical Diegetic Party Animals Status Pills (Weapon Ammo/Fuse / Charge Punch / Dual-Hand Grab / Exhausted) */}
      {hud.phase !== 'FINISHED' &&
        !hud.eliminated &&
        (Boolean(hud.heldItem) || chargeProgress > 0.05 || hud.grabLeft || hud.grabRight || hud.stamina < 20) && (
          <Stack
            direction="row"
            spacing={0.75}
            flexWrap="wrap"
            useFlexGap
            justifyContent="center"
            sx={{
              position: 'absolute',
              bottom: { xs: 118, sm: 78 },
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 7,
              pointerEvents: 'none',
              maxWidth: 'calc(100vw - 24px)',
            }}
          >
            {hud.heldItem && (() => {
              const weaponMeta = HC_WEAPONS.find((w) => w.id === hud.heldItem);
              const icon = weaponMeta?.icon ?? '🧸';
              const label = weaponMeta ? (vi ? weaponMeta.viLabel : weaponMeta.label) : hud.heldItem;
              const usesText =
                typeof hud.bombFuseSec === 'number' && hud.bombFuseSec > 0
                  ? ` · 💣 ${hud.bombFuseSec.toFixed(1)}s!`
                  : typeof hud.heldItemUses === 'number' && typeof hud.heldItemMaxUses === 'number'
                    ? ` · ${hud.heldItemUses}/${hud.heldItemMaxUses}`
                    : '';
              const isBombUrgent = typeof hud.bombFuseSec === 'number' && hud.bombFuseSec > 0 && hud.bombFuseSec <= 1.2;
              return (
                <Chip
                  data-testid="hud-weapon-ammo-badge"
                  size="small"
                  color={isBombUrgent ? 'error' : 'info'}
                  label={`${icon} ${label}${usesText}`}
                  sx={{
                    fontWeight: 900,
                    fontSize: '0.74rem',
                    border: '1px solid rgba(255, 255, 255, 0.45)',
                  }}
                />
              );
            })()}
            {chargeProgress > 0.05 && (
              <Chip
                data-testid="hud-charge-meter"
                size="small"
                color="warning"
                label={
                  vi
                    ? `🥊 GỒNG ĐẤM ${Math.round(Math.min(1, chargeProgress) * 100)}%`
                    : `🥊 CHARGING ${Math.round(Math.min(1, chargeProgress) * 100)}%`
                }
                sx={{
                  fontWeight: 900,
                  fontSize: '0.76rem',
                  boxShadow: reducedMotion ? 'none' : '0 0 14px rgba(245, 158, 11, 0.55)',
                  border: '1.5px solid rgba(255, 255, 255, 0.5)',
                }}
              />
            )}

            {(hud.grabLeft || hud.grabRight) && (
              <Chip
                data-testid="hud-grab-hands-indicator"
                size="small"
                color="secondary"
                label={[
                  hud.grabLeft ? (vi ? '🤛 Tay trái' : '🤛 Left Hand') : null,
                  hud.grabRight ? (vi ? '🤜 Tay phải' : '🤜 Right Hand') : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                sx={{
                  fontWeight: 900,
                  fontSize: '0.74rem',
                  border: '1px solid rgba(255, 255, 255, 0.35)',
                }}
              />
            )}

            {hud.stamina < 20 && (
              <Chip
                data-testid="hud-exhausted-badge"
                size="small"
                color="error"
                label={vi ? '💦 THỞ DỐC' : '💦 EXHAUSTED'}
                sx={{
                  fontWeight: 900,
                  fontSize: '0.74rem',
                  border: '1px solid rgba(255, 255, 255, 0.4)',
                }}
              />
            )}
          </Stack>
        )}

      {hud.eliminated && hud.phase !== 'FINISHED' && (
        <>
          <Box data-testid="bonkimals-ghost-aim-banner" sx={{ position: 'absolute', top: 108, left: '50%', transform: 'translateX(-50%)', zIndex: 6, pointerEvents: 'none', maxWidth: 'calc(100vw - 24px)' }}>
            <Chip
              color="info"
              label={vi ? '👻 Bay tự do — Nhắm & nhấn SPACE/H để ném phá rối!' : '👻 Free-Fly Ghost — Aim & press SPACE/H to haunt!'}
              sx={{ fontWeight: 800, boxShadow: '0 4px 16px rgba(56,189,248,0.4)' }}
            />
          </Box>
          <GhostToyHUD
            hauntCooldownSec={hud.hauntCooldownSec ?? 0}
            vi={vi}
            spectatedPlayerName={spectatedPlayerName}
            onHaunt={() => onTriggerAction('haunt')}
            onBoo={() => onSelectEmote(1)}
            onSpectate={onCycleSpectate}
          />
        </>
      )}

      {hud.mash && hud.mash.remaining > 0 && hud.phase !== 'FINISHED' && (
        <Box sx={{ position: 'absolute', bottom: { xs: 140, sm: 98 }, left: '50%', transform: 'translateX(-50%)', zIndex: 7, pointerEvents: 'none' }}>
          <Paper elevation={0} sx={{ ...panelSx, borderRadius: '999px', px: 2, py: 0.7, border: '2px solid', borderColor: 'warning.main' }}>
            <Typography sx={{ fontWeight: 900, fontSize: '0.8rem', textAlign: 'center' }}>
              {isTouchMode
                ? (vi ? 'Giãy thoát! Chạm liên tục' : 'Tap rapidly to break free!')
                : (vi ? 'Giãy thoát! Nhấn SPACE liên tục' : 'Mash SPACE to break free!')}
            </Typography>
          </Paper>
        </Box>
      )}

      <EmoteWheelHud
        open={emoteWheelOpen}
        onSelect={onSelectEmote}
        onClose={onCloseEmoteWheel}
        recentEmote={recentEmote}
        vi={vi}
      />

      {/* Bottom Controls: Touch-only HUD on coarse-pointer devices; non-clickable key-cap hints on Desktop */}
      {hud.phase !== 'FINISHED' && !isTouchMode && (
        <DesktopKeyHints
          vi={vi}
          skillsEnabled={skillsEnabled}
          eliminated={Boolean(hud.eliminated)}
          mashActive={Boolean(hud.mash && hud.mash.remaining > 0)}
        />
      )}

      {hud.phase !== 'FINISHED' && isTouchMode && (
        <Box
          data-testid="bonkimals-touch-hud"
          sx={{
            position: 'absolute', bottom: 12, left: 10, right: 10, zIndex: 5,
            display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', pointerEvents: 'none',
          }}
        >
          <Box sx={{ pointerEvents: 'auto' }}>
            <VirtualJoystick size={86} active onChange={onJoystickMove} />
          </Box>

          <Box sx={{ pointerEvents: 'auto', maxWidth: { xs: 204, sm: 340 }, ml: 'auto' }}>
            {hud.eliminated ? (
              <Stack direction="row" spacing={0.75} justifyContent="flex-end">
                <Button variant="contained" color="info" disabled={(hud.hauntCooldownSec ?? 0) > 0} onClick={() => onTriggerAction('haunt')} sx={touchBtnSx}>
                  {(hud.hauntCooldownSec ?? 0) > 0 ? `${hud.hauntCooldownSec}s` : (vi ? 'Phá [H]' : 'Haunt [H]')}
                </Button>
                <Button variant="contained" color="secondary" onClick={onToggleEmoteWheel} sx={touchBtnSx}>
                  😀
                </Button>
              </Stack>
            ) : hud.mash && hud.mash.remaining > 0 ? (
              <Stack direction="row" spacing={0.75} justifyContent="flex-end">
                <Button
                  data-testid="touch-mash-wake-btn"
                  variant="contained"
                  color="warning"
                  onClick={() => onTriggerAction('mash')}
                  sx={{
                    ...touchBtnSx,
                    minWidth: 156,
                    py: 1.25,
                    fontSize: '0.88rem',
                    boxShadow: reducedMotion ? 'none' : '0 0 18px rgba(245, 158, 11, 0.65)',
                  }}
                >
                  {vi ? '⚡ NHÁY ĐỂ TỈNH!' : '⚡ TAP TO WAKE UP!'}
                </Button>
              </Stack>
            ) : (
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: { xs: 0.45, sm: 0.75 } }}>
                <Button
                  data-testid="touch-jump-btn"
                  variant="contained"
                  onPointerDown={() => {
                    onHoldAction(BMInputFlags.JUMP, true);
                    onTriggerAction('jump');
                  }}
                  onPointerUp={() => onHoldAction(BMInputFlags.JUMP, false)}
                  onPointerCancel={() => onHoldAction(BMInputFlags.JUMP, false)}
                  onPointerLeave={() => onHoldAction(BMInputFlags.JUMP, false)}
                  sx={touchBtnSx}
                >
                  {vi ? 'Nhảy' : 'Jump'}
                </Button>
                <Button
                  variant="contained"
                  color="warning"
                  onPointerDown={() => onHoldAction(BMInputFlags.SLAP, true)}
                  onPointerUp={() => onHoldAction(BMInputFlags.SLAP, false)}
                  onPointerLeave={() => onHoldAction(BMInputFlags.SLAP, false)}
                  sx={touchBtnSx}
                >
                  {vi ? 'Tát' : 'Punch'}
                </Button>
                <Button
                  variant="contained"
                  color="secondary"
                  onPointerDown={() => onHoldAction(BMInputFlags.GRAB_LEFT, true)}
                  onPointerUp={() => onHoldAction(BMInputFlags.GRAB_LEFT, false)}
                  onPointerLeave={() => onHoldAction(BMInputFlags.GRAB_LEFT, false)}
                  sx={touchBtnSx}
                >
                  {vi ? 'Túm L' : 'Grab L'}
                </Button>
                <Button
                  variant="contained"
                  color="secondary"
                  onPointerDown={() => onHoldAction(BMInputFlags.GRAB_RIGHT, true)}
                  onPointerUp={() => onHoldAction(BMInputFlags.GRAB_RIGHT, false)}
                  onPointerLeave={() => onHoldAction(BMInputFlags.GRAB_RIGHT, false)}
                  sx={touchBtnSx}
                >
                  {vi ? 'Túm R' : 'Grab R'}
                </Button>
                <Button variant="contained" color="error" onClick={() => onTriggerAction('dropkick')} sx={touchBtnSx}>
                  {vi ? 'Đá bay' : 'Dropkick'}
                </Button>
                {skillsEnabled ? (
                  <Button variant="contained" color="success" onClick={() => onTriggerAction('skill')} sx={touchBtnSx}>
                    {vi ? 'Chiêu' : 'Skill'}
                  </Button>
                ) : (
                  <Button variant="contained" color="info" onClick={() => onTriggerAction('throw')} sx={touchBtnSx}>
                    {vi ? 'Ném' : 'Throw'}
                  </Button>
                )}
                <Button
                  data-testid="touch-block-btn"
                  variant="contained"
                  color="info"
                  onPointerDown={() => onHoldAction(BMInputFlags.BLOCK, true)}
                  onPointerUp={() => onHoldAction(BMInputFlags.BLOCK, false)}
                  onPointerCancel={() => onHoldAction(BMInputFlags.BLOCK, false)}
                  onPointerLeave={() => onHoldAction(BMInputFlags.BLOCK, false)}
                  sx={touchBtnSx}
                >
                  {vi ? '🛡️ Đỡ' : '🛡️ Block'}
                </Button>
                <Button variant="contained" onClick={onToggleEmoteWheel} aria-label={vi ? 'Biểu cảm' : 'Emote'} sx={touchBtnSx}>
                  😀
                </Button>
              </Box>
            )}
          </Box>
        </Box>
      )}

      {/* Match Finished Podium Modal */}
      {hud.phase === 'FINISHED' && (
        <Box sx={{ position: 'absolute', inset: 0, zIndex: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2, bgcolor: 'rgba(7, 11, 20, 0.64)', backdropFilter: 'blur(6px)' }}>
          <Paper elevation={0} sx={{ ...panelSx, p: { xs: 2, sm: 3 }, maxWidth: 520, width: '100%', maxHeight: '90dvh', overflowY: 'auto' }}>
            <ResultsPodium
              placements={hud.placements}
              myPlayerId={meId}
              plushieIdOverride={selectedPlushieId as HCPlushieId}
              customColor={selectedColor}
              selectedAccessory={normalizeAccessoryForAvatar(selectedAccessory)}
              arenaMode={hud.mode === 'plushie_knockout'}
            />
            <Stack direction="row" spacing={1} justifyContent="center" flexWrap="wrap" useFlexGap sx={{ mt: 2 }}>
              <Button variant="contained" onClick={onQuickRematch} disabled={busy === 'rematch'} sx={{ borderRadius: '999px', fontWeight: 800 }}>
                {vi ? 'Đấu lại (Quick Rematch)' : 'Quick Rematch'}
              </Button>
              <Button variant="outlined" onClick={onRestart} sx={{ borderRadius: '999px', fontWeight: 800 }}>
                {vi ? 'Chơi lại' : 'Play again'}
              </Button>
              <Button variant="outlined" onClick={onBackToLobby} sx={{ borderRadius: '999px', fontWeight: 800 }}>
                {vi ? 'Về sảnh phòng' : 'Back to lobby'}
              </Button>
            </Stack>
          </Paper>
        </Box>
      )}

      {/* Party Cup Standings Drawer/Modal */}
      <Dialog open={cupOpen} onClose={() => setCupOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 900 }}>👑 Party Cup</DialogTitle>
        <DialogContent>
          <PartyCupManager
            players={cupPlayers}
            myPlayerId={meId}
            activeMode={hud.mode}
            inMatch={hud.phase !== 'FINISHED'}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
