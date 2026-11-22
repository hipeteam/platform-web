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
  Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import {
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
import { BonkimalsDiorama3D } from '../three/BonkimalsDiorama3D';
import { ObliqueArena25D } from '../components/ObliqueArena25D';
import { BonkimalsTutorialModal } from '../components/BonkimalsTutorialModal';
import { PlushieRosterModal } from '../components/PlushieRosterModal';
import { BattlePassModal } from '../components/BattlePassModal';
import { ROOM_MODE_OPTIONS } from '../components/LobbySettingsPanel';
import type { HCRoomModeChoice } from '../types';

export function resolveQuickBotRoomCode(mode: HCRoomModeChoice): string {
  switch (mode) {
    case 'color_rush':
      return 'BOT-COLOR_RUSH';
    case 'gummy_candy_rush':
      return 'BOT-GUMMY_CANDY_RUSH';
    case 'party_cup':
      return 'BOT-PARTY_CUP';
    case 'plushie_knockout':
    default:
      return 'BOT-PARTY';
  }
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

function generateLocalCode(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${suffix}`;
}

const SAMPLE_TOP_PLAYERS = [
  { rank: 1, name: 'Mochi', score: '1,420' },
  { rank: 2, name: 'Bơ', score: '1,280' },
  { rank: 3, name: 'Xù', score: '1,150' },
];

/**
 * Full-viewport Live 3D Diorama Title Screen (inspired by Birdie Bash).
 * Character, mode, map, and color customization live inside the inner room lobby.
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
  const [quickMode, setQuickMode] = React.useState<HCRoomModeChoice>('plushie_knockout');
  const [guestName, setGuestName] = React.useState<string>(() => user?.displayName || readSavedGuestName());
  const [busy, setBusy] = React.useState<'create' | 'join' | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [tutorialOpen, setTutorialOpen] = React.useState(false);
  const [rosterOpen, setRosterOpen] = React.useState(false);
  const [battlePassOpen, setBattlePassOpen] = React.useState(false);
  const [roomsOpen, setRoomsOpen] = React.useState(false);
  const [roomsLoading, setRoomsLoading] = React.useState(false);
  const [publicRooms, setPublicRooms] = React.useState<BonkimalsPublicRoomSummary[]>([]);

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
    navigate(`/bonkimals/rooms/${resolveQuickBotRoomCode(quickMode)}`);
  };

  const onCreate = async () => {
    setError(null);
    setBusy('create');
    try {
      if (isAuthenticated) {
        const res = await createBonkimalsRoom({
          playerName: user?.displayName || guestName,
          plushieType: 'bo',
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
          plushieType: 'bo',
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
    borderRadius: '20px',
    backdropFilter: 'blur(12px)',
    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.84)' : 'rgba(255, 255, 255, 0.90)',
    border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(203, 213, 225, 0.85)',
    boxShadow: isDark ? '0 16px 40px rgba(0, 0, 0, 0.4)' : '0 16px 40px rgba(15, 23, 42, 0.1)',
  };

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: '100dvh',
        minHeight: '100dvh',
        overflow: 'hidden',
      }}
    >
      {/* Full-viewport Live Diorama Background */}
      <Box sx={{ position: 'absolute', inset: 0, zIndex: 0 }}>
        {webglSupported ? (
          <BonkimalsDiorama3D mode="title" meshStyle={renderMode} />
        ) : (
          <ObliqueArena25D mode="title" />
        )}
      </Box>

      {/* 3D Render mode toggle — dev-only, hidden in production */}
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
              sx={{ minWidth: 74, py: 0.25, px: 1, borderRadius: '999px', fontSize: '0.74rem', fontWeight: 800, whiteSpace: 'nowrap' }}
            >
              GLB
            </Button>
            <Button
              size="small"
              onClick={() => setRenderMode('3d-geo')}
              variant={renderMode === '3d-geo' ? 'contained' : 'text'}
              startIcon={<LayersIcon sx={{ fontSize: 15 }} />}
              sx={{ minWidth: 74, py: 0.25, px: 1, borderRadius: '999px', fontSize: '0.74rem', fontWeight: 800, whiteSpace: 'nowrap' }}
            >
              Geo
            </Button>
          </Paper>
        </Box>
      )}

      {/* Foreground HUD: Left Title & Pill Actions + Right Top Players */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: { xs: 'flex-end', md: 'center' },
          justifyContent: 'space-between',
          px: { xs: 2, sm: 4, md: 6 },
          pt: { xs: 8, md: 4 },
          pb: { xs: 3, md: 4 },
          pointerEvents: 'none',
        }}
      >
        {/* Left Action Cluster */}
        <Box sx={{ width: '100%', maxWidth: 320, pointerEvents: 'auto' }}>
          <Stack spacing={1.5}>
            <Box>
              <Typography
                variant="h1"
                sx={{
                  fontSize: { xs: '2.4rem', sm: '3rem' },
                  fontWeight: 900,
                  lineHeight: 1.05,
                  letterSpacing: '-0.03em',
                  color: isDark ? '#f8fafc' : '#0f172a',
                  textShadow: isDark
                    ? '0 4px 20px rgba(0,0,0,0.65)'
                    : '0 2px 0 #ffffff, 0 6px 18px rgba(15,23,42,0.18)',
                }}
              >
                Bonkimals
              </Typography>
              <Paper
                elevation={0}
                sx={{
                  display: 'inline-block',
                  mt: 0.75,
                  px: 1.5,
                  py: 0.45,
                  borderRadius: '10px',
                  backgroundColor: isDark ? 'rgba(15, 23, 42, 0.82)' : 'rgba(255, 255, 255, 0.92)',
                  border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(203,213,225,0.85)',
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  {vi ? 'Đấu trường thú bông 3D' : 'Cozy 3D plushie party'}
                </Typography>
              </Paper>
            </Box>

            {showWakeupNotice && (
              <Alert severity="info" sx={{ borderRadius: 2 }}>
                {vi
                  ? 'Đang đánh thức máy chủ trò chơi, vui lòng chờ trong giây lát...'
                  : 'Waking up the game server, please wait a moment...'}
              </Alert>
            )}

            {error && <Alert severity="error" sx={{ borderRadius: 2 }}>{error}</Alert>}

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
                  backgroundColor: isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(8px)',
                },
              }}
            />

            <Stack
              direction="row"
              spacing={0.5}
              flexWrap="wrap"
              useFlexGap
              data-testid="lobby-quick-mode-selector"
              aria-label={vi ? 'Chọn nhanh chế độ chơi' : 'Quick mode selector'}
              sx={{
                p: 0.55,
                borderRadius: '14px',
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.80)' : 'rgba(255, 255, 255, 0.88)',
                border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(203,213,225,0.85)',
                backdropFilter: 'blur(8px)',
              }}
            >
              {ROOM_MODE_OPTIONS.map((opt) => {
                const selected = quickMode === opt.id;
                return (
                  <Chip
                    key={opt.id}
                    size="small"
                    data-testid={`lobby-quick-mode-${opt.id}`}
                    label={vi ? opt.viLabel : opt.label}
                    color={selected ? 'primary' : 'default'}
                    variant={selected ? 'filled' : 'outlined'}
                    onClick={() => setQuickMode(opt.id)}
                    sx={{
                      fontWeight: 800,
                      fontSize: '0.7rem',
                      cursor: 'pointer',
                    }}
                  />
                );
              })}
            </Stack>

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
                fontWeight: 800,
                fontSize: '0.98rem',
              }}
            >
              {vi ? '⚡ Chơi nhanh / Bot' : '⚡ Quick Play / Bot'}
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
                minHeight: 46,
                borderRadius: '999px',
                fontWeight: 800,
                fontSize: '0.95rem',
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.90)' : '#ffffff',
                color: isDark ? '#f8fafc' : '#0f172a',
                border: isDark ? '1px solid rgba(255,255,255,0.16)' : '1px solid rgba(203,213,225,0.9)',
                '&:hover': {
                  backgroundColor: isDark ? 'rgba(30, 41, 59, 0.95)' : '#f8fafc',
                },
              }}
            >
              {busy === 'create' ? (vi ? 'Đang tạo...' : 'Creating...') : (vi ? '➕ Tạo phòng mới' : '➕ Create room')}
            </Button>

            <Button
              data-testid="bonkimals-home-rooms-btn"
              variant="outlined"
              size="medium"
              onClick={openRoomsModal}
              disabled={busy !== null}
              fullWidth
              sx={{
                minHeight: 42,
                borderRadius: '999px',
                fontWeight: 800,
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.88)',
                backdropFilter: 'blur(8px)',
              }}
            >
              {vi ? '🚪 Danh sách phòng / Nhập mã' : '🚪 Rooms List / Enter Code'}
            </Button>

            <Button
              data-testid="bonkimals-home-roster-btn"
              variant="outlined"
              size="medium"
              onClick={() => setRosterOpen(true)}
              disabled={busy !== null}
              fullWidth
              sx={{
                minHeight: 42,
                borderRadius: '999px',
                fontWeight: 800,
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.88)',
                backdropFilter: 'blur(8px)',
              }}
            >
              {vi ? '🧸 Tủ đồ / Chọn thú' : '🧸 Wardrobe / Plushies'}
            </Button>

            <Button
              data-testid="bonkimals-battlepass-btn"
              variant="outlined"
              size="medium"
              onClick={() => setBattlePassOpen(true)}
              disabled={busy !== null}
              fullWidth
              sx={{
                minHeight: 42,
                borderRadius: '999px',
                fontWeight: 800,
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.88)',
                backdropFilter: 'blur(8px)',
              }}
            >
              {vi ? '🎟️ Battle Pass & Cửa hàng' : '🎟️ Battle Pass & Shop'}
            </Button>

            <Button
              data-testid="bonkimals-tutorial-btn"
              variant="outlined"
              size="small"
              onClick={() => setTutorialOpen(true)}
              fullWidth
              sx={{
                borderRadius: '999px',
                fontWeight: 800,
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.85)',
                backdropFilter: 'blur(8px)',
              }}
            >
              {vi ? '🎓 Hướng dẫn 45s' : '🎓 45s Tutorial'}
            </Button>
          </Stack>
        </Box>

        {/* Right Floating Top Players Panel (Desktop / Tablet) */}
        <Paper
          elevation={0}
          sx={{
            ...floatingPanelSx,
            display: { xs: 'none', md: 'block' },
            width: 260,
            p: 2,
            pointerEvents: 'auto',
            alignSelf: 'flex-start',
            mt: 4,
          }}
        >
          <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary', letterSpacing: '0.08em' }}>
            {vi ? 'Bảng xếp hạng' : 'Top players'}
          </Typography>
          <Stack spacing={1} sx={{ mt: 1 }}>
            {SAMPLE_TOP_PLAYERS.map((item) => (
              <Box
                key={item.rank}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  px: 1.25,
                  py: 0.75,
                  borderRadius: '12px',
                  backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)',
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography sx={{ fontWeight: 900, fontSize: '0.82rem', color: 'primary.main', width: 16 }}>
                    {item.rank}
                  </Typography>
                  <Typography sx={{ fontWeight: 700, fontSize: '0.86rem' }}>{item.name}</Typography>
                </Stack>
                <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary' }}>
                  {item.score}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Paper>
      </Box>

      {/* Rooms List + Enter Code Modal */}
      <Dialog open={roomsOpen} onClose={() => setRoomsOpen(false)} maxWidth="sm" fullWidth data-testid="bonkimals-rooms-modal">
        <DialogTitle sx={{ fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>🚪 {vi ? 'Danh sách phòng & Nhập mã' : 'Rooms List & Join by Code'}</span>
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
        onClose={() => setRosterOpen(false)}
      />

      <BattlePassModal open={battlePassOpen} onClose={() => setBattlePassOpen(false)} />

      <BonkimalsTutorialModal
        open={tutorialOpen}
        vi={vi}
        onClose={() => setTutorialOpen(false)}
      />
    </Box>
  );
}
