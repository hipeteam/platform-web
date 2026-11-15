import React from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, Stack, TextField, Typography } from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { useLanguage } from '@/lib/language-context';
import { getApiErrorMessage } from '@/services/api';
import { createHappyClubRoom, joinHappyClubRoom } from '../api/happyClubApi';

export function HappyClubLobbyPage(): React.JSX.Element {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { lang } = useLanguage();
  const vi = lang === 'vi';
  const [roomCode, setRoomCode] = React.useState('');
  const [busy, setBusy] = React.useState<'create' | 'join' | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const onCreate = async () => {
    setError(null); setBusy('create');
    try {
      const res = await createHappyClubRoom();
      navigate(`/happy-club/rooms/${encodeURIComponent(res.room_code)}`);
    } catch (e) {
      setError(getApiErrorMessage(e, vi ? 'Không thể tạo phòng' : 'Failed to create room'));
    } finally { setBusy(null); }
  };

  const onJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCode.trim()) return;
    setError(null); setBusy('join');
    try {
      const code = roomCode.trim().toUpperCase();
      await joinHappyClubRoom(code);
      navigate(`/happy-club/rooms/${encodeURIComponent(code)}`);
    } catch (err) {
      setError(getApiErrorMessage(err, vi ? 'Không thể tham gia phòng' : 'Failed to join room'));
    } finally { setBusy(null); }
  };

  return (
    <Box sx={{ width: '100%', pt: { xs: 0.5, md: 1 }, pb: 4, maxWidth: 960, mx: 'auto' }}>
      <Button component={RouterLink} to="/games" sx={{ mb: 1.5, fontWeight: 700, textTransform: 'none' }}>
        {vi ? '← Quay lại Game Hub' : '← Back to Game Hub'}
      </Button>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }} sx={{ mb: 2 }}>
        <Typography variant="h1" sx={{ fontSize: { xs: '1.7rem', md: '2.1rem' }, fontWeight: 800 }}>
          Happy Club
        </Typography>
        <Chip label="Color Rush" color="primary" size="small" sx={{ fontWeight: 700 }} />
        <Chip label={vi ? 'Realtime' : 'Realtime'} variant="outlined" size="small" />
      </Stack>
      <Typography sx={{ color: 'text.secondary', mb: 2.5, maxWidth: 760 }}>
        {vi
          ? 'Party mini-game nhiều người chơi theo thời gian thực. Tạo phòng hoặc nhập mã phòng để vào lobby, sẵn sàng và bắt đầu trận Color Rush (server-authoritative, happy-club.v1).'
          : 'Realtime multiplayer party mini-game. Create or join a room, ready up, and start a server-authoritative Color Rush match (happy-club.v1).'}
      </Typography>

      {!isAuthenticated && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {vi ? 'Bạn cần đăng nhập tài khoản để tạo/tham gia phòng Happy Club.' : 'Sign in to create or join a Happy Club room.'}
        </Alert>
      )}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems="stretch">
        <Card sx={{ flex: 1, borderRadius: 3 }}>
          <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
            <Typography variant="h2" sx={{ fontSize: '1.2rem', fontWeight: 700, mb: 1 }}>
              {vi ? 'Tạo phòng mới' : 'Create room'}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
              {vi ? 'Bạn sẽ là host, chia sẻ mã phòng cho bạn bè (2-10 người).' : 'You become host and can share the room code (2-10 players).'}
            </Typography>
            <Button
              variant="contained"
              onClick={() => void onCreate()}
              disabled={!isAuthenticated || busy !== null}
              sx={{ minHeight: 44, fontWeight: 700, borderRadius: 2 }}
              fullWidth
            >
              {busy === 'create' ? (vi ? 'Đang tạo...' : 'Creating...') : (vi ? 'Tạo phòng' : 'Create room')}
            </Button>
          </CardContent>
        </Card>

        <Card sx={{ flex: 1, borderRadius: 3 }}>
          <CardContent component="form" onSubmit={onJoin} sx={{ p: { xs: 2.5, sm: 3 } }}>
            <Typography variant="h2" sx={{ fontSize: '1.2rem', fontWeight: 700, mb: 1 }}>
              {vi ? 'Tham gia bằng mã phòng' : 'Join by room code'}
            </Typography>
            <TextField
              label={vi ? 'Mã phòng' : 'Room code'}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="ABCD12"
              fullWidth
              size="small"
              inputProps={{ maxLength: 12, style: { fontWeight: 700, letterSpacing: 1 } }}
              sx={{ mb: 2 }}
              disabled={!isAuthenticated || busy !== null}
            />
            <Button
              type="submit"
              variant="outlined"
              disabled={!isAuthenticated || busy !== null || !roomCode.trim()}
              sx={{ minHeight: 44, fontWeight: 700, borderRadius: 2 }}
              fullWidth
            >
              {busy === 'join' ? (vi ? 'Đang tham gia...' : 'Joining...') : (vi ? 'Tham gia phòng' : 'Join room')}
            </Button>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
}
