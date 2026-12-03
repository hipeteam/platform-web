import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import { useRealtimeSocket, buildRealtimeWebSocketUrl } from '@/lib/realtime';
import { api } from '@/services/api';
import { useLanguage } from '@/lib/language-context';

export interface RailRushServerMsg {
  type: 'RoomState' | 'MapInit' | 'Snapshot' | 'MatchEnd';
  data: unknown;
}

export interface RailRushClientMsg {
  type: 'Ready' | 'Start' | 'Input' | 'Rematch';
  data: unknown;
}

interface TicketResponse {
  ticket: string;
  ws_url: string;
  expires_in: number;
  expires_at: string;
}

export function RailRushPage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { lang } = useLanguage();
  const isVi = lang === 'vi';

  const [roomCode, setRoomCode] = useState<string>('');
  const [ticket, setTicket] = useState<string | null>(null);
  const [ticketError, setTicketError] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState<string>('');
  const [joined, setJoined] = useState(false);

  const ticketRef = useRef<string | null>(null);
  const roomCodeRef = useRef<string>('');

  // Fetch ticket on mount
  useEffect(() => {
    const controller = new AbortController();
    void api
      .post<TicketResponse>('/api/rail-rush/ticket', {}, { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setTicket(data.ticket);
        ticketRef.current = data.ticket;
      })
      .catch((_error) => {
        if (controller.signal.aborted) return;
        setTicketError(
          isVi
            ? 'Không thể lấy vé kết nối. Vui lòng đăng nhập lại.'
            : 'Unable to fetch connection ticket. Please sign in again.',
        );
      });

    return () => controller.abort();
  }, [isVi]);

  // WS URL
  const wsUrl = useMemo(() => {
    if (!ticket || !roomCode) return '';
    return buildRealtimeWebSocketUrl(`/api/rail-rush/ws/${roomCode}`, {
      ticket,
    }, {
      apiBaseUrl: import.meta.env.VITE_API_URL,
      pageOrigin: typeof window !== 'undefined' ? window.location.origin : undefined,
      isDevelopment: import.meta.env.DEV,
    });
  }, [ticket, roomCode]);

  // Realtime socket
  const lastMessageRef = useRef<RailRushServerMsg | null>(null);
  const {
    status,
    error: wsError,
    send,
    disconnect,
  } = useRealtimeSocket<RailRushServerMsg>({
    url: wsUrl,
    enabled: Boolean(wsUrl && ticket),
    connectionKey: `rail-rush:${roomCode}`,
    onMessage: (msg) => {
      lastMessageRef.current = msg;
    },
    heartbeat: false,
  });

  // Handle joining
  const handleJoin = useCallback(() => {
    const code = roomCode.trim() || 'rail-rush-lobby';
    setRoomCode(code);
    roomCodeRef.current = code;
    setJoined(true);
  }, [roomCode]);

  // Send Ready message
  const handleReady = useCallback(() => {
    if (!send) return;
    send({ type: 'Ready', data: { ready: true } });
  }, [send]);

  // Send Start message
  const handleStart = useCallback(() => {
    if (!send) return;
    send({ type: 'Start', data: {} });
  }, [send]);

  // Send Input message
  const handleInput = useCallback((dx: number, dy: number, action: boolean) => {
    if (!send) return;
    send({ type: 'Input', data: { seq: 0, dx, dy, action } });
  }, [send]);

  // Handle disconnect
  const handleDisconnect = useCallback(() => {
    disconnect();
    setJoined(false);
  }, [disconnect]);

  // Derived display
  const phase = lastMessageRef.current?.type === 'RoomState'
    ? (lastMessageRef.current.data as { phase?: string }).phase
    : null;

  const isConnecting = status === 'CONNECTING' || status === 'AUTHENTICATING';
  const isConnected = status === 'CONNECTED';

  return (
    <Box sx={{ width: '100%', pt: { xs: 1, md: 2 }, pb: { xs: 3, md: 4 } }}>
      <Typography
        variant="h1"
        component="h1"
        sx={{
          fontWeight: 800,
          mb: 1,
          fontSize: { xs: '1.5rem', sm: '1.8rem', md: '2rem' },
          letterSpacing: '-0.02em',
          background: isDark
            ? 'linear-gradient(135deg, #ffffff 0%, #cbd5e1 60%, #94a3b8 100%)'
            : 'linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #3e5ba3 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}
      >
        Rail Rush
      </Typography>
      <Typography
        variant="body2"
        sx={{
          color: isDark ? 'rgba(255,255,255,0.7)' : theme.palette.text.secondary,
          lineHeight: 1.5,
          mb: { xs: 2, md: 3 },
        }}
      >
        {isVi
          ? 'Xây dựng tàu hỏa cộng tác, khai thác nguyên liệu và giao hàng đến ga trước khi máy nóng quá mức.'
          : 'Co-op train builder: chop wood, mine iron, lay track, and deliver to the station before overheating.'}
      </Typography>

      {!ticket && !ticketError ? (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '40vh',
          }}
        >
          <CircularProgress size={36} thickness={4} />
        </Box>
      ) : null}

      {ticketError && !joined ? (
        <Card
          sx={{
            mx: 'auto',
            maxWidth: 480,
            mt: 4,
            p: 3,
            bgcolor: isDark ? 'rgba(179,57,57,0.15)' : 'rgba(254,242,242,0.9)',
            border: `1px solid ${isDark ? 'rgba(239,68,68,0.4)' : 'rgba(239,68,68,0.2)'}`,
          }}
        >
          <CardContent>
            <Typography variant="body2" color="error">
              {ticketError}
            </Typography>
            <Button
              variant="outlined"
              onClick={() => window.location.reload()}
              sx={{ mt: 2 }}
            >
              {isVi ? 'Thử lại' : 'Retry'}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {!joined && ticket ? (
        <Card
          sx={{
            mx: 'auto',
            maxWidth: 480,
            mt: 4,
            p: 3,
            borderRadius: '20px',
            bgcolor: isDark ? 'rgba(17,27,46,0.82)' : 'rgba(255,255,255,0.9)',
          }}
        >
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
              {isVi ? 'Tham gia phòng' : 'Join Room'}
            </Typography>
            <TextField
              fullWidth
              label={isVi ? 'Mã phòng' : 'Room code'}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value)}
              placeholder="rail-rush-lobby"
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label={isVi ? 'Tên người chơi' : 'Player name'}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Player 1"
              sx={{ mb: 3 }}
            />
            <Button
              variant="contained"
              fullWidth
              onClick={handleJoin}
              sx={{ minHeight: 44, fontWeight: 800, borderRadius: '10px' }}
            >
              {isVi ? 'Vào phòng' : 'Enter Room'}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {joined && (
        <Card
          sx={{
            borderRadius: '20px',
            bgcolor: isDark ? 'rgba(17,27,46,0.82)' : 'rgba(255,255,255,0.9)',
            boxShadow: isDark
              ? '0 12px 30px rgba(0,0,0,0.22)'
              : '0 12px 30px rgba(15,23,42,0.07)',
          }}
        >
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {isVi ? `Phòng: ${roomCode}` : `Room: ${roomCode}`}
              </Typography>
              <Chip
                label={
                  isConnecting
                    ? isVi
                      ? 'Đang kết nối...'
                      : 'Connecting...'
                    : isConnected
                      ? isVi
                        ? 'Đã kết nối'
                        : 'Connected'
                      : isVi
                        ? 'Ngắt kết nối'
                        : 'Disconnected'
                }
                color={
                  isConnected ? 'success' : isConnecting ? 'warning' : 'default'
                }
                size="small"
              />
            </Box>

            {phase && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" sx={{ color: 'text.secondary', mb: 0.5 }}>
                  {isVi ? 'Trạng thái' : 'Status'}
                </Typography>
                <Chip
                  label={
                    phase === 'Playing' ? isVi ? 'Đang chơi' : 'Playing' :
                    phase === 'Victory' ? isVi ? 'Thắng' : 'Victory' :
                    phase === 'Defeat' ? isVi ? 'Thua' : 'Defeat' :
                    phase === 'Lobby' ? isVi ? 'Phòng chờ' : 'Lobby' : phase
                  }
                  color={
                    phase === 'Playing' ? 'primary' :
                    phase === 'Victory' ? 'success' :
                    phase === 'Defeat' ? 'error' : 'default'
                  }
                />
              </Box>
            )}

            {wsError && (
              <Box sx={{ mb: 2, color: 'error' }}>
                <Typography variant="body2">{wsError}</Typography>
              </Box>
            )}

            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
              {!isConnected && (
                <Button
                  variant="outlined"
                  onClick={handleReady}
                  disabled={!ticket}
                  sx={{ minHeight: 40 }}
                >
                  {isVi ? 'Sẵn sàng' : 'Ready'}
                </Button>
              )}
              {isConnected && (
                <>
                  <Button
                    variant="contained"
                    onClick={handleStart}
                    sx={{ minHeight: 40, fontWeight: 800 }}
                  >
                    {isVi ? 'Bắt đầu' : 'Start'}
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={() => handleInput(1, 0, true)}
                    sx={{ minHeight: 40 }}
                  >
                    {isVi ? 'Di chuyển phải' : 'Move Right'}
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={() => handleInput(-1, 0, true)}
                    sx={{ minHeight: 40 }}
                  >
                    {isVi ? 'Di chuyển trái' : 'Move Left'}
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={handleDisconnect}
                    sx={{ minHeight: 40 }}
                  >
                    {isVi ? 'Ngắt kết nối' : 'Disconnect'}
                  </Button>
                </>
              )}
            </Box>

            {lastMessageRef.current && (
              <Box sx={{ mt: 2, pt: 2, borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}` }}>
                <Typography variant="caption" sx={{ color: 'text.secondary', mb: 1 }}>
                  {isVi ? 'Tin nhắn cuối cùng từ máy chủ' : 'Last server message'}
                </Typography>
                <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
                  {JSON.stringify(lastMessageRef.current, null, 2).slice(0, 500)}
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
