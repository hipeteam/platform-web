import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  FormControl,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

import { useLanguage } from '@/lib/language-context';
import { useFactionSurvivalClient } from './hooks/useFactionSurvivalClient';
import type { Faction, FsPlayerSnapshot, PreferredRole } from './types/protocol';

const RECONNECT_GRACE_MS = 60_000;
const RETRY_DELAYS_MS = [1_000, 2_000, 4_000, 8_000];
const MAP_WIDTH = 1600;
const MAP_HEIGHT = 900;

const directionKeys: Record<string, { dx: number; dy: number; facing: 'LEFT' | 'RIGHT' }> = {
  ArrowUp: { dx: 0, dy: -1, facing: 'RIGHT' },
  KeyW: { dx: 0, dy: -1, facing: 'RIGHT' },
  ArrowDown: { dx: 0, dy: 1, facing: 'RIGHT' },
  KeyS: { dx: 0, dy: 1, facing: 'RIGHT' },
  ArrowLeft: { dx: -1, dy: 0, facing: 'LEFT' },
  KeyA: { dx: -1, dy: 0, facing: 'LEFT' },
  ArrowRight: { dx: 1, dy: 0, facing: 'RIGHT' },
  KeyD: { dx: 1, dy: 0, facing: 'RIGHT' },
};

const factionColors: Record<Faction, string> = {
  BLUE: '#38bdf8',
  RED: '#fb7185',
  ZOMBIE: '#a3e635',
};

function factionLabel(faction: Faction, t: (vi: string, en: string) => string): string {
  if (faction === 'BLUE') return t('Blue', 'Blue');
  if (faction === 'RED') return t('Red', 'Red');
  return t('Zombie', 'Zombie');
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

interface PlayerCardProps {
  player: FsPlayerSnapshot;
  isCurrentPlayer: boolean;
  t: (vi: string, en: string) => string;
}

function PlayerCard({ player, isCurrentPlayer, t }: PlayerCardProps) {
  return (
    <Box
      component="li"
      sx={{
        listStyle: 'none',
        p: 1.25,
        border: '1px solid',
        borderColor: isCurrentPlayer ? 'primary.main' : 'divider',
        borderRadius: 1,
        minWidth: 0,
      }}
    >
      <Stack direction="row" justifyContent="space-between" spacing={1} alignItems="center">
        <Typography variant="body2" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
          {player.playerId}{isCurrentPlayer ? ` (${t('bạn', 'you')})` : ''}
        </Typography>
        <Chip
          size="small"
          label={factionLabel(player.faction, t)}
          sx={{ bgcolor: factionColors[player.faction], color: '#111827', fontWeight: 800 }}
        />
      </Stack>
      <Typography variant="caption" color="text.secondary">
        {player.characterClass} · {player.hp}/{player.maxHp} HP
        {player.isDowned ? ` · ${t('Đang bị hạ', 'Downed')}` : ''}
      </Typography>
      <LinearProgress
        aria-label={t(`Máu ${player.playerId}`, `${player.playerId} health`)}
        variant="determinate"
        value={Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100))}
        sx={{ mt: 0.75, height: 7, borderRadius: 4 }}
      />
      <Typography variant="caption" color="text.secondary">
        {t('Nhiễm bệnh', 'Infection')}: {player.infectionMeter}%
      </Typography>
    </Box>
  );
}

