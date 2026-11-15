import React from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, Divider, LinearProgress, Stack, Typography } from '@mui/material';
import { useNavigate, useParams, Link as RouterLink } from 'react-router-dom';
import { getApiErrorMessage } from '@/services/api';
import { useAuth } from '@/lib/auth-context';
import { useLanguage } from '@/lib/language-context';
import {
  getHappyClubRoom,
  leaveHappyClubRoom,
  setHappyClubReady,
  startHappyClubMatch,
} from '../api/happyClubApi';
import { useHappyClubSocket } from '../hooks/useHappyClubSocket';
import { ColorRushArena } from '../components/ColorRushArena';
import type { HCRoomInfo, HCSnapshotMessage } from '../types';

export function HappyClubRoomPage(): React.JSX.Element {
  const { roomCode: roomCodeParam } = useParams();
  const roomCode = (roomCodeParam ?? '').toUpperCase();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { lang } = useLanguage();
  const vi = lang === 'vi';

  const [room, setRoom] = React.useState<HCRoomInfo | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [snapshot, setSnapshot] = React.useState<HCSnapshotMessage | null>(null);
  const [inputDir, setInputDir] = React.useState({ dx: 0, dy: 0 });
  const keysRef = React.useRef<Set<string>>(new Set());

  const meId = user?.id ?? null;
  const isHost = !!(room && meId && room.host_player_id === meId);
  const myMember = room?.players.find((p) => p.player_id === meId);
  const inActiveMatch = !!(snapshot?.engine || snapshot?.match || room?.status === 'in_match' || room?.status === 'results');

  const loadRoom = React.useCallback(async () => {
    if (!roomCode) return;
    try {
      const r = await getHappyClubRoom(roomCode);
      setRoom(r);
      setError(null);
    } catch (e) {
      setError(getApiErrorMessage(e, vi ? 'Không tải được phòng' : 'Failed to load room'));
    } finally {
      setLoading(false);
    }
  }, [roomCode, vi]);

  React.useEffect(() => { void loadRoom(); }, [loadRoom]);

  const socket = useHappyClubSocket({
    roomCode,
    enabled: !!roomCode,
    onSnapshot: (snap) => {
      setSnapshot(snap);
      if (snap.room) {
        setRoom((prev) => ({
          room_code: snap.room?.room_code ?? prev?.room_code ?? roomCode,
          room_id: snap.room?.room_id ?? prev?.room_id ?? '',
          host_player_id: snap.room?.host_player_id ?? prev?.host_player_id ?? '',
          status: (snap.room?.status as string) ?? prev?.status ?? 'lobby',
          player_count: snap.room?.players?.length ?? prev?.player_count ?? 0,
          max_players: prev?.max_players ?? 10,
          players: (snap.room?.players as HCRoomInfo['players']) ?? prev?.players ?? [],
          you_are_member: true,
        }));
      }
    },
  });

  // refresh room on non-match/lobby changes
  const snapshotType = snapshot?.type;
  React.useEffect(() => {
    if (!snapshotType) return;
    if (snapshotType === 'room_snapshot' || snapshotType === 'connected') {
      void loadRoom();
    }
  }, [snapshotType, loadRoom]);

  const computeDir = React.useCallback(() => {
    const k = keysRef.current;
    const dx = (k.has('ArrowRight') || k.has('d') || k.has('D') ? 1 : 0) - (k.has('ArrowLeft') || k.has('a') || k.has('A') ? 1 : 0);
    const dy = (k.has('ArrowDown') || k.has('s') || k.has('S') ? 1 : 0) - (k.has('ArrowUp') || k.has('w') || k.has('W') ? 1 : 0);
    setInputDir({ dx, dy });
  }, []);

  // keyboard controls
  React.useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
      keysRef.current.add(e.key);
      computeDir();
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key);
      keysRef.current.delete(e.key.toLowerCase());
      keysRef.current.delete(e.key.toUpperCase());
      computeDir();
    };
    const onBlur = () => {
      keysRef.current.clear();
      computeDir();
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [computeDir]);

  const pressDir = React.useCallback((key: string, pressed: boolean) => {
    if (pressed) keysRef.current.add(key);
    else keysRef.current.delete(key);
    computeDir();
  }, [computeDir]);

  const { status: socketStatus, sendMove } = socket;
  React.useEffect(() => {
    if (!inActiveMatch || socketStatus !== 'connected') return;
    const id = window.setInterval(() => {
      sendMove(inputDir.dx, inputDir.dy);
    }, 50);
    return () => window.clearInterval(id);
  }, [inActiveMatch, socketStatus, sendMove, inputDir.dx, inputDir.dy]);

  const onReady = async (ready: boolean) => {
    if (!roomCode) return;
    setBusy('ready'); setError(null);
    try { const r = await setHappyClubReady(roomCode, ready); setRoom(r); socket.sendSync(); }
    catch (e) { setError(getApiErrorMessage(e, vi ? 'Không cập nhật được trạng thái' : 'Failed to update ready state')); }
    finally { setBusy(null); }
  };

  const onStart = async () => {
    if (!roomCode) return;
    setBusy('start'); setError(null);
    try { await startHappyClubMatch(roomCode); socket.sendSync(); await loadRoom(); }
    catch (e) { setError(getApiErrorMessage(e, vi ? 'Không thể bắt đầu trận' : 'Failed to start match')); }
    finally { setBusy(null); }
  };

  const onLeave = async () => {
    if (!roomCode) return;
    setBusy('leave');
    try { await leaveHappyClubRoom(roomCode); } catch { /* ignore */ }
    socket.disconnect();
    navigate('/happy-club');
  };

  const onReconnect = async () => {
    setBusy('reconnect'); setError(null);
    try { await socket.connect('reconnect'); await loadRoom(); }
    catch (e) { setError(getApiErrorMessage(e, vi ? 'Kết nối lại thất bại' : 'Reconnect failed')); }
    finally { setBusy(null); }
  };

  const allReady = (room?.players.length ?? 0) >= 2 && room?.players.every((p) => p.ready || p.is_host && p.ready);

  if (!roomCode) {
    return <Alert severity="warning">{vi ? 'Thiếu mã phòng' : 'Missing room code'}</Alert>;
  }

  return (
    <Box sx={{ width: '100%', pt: { xs: 0.5, md: 1 }, pb: 4, maxWidth: 1100, mx: 'auto' }}>
      <Button component={RouterLink} to="/happy-club" sx={{ mb: 1, fontWeight: 700, textTransform: 'none' }}>
        {vi ? '← Lobby' : '← Lobby'}
      </Button>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }} justifyContent="space-between" sx={{ mb: 1.5 }}>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
          <Typography variant="h1" sx={{ fontSize: { xs: '1.4rem', md: '1.8rem' }, fontWeight: 800 }}>
            {vi ? 'Phòng' : 'Room'} {roomCode}
          </Typography>
          <Chip size="small" label={room?.status ?? '...'} color={room?.status === 'in_match' ? 'warning' : 'default'} />
          <Chip size="small" variant="outlined" label={`WS: ${socket.status}`} />
        </Stack>
        <Stack direction="row" spacing={1}>
          <Button size="small" variant="outlined" onClick={() => void onReconnect()} disabled={busy !== null}>
            {busy === 'reconnect' ? '...' : (vi ? 'Kết nối lại' : 'Reconnect')}
          </Button>
          <Button size="small" color="inherit" variant="outlined" onClick={() => void onLeave()} disabled={busy !== null}>
            {vi ? 'Rời phòng' : 'Leave'}
          </Button>
        </Stack>
      </Stack>

      {loading && <LinearProgress sx={{ mb: 2 }} />}
      {(error || socket.error) && <Alert severity="error" sx={{ mb: 2 }}>{error ?? socket.error}</Alert>}

      {!inActiveMatch && (
        <Card sx={{ borderRadius: 3, mb: 2 }}>
          <CardContent>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ md: 'center' }}>
              <Box>
                <Typography sx={{ fontWeight: 700, mb: 0.5 }}>{vi ? 'Mã phòng' : 'Room code'}: <Box component="span" sx={{ fontFamily: 'monospace', fontSize: '1.2rem' }}>{roomCode}</Box></Typography>
                <Typography variant="body2" color="text.secondary">
                  {vi ? `Người chơi: ${room?.player_count ?? 0}/${room?.max_players ?? 10}. Host bắt đầu khi >= 2 và tất cả sẵn sàng.` : `Players: ${room?.player_count ?? 0}/${room?.max_players ?? 10}. Host can start when >= 2 and all ready.`}
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                <Button variant={myMember?.ready ? 'outlined' : 'contained'} onClick={() => void onReady(!myMember?.ready)} disabled={!myMember || busy !== null || room?.status !== 'lobby'}>
                  {myMember?.ready ? (vi ? 'Huỷ sẵn sàng' : 'Unready') : (vi ? 'Sẵn sàng' : 'Ready')}
                </Button>
                {isHost && (
                  <Button variant="contained" color="success" onClick={() => void onStart()} disabled={busy !== null || room?.status !== 'lobby' || !allReady}>
                    {busy === 'start' ? '...' : (vi ? 'Bắt đầu trận' : 'Start match')}
                  </Button>
                )}
              </Stack>
            </Stack>
            <Divider sx={{ my: 2 }} />
            <Stack spacing={1}>
              {(room?.players ?? []).map((p) => (
                <Stack key={p.player_id} direction="row" spacing={1} alignItems="center" justifyContent="space-between" sx={{ p: 1, borderRadius: 1.5, bgcolor: 'action.hover' }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography sx={{ fontWeight: 600 }}>{p.display_name}</Typography>
                    {p.is_host && <Chip size="small" label="Host" color="primary" />}
                    {p.player_id === meId && <Chip size="small" label={vi ? 'Bạn' : 'You'} variant="outlined" />}
                  </Stack>
                  <Stack direction="row" spacing={1}>
                    <Chip size="small" label={p.ready ? (vi ? 'Sẵn sàng' : 'Ready') : (vi ? 'Chưa sẵn sàng' : 'Not ready')} color={p.ready ? 'success' : 'default'} variant={p.ready ? 'filled' : 'outlined'} />
                    <Chip size="small" label={p.connected ? 'online' : 'offline'} color={p.connected ? 'success' : 'default'} variant="outlined" />
                  </Stack>
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>
      )}

      <ColorRushArena snapshot={snapshot} myPlayerId={socket.playerId ?? meId} />

      {snapshot?.interrupted && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          {vi ? 'Trận đấu bị gián đoạn' : 'Match interrupted'}{snapshot.interrupted_reason ? `: ${snapshot.interrupted_reason}` : ''}.
        </Alert>
      )}

      {inActiveMatch && (
        <Box sx={{ mt: 2, display: { xs: 'flex', md: 'none' }, flexDirection: 'column', alignItems: 'center', gap: 0.5, touchAction: 'none', userSelect: 'none' }}>
          <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5 }}>
            {vi ? 'Điều khiển cảm ứng' : 'Touch controls'}
          </Typography>
          <Button
            aria-label={vi ? 'Lên' : 'Up'}
            variant="contained"
            onPointerDown={(e) => { e.preventDefault(); pressDir('ArrowUp', true); }}
            onPointerUp={() => pressDir('ArrowUp', false)}
            onPointerCancel={() => pressDir('ArrowUp', false)}
            onPointerLeave={() => pressDir('ArrowUp', false)}
            sx={{ minWidth: 56, width: 56, height: 56, fontSize: '1.2rem', fontWeight: 700 }}
          >
            ↑
          </Button>
          <Stack direction="row" spacing={0.5}>
            <Button
              aria-label={vi ? 'Trái' : 'Left'}
              variant="contained"
              onPointerDown={(e) => { e.preventDefault(); pressDir('ArrowLeft', true); }}
              onPointerUp={() => pressDir('ArrowLeft', false)}
              onPointerCancel={() => pressDir('ArrowLeft', false)}
              onPointerLeave={() => pressDir('ArrowLeft', false)}
              sx={{ minWidth: 56, width: 56, height: 56, fontSize: '1.2rem', fontWeight: 700 }}
            >
              ←
            </Button>
            <Box sx={{ width: 56, height: 56 }} />
            <Button
              aria-label={vi ? 'Phải' : 'Right'}
              variant="contained"
              onPointerDown={(e) => { e.preventDefault(); pressDir('ArrowRight', true); }}
              onPointerUp={() => pressDir('ArrowRight', false)}
              onPointerCancel={() => pressDir('ArrowRight', false)}
              onPointerLeave={() => pressDir('ArrowRight', false)}
              sx={{ minWidth: 56, width: 56, height: 56, fontSize: '1.2rem', fontWeight: 700 }}
            >
              →
            </Button>
          </Stack>
          <Button
            aria-label={vi ? 'Xuống' : 'Down'}
            variant="contained"
            onPointerDown={(e) => { e.preventDefault(); pressDir('ArrowDown', true); }}
            onPointerUp={() => pressDir('ArrowDown', false)}
            onPointerCancel={() => pressDir('ArrowDown', false)}
            onPointerLeave={() => pressDir('ArrowDown', false)}
            sx={{ minWidth: 56, width: 56, height: 56, fontSize: '1.2rem', fontWeight: 700 }}
          >
            ↓
          </Button>
        </Box>
      )}

      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
        {vi
          ? 'Điều khiển: WASD / phím mũi tên (desktop) hoặc nút cảm ứng (mobile). Ô màu có nhãn chữ để hỗ trợ phân biệt màu. Snapshot server-authoritative 10Hz, mô phỏng 30Hz.'
          : 'Controls: WASD / arrow keys (desktop) or touch buttons (mobile). Tiles include letter labels for color distinction. Server-authoritative snapshots 10Hz, sim 30Hz.'}
      </Typography>
    </Box>
  );
}
