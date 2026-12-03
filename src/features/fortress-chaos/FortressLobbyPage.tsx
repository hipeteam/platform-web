import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, Card, CardContent, Chip, CircularProgress, TextField, Typography, useTheme } from '@mui/material';
import { useRealtimeSocket, buildRealtimeWebSocketUrl } from '@/lib/realtime';
import { api } from '@/services/api';
import { useLanguage } from '@/lib/language-context';
import type { ServerMsg, FortressSnapshot } from './types';
import { interpolatePlayers, interpolateEnemies, interpolateProjectiles } from './interpolation';

const WORLD_W = 1200;
const WORLD_H = 900;
const PLAYER_COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#a855f7', '#ec4899'];

export function FortressLobbyPage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { lang } = useLanguage();
  const isVi = lang === 'vi';

  const [roomCode, setRoomCode] = useState('');
  const [ticket, setTicket] = useState<string | null>(null);
  const [ticketError, setTicketError] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [myPlayerId, setMyPlayerId] = useState('');
  const [snapshot, setSnapshot] = useState<FortressSnapshot | null>(null);
  const [prevSnapshot, setPrevSnapshot] = useState<FortressSnapshot | null>(null);
  const [phase, setPhase] = useState<string>('Lobby');
  const [matchResult, setMatchResult] = useState<{ result: string; reason: string } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const keysRef = useRef<Record<string, boolean>>({});
  const snapTimeRef = useRef<number>(0);

  useEffect(() => {
    const ctrl = new AbortController();
    void api.post<{ ticket: string }>('/api/fortress-chaos/ticket', {}, { signal: ctrl.signal })
      .then(({ data }) => { if (!ctrl.signal.aborted) setTicket(data.ticket); })
      .catch(() => { if (!ctrl.signal.aborted) setTicketError(isVi ? 'Không thể lấy vé kết nối.' : 'Unable to fetch ticket.'); });
    return () => ctrl.abort();
  }, [isVi]);

  const wsUrl = useMemo(() => {
    if (!ticket || !roomCode) return '';
    return buildRealtimeWebSocketUrl(`/api/fortress-chaos/ws/${roomCode}`, { ticket }, {
      apiBaseUrl: import.meta.env.VITE_API_URL,
      pageOrigin: typeof window !== 'undefined' ? window.location.origin : undefined,
      isDevelopment: import.meta.env.DEV,
    });
  }, [ticket, roomCode]);

  const handleServerMsg = useCallback((msg: ServerMsg) => {
    if (msg.type === 'Snapshot') {
      setPrevSnapshot(snapshot);
      setSnapshot(msg.data);
      snapTimeRef.current = performance.now();
    } else if (msg.type === 'RoomState') {
      setPhase(typeof msg.data.phase === 'object' ? (msg.data.phase as { phase: string }).phase : String(msg.data.phase));
      if (msg.data.players.length > 0) setMyPlayerId(msg.data.players[0].id);
    } else if (msg.type === 'MatchEnd') {
      setMatchResult(msg.data);
      setPhase(msg.data.result === 'victory' ? 'Victory' : 'Defeat');
    }
  }, [snapshot]);

  const { status, send, disconnect } = useRealtimeSocket<ServerMsg>({
    url: wsUrl,
    enabled: Boolean(wsUrl && ticket),
    connectionKey: `fortress:${roomCode}`,
    onMessage: handleServerMsg,
    heartbeat: false,
  });

  useEffect(() => {
    const kd = (e: KeyboardEvent) => { keysRef.current[e.code] = true; };
    const ku = (e: KeyboardEvent) => { keysRef.current[e.code] = false; };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, []);

  useEffect(() => {
    if (!joined || !send) return;
    const iv = setInterval(() => {
      let dx = 0, dy = 0;
      if (keysRef.current['ArrowUp'] || keysRef.current['KeyW']) dy = -1;
      if (keysRef.current['ArrowDown'] || keysRef.current['KeyS']) dy = 1;
      if (keysRef.current['ArrowLeft'] || keysRef.current['KeyA']) dx = -1;
      if (keysRef.current['ArrowRight'] || keysRef.current['KeyD']) dx = 1;
      const ap = keysRef.current['Space'] || keysRef.current['KeyE'];
      const dp = keysRef.current['KeyQ'] || keysRef.current['ShiftLeft'];
      send({ type: 'Input', data: { seq: 0, dx, dy, action_pressed: !!ap, action_held: !!ap, drop_pressed: !!dp } });
    }, 50);
    return () => clearInterval(iv);
  }, [joined, send]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      const w = canvas.width, h = canvas.height;
      ctx.fillStyle = isDark ? '#0f172a' : '#f8fafc';
      ctx.fillRect(0, 0, w, h);
      if (!snapshot) { animRef.current = requestAnimationFrame(render); return; }

      const scale = Math.min(w / WORLD_W, h / WORLD_H);
      const ox = (w - WORLD_W * scale) / 2;
      const oy = (h - WORLD_H * scale) / 2;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);

      // Core
      ctx.fillStyle = snapshot.core_hp > 50 ? '#3b82f6' : '#ef4444';
      ctx.beginPath();
      ctx.arc(600, 450, 30, 0, Math.PI * 2);
      ctx.fill();

      // Walls
      for (const wall of snapshot.walls) {
        const pct = wall.hp / wall.max_hp;
        ctx.fillStyle = pct > 0.5 ? '#64748b' : pct > 0.2 ? '#f59e0b' : '#ef4444';
        const [wx, wy] = wallPos(wall.side);
        ctx.fillRect(wx - 40, wy - 10, 80, 20);
      }

      // Cannons
      for (const c of snapshot.cannons) {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(c.x, c.y, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        for (let i = 0; i < c.ammo; i++) {
          ctx.beginPath();
          ctx.arc(c.x - 8 + i * 8, c.y - 20, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Enemies (interpolated)
      const alpha = Math.min((performance.now() - snapTimeRef.current) / 50, 1);
      const enemies = prevSnapshot ? interpolateEnemies(prevSnapshot.enemies, snapshot.enemies, alpha) : snapshot.enemies;
      for (const e of enemies) {
        ctx.fillStyle = e.kind === 'Goblin' ? '#22c55e' : e.kind === 'Orc' ? '#7c3aed' : '#f97316';
        ctx.beginPath();
        ctx.arc(e.x, e.y, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Projectiles
      const projectiles = prevSnapshot ? interpolateProjectiles(prevSnapshot.projectiles, snapshot.projectiles, alpha) : snapshot.projectiles;
      ctx.fillStyle = '#fbbf24';
      for (const p of projectiles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Players (interpolated)
      const players = prevSnapshot ? interpolatePlayers(prevSnapshot.players, snapshot.players, alpha) : snapshot.players;
      for (const p of players) {
        ctx.fillStyle = p.downed ? '#6b7280' : PLAYER_COLORS[p.color_idx % PLAYER_COLORS.length];
        ctx.beginPath();
        ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = p.id === myPlayerId ? '#fff' : '#000';
        ctx.lineWidth = p.id === myPlayerId ? 3 : 1;
        ctx.stroke();
        if (p.downed && p.revive_progress > 0) {
          ctx.strokeStyle = '#22c55e';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 20, -Math.PI / 2, -Math.PI / 2 + (p.revive_progress / 2.5) * Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = isDark ? '#fff' : '#1e293b';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.name, p.x, p.y - 20);
      }

      ctx.restore();
      animRef.current = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animRef.current);
  }, [snapshot, prevSnapshot, myPlayerId, isDark]);

  const isConnected = status === 'CONNECTED';
  const players = snapshot?.players ?? [];
  const coreHp = snapshot?.core_hp ?? 200;
  const coreMaxHp = snapshot?.core_max_hp ?? 200;
  const wave = snapshot?.wave ?? 1;

  return (
    <Box sx={{ width: '100%', pt: { xs: 1, md: 2 }, pb: { xs: 3, md: 4 } }}>
      <Typography variant="h1" component="h1" sx={{ fontWeight: 800, mb: 1, fontSize: { xs: '1.5rem', sm: '1.8rem', md: '2rem' } }}>
        Fortress Chaos
      </Typography>
      <Typography variant="body2" sx={{ color: isDark ? 'rgba(255,255,255,0.7)' : theme.palette.text.secondary, mb: { xs: 2, md: 3 } }}>
        {isVi ? 'Thủ thành co-op: nạp đạn, bắn quái, vá tường và cứu đồng đội qua 5 đợt.' : 'Co-op castle defense: load cannons, shoot enemies, repair walls, and revive teammates across 5 waves.'}
      </Typography>

      {!ticket && !ticketError ? <Box sx={{ display: 'flex', justifyContent: 'center', minHeight: '40vh' }}><CircularProgress /></Box> : null}

      {ticketError && !joined ? (
        <Card sx={{ mx: 'auto', maxWidth: 480, mt: 4, p: 3 }}><CardContent><Typography color="error">{ticketError}</Typography><Button variant="outlined" onClick={() => window.location.reload()} sx={{ mt: 2 }}>{isVi ? 'Thử lại' : 'Retry'}</Button></CardContent></Card>
      ) : null}

      {!joined && ticket ? (
        <Card sx={{ mx: 'auto', maxWidth: 480, mt: 4, p: 3, borderRadius: '20px' }}>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>{isVi ? 'Tham gia phòng' : 'Join Room'}</Typography>
            <TextField fullWidth label={isVi ? 'Mã phòng' : 'Room code'} value={roomCode} onChange={(e) => setRoomCode(e.target.value)} placeholder="ABCD" sx={{ mb: 3 }} />
            <Button variant="contained" fullWidth onClick={() => { setJoined(true); }} sx={{ minHeight: 44, fontWeight: 800, borderRadius: '10px' }}>{isVi ? 'Vào phòng' : 'Enter Room'}</Button>
          </CardContent>
        </Card>
      ) : null}

      {joined && (
        <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', md: 'row' } }}>
          <Box sx={{ flex: 1, minWidth: 0, borderRadius: '20px', bgcolor: isDark ? 'rgba(17,27,46,0.82)' : 'rgba(255,255,255,0.9)', overflow: 'hidden', position: 'relative' }}>
            <canvas ref={canvasRef} width={800} height={600} style={{ width: '100%', height: 'auto', display: 'block' }} />
            <Box sx={{ position: 'absolute', top: 1, left: 1, zIndex: 10, display: 'flex', gap: 1 }}>
              <Chip label={isConnected ? (isVi ? 'Đã kết nối' : 'Connected') : (isVi ? 'Đang kết nối...' : 'Connecting...')} color={isConnected ? 'success' : 'warning'} size="small" />
              <Chip label={`Wave ${wave}/5`} color="primary" size="small" />
            </Box>
            <Box sx={{ position: 'absolute', bottom: 1, left: 1, zIndex: 10 }}>
              <Box sx={{ bgcolor: 'rgba(0,0,0,0.4)', p: 1, borderRadius: 8, color: '#fff', fontSize: '0.85rem', fontFamily: 'monospace' }}>
                <Box>Core: {coreHp}/{coreMaxHp}</Box>
                <Box>{isVi ? 'WASD di chuyển • Space hành động • Q thả đồ' : 'WASD move • Space action • Q drop'}</Box>
              </Box>
            </Box>
          </Box>
          <Box sx={{ width: { xs: '100%', md: 280 }, flexShrink: 0 }}>
            <Card sx={{ borderRadius: '20px', mb: 2 }}><CardContent sx={{ p: 2 }}>
              <Typography variant="h6" sx={{ mb: 1.5, fontWeight: 700 }}>{isVi ? 'Người chơi' : 'Players'}</Typography>
              {players.map((p) => (
                <Box key={p.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Box sx={{ width: 16, height: 16, borderRadius: '50%', bgcolor: p.downed ? '#6b7280' : PLAYER_COLORS[p.color_idx % PLAYER_COLORS.length] }} />
                  <Typography variant="body2" sx={{ flex: 1, fontSize: '0.9rem' }}>{p.name}{p.id === myPlayerId ? ' (bạn)' : ''}{p.downed ? ' [DOWN]' : ''}</Typography>
                </Box>
              ))}
            </CardContent></Card>
            {matchResult && (
              <Card sx={{ borderRadius: '20px', mb: 2 }}><CardContent sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="h6" sx={{ color: matchResult.result === 'victory' ? 'success.main' : 'error.main', fontWeight: 800 }}>
                  {matchResult.result === 'victory' ? (isVi ? 'THẮNG!' : 'VICTORY!') : (isVi ? 'THUA!' : 'DEFEAT!')}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>{matchResult.reason}</Typography>
              </CardContent></Card>
            )}
            {isConnected && (
              <Box sx={{ mt: 2 }}>
                <Button variant="contained" onClick={() => send({ type: 'Start', data: {} })} disabled={phase !== 'Lobby'} fullWidth sx={{ minHeight: 44, fontWeight: 800, borderRadius: '10px' }}>
                  {phase === 'Lobby' ? (isVi ? 'Bắt đầu' : 'Start') : (isVi ? 'Đang chơi...' : 'Playing...')}
                </Button>
                <Button variant="outlined" onClick={() => send({ type: 'Ready', data: { ready: true } })} sx={{ mt: 1, minHeight: 40, borderRadius: '10px' }}>{isVi ? 'Sẵn sàng' : 'Ready'}</Button>
                <Button variant="outlined" onClick={() => { disconnect(); setJoined(false); }} sx={{ mt: 1, minHeight: 40, color: 'error', borderRadius: '10px' }}>{isVi ? 'Ngắt kết nối' : 'Disconnect'}</Button>
              </Box>
            )}
          </Box>
        </Box>
      )}
    </Box>
  );
}

function wallPos(side: string): [number, number] {
  switch (side) {
    case 'North': return [600, 200];
    case 'South': return [600, 700];
    case 'East': return [900, 450];
    default: return [300, 450];
  }
}

// Re-export for router
export { FortressLobbyPage as FortressRoomPage };