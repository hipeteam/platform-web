import React from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Close as CloseIcon,
  Layers as LayersIcon,
  Refresh as RefreshIcon,
  ViewInAr as ViewInArIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { useLanguage } from '@/lib/language-context';
import { useServerWakeupNotice } from '@/core/api/coldStart';
import { getApiErrorMessage } from '@/services/api';
import {
  createBonkimalsRoom,
  joinBonkimalsRoom,
  listBonkimalsRooms,
  type BonkimalsPublicRoomSummary,
} from '../api/bonkimalsApi';
import { useRenderMode } from '../lib/useRenderMode';
import { useReducedMotion } from '../lib/useReducedMotion';
import { sound } from '../lib/sound';
import { BonkimalsDiorama3D } from '../three/BonkimalsDiorama3D';
import { BonkimalsTutorialModal } from '../components/BonkimalsTutorialModal';
import { PlushieRosterModal } from '../components/PlushieRosterModal';
import { BattlePassModal } from '../components/BattlePassModal';
import { PlushieAvatar } from '../components/PlushieAvatar';
import {
  PLAYABLE_PLUSHIES,
  PLUSHIE_COLOR_SWATCHES,
  SOCKET_ACCESSORIES,
  normalizeAccessoryForAvatar,
  type HCSocketAccessoryId,
} from '../theme';
import type { HCPlushieId, HCRoomModeChoice } from '../types';

export function resolveQuickBotRoomCode(_mode?: HCRoomModeChoice): string {
  return 'BOT-PARTY';
}

const GUEST_NAME_STORAGE_KEY = 'bonkimals_guest_name';

function readSavedGuestName(): string {
  try {
    const saved = localStorage.getItem(GUEST_NAME_STORAGE_KEY);
    if (saved && saved.trim()) return saved.trim();
  } catch {
    // ignore storage errors
  }
  return `Thú Bông #${Math.floor(100 + Math.random() * 900)}`;
}

