import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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

const TILE_SIZE = 28;

const PLAYER_COLORS = [
  '#ef4444', // red
  '#3b82f6', // blue
  '#10b981', // green
  '#f59e0b', // amber
  '#a855f7', // purple
  '#ec4899', // pink
];

const TILE_COLORS: Record<string, string> = {
  Empty: '#22c55e',
  Tree: '#16a34a',
  Rock: '#64748b',
  Water: '#0ea5e9',
  Track: '#94a3b8',
  Station: '#fbbf24',
};

interface GroundItem {
  x: number;
  y: number;
  kind: string;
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
  const [myPlayerId, setMyPlayerId] = useState<string>('');

  const ticketRef = useRef<string | null>(null);
  const roomCodeRef = useRef<string>('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>(0);

  // Game state from server snapshots
  const [tiles, setTiles] = useState<TileKind[][]>([]);
  const [groundItems, setGroundItems] = useState<GroundItem[]>([]);
  const [players, setPlayers] = useState<Array<{ id: string; name: string; color_idx: number; x: number; y: number; facing: [number, number]; held: string | null }>>([]);
  const [train, setTrain] = useState<{ path: [number, number][]; head_progress: number; heat: number; speed: number; on_fire: boolean } | null>(null);
  const [phase, setPhase] = useState<'Lobby' | 'Playing' | 'Victory' | 'Defeat'>('Lobby');
  const [tick, setTick] = useState(0);
  const [matchResult, setMatchResult] = useState<{ result: string; reason: string } | null>(null);

  // Input state
  const keysRef = useRef<Record<string, boolean>>({});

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
      handleServerMsg(msg);
    },
    heartbeat: false,
  });

  const handleServerMsg = useCallback((msg: RailRushServerMsg) => {
    if (msg.type === 'RoomState') {
      const data = msg.data as {
        room_code: string; players: Array<{ id: string; name: string; color_idx: number; ready: boolean }>; phase: string;
      };
      setPhase(data.phase as 'Lobby' | 'Playing' | 'Victory' | 'Defeat');
      setPlayers(
        data.players.map((p) => ({
          id: p.id,
          name: p.name,
          color_idx: p.color_idx,
          x: 9.5,
          y: 8.0,
          facing: [1, 0],
          held: null,
        })),
      );
      if (data.players.length > 0) {
        setMyPlayerId(data.players[0].id);
      }
    } else if (msg.type === 'MapInit') {
      const data = msg.data as { width: number; height: number; tiles: number[][] };
      const tileGrid: TileKind[][] = [];
      for (let y = 0; y < data.height; y++) {
        const row: TileKind[] = [];
        for (let x = 0; x < data.width; x++) {
          row.push((data.tiles[y][x] as unknown) as TileKind);
        }
        tileGrid.push(row);
      }
      setTiles(tileGrid);
    } else if (msg.type === 'Snapshot') {
      const data = msg.data as {
        tick: number; elapsed: number;
        players: Array<{ id: string; name: string; color_idx: number; x: number; y: number; facing: [number, number]; held: number | null; swing_cooldown: number }>;
        train: { path: [number, number][]; head_progress: number; heat: number; speed_tiles_per_sec: number; on_fire: boolean };
        ground_items: Array<{ x: number; y: number; kind: string }>;
      };
      setTick(data.tick);
      setPlayers(
        data.players.map((p) => ({
          id: p.id,
          name: p.name,
          color_idx: p.color_idx,
          x: p.x,
          y: p.y,
          facing: p.facing,
          held: p.held !== null ? ['Axe', 'Pickaxe', 'BucketEmpty', 'BucketFull', 'Wood', 'Iron', 'Rail'][p.held] : null,
        })),
      );
      setTrain({
        path: data.train.path,
        head_progress: data.train.head_progress,
        heat: data.train.heat,
        speed: data.train.speed_tiles_per_sec,
        on_fire: data.train.on_fire,
      });
      setGroundItems(data.ground_items);
      // Apply tile diffs (chopped trees, placed rails, etc.)
      const diffs = (data as { tile_diffs?: Array<[number, number, number]> }).tile_diffs;
      if (diffs && diffs.length > 0) {
        setTiles((prev) => {
          const next = prev.map((row) => [...row]);
          for (const [x, y, kind] of diffs) {
            if (y >= 0 && y < next.length && x >= 0 && x < next[0].length) {
              next[y][x] = kind as unknown as TileKind;
            }
          }
          return next;
        });
      }
    } else if (msg.type === 'MatchEnd') {
      const data = msg.data as { result: string; reason: string };
      setMatchResult(data);
      setPhase(data.result === 'victory' ? 'Victory' : 'Defeat');
    }
  }, []);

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
  const sendInput = useCallback((dx: number, dy: number, action: boolean) => {
    if (!send) return;
    send({ type: 'Input', data: { seq: 0, dx, dy, action } });
  }, [send]);

  // Handle disconnect
  const handleDisconnect = useCallback(() => {
    disconnect();
    setJoined(false);
  }, [disconnect]);

  // Keyboard handling
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Game loop - send inputs at ~20Hz
  useEffect(() => {
    if (!joined || !send) return;

    const interval = setInterval(() => {
      let dx = 0;
      let dy = 0;
      let action = false;

      if (keysRef.current['ArrowUp'] || keysRef.current['KeyW']) dy = -1;
      if (keysRef.current['ArrowDown'] || keysRef.current['KeyS']) dy = 1;
      if (keysRef.current['ArrowLeft'] || keysRef.current['KeyA']) dx = -1;
      if (keysRef.current['ArrowRight'] || keysRef.current['KeyD']) dx = 1;
      if (keysRef.current['Space']) action = true;

      sendInput(dx, dy, action);
    }, 50);

    return () => clearInterval(interval);
  }, [joined, send, sendInput]);

  // Canvas render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;

      // Clear
      ctx.fillStyle = isDark ? '#0f172a' : '#f8fafc';
      ctx.fillRect(0, 0, width, height);

      if (tiles.length === 0) return;

      // Camera: follow local player
      let camX = 0;
      let camY = 0;
      const me = players.find((p) => p.id === myPlayerId);
      if (me) {
        camX = me.x * TILE_SIZE - width / 2 + TILE_SIZE / 2;
        camY = me.y * TILE_SIZE - height / 2 + TILE_SIZE / 2;
      } else if (train) {
        const headIdx = Math.min(Math.floor(train.head_progress), train.path.length - 1);
        const hx = train.path[headIdx][0];
        const hy = train.path[headIdx][1];
        camX = hx * TILE_SIZE - width / 2 + TILE_SIZE / 2;
        camY = hy * TILE_SIZE - height / 2 + TILE_SIZE / 2;
      }

      ctx.save();
      ctx.translate(-camX, -camY);

      // Draw tiles
      const startCol = Math.floor(camX / TILE_SIZE) - 1;
      const endCol = Math.floor((camX + width) / TILE_SIZE) + 1;
      const startRow = Math.floor(camY / TILE_SIZE) - 1;
      const endRow = Math.floor((camY + height) / TILE_SIZE) + 1;

      for (let y = startRow; y <= endRow; y++) {
        if (y < 0 || y >= tiles.length) continue;
        for (let x = startCol; x <= endCol; x++) {
          if (x < 0 || x >= tiles[0].length) continue;
          const kind = tiles[y][x];
          const color = TILE_COLORS[kind] ?? '#94a3b8';
          ctx.fillStyle = color;
          ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);

          // Tile borders
          ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);

          // Station marker
          if (kind === 'Station') {
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, 6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Draw ground items
      ctx.fillStyle = '#f59e0b';
      for (const item of groundItems) {
        ctx.beginPath();
        ctx.arc(item.x * TILE_SIZE + TILE_SIZE / 2, item.y * TILE_SIZE + TILE_SIZE / 2, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#333';
        ctx.font = '10px sans-serif';
        ctx.fillText(item.kind[0], item.x * TILE_SIZE + 2, item.y * TILE_SIZE + TILE_SIZE - 2);
        ctx.fillStyle = '#f59e0b';
      }

      // Draw train
      if (train) {
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Draw path segments
        for (let i = 0; i < train.path.length - 1; i++) {
          const [x1, y1] = train.path[i];
          const [x2, y2] = train.path[i + 1];
          ctx.strokeStyle = train.on_fire ? '#ef4444' : '#1e293b';
          ctx.beginPath();
          ctx.moveTo(x1 * TILE_SIZE + TILE_SIZE / 2, y1 * TILE_SIZE + TILE_SIZE / 2);
          ctx.lineTo(x2 * TILE_SIZE + TILE_SIZE / 2, y2 * TILE_SIZE + TILE_SIZE / 2);
          ctx.stroke();
        }

        // Draw head
        const headIdx = Math.min(Math.floor(train.head_progress), train.path.length - 1);
        const [hx, hy] = train.path[headIdx];
        ctx.fillStyle = train.on_fire ? '#ef4444' : '#1e293b';
        ctx.beginPath();
        ctx.arc(hx * TILE_SIZE + TILE_SIZE / 2, hy * TILE_SIZE + TILE_SIZE / 2, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Heat bar above train
        const heatPct = Math.min(train.heat / 100, 1);
        ctx.fillStyle = heatPct > 0.8 ? '#ef4444' : heatPct > 0.5 ? '#f59e0b' : '#22c55e';
        ctx.fillRect(
          hx * TILE_SIZE + TILE_SIZE / 2 - 20,
          hy * TILE_SIZE - 12,
          40 * heatPct,
          4,
        );
        ctx.strokeStyle = '#333';
        ctx.strokeRect(
          hx * TILE_SIZE + TILE_SIZE / 2 - 20,
          hy * TILE_SIZE - 12,
          40,
          4,
        );
      }

      // Draw players
      for (const p of players) {
        const color = PLAYER_COLORS[p.color_idx % PLAYER_COLORS.length];
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x * TILE_SIZE + TILE_SIZE / 2, p.y * TILE_SIZE + TILE_SIZE / 2, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Held item indicator
        if (p.held) {
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(p.x * TILE_SIZE + TILE_SIZE / 2 + 6, p.y * TILE_SIZE + TILE_SIZE / 2 - 6, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Name label
        ctx.fillStyle = isDark ? '#fff' : '#1e293b';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.name, p.x * TILE_SIZE + TILE_SIZE / 2, p.y * TILE_SIZE - 6);
        ctx.textAlign = 'start';
      }

      // Highlight local player
      if (me) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        ctx.strokeRect(
          me.x * TILE_SIZE + 1,
          me.y * TILE_SIZE + 1,
          TILE_SIZE - 2,
          TILE_SIZE - 2,
        );
      }

      ctx.restore();

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationFrameRef.current);
  }, [tiles, groundItems, players, train, myPlayerId, joined, isDark]);

  // Resize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const setSize = () => {
      canvas.width = canvas.parentElement?.clientWidth || 600;
      canvas.height = canvas.parentElement?.clientHeight || 400;
    };
    setSize();
    window.addEventListener('resize', setSize);
    return () => window.removeEventListener('resize', setSize);
  }, []);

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
        <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', md: 'row' } }}>
          {/* Game canvas */}
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              borderRadius: '20px',
              bgcolor: isDark ? 'rgba(17,27,46,0.82)' : 'rgba(255,255,255,0.9)',
              boxShadow: isDark
                ? '0 12px 30px rgba(0,0,0,0.22)'
                : '0 12px 30px rgba(15,23,42,0.07)',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            <Box sx={{ width: '100%', height: '100%', position: 'relative' }}>
              <canvas
                ref={canvasRef}
                width={600}
                height={400}
                style={{ width: '100%', height: '100%', display: 'block' }}
              />
            </Box>
            {/* Overlay: connection status */}
            <Box
              sx={{
                position: 'absolute',
                top: 1,
                left: 1,
                zIndex: 10,
                display: 'flex',
                gap: 1,
              }}
            >
              <Chip
                label={
                  isConnecting
                    ? isVi ? 'Đang kết nối...' : 'Connecting...'
                    : isConnected
                      ? isVi ? 'Đã kết nối' : 'Connected'
                      : isVi ? 'Ngắt kết nối' : 'Disconnected'
                }
                color={
                  isConnected ? 'success' : isConnecting ? 'warning' : 'default'
                }
                size="small"
              />
              <Chip
                label={
                  phase === 'Playing' ? isVi ? 'Đang chơi' : 'Playing' :
                  phase === 'Victory' ? isVi ? 'Thắng' : 'Victory' :
                  phase === 'Defeat' ? isVi ? 'Thua' : 'Defeat' :
                  isVi ? 'Phòng chờ' : 'Lobby'
                }
                color={
                  phase === 'Playing' ? 'primary' :
                  phase === 'Victory' ? 'success' :
                  phase === 'Defeat' ? 'error' : 'default'
                }
                size="small"
              />
            </Box>
            {/* Overlay: HUD */}
            <Box sx={{ position: 'absolute', bottom: 1, left: 1, zIndex: 10 }}>
              <Box sx={{ bgcolor: 'rgba(0,0,0,0.4)', p: 1, borderRadius: 8, color: '#fff', fontSize: '0.85rem', fontFamily: 'monospace' }}>
                <Box>
                  {isVi ? `Tick: ${tick}` : `Tick: ${tick}`}
                </Box>
                <Box>
                  {isVi ? `Nhiệt độ: ${Math.round(train?.heat ?? 0)}/100` : `Heat: ${Math.round(train?.heat ?? 0)}/100`}
                </Box>
                <Box>
                  {isVi ? `Tốc độ: ${(train?.speed ?? 0).toFixed(1)}/tick` : `Speed: ${(train?.speed ?? 0).toFixed(1)}/tick`}
                </Box>
              </Box>
            </Box>
            {/* Controls hint */}
            <Box
              sx={{
                position: 'absolute',
                bottom: 1,
                right: 1,
                zIndex: 10,
                bgcolor: 'rgba(0,0,0,0.4)',
                p: 1,
                borderRadius: 8,
                color: '#fff',
                fontSize: '0.8rem',
                fontFamily: 'monospace',
                pointerEvents: 'none',
              }}
            >
              <Box>{isVi ? 'WASD di chuyển • Space hành động' : 'WASD move • Space action'}</Box>
              <Box>{isVi ? 'Enter để bắt đầu' : 'Enter to start'}</Box>
            </Box>
          </Box>

          {/* Right sidebar */}
          <Box sx={{ width: { xs: 100, md: 280 }, flexShrink: 0 }}>
            <Card sx={{ borderRadius: '20px', bgcolor: isDark ? 'rgba(17,27,46,0.82)' : 'rgba(255,255,255,0.9)', mb: 2 }}>
              <CardContent sx={{ p: 2 }}>
                <Typography variant="h6" sx={{ mb: 1.5, fontWeight: 700 }}>
                  {isVi ? 'Người chơi' : 'Players'}
                </Typography>
                {players.map((p) => (
                  <Box key={p.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Box
                      sx={{
                        width: 16,
                        height: 16,
                        borderRadius: '50%',
                        bgcolor: PLAYER_COLORS[p.color_idx % PLAYER_COLORS.length],
                        border: p.id === myPlayerId ? '2px solid #fff' : 'none',
                      }}
                    />
                    <Typography variant="body2" sx={{ flex: 1, fontSize: '0.9rem' }}>
                      {p.name}{p.id === myPlayerId ? ' (bạn)' : ''}
                    </Typography>
                    {p.held && (
                      <Chip size="small" label={p.held} color="warning" sx={{ fontSize: '0.7rem' }} />
                    )}
                  </Box>
                ))}
                {players.length === 0 && (
                  <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.85rem' }}>
                    {isVi ? 'Chưa có người chơi' : 'No players yet'}
                  </Typography>
                )}
              </CardContent>
            </Card>

            <Card sx={{ borderRadius: '20px', bgcolor: isDark ? 'rgba(17,27,46,0.82)' : 'rgba(255,255,255,0.9)' }}>
              <CardContent sx={{ p: 2 }}>
                <Typography variant="h6" sx={{ mb: 1.5, fontWeight: 700 }}>
                  {isVi ? 'Điều khiển' : 'Controls'}
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>WASD</Typography>
                    <Typography variant="body2">{isVi ? 'Di chuyển' : 'Move'}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>Space</Typography>
                    <Typography variant="body2">{isVi ? 'Hành động' : 'Action'}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>Enter</Typography>
                    <Typography variant="body2">{isVi ? 'Bắt đầu' : 'Start'}</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>

            {matchResult && (
              <Card sx={{ borderRadius: '20px', bgcolor: isDark ? 'rgba(17,27,46,0.82)' : 'rgba(255,255,255,0.9)', mt: 2 }}>
                <CardContent sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h6" sx={{ color: matchResult.result === 'victory' ? 'success.main' : 'error.main', mb: 1, fontWeight: 800 }}>
                    {matchResult.result === 'victory' ? isVi ? 'THẮNG!' : 'VICTORY!' : isVi ? 'THUA!' : 'DEFEAT!'}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {matchResult.reason}
                  </Typography>
                </CardContent>
              </Card>
            )}

            {isConnected && (
              <Box sx={{ mt: 2 }}>
                <Button
                  variant={phase === 'Playing' ? 'outlined' : 'contained'}
                  onClick={handleStart}
                  disabled={phase !== 'Lobby'}
                  fullWidth
                  sx={{ minHeight: 44, fontWeight: 800, borderRadius: '10px' }}
                >
                  {phase === 'Lobby' ? (isVi ? 'Bắt đầu' : 'Start') : (isVi ? 'Đang chơi...' : 'Playing...')}
                </Button>
                <Button
                  variant="outlined"
                  onClick={handleReady}
                  sx={{ mt: 1, minHeight: 40, fontWeight: 800, borderRadius: '10px' }}
                >
                  {isVi ? 'Sẵn sàng' : 'Ready'}
                </Button>
                <Button
                  variant="outlined"
                  onClick={handleDisconnect}
                  sx={{ mt: 1, minHeight: 40, color: 'error', borderRadius: '10px' }}
                >
                  {isVi ? 'Ngắt kết nối' : 'Disconnect'}
                </Button>
              </Box>
            )}
          </Box>
        </Box>
      )}

      {wsError && joined && (
        <Box sx={{ position: 'fixed', top: 1, left: '50%', transform: 'translateX(-50%)', zIndex: 1000 }}>
          <Card sx={{ p: 2, bgcolor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)' }}>
            <Typography variant="body2" color="error">
              {wsError}
            </Typography>
          </Card>
        </Box>
      )}
    </Box>
  );
}

type TileKind = 'Empty' | 'Tree' | 'Rock' | 'Water' | 'Track' | 'Station';