export function FactionSurvivalPage() {
  const { t } = useLanguage();
  const [roomInput, setRoomInput] = useState('');
  const [preferredRole, setPreferredRole] = useState<PreferredRole>('AUTO');
  const [targetPlayerId, setTargetPlayerId] = useState('');
  const [reconnectRemainingMs, setReconnectRemainingMs] = useState<number | null>(null);
  const [retryExpired, setRetryExpired] = useState(false);
  const reconnectDeadlineRef = useRef<number | null>(null);
  const retryCountRef = useRef(0);
  const heldDirectionRef = useRef<{ dx: number; dy: number; facing: 'LEFT' | 'RIGHT' } | null>(null);
  const pressedKeysRef = useRef<string[]>([]);

  const roomId = roomInput.trim();
  const {
    status,
    error,
    playerId,
    snapshot,
    lastEvent,
    lastActionAck,
    lobby,
    connect,
    disconnect,
    sendInput,
    sendAction: sendServerAction,
    setReady,
    startMatch,
  } = useFactionSurvivalClient({ roomId, preferredRole });

  const connected = status === 'CONNECTED';
  const activeMatch = connected && snapshot?.status === 'ACTIVE';
  const currentPlayer = snapshot?.players.find((player) => player.playerId === playerId);
  const currentLobbyPlayer = lobby?.players.find((player) => player.playerId === playerId);
  const reconnecting = reconnectDeadlineRef.current !== null &&
    reconnectRemainingMs !== null &&
    reconnectRemainingMs > 0 &&
    status !== 'DISCONNECTED' &&
    status !== 'ERROR';

  useEffect(() => {
    if (status === 'CONNECTED') {
      reconnectDeadlineRef.current = null;
      retryCountRef.current = 0;
      setReconnectRemainingMs(null);
      setRetryExpired(false);
      return;
    }

    if (status === 'DISCONNECTED' || status === 'ERROR') return;
    if (status === 'CLOSED') reconnectDeadlineRef.current ??= Date.now() + RECONNECT_GRACE_MS;
    if (reconnectDeadlineRef.current === null) return;
    const deadline = reconnectDeadlineRef.current;
    const updateCountdown = () => {
      const remaining = Math.max(0, deadline - Date.now());
      setReconnectRemainingMs(remaining);
      if (remaining === 0) {
        setRetryExpired(true);
        if (status !== 'CLOSED') disconnect();
      }
      return remaining;
    };
    const remaining = updateCountdown();
    if (remaining === 0) {
      setRetryExpired(true);
      return;
    }

    const countdownTimer = window.setInterval(() => {
      updateCountdown();
    }, 250);
    let retryTimer: number | undefined;
    if (status === 'CLOSED') {
      const delay = Math.min(
        RETRY_DELAYS_MS[Math.min(retryCountRef.current, RETRY_DELAYS_MS.length - 1)],
        remaining
      );
      retryCountRef.current += 1;
      retryTimer = window.setTimeout(() => {
        if (Date.now() < deadline) void connect();
      }, delay);
    }

    return () => {
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
      window.clearInterval(countdownTimer);
    };
  }, [connect, disconnect, status]);

  const stopMovement = useCallback(() => {
    if (!heldDirectionRef.current) return;
    heldDirectionRef.current = null;
    sendInput({ dx: 0, dy: 0, facing: 'RIGHT' });
  }, [sendInput]);

  useEffect(() => {
    if (!activeMatch) {
      stopMovement();
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      const direction = directionKeys[event.code];
      if (!direction) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(target?.tagName ?? '')) {
        return;
      }
      event.preventDefault();
      pressedKeysRef.current = pressedKeysRef.current.filter((key) => key !== event.code);
      pressedKeysRef.current.push(event.code);
      heldDirectionRef.current = direction;
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (!directionKeys[event.code]) return;
      pressedKeysRef.current = pressedKeysRef.current.filter((key) => key !== event.code);
      const lastPressedKey = pressedKeysRef.current[pressedKeysRef.current.length - 1];
      heldDirectionRef.current = lastPressedKey ? directionKeys[lastPressedKey] : null;
      if (!heldDirectionRef.current) stopMovement();
    };
    const onWindowBlur = () => {
      pressedKeysRef.current = [];
      stopMovement();
    };
    const inputTimer = window.setInterval(() => {
      const direction = heldDirectionRef.current;
      if (direction) sendInput(direction);
    }, 34);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.clearInterval(inputTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      pressedKeysRef.current = [];
      stopMovement();
    };
  }, [activeMatch, sendInput, stopMovement]);

  const beginConnect = () => {
    if (!roomId || roomId.length > 128) return;
    reconnectDeadlineRef.current = null;
    retryCountRef.current = 0;
    setReconnectRemainingMs(null);
    setRetryExpired(false);
    void connect();
  };

  const sendCardinalInput = (direction: { dx: number; dy: number; facing: 'LEFT' | 'RIGHT' }) => {
    heldDirectionRef.current = direction;
  };

  const releaseMovement = () => stopMovement();

  const targetablePlayers = snapshot?.players.filter(
    (player) => player.playerId !== currentPlayer?.playerId && player.faction !== currentPlayer?.faction
  ) ?? [];
  const selectedTargetPlayerId = targetablePlayers.some((player) => player.playerId === targetPlayerId)
    ? targetPlayerId
    : '';
  const sendAction = (actionType: 'LIGHT_ATTACK' | 'INTERACT_FLAG' | 'USE_POTION' | 'USE_ANTIDOTE' | 'REPAIR_STRUCTURE') => {
    if (!currentPlayer) return;
    sendServerAction({
      actionType,
      targetEntityId: actionType === 'LIGHT_ATTACK' ? selectedTargetPlayerId || undefined : undefined,
    });
  };

  const playersByFaction: Record<Faction, FsPlayerSnapshot[]> = {
    BLUE: snapshot?.players.filter((player) => player.faction === 'BLUE') ?? [],
    RED: snapshot?.players.filter((player) => player.faction === 'RED') ?? [],
    ZOMBIE: snapshot?.players.filter((player) => player.faction === 'ZOMBIE') ?? [],
  };

  const statusLabel = {
    DISCONNECTED: t('Chưa kết nối', 'Disconnected'),
    CONNECTING: t('Đang kết nối', 'Connecting'),
    WAITING_JOIN_ACK: t('Đang vào phòng', 'Joining room'),
    CONNECTED: t('Đã kết nối', 'Connected'),
    ERROR: t('Có lỗi kết nối', 'Connection error'),
    CLOSED: reconnecting ? t('Đang kết nối lại', 'Reconnecting') : t('Đã ngắt kết nối', 'Connection closed'),
  }[status];

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 } }}>
      <Stack spacing={2.5}>
        <Box>
          <Button component={RouterLink} to="/games" sx={{ mb: 1, minHeight: 44, textTransform: 'none' }}>
            {t('← Trung tâm trò chơi', '← Game Hub')}
          </Button>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography component="h1" variant="h1" sx={{ fontSize: { xs: '1.65rem', sm: '2rem' }, fontWeight: 800 }}>
              Faction Survival Warfare
            </Typography>
            <Chip
              label={t('Bản thử nghiệm realtime', 'Realtime prototype')}
              color="warning"
              size="small"
              sx={{ color: '#111827', '& .MuiChip-label': { color: '#111827' } }}
            />
          </Stack>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            {t(
              'Giao diện thử nghiệm nhận trạng thái trận từ máy chủ. Cần đăng nhập Anima để nhận vé kết nối.',
              'Realtime test client using server-reported match state. An Anima sign-in is required for a connection ticket.'
            )}
          </Typography>
        </Box>

        <Card component="section" aria-labelledby="room-connection-title">
          <CardContent>
            <Stack spacing={2}>
              <Typography id="room-connection-title" component="h2" variant="h2" sx={{ fontSize: '1.2rem', fontWeight: 800 }}>
                {t('Phòng chơi', 'Game room')}
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'flex-start' }}>
                <TextField
                  label={t('Mã phòng', 'Room code')}
                  value={roomInput}
                  onChange={(event) => setRoomInput(event.target.value.slice(0, 128))}
                  disabled={status !== 'DISCONNECTED' && status !== 'ERROR' && status !== 'CLOSED'}
                  inputProps={{ maxLength: 128, 'aria-label': t('Mã phòng', 'Room code') }}
                  fullWidth
                />
                <FormControl sx={{ minWidth: { xs: '100%', sm: 190 } }}>
                  <InputLabel id="preferred-role-label">{t('Ưu tiên phe', 'Preferred faction')}</InputLabel>
                  <Select
                    labelId="preferred-role-label"
                    value={preferredRole}
                    label={t('Ưu tiên phe', 'Preferred faction')}
                    onChange={(event) => setPreferredRole(event.target.value as PreferredRole)}
                    disabled={status !== 'DISCONNECTED' && status !== 'ERROR' && status !== 'CLOSED'}
                  >
                    <MenuItem value="AUTO">{t('Tự động', 'Auto')}</MenuItem>
                    <MenuItem value="BLUE">Blue</MenuItem>
                    <MenuItem value="RED">Red</MenuItem>
                    <MenuItem value="VOLUNTEER_ZOMBIE">{t('Tình nguyện Zombie', 'Volunteer Zombie')}</MenuItem>
                  </Select>
                </FormControl>
                {(status === 'DISCONNECTED' || status === 'ERROR' || (status === 'CLOSED' && retryExpired)) ? (
                  <Button
                    variant="contained"
                    onClick={beginConnect}
                    disabled={!roomId}
                    sx={{ minHeight: 56, minWidth: { xs: '100%', sm: 150 }, fontWeight: 800 }}
                  >
                    {t('Kết nối phòng', 'Connect to room')}
                  </Button>
                ) : (
                  <Button
                    variant="outlined"
                    onClick={() => {
                      reconnectDeadlineRef.current = null;
                      disconnect();
                    }}
                    sx={{ minHeight: 56, minWidth: { xs: '100%', sm: 150 }, fontWeight: 800 }}
                  >
                    {t('Ngắt kết nối', 'Disconnect')}
                  </Button>
                )}
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                <Chip
                  label={`${t('Kết nối', 'Connection')}: ${statusLabel}`}
                  color={connected ? 'success' : status === 'ERROR' ? 'error' : 'default'}
                  variant="outlined"
                  sx={connected ? { color: '#111827', '& .MuiChip-label': { color: '#111827' } } : undefined}
                />
                {roomId && <Chip label={`${t('Phòng', 'Room')}: ${roomId}`} variant="outlined" />}
              </Stack>
              {status === 'CONNECTING' || status === 'WAITING_JOIN_ACK' ? <LinearProgress aria-label={t('Đang kết nối', 'Connecting')} /> : null}
              {error && <Alert severity="error">{error}</Alert>}
              {reconnecting && (
                <Alert severity="warning" role="status">
                  {t('Mất kết nối. Đang thử kết nối lại; thời gian còn', 'Connection lost. Retrying; time remaining')}:{' '}
                  {Math.ceil((reconnectRemainingMs ?? 0) / 1000)}s
                </Alert>
              )}
              {retryExpired && reconnectDeadlineRef.current !== null && (
                <Alert severity="error" role="status">
                  {t('Đã hết thời gian kết nối lại. Trận có thể đã loại người chơi này.', 'Reconnect window expired. The match may have removed this player.')}
                </Alert>
              )}
            </Stack>
          </CardContent>
        </Card>

        {connected && (
          <Card component="section" aria-labelledby="lobby-title">
            <CardContent>
              <Stack spacing={1.5}>
                <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1}>
                  <Box>
                    <Typography id="lobby-title" component="h2" variant="h2" sx={{ fontSize: '1.2rem', fontWeight: 800 }}>
                      {snapshot ? t('Trạng thái trận', 'Match state') : t('Sảnh chờ', 'Lobby')}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {t('Chủ phòng', 'Host')}: {lobby?.hostPlayerId ?? '—'} · {t('Người chơi', 'Players')}:{' '}
                      {lobby?.players.length ?? snapshot?.players.length ?? 0}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {!snapshot && (
                      <>
                        <Button
                          variant={currentLobbyPlayer?.isReady ? 'outlined' : 'contained'}
                          onClick={() => setReady(!currentLobbyPlayer?.isReady)}
                          sx={{ minHeight: 48, fontWeight: 800 }}
                        >
                          {currentLobbyPlayer?.isReady ? t('Hủy sẵn sàng', 'Not ready') : t('Sẵn sàng', 'Ready')}
                        </Button>
                        {lobby?.hostPlayerId === playerId && (
                          <Button
                            variant="contained"
                            onClick={startMatch}
                            disabled={!lobby.canStart}
                            sx={{ minHeight: 48, fontWeight: 800 }}
                          >
                            {t('Bắt đầu trận', 'Start match')}
                          </Button>
                        )}
                      </>
                    )}
                  </Stack>
                </Stack>

                {!snapshot && (
                  <Stack component="ul" spacing={1} sx={{ p: 0, m: 0 }}>
                    {(lobby?.players ?? []).map((player) => (
                      <Box component="li" key={player.playerId} sx={{ listStyle: 'none', display: 'flex', justifyContent: 'space-between', p: 1, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                        <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{player.playerId}{player.playerId === playerId ? ` (${t('bạn', 'you')})` : ''}</Typography>
                        <Chip size="small" label={player.isReady ? t('Sẵn sàng', 'Ready') : t('Đang chờ', 'Not ready')} color={player.isReady ? 'success' : 'default'} />
                      </Box>
                    ))}
                    <Typography variant="caption" color="text.secondary">
                      {t('Cần tối thiểu 2 người chơi và tất cả phải sẵn sàng mới bắt đầu được.', 'At least 2 players are required, and everyone must be ready before the host can start.')}
                    </Typography>
                  </Stack>
                )}
              </Stack>
            </CardContent>
          </Card>
        )}

        {snapshot && (
          <Stack spacing={2}>
            {playerId && !currentPlayer && (
              <Alert severity="warning">
                {t('Tài khoản này không có trong trạng thái trận hiện tại.', 'This account is not present in the current match snapshot.')}
              </Alert>
            )}
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1} alignItems={{ sm: 'center' }}>
              <Typography component="h2" variant="h2" sx={{ fontSize: '1.2rem', fontWeight: 800 }}>
                {t('Trạng thái trận authoritative', 'Authoritative match state')}
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Chip label={`${t('Thời gian', 'Time')}: ${formatTime(snapshot.matchTimeRemainingSec)}`} />
                <Chip
                  label={`${t('Trạng thái', 'Status')}: ${snapshot.status}`}
                  color={snapshot.status === 'ACTIVE' ? 'success' : 'default'}
                  sx={snapshot.status === 'ACTIVE' ? { color: '#111827', '& .MuiChip-label': { color: '#111827' } } : undefined}
                />
                <Chip label={`Seq ${snapshot.sequenceNumber}`} variant="outlined" />
                {snapshot.isOvertime && <Chip label={t('Hiệp phụ', 'Overtime')} color="warning" />}
              </Stack>
            </Stack>

            <Card component="section" aria-labelledby="position-map-title">
              <CardContent>
                <Typography id="position-map-title" component="h3" variant="h3" sx={{ fontSize: '1rem', fontWeight: 800, mb: 0.5 }}>
                  {t('Vị trí do máy chủ báo cáo', 'Server-reported positions')}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {t('Sơ đồ tọa độ tỷ lệ tương đối, không thể hiện va chạm hoặc địa hình.', 'Relative coordinate view only; terrain and collision are not represented.')}
                </Typography>
                <Box
                  role="group"
                  aria-label={t('Vị trí người chơi trên sơ đồ tọa độ', 'Player positions on coordinate view')}
                  sx={{
                    mt: 1.5,
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '16 / 9',
                    overflow: 'hidden',
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 1,
                    background: 'linear-gradient(180deg, rgba(56,189,248,0.08), rgba(163,230,53,0.04))',
                  }}
                >
                  {snapshot.players.map((player) => (
                    <Box
                      key={player.playerId}
                      role="img"
                      title={`${player.playerId} (${factionLabel(player.faction, t)})`}
                      aria-label={`${player.playerId}, ${factionLabel(player.faction, t)}, x ${Math.round(player.x)}, y ${Math.round(player.y)}`}
                      sx={{
                        position: 'absolute',
                        left: `${(player.x / MAP_WIDTH) * 100}%`,
                        top: `${(player.y / MAP_HEIGHT) * 100}%`,
                        width: { xs: 12, sm: 16 },
                        height: { xs: 12, sm: 16 },
                        border: player.playerId === playerId ? '3px solid white' : '2px solid #111827',
                        borderRadius: '50%',
                        bgcolor: factionColors[player.faction],
                        transform: 'translate(-50%, -50%)',
                      }}
                    />
                  ))}
                </Box>
              </CardContent>
            </Card>

            {activeMatch && (
              <Card component="section" aria-labelledby="movement-title">
                <CardContent>
                  <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={2} alignItems={{ md: 'center' }}>
                    <Box>
                      <Typography id="movement-title" component="h3" variant="h3" sx={{ fontSize: '1rem', fontWeight: 800 }}>
                        {t('Di chuyển', 'Movement')}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {t('Dùng phím mũi tên hoặc WASD; chỉ gửi ý định, máy chủ quyết định vị trí.', 'Use arrow keys or WASD; the client sends intents and the server decides position.')}
                      </Typography>
                    </Box>
                    <Stack spacing={0.75} alignItems="center" aria-label={t('Điều khiển di chuyển', 'Movement controls')}>
                      <Button
                        aria-label={t('Di chuyển lên', 'Move up')}
                        onPointerDown={() => sendCardinalInput({ dx: 0, dy: -1, facing: 'RIGHT' })}
                        onPointerUp={releaseMovement}
                        onPointerLeave={releaseMovement}
                        onPointerCancel={releaseMovement}
                        sx={{ minWidth: 56, minHeight: 52, touchAction: 'none' }}
                      >↑</Button>
                      <Stack direction="row" spacing={0.75}>
                        <Button aria-label={t('Di chuyển trái', 'Move left')} onPointerDown={() => sendCardinalInput({ dx: -1, dy: 0, facing: 'LEFT' })} onPointerUp={releaseMovement} onPointerLeave={releaseMovement} onPointerCancel={releaseMovement} sx={{ minWidth: 56, minHeight: 52, touchAction: 'none' }}>←</Button>
                        <Button aria-label={t('Di chuyển xuống', 'Move down')} onPointerDown={() => sendCardinalInput({ dx: 0, dy: 1, facing: 'RIGHT' })} onPointerUp={releaseMovement} onPointerLeave={releaseMovement} onPointerCancel={releaseMovement} sx={{ minWidth: 56, minHeight: 52, touchAction: 'none' }}>↓</Button>
                        <Button aria-label={t('Di chuyển phải', 'Move right')} onPointerDown={() => sendCardinalInput({ dx: 1, dy: 0, facing: 'RIGHT' })} onPointerUp={releaseMovement} onPointerLeave={releaseMovement} onPointerCancel={releaseMovement} sx={{ minWidth: 56, minHeight: 52, touchAction: 'none' }}>→</Button>
                      </Stack>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            )}

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
              {(['BLUE', 'RED', 'ZOMBIE'] as const).map((faction) => (
                <Card key={faction} component="section" aria-label={`${factionLabel(faction, t)} ${t('người chơi', 'players')}`}>
                  <CardContent>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                      <Typography component="h3" variant="h3" sx={{ fontSize: '1rem', fontWeight: 800 }}>
                        {factionLabel(faction, t)}
                      </Typography>
                      <Chip size="small" label={playersByFaction[faction].length} />
                    </Stack>
                    <Stack component="ul" spacing={1} sx={{ p: 0, m: 0 }}>
                      {playersByFaction[faction].length > 0 ? playersByFaction[faction].map((player) => (
                        <PlayerCard key={player.playerId} player={player} isCurrentPlayer={player.playerId === playerId} t={t} />
                      )) : (
                        <Box component="li" sx={{ listStyle: 'none' }}>
                          <Typography variant="body2" color="text.secondary">{t('Chưa có người chơi', 'No players')}</Typography>
                        </Box>
                      )}
                    </Stack>
                    {faction !== 'ZOMBIE' && (
                      <>
                        <Divider sx={{ my: 1.5 }} />
                        <Stack spacing={1}>
                          {snapshot.structures.filter((structure) => structure.ownerFaction === faction).map((structure) => (
                            <Stack key={structure.structureId} direction="row" justifyContent="space-between" spacing={1}>
                              <Typography variant="caption" sx={{ overflowWrap: 'anywhere' }}>{structure.structureId}</Typography>
                              <Typography variant="caption" color="text.secondary">
                                {structure.currentHp}/{structure.maxHp} HP · {structure.isBreached ? t('Bị phá', 'Breached') : t('Còn nguyên', 'Standing')}
                              </Typography>
                            </Stack>
                          ))}
                          <Typography variant="caption" color="text.secondary">
                            {t('Cờ', 'Flag')}: {snapshot.flags[faction.toLowerCase() as 'blue' | 'red'].state}
                            {snapshot.flags[faction.toLowerCase() as 'blue' | 'red'].carrierPlayerId
                              ? ` · ${snapshot.flags[faction.toLowerCase() as 'blue' | 'red'].carrierPlayerId}`
                              : ''}
                          </Typography>
                        </Stack>
                      </>
                    )}
                  </CardContent>
                </Card>
              ))}
            </Box>

            {activeMatch && currentPlayer && (
              <Card component="section" aria-labelledby="actions-title">
                <CardContent>
                  <Typography id="actions-title" component="h3" variant="h3" sx={{ fontSize: '1rem', fontWeight: 800, mb: 1 }}>
                    {t('Gửi hành động', 'Submit an action')}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    {t('Hành động không cập nhật HUD lạc quan; chỉ snapshot/sự kiện máy chủ mới thay đổi trạng thái.', 'Actions do not optimistically change the HUD; only server snapshots/events update match state.')}
                  </Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    <FormControl sx={{ minWidth: { xs: '100%', sm: 220 } }}>
                      <InputLabel id="target-player-label">{t('Mục tiêu', 'Target')}</InputLabel>
                      <Select
                        labelId="target-player-label"
                        value={selectedTargetPlayerId}
                        label={t('Mục tiêu', 'Target')}
                        onChange={(event) => setTargetPlayerId(event.target.value)}
                        disabled={targetablePlayers.length === 0}
                      >
                        {targetablePlayers.map((player) => (
                          <MenuItem key={player.playerId} value={player.playerId}>
                            {player.playerId} · {factionLabel(player.faction, t)}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    <Button disabled={!selectedTargetPlayerId} onClick={() => sendAction('LIGHT_ATTACK')} sx={{ minHeight: 48 }}>
                      {t('Tấn công mục tiêu đối địch', 'Attack opposing target')}
                    </Button>
                    <Button onClick={() => sendAction('INTERACT_FLAG')} sx={{ minHeight: 48 }}>
                      {t('Tương tác cờ', 'Interact with flag')}
                    </Button>
                    {currentPlayer.faction !== 'ZOMBIE' && (
                      <>
                        <Button onClick={() => sendAction('USE_POTION')} sx={{ minHeight: 48 }}>{t('Dùng bình máu', 'Use potion')}</Button>
                        <Button onClick={() => sendAction('USE_ANTIDOTE')} sx={{ minHeight: 48 }}>{t('Dùng thuốc giải', 'Use antidote')}</Button>
                        <Button onClick={() => sendAction('REPAIR_STRUCTURE')} sx={{ minHeight: 48 }}>{t('Sửa công trình', 'Repair structure')}</Button>
                      </>
                    )}
                  </Stack>
                  {lastActionAck && (
                    <Alert severity={lastActionAck.success ? 'success' : 'info'} sx={{ mt: 1.5 }}>
                      {lastActionAck.success
                        ? t('Máy chủ đã nhận hành động.', 'The server accepted the action.')
                        : lastActionAck.reason ?? t('Hành động bị từ chối.', 'Action was rejected.')}
                    </Alert>
                  )}
                </CardContent>
              </Card>
            )}

            {lastEvent && (
              <Alert severity={lastEvent.eventType === 'MATCH_CONCLUDED' ? 'success' : 'info'} role="status">
                {lastEvent.eventType === 'MATCH_CONCLUDED'
                  ? `${t('Trận kết thúc', 'Match concluded')}: ${String(lastEvent.payload.winner ?? '—')} · ${String(lastEvent.payload.reason ?? '—')}`
                  : `${t('Sự kiện máy chủ', 'Server event')}: ${lastEvent.eventType}${lastEvent.actorPlayerId ? ` · ${lastEvent.actorPlayerId}` : ''}`}
              </Alert>
            )}
          </Stack>
        )}
      </Stack>
    </Container>
  );
}