function readSavedPlushie(): string {
  try {
    const saved = localStorage.getItem('bonkimals_plushie_id')?.trim() ?? '';
    if (PLAYABLE_PLUSHIES.some((p) => p.id === saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return PLAYABLE_PLUSHIES[0].id;
}

function readSavedColor(): string | null {
  try {
    const c = localStorage.getItem('bonkimals_plushie_color');
    return c && c.trim() ? c.trim() : null;
  } catch {
    return null;
  }
}

function readSavedAccessory(): HCSocketAccessoryId {
  try {
    const saved = localStorage.getItem('bonkimals_plushie_accessory')?.trim() ?? 'none';
    if (saved === 'ribbon') return 'bowtie';
    if (SOCKET_ACCESSORIES.some((a) => a.id === saved)) return saved as HCSocketAccessoryId;
  } catch {
    // ignore storage errors
  }
  return 'none';
}

function generateLocalCode(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${suffix}`;
}

/**
 * Screen 1 — 3D Locker Main Menu (Party Animals style).
 * Full-bleed live 3D plushie spotlight turntable + left party action menu
 * + bottom-center inline plushie/color/accessory locker dock.
 */
export function BonkimalsLobbyPage(): React.JSX.Element {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { isAuthenticated, user } = useAuth();
  const { lang } = useLanguage();
  const vi = lang === 'vi';
  const { renderMode, setRenderMode, webglSupported } = useRenderMode();
  const reducedMotion = useReducedMotion();
  const { showWakeupNotice } = useServerWakeupNotice(true);

  const [roomCode, setRoomCode] = React.useState('');
  const [guestName, setGuestName] = React.useState<string>(() => user?.displayName || readSavedGuestName());
  const [selectedPlushieId, setSelectedPlushieId] = React.useState<string>(readSavedPlushie);
  const [selectedColor, setSelectedColor] = React.useState<string | null>(readSavedColor);
  const [selectedAccessory, setSelectedAccessory] = React.useState<HCSocketAccessoryId>(readSavedAccessory);
  const [busy, setBusy] = React.useState<'create' | 'join' | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [tutorialOpen, setTutorialOpen] = React.useState(false);
  const [rosterOpen, setRosterOpen] = React.useState(false);
  const [battlePassOpen, setBattlePassOpen] = React.useState(false);
  const [roomsOpen, setRoomsOpen] = React.useState(false);
  const [roomsLoading, setRoomsLoading] = React.useState(false);
  const [publicRooms, setPublicRooms] = React.useState<BonkimalsPublicRoomSummary[]>([]);

  const activeIdx = Math.max(0, PLAYABLE_PLUSHIES.findIndex((p) => p.id === selectedPlushieId));
  const activePlushie = PLAYABLE_PLUSHIES[activeIdx] ?? PLAYABLE_PLUSHIES[0];

  const updateLoadout = React.useCallback(
    (nextId: string, nextColor: string | null, nextAcc: HCSocketAccessoryId) => {
      setSelectedPlushieId(nextId);
      setSelectedColor(nextColor);
      setSelectedAccessory(nextAcc);
      try {
        localStorage.setItem('bonkimals_plushie_id', nextId);
        if (nextColor) localStorage.setItem('bonkimals_plushie_color', nextColor);
        else localStorage.removeItem('bonkimals_plushie_color');
        localStorage.setItem('bonkimals_plushie_accessory', nextAcc);
      } catch {
        // ignore storage errors
      }
    },
    [],
  );

  const cyclePlushie = (delta: number) => {
    const nextIdx = (activeIdx + delta + PLAYABLE_PLUSHIES.length) % PLAYABLE_PLUSHIES.length;
    const next = PLAYABLE_PLUSHIES[nextIdx] ?? PLAYABLE_PLUSHIES[0];
    sound.play('click');
    sound.playSpeciesVocal(next.id, 'happy');
    updateLoadout(next.id, selectedColor, selectedAccessory);
  };

  const refreshRooms = React.useCallback(async () => {
    setRoomsLoading(true);
    const list = await listBonkimalsRooms();
    setPublicRooms(list);
    setRoomsLoading(false);
  }, []);

  const openRoomsModal = () => {
    setRoomsOpen(true);
    void refreshRooms();
  };

  const persistGuestName = (name: string) => {
    setGuestName(name);
    try {
      localStorage.setItem(GUEST_NAME_STORAGE_KEY, name);
    } catch {
      // ignore storage errors
    }
  };

  const onInstantBotPlay = () => {
    setError(null);
    sound.play('click');
    navigate(`/bonkimals/rooms/${resolveQuickBotRoomCode()}`);
  };

  const onCreate = async () => {
    setError(null);
    setBusy('create');
    try {
      if (isAuthenticated) {
        const res = await createBonkimalsRoom({
          playerName: user?.displayName || guestName,
          plushieType: selectedPlushieId,
          isGuest: false,
        });
        navigate(`/bonkimals/rooms/${encodeURIComponent(res.room_code)}`);
      } else {
        navigate(`/bonkimals/rooms/${encodeURIComponent(generateLocalCode('LOCAL'))}`);
      }
    } catch (e) {
      setError(getApiErrorMessage(e, vi ? 'Không thể tạo phòng' : 'Failed to create room'));
    } finally {
      setBusy(null);
    }
  };

  const joinByCode = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return;
    setError(null);
    setBusy('join');
    try {
      if (/^(BOT-|LOCAL-)/i.test(code) || !isAuthenticated) {
        const target = /^(BOT-|LOCAL-)/i.test(code) ? code : `LOCAL-${code}`;
        navigate(`/bonkimals/rooms/${encodeURIComponent(target)}`);
      } else {
        await joinBonkimalsRoom(code, {
          playerName: user?.displayName || guestName,
          plushieType: selectedPlushieId,
          isGuest: false,
        });
        navigate(`/bonkimals/rooms/${encodeURIComponent(code)}`);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, vi ? 'Không thể tham gia phòng' : 'Failed to join room'));
    } finally {
      setBusy(null);
    }
  };

  const onJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    await joinByCode(roomCode);
  };

  const floatingPanelSx = {
    borderRadius: '18px',
    backdropFilter: 'blur(14px)',
    backgroundColor: isDark ? 'rgba(7, 11, 20, 0.82)' : 'rgba(255, 255, 255, 0.88)',
    border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(203, 213, 225, 0.85)',
    boxShadow: isDark ? '0 16px 40px rgba(0, 0, 0, 0.45)' : '0 16px 40px rgba(15, 23, 42, 0.12)',
  };

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: '100dvh',
        minHeight: '100dvh',
        overflow: 'hidden',
        bgcolor: isDark ? '#070b14' : '#f1f5f9',
      }}
    >
      {/* Full-bleed Live 3D Locker Turntable */}
      <Box sx={{ position: 'absolute', inset: 0, zIndex: 0 }}>
        {webglSupported ? (
          <BonkimalsDiorama3D
            mode="title"
            meshStyle={renderMode}
            plushieId={selectedPlushieId}
            customColor={selectedColor}
            accessory={selectedAccessory}
          />
        ) : (
          <Box
            data-testid="bonkimals-webgl-fallback-banner"
            sx={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1.5,
              px: 2,
              background: isDark
                ? 'radial-gradient(circle at 50% 45%, #1e293b 0%, #070b14 70%)'
                : 'radial-gradient(circle at 50% 45%, #e0f2fe 0%, #f1f5f9 70%)',
            }}
          >
            <PlushieAvatar
              name={activePlushie.name}
              playerId={activePlushie.id}
              plushieId={activePlushie.id as HCPlushieId}
              customColor={selectedColor}
              accessory={normalizeAccessoryForAvatar(selectedAccessory)}
              size={96}
            />
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 700, textAlign: 'center', maxWidth: 320 }}>
              {vi
                ? 'Trình duyệt hiện không hỗ trợ WebGL 3D. Bật tăng tốc phần cứng để xem sân đấu 3D.'
                : 'WebGL 3D is unavailable in this browser. Enable hardware acceleration for the 3D arena.'}
            </Typography>
          </Box>
        )}
      </Box>

      {/* Dev-only 3D render style switch */}
      {webglSupported && import.meta.env.DEV && (
        <Box sx={{ position: 'absolute', top: 14, right: 16, zIndex: 5 }}>
          <Paper
            elevation={0}
            sx={{
              ...floatingPanelSx,
              borderRadius: '999px',
              p: 0.35,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <Button
              size="small"
              onClick={() => setRenderMode('3d-glb')}
              variant={renderMode === '3d-glb' ? 'contained' : 'text'}
              startIcon={<ViewInArIcon sx={{ fontSize: 15 }} />}
              sx={{ minWidth: 70, py: 0.25, px: 1, borderRadius: '999px', fontSize: '0.72rem', fontWeight: 800, whiteSpace: 'nowrap' }}
            >
              GLB
            </Button>
            <Button
              size="small"
              onClick={() => setRenderMode('3d-geo')}
              variant={renderMode === '3d-geo' ? 'contained' : 'text'}
              startIcon={<LayersIcon sx={{ fontSize: 15 }} />}
              sx={{ minWidth: 70, py: 0.25, px: 1, borderRadius: '999px', fontSize: '0.72rem', fontWeight: 800, whiteSpace: 'nowrap' }}
            >
              Geo
            </Button>
          </Paper>
        </Box>
      )}

      {/* Foreground HUD: Left Party Menu + Bottom-Center Locker Dock (open center for 3D plushie) */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          px: { xs: 1.5, sm: 3.5, md: 5 },
          pt: { xs: 2, sm: 3.5 },
          pb: { xs: 1.5, sm: 2.5 },
          pointerEvents: 'none',
          overflowY: 'auto',
        }}
      >
        {/* Left Party Menu */}
        <Box sx={{ width: '100%', maxWidth: { xs: '100%', sm: 312 }, pointerEvents: 'auto', my: { xs: 0, md: 'auto' } }}>
          <Stack spacing={1.25}>
            <Box>
              <Typography
                variant="h1"
                sx={{
                  fontSize: { xs: '2.1rem', sm: '2.9rem' },
                  fontWeight: 900,
                  lineHeight: 1.02,
                  letterSpacing: '-0.03em',
                  color: isDark ? '#f8fafc' : '#0f172a',
                  textShadow: isDark
                    ? '0 4px 20px rgba(0,0,0,0.65)'
                    : '0 2px 0 #ffffff, 0 6px 18px rgba(15,23,42,0.16)',
                }}
              >
                Bonkimals
              </Typography>
              <Paper
                elevation={0}
                sx={{
                  display: 'inline-block',
                  mt: 0.6,
                  px: 1.4,
                  py: 0.35,
                  borderRadius: '10px',
                  backgroundColor: isDark ? 'rgba(7, 11, 20, 0.82)' : 'rgba(255, 255, 255, 0.92)',
                  border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(203,213,225,0.85)',
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  {vi ? 'Đấu trường thú bông vật lý 3D' : '3D physics plushie brawler'}
                </Typography>
              </Paper>
            </Box>

            {showWakeupNotice && (
              <Alert severity="info" sx={{ borderRadius: 2, py: 0.25 }}>
                {vi
                  ? 'Đang đánh thức máy chủ trò chơi, vui lòng chờ giây lát...'
                  : 'Waking up the game server, please wait a moment...'}
              </Alert>
            )}

            {error && <Alert severity="error" sx={{ borderRadius: 2, py: 0.25 }}>{error}</Alert>}

            <TextField
              label={vi ? 'Tên hiển thị' : 'Nickname'}
              value={guestName}
              onChange={(e) => persistGuestName(e.target.value)}
              size="small"
              fullWidth
              inputProps={{ maxLength: 24 }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '999px',
                  fontWeight: 700,
                  backgroundColor: isDark ? 'rgba(7, 11, 20, 0.86)' : 'rgba(255, 255, 255, 0.94)',
                  backdropFilter: 'blur(8px)',
                },
              }}
            />

            <Button
              data-testid="bonkimals-home-quick-play"
              variant="contained"
              size="large"
              onClick={onInstantBotPlay}
              disabled={busy !== null}
              fullWidth
              sx={{
                minHeight: 48,
                borderRadius: '999px',
                fontWeight: 900,
                fontSize: '0.96rem',
                transition: reducedMotion ? 'none' : 'transform 140ms ease',
                '&:hover': reducedMotion ? undefined : { transform: 'translateY(-1px)' },
              }}
            >
              {vi ? '⚡ Chơi Nhanh (Đấu Bot)' : '⚡ Quick Play (vs Bots)'}
            </Button>

            <Button
              data-testid="bonkimals-home-create-room"
              variant="contained"
              size="large"
              color="secondary"
              onClick={() => void onCreate()}
              disabled={busy !== null}
              fullWidth
              sx={{
                minHeight: 44,
                borderRadius: '999px',
                fontWeight: 800,
                fontSize: '0.92rem',
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.90)' : '#ffffff',
                color: isDark ? '#f8fafc' : '#0f172a',
                border: isDark ? '1px solid rgba(255,255,255,0.16)' : '1px solid rgba(203,213,225,0.9)',
                '&:hover': {
                  backgroundColor: isDark ? 'rgba(30, 41, 59, 0.95)' : '#f8fafc',
                },
              }}
            >
              {busy === 'create'
                ? (vi ? 'Đang tạo phòng...' : 'Creating room...')
                : (vi ? 'Tạo Phòng Bạn Bè' : 'Create Friend Room')}
            </Button>

            <Button
              data-testid="bonkimals-home-rooms-btn"
              variant="outlined"
              size="medium"
              onClick={openRoomsModal}
              disabled={busy !== null}
              fullWidth
              sx={{
                minHeight: 40,
                borderRadius: '999px',
                fontWeight: 800,
                backgroundColor: isDark ? 'rgba(7, 11, 20, 0.78)' : 'rgba(255, 255, 255, 0.88)',
                backdropFilter: 'blur(8px)',
              }}
            >
              {vi ? 'Danh Sách Phòng / Nhập Mã' : 'Room List / Enter Code'}
            </Button>

            <Stack direction="row" spacing={1}>
              <Button
                data-testid="bonkimals-tutorial-btn"
                variant="outlined"
                size="small"
                onClick={() => setTutorialOpen(true)}
                fullWidth
                sx={{
                  minHeight: 36,
                  borderRadius: '999px',
                  fontWeight: 800,
                  backgroundColor: isDark ? 'rgba(7, 11, 20, 0.74)' : 'rgba(255, 255, 255, 0.86)',
                  backdropFilter: 'blur(8px)',
                }}
              >
                {vi ? 'Hướng Dẫn Điều Khiển' : 'Controls Guide'}
              </Button>
              <Button
                data-testid="bonkimals-battlepass-btn"
                variant="outlined"
                size="small"
                onClick={() => setBattlePassOpen(true)}
                sx={{
                  minHeight: 36,
                  minWidth: 'fit-content',
                  flexShrink: 0,
                  borderRadius: '999px',
                  fontWeight: 800,
                  px: 2,
                  whiteSpace: 'nowrap',
                  backgroundColor: isDark ? 'rgba(7, 11, 20, 0.74)' : 'rgba(255, 255, 255, 0.86)',
                  backdropFilter: 'blur(8px)',
                }}
              >
                {vi ? 'Phần Thưởng' : 'Rewards'}
              </Button>
            </Stack>
          </Stack>
        </Box>

        {/* Bottom-Center Inline 3D Locker Dock */}
        <Box
          sx={{
            width: '100%',
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
            mt: 1.5,
          }}
        >
          <Paper
            elevation={0}
            data-testid="bonkimals-locker-dock"
            sx={{
              ...floatingPanelSx,
              pointerEvents: 'auto',
              width: '100%',
              maxWidth: 640,
              px: { xs: 1.25, sm: 2 },
              py: { xs: 1, sm: 1.25 },
            }}
          >
            <Stack spacing={1}>
              {/* Top Row: < Species Name + Personality > + Wardrobe button */}
              <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                <IconButton
                  data-testid="locker-prev-plushie"
                  aria-label={vi ? 'Thú bông trước' : 'Previous plushie'}
                  onClick={() => cyclePlushie(-1)}
                  size="small"
                  sx={{
                    border: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <ChevronLeftIcon fontSize="small" />
                </IconButton>

                <Box data-testid="locker-active-plushie" sx={{ minWidth: 0, flexGrow: 1, textAlign: 'center' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 900, lineHeight: 1.2 }} noWrap>
                    {activePlushie.emoji} {activePlushie.name} · {activePlushie.species}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 600 }} noWrap>
                    {activePlushie.desc}
                  </Typography>
                </Box>

                <IconButton
                  data-testid="locker-next-plushie"
                  aria-label={vi ? 'Thú bông tiếp theo' : 'Next plushie'}
                  onClick={() => cyclePlushie(1)}
                  size="small"
                  sx={{
                    border: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <ChevronRightIcon fontSize="small" />
                </IconButton>

                <Button
                  data-testid="bonkimals-home-roster-btn"
                  variant="outlined"
                  size="small"
                  onClick={() => setRosterOpen(true)}
                  sx={{
                    borderRadius: '999px',
                    fontWeight: 800,
                    fontSize: '0.72rem',
                    whiteSpace: 'nowrap',
                    px: 1.4,
                    flexShrink: 0,
                  }}
                >
                  {vi ? 'Tủ Đồ' : 'Locker'}
                </Button>
              </Stack>

              {/* Bottom Row: Color Swatches + 5 Socket Accessory Pills */}
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1}
                alignItems={{ xs: 'flex-start', sm: 'center' }}
                justifyContent="space-between"
              >
                <Stack direction="row" spacing={0.65} flexWrap="wrap" useFlexGap alignItems="center">
                  {PLUSHIE_COLOR_SWATCHES.map((sw) => {
                    const active = selectedColor === sw.color;
                    return (
                      <Tooltip key={sw.id} title={vi ? sw.viLabel : sw.label} arrow>
                        <Box
                          role="button"
                          tabIndex={0}
                          aria-label={vi ? sw.viLabel : sw.label}
                          aria-pressed={active}
                          onClick={() => updateLoadout(selectedPlushieId, sw.color, selectedAccessory)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              updateLoadout(selectedPlushieId, sw.color, selectedAccessory);
                            }
                          }}
                          sx={{
                            width: 22,
                            height: 22,
                            borderRadius: '50%',
                            cursor: 'pointer',
                            bgcolor: sw.color ?? activePlushie.color,
                            border: active ? '2.5px solid #fff' : '1px solid rgba(148,163,184,0.6)',
                            boxShadow: active ? `0 0 0 2px ${theme.palette.primary.main}` : 'none',
                          }}
                        />
                      </Tooltip>
                    );
                  })}
                </Stack>

                <Stack direction="row" spacing={0.45} flexWrap="wrap" useFlexGap>
                  {SOCKET_ACCESSORIES.map((acc) => {
                    const active = selectedAccessory === acc.id;
                    return (
                      <Chip
                        key={acc.id}
                        size="small"
                        data-testid={`home-accessory-chip-${acc.id}`}
                        label={acc.id === 'none' ? (vi ? 'Không' : 'None') : `${acc.icon} ${vi ? acc.viLabel : acc.label}`}
                        onClick={() => {
                          sound.play('click');
                          updateLoadout(selectedPlushieId, selectedColor, acc.id);
                        }}
                        color={active ? 'primary' : 'default'}
                        variant={active ? 'filled' : 'outlined'}
                        sx={{ fontWeight: 700, fontSize: '0.68rem', cursor: 'pointer', height: 24 }}
                      />
                    );
                  })}
                </Stack>
              </Stack>
            </Stack>
          </Paper>
        </Box>
      </Box>

      {/* Rooms List + Enter Code Modal */}
      <Dialog open={roomsOpen} onClose={() => setRoomsOpen(false)} maxWidth="sm" fullWidth data-testid="bonkimals-rooms-modal">
        <DialogTitle sx={{ fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>{vi ? 'Danh sách phòng & Nhập mã' : 'Rooms List & Join by Code'}</span>
          <Stack direction="row" spacing={0.5} alignItems="center">
            <IconButton aria-label={vi ? 'Làm mới' : 'Refresh'} onClick={() => void refreshRooms()} size="small">
              <RefreshIcon fontSize="small" />
            </IconButton>
            <IconButton aria-label={vi ? 'Đóng' : 'Close'} onClick={() => setRoomsOpen(false)} size="small">
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Box component="form" onSubmit={onJoin} sx={{ display: 'flex', gap: 1 }}>
              <TextField
                label={vi ? 'Nhập mã phòng' : 'Enter room code'}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="ABCD12"
                size="small"
                fullWidth
                inputProps={{ maxLength: 16, style: { fontWeight: 800, letterSpacing: 1.2, textAlign: 'center' } }}
                disabled={busy !== null}
              />
              <Button
                type="submit"
                variant="contained"
                disabled={busy !== null || !roomCode.trim()}
                sx={{ minWidth: 92, borderRadius: '999px', fontWeight: 800 }}
              >
                {busy === 'join' ? '...' : (vi ? 'Vào phòng' : 'Join')}
              </Button>
            </Box>

            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
                {vi ? 'Phòng đang mở' : 'Open Arena Rooms'}
              </Typography>
              {roomsLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
                  <CircularProgress size={22} />
                </Box>
              ) : publicRooms.length === 0 ? (
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    {vi ? 'Chưa có phòng công khai nào đang chờ.' : 'No open public rooms right now.'}
                  </Typography>
                  <Button size="small" variant="contained" onClick={onInstantBotPlay} sx={{ borderRadius: '999px', fontWeight: 800 }}>
                    {vi ? '⚡ Chơi ngay với Bot' : '⚡ Play vs Bots now'}
                  </Button>
                </Paper>
              ) : (
                <Stack spacing={1}>
                  {publicRooms.map((r) => (
                    <Paper
                      key={r.room_code}
                      variant="outlined"
                      sx={{ p: 1.25, borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
                    >
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Chip size="small" label={r.room_code} color="primary" sx={{ fontWeight: 900 }} />
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {r.player_count}/{r.max_players} {vi ? 'người' : 'players'}
                        </Typography>
                      </Stack>
                      <Button
                        size="small"
                        variant="contained"
                        onClick={() => void joinByCode(r.room_code)}
                        disabled={busy !== null}
                        sx={{ borderRadius: '999px', fontWeight: 800 }}
                      >
                        {vi ? 'Vào' : 'Join'}
                      </Button>
                    </Paper>
                  ))}
                </Stack>
              )}
            </Box>
          </Stack>
        </DialogContent>
      </Dialog>

      <PlushieRosterModal
        open={rosterOpen}
        vi={vi}
        meshStyle={renderMode}
        reducedMotion={reducedMotion}
        webglSupported={webglSupported}
        onSelectionChange={({ plushieId, color, accessory }) => {
          updateLoadout(plushieId, color, accessory);
        }}
        onClose={() => setRosterOpen(false)}
      />

      <BattlePassModal open={battlePassOpen} onClose={() => setBattlePassOpen(false)} />

      <BonkimalsTutorialModal
        open={tutorialOpen}
        vi={vi}
        reducedMotion={reducedMotion}
        onClose={() => setTutorialOpen(false)}
      />
    </Box>
  );
}
