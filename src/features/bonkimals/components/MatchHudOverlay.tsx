import React from 'react';
import { Box, Button, Chip, Paper, Stack, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import type { BonkimalsAction } from '../hooks/useBonkimalsSocket';
import { useDeviceInputMode, type DeviceInputMode } from '../hooks/useDeviceInputMode';
import { PLUSHIES, normalizeAccessoryForAvatar, type HCSocketAccessoryId } from '../theme';
import { BMInputFlags, type PartyCupStanding } from '../transport/roomSnapshot';
import { HC_WEAPONS, type HCGameMode, type HCPlushieId } from '../types';
import { AnimationDebugPanel, isDebugAnimUrlEnabled } from './AnimationDebugPanel';
import { CountdownOverlay } from './CountdownOverlay';
import { DesktopKeyHints } from './DesktopKeyHints';
import { EmoteWheelHud, type ActiveEmoteToast } from './EmoteWheelHud';
import { GhostToyHUD } from './GhostToyHUD';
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
  activeChaosCard?: { id: string; name: string; description: string; rarity: string } | null;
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
    onQuickRematch, onBackToLobby,
  } = props;

  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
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
    borderRadius: '18px',
    backdropFilter: 'blur(12px)',
    backgroundColor: isDark ? 'rgba(7, 11, 20, 0.84)' : 'rgba(255, 255, 255, 0.90)',
    border: isDark ? '1px solid rgba(255, 255, 255, 0.14)' : '1px solid rgba(203, 213, 225, 0.88)',
    boxShadow: isDark ? '0 14px 36px rgba(0, 0, 0, 0.42)' : '0 14px 36px rgba(15, 23, 42, 0.12)',
  };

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

  const rosterRows =
    hud.playerRoster && hud.playerRoster.length > 0
      ? hud.playerRoster
      : hud.placements.map((p) => ({
          id: p.player_id,
          name: p.display_name ?? p.player_id,
          plushieId: p.plushie_type ?? 'bo',
          score: p.score ?? 0,
          roundWins: p.safe_rounds ?? 0,
          eliminated: false,
          dizzy: 0,
        }));

  const champion = [...(hud.placements ?? [])].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))[0];

  return (
    <>
      {/* Screen 3: Minimalist Top-Center Timer + Crown Tracker Pill */}
      {hud.phase !== 'FINISHED' && (
        <Box sx={{ position: 'absolute', top: { xs: 52, sm: 12 }, left: '50%', transform: 'translateX(-50%)', zIndex: 5, pointerEvents: 'none', maxWidth: 'calc(100vw - 16px)' }}>
          <Stack spacing={0.5} alignItems="center">
            <Paper
              elevation={0}
              sx={{
                ...panelSx,
                borderRadius: '999px',
                px: { xs: 1.25, sm: 2 },
                py: 0.45,
                display: 'flex',
                alignItems: 'center',
                gap: { xs: 0.75, sm: 1.25 },
                pointerEvents: 'auto',
                flexWrap: 'wrap',
                justifyContent: 'center',
              }}
            >
              <Typography sx={{ fontWeight: 800, fontSize: { xs: '0.74rem', sm: '0.84rem' } }}>
                {vi ? `Hiệp ${hud.roundNumber}` : `R${hud.roundNumber}`} · 👑 {hud.maxRounds || 3}
              </Typography>

              {(hud.waterAlert || (hud.zoneShrinkPercent ?? 0) > 5) && (
                <Chip
                  data-testid="bonkimals-ko-zone-alert"
                  size="small"
                  color={hud.waterAlert ? 'info' : 'warning'}
                  label={hud.waterAlert
                    ? (vi ? '🌊 Nước dâng!' : '🌊 Rising Water!')
                    : (vi ? `⚠️ Vòng thu ${hud.zoneShrinkPercent}%` : `⚠️ Zone -${hud.zoneShrinkPercent}%`)}
                  sx={{
                    fontWeight: 900,
                    fontSize: '0.7rem',
                    ...(highContrast && {
                      bgcolor: '#ffffff',
                      color: '#b91c1c',
                      border: '2.5px solid #b91c1c',
                    }),
                  }}
                />
              )}

              {hud.remainingSec <= 30 && hud.remainingSec > 0 && hud.phase === 'SCRAMBLE' && (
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
                  fontSize: { xs: '0.86rem', sm: '0.98rem' },
                  color: hud.phase === 'SCRAMBLE' && hud.remainingSec <= 30 && hud.remainingSec > 0
                    ? 'error.main'
                    : 'primary.main',
                }}
              >
                {formatHudTimerLabel(hud.phase, hud.remainingSec)}
              </Typography>
            </Paper>

            {hud.hazardTelegraph && (
              <Chip
                data-testid="hud-hazard-telegraph-banner"
                size="small"
                color={hud.hazardTelegraph.severity}
                label={vi ? hud.hazardTelegraph.labelVi : hud.hazardTelegraph.labelEn}
                sx={{
                  fontWeight: 900,
                  fontSize: '0.74rem',
                  border: '1.5px solid rgba(255,255,255,0.45)',
                  boxShadow: reducedMotion ? 'none' : '0 4px 16px rgba(239, 68, 68, 0.42)',
                }}
              />
            )}
          </Stack>
        </Box>
      )}

      {/* Top-Left Compact Crown Tracker Scoreboard */}
      {!compact && hud.phase !== 'FINISHED' && rosterRows.length > 0 && (
        <Paper
          data-testid="bonkimals-live-scoreboard"
          elevation={0}
          sx={{
            ...panelSx,
            display: { xs: 'none', sm: 'block' },
            position: 'absolute',
            top: 52,
            left: 10,
            zIndex: 5,
            px: 1.1,
            py: 0.7,
            width: 192,
            pointerEvents: 'none',
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.35 }}>
            <Typography sx={{ fontSize: '0.65rem', fontWeight: 900, letterSpacing: '0.04em', color: 'text.secondary' }}>
              {vi ? 'VƯƠNG MIỆN' : 'CROWNS'}
            </Typography>
            {typeof hud.aliveCount === 'number' && typeof hud.totalCount === 'number' && (
              <Typography sx={{ fontSize: '0.65rem', fontWeight: 900, color: 'success.main' }}>
                {hud.aliveCount}/{hud.totalCount}
              </Typography>
            )}
          </Stack>
          <Stack spacing={0.3}>
            {rosterRows.slice(0, 6).map((row) => {
              const isMe = row.id === meId;
              const pl = PLUSHIES.find((p) => p.id === row.plushieId) ?? PLUSHIES[0];
              const crowns = Math.max(0, Math.min(3, row.roundWins ?? 0));
              return (
                <Stack
                  key={row.id}
                  direction="row"
                  alignItems="center"
                  spacing={0.5}
                  sx={{
                    opacity: row.eliminated ? 0.48 : 1,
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
                    {row.eliminated ? 'KO' : crowns > 0 ? '👑'.repeat(crowns) : '·'}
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
          spacing={0.45}
          alignItems="flex-end"
          sx={{
            position: 'absolute',
            top: 52,
            right: 10,
            zIndex: 5,
            pointerEvents: 'none',
            maxWidth: { xs: 170, sm: 230 },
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
                  px: 1.05,
                  py: 0.25,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5,
                }}
              >
                <Typography sx={{ fontSize: '0.69rem', fontWeight: 800 }} noWrap>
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
          roundNumber={hud.roundNumber}
          roundWinnerName={hud.roundWinnerName}
          vi={vi}
        />
      )}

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

      {/* Tactical Status Pills (only when holding weapon / charging / grabbing / exhausted) */}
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
              bottom: { xs: 118, sm: 74 },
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
          <Box data-testid="bonkimals-ghost-aim-banner" sx={{ position: 'absolute', top: 102, left: '50%', transform: 'translateX(-50%)', zIndex: 6, pointerEvents: 'none', maxWidth: 'calc(100vw - 24px)' }}>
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
        <Box sx={{ position: 'absolute', bottom: { xs: 140, sm: 94 }, left: '50%', transform: 'translateX(-50%)', zIndex: 7, pointerEvents: 'none' }}>
          <Paper elevation={0} sx={{ ...panelSx, borderRadius: '999px', px: 2, py: 0.65, border: '2px solid', borderColor: 'warning.main' }}>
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

      {/* Bottom Controls: Collapsible PC Key Hints on Desktop, Touch Controls on Mobile */}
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
                  {vi ? 'Đấm' : 'Punch'}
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
                <Button variant="contained" color="info" onClick={() => onTriggerAction('throw')} sx={touchBtnSx}>
                  {vi ? 'Ném' : 'Throw'}
                </Button>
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

      {/* Screen 4 — 3D Championship Podium: Top Champion Banner + Bottom Glass Bar (Center Open for 3D Podium!) */}
      {hud.phase === 'FINISHED' && (
        <Box
          data-testid="bonkimals-podium-overlay"
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: 8,
            pointerEvents: 'none',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            alignItems: 'center',
            px: { xs: 1.5, sm: 3 },
            pt: { xs: 7, sm: 2.5 },
            pb: { xs: 1.5, sm: 2.5 },
          }}
        >
          {/* Sleek Top Championship Banner */}
          <Paper
            elevation={0}
            data-testid="bonkimals-champion-banner"
            sx={{
              ...panelSx,
              pointerEvents: 'auto',
              borderRadius: '999px',
              px: { xs: 2, sm: 3.5 },
              py: { xs: 0.75, sm: 1 },
              border: '2px solid #fbbf24',
              textAlign: 'center',
            }}
          >
            <Typography
              sx={{
                fontWeight: 900,
                fontSize: { xs: '0.88rem', sm: '1.15rem' },
                letterSpacing: '0.03em',
                color: isDark ? '#fde047' : '#b45309',
              }}
            >
              {vi ? 'NHÀ VÔ ĐỊCH ĐẤU TRƯỜNG 👑' : 'ARENA CHAMPION 👑'}
              {champion?.display_name ? ` · ${champion.display_name}` : ''}
            </Typography>
          </Paper>

          {/* Compact Bottom Glass Bar with Final Placements & Action CTAs */}
          <Paper
            elevation={0}
            sx={{
              ...panelSx,
              pointerEvents: 'auto',
              p: { xs: 1.25, sm: 1.75 },
              maxWidth: 720,
              width: '100%',
            }}
          >
            <Stack spacing={1.25} alignItems="center">
              <ResultsPodium
                compact
                placements={hud.placements}
                myPlayerId={meId}
                plushieIdOverride={selectedPlushieId as HCPlushieId}
                customColor={selectedColor}
                selectedAccessory={normalizeAccessoryForAvatar(selectedAccessory)}
                arenaMode
              />
              <Stack direction="row" spacing={1.25} justifyContent="center" flexWrap="wrap" useFlexGap>
                <Button
                  data-testid="bonkimals-podium-rematch-btn"
                  variant="contained"
                  onClick={onQuickRematch}
                  disabled={busy === 'rematch'}
                  sx={{ borderRadius: '999px', fontWeight: 900, px: 3 }}
                >
                  {vi ? 'Đấu Lại Ngay' : 'Play Again'}
                </Button>
                <Button
                  data-testid="bonkimals-podium-lobby-btn"
                  variant="outlined"
                  onClick={onBackToLobby}
                  sx={{ borderRadius: '999px', fontWeight: 800, px: 2.5 }}
                >
                  {vi ? 'Về Phòng Chờ' : 'Back to Lobby'}
                </Button>
              </Stack>
            </Stack>
          </Paper>
        </Box>
      )}
    </>
  );
}
