import React from 'react';
import { Box, Button, Chip, Dialog, DialogContent, DialogTitle, Paper, Stack, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import type { BonkimalsAction } from '../hooks/useBonkimalsSocket';
import { COLOR_RUSH_SHAPE_ICONS, GUMMY_TILE_COLORS, normalizeAccessoryForAvatar, type HCSocketAccessoryId } from '../theme';
import { BMInputFlags, type PartyCupStanding } from '../transport/roomSnapshot';
import type { HCEnginePlayer, HCGameMode, HCPlushieId } from '../types';
import { ChaosCardOverlay, type ChaosCardView } from './ChaosCardOverlay';
import { EmoteWheelHud, type ActiveEmoteToast } from './EmoteWheelHud';
import { PartyCupManager } from './PartyCupManager';
import { ResultsPodium, type PodiumPlacement } from './ResultsPodium';
import { StaminaRingHud } from './StaminaRingHud';
import { VirtualJoystick } from './VirtualJoystick';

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
  grabLeft: boolean;
  grabRight: boolean;
  teamScores?: [number, number];
  giantCandyHolders?: number;
  zoneShrinkPercent?: number;
  waterAlert?: boolean;
  partyCupStandings?: PartyCupStanding[];
  placements: PodiumPlacement[];
}

interface MatchHudOverlayProps {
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

export function MatchHudOverlay(props: MatchHudOverlayProps): React.JSX.Element {
  const {
    vi, hud, meId, busy, skillsEnabled, reducedMotion,
    selectedPlushieId, selectedColor, selectedAccessory,
    emoteWheelOpen, recentEmote, chargeProgress,
    onJoystickMove, onTriggerAction, onHoldAction,
    onToggleEmoteWheel, onSelectEmote, onCloseEmoteWheel,
    onQuickRematch, onRestart, onBackToLobby,
  } = props;

  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [cupOpen, setCupOpen] = React.useState(false);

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
                  bgcolor: safeMeta?.surface ?? '#FFD43B',
                  color: '#0b1220',
                  border: '1.5px solid #ffffff',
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
                sx={{ fontWeight: 900, fontSize: '0.7rem' }}
              />
            )}

            {hud.partyCupMode && (
              <Chip
                data-testid="bonkimals-party-cup-btn"
                size="small"
                color="warning"
                label={`👑 ${vi ? 'Cúp' : 'Cup'} (${hud.partyCupStandings?.[0]?.crowns ?? 0})`}
                onClick={() => setCupOpen(true)}
                sx={{ fontWeight: 900, fontSize: '0.7rem', cursor: 'pointer' }}
              />
            )}

            <Typography sx={{ fontWeight: 900, fontSize: { xs: '0.84rem', sm: '0.96rem' }, color: hud.remainingSec <= 30 ? 'error.main' : 'primary.main' }}>
              {hud.remainingSec}s
            </Typography>
          </Paper>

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

      <ChaosCardOverlay card={hud.activeChaosCard ?? null} reducedMotion={reducedMotion} topOffset={74} />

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

      {hud.eliminated && hud.phase !== 'FINISHED' && (
        <Box data-testid="bonkimals-ghost-aim-banner" sx={{ position: 'absolute', top: 108, left: '50%', transform: 'translateX(-50%)', zIndex: 6, pointerEvents: 'none', maxWidth: 'calc(100vw - 24px)' }}>
          <Chip
            color="info"
            label={vi ? '👻 Bay tự do — Nhắm & nhấn SPACE/H để ném phá rối!' : '👻 Free-Fly Ghost — Aim & press SPACE/H to haunt!'}
            sx={{ fontWeight: 800, boxShadow: '0 4px 16px rgba(56,189,248,0.4)' }}
          />
        </Box>
      )}

      {hud.mash && hud.mash.remaining > 0 && hud.phase !== 'FINISHED' && (
        <Box sx={{ position: 'absolute', bottom: { xs: 140, sm: 98 }, left: '50%', transform: 'translateX(-50%)', zIndex: 7, pointerEvents: 'none' }}>
          <Paper elevation={0} sx={{ ...panelSx, borderRadius: '999px', px: 2, py: 0.7, border: '2px solid', borderColor: 'warning.main' }}>
            <Typography sx={{ fontWeight: 900, fontSize: '0.8rem', textAlign: 'center' }}>
              {vi ? 'Giãy thoát! Nhấn SPACE / TAP' : 'Mash SPACE / TAP'}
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

      {/* Bottom Controls (320px safe) */}
      {hud.phase !== 'FINISHED' && (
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
            ) : (
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: { xs: 0.45, sm: 0.75 } }}>
                <Button variant="contained" onClick={() => onTriggerAction('jump')} sx={touchBtnSx}>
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
                <Button variant="contained" color="info" onClick={() => onTriggerAction('kick')} sx={touchBtnSx}>
                  {vi ? 'Đá' : 'Kick'}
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
