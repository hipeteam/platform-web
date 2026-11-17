import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Box, Button, Typography, Paper, TextField, Alert } from '@mui/material';
import { BonkimalsGameScene } from '../game/BonkimalsGameScene';
import { RoomSnapshot, ClientInput, BMInputFlags, RoomConfig, PlayerSnapshot, DEFAULT_ROOM_CONFIG } from '../types/protocol';
import { createTransportFactory, getDefaultTransportConfig } from '../services/transportFactory';
import type { BMGameTransport } from '../types/transport';

interface BonkimalsGameProps {
  roomCode?: string;
  playerName?: string;
  plushieType?: string;
  isGuest?: boolean;
  onLeaveRoom?: () => void;
}

const PLUSHIE_TYPES = ['bunny', 'bear', 'cat', 'dog', 'panda', 'fox', 'raccoon'];

export const BonkimalsGame: React.FC<BonkimalsGameProps> = ({
  roomCode: initialRoomCode = '',
  playerName: initialPlayerName = '',
  plushieType: initialPlushieType = 'bunny',
  isGuest: initialIsGuest = true,
  onLeaveRoom,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameSceneRef = useRef<BonkimalsGameScene | null>(null);
  const transportRef = useRef<BMGameTransport | null>(null);
  const inputSequenceRef = useRef(0);
  const currentTickRef = useRef(0);
  const keysPressedRef = useRef<Set<string>>(new Set());
  const playerIdRef = useRef<string>('');

  const [roomCode, setRoomCode] = useState(initialRoomCode);
  const [playerName, setPlayerName] = useState(initialPlayerName);
  const [plushieType, setPlushieType] = useState(initialPlushieType);
  const [isGuest, setIsGuest] = useState(initialIsGuest);
  const [connected, setConnected] = useState(false);
  const [inGame, setInGame] = useState(false);
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<'lobby' | 'playing' | 'ended'>('lobby');
  const [roomConfig] = useState<RoomConfig>(DEFAULT_ROOM_CONFIG);
  const [isHost, setIsHost] = useState(false);
  const [myPlayer, setMyPlayer] = useState<PlayerSnapshot | null>(null);

  const cleanup = useCallback(() => {
    if (gameSceneRef.current) {
      gameSceneRef.current.dispose();
      gameSceneRef.current = null;
    }
    if (transportRef.current) {
      transportRef.current.disconnect();
      transportRef.current = null;
    }
    setConnected(false);
    setInGame(false);
    setSnapshot(null);
    setMyPlayer(null);
  }, []);

  const handleInput = useCallback(() => {
    if (!transportRef.current || !snapshot || !myPlayer) return;

    let flags = BMInputFlags.NONE;
    let moveX = 0;
    let moveZ = 0;

    if (keysPressedRef.current.has('KeyA') || keysPressedRef.current.has('ArrowLeft')) {
      flags |= BMInputFlags.MOVE_LEFT;
      moveX -= 1;
    }
    if (keysPressedRef.current.has('KeyD') || keysPressedRef.current.has('ArrowRight')) {
      flags |= BMInputFlags.MOVE_RIGHT;
      moveX += 1;
    }
    if (keysPressedRef.current.has('KeyW') || keysPressedRef.current.has('ArrowUp')) {
      flags |= BMInputFlags.MOVE_FORWARD;
      moveZ -= 1;
    }
    if (keysPressedRef.current.has('KeyS') || keysPressedRef.current.has('ArrowDown')) {
      flags |= BMInputFlags.MOVE_BACKWARD;
      moveZ += 1;
    }
    if (keysPressedRef.current.has('Space')) {
      flags |= BMInputFlags.JUMP;
    }
    if (keysPressedRef.current.has('ShiftLeft') || keysPressedRef.current.has('ShiftRight')) {
      flags |= BMInputFlags.DASH;
    }
    if (keysPressedRef.current.has('KeyJ')) {
      flags |= BMInputFlags.SLAP;
    }
    if (keysPressedRef.current.has('KeyK')) {
      flags |= BMInputFlags.GRAB;
    }
    if (keysPressedRef.current.has('KeyL')) {
      flags |= BMInputFlags.THROW;
    }
    if (keysPressedRef.current.has('KeyH')) {
      flags |= BMInputFlags.HAUNT;
    }

    const input: ClientInput = {
      player_id: playerIdRef.current,
      sequence: inputSequenceRef.current++,
      tick: currentTickRef.current,
      flags,
      move_x: moveX,
      move_z: moveZ,
      look_yaw: 0,
      look_pitch: 0,
      timestamp_ms: Date.now(),
    };

    transportRef.current.sendInput(input);
  }, [snapshot, myPlayer]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressedRef.current.add(e.code);
      if (e.code === 'Space') e.preventDefault();
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.code);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;

    const gameScene = new BonkimalsGameScene({
      canvas: canvasRef.current,
      width: canvasRef.current.clientWidth,
      height: canvasRef.current.clientHeight,
    });
    gameSceneRef.current = gameScene;
    gameScene.start();

    return () => {
      gameScene.dispose();
      gameSceneRef.current = null;
    };
  }, []);

  const connectToRoom = useCallback(async () => {
    if (!playerName.trim()) {
      setError('Please enter a player name');
      return;
    }
    if (!roomCode.trim()) {
      setError('Please enter a room code');
      return;
    }

    setError(null);
    cleanup();

    const config = getDefaultTransportConfig();
    const factory = createTransportFactory();
    const transport = factory(config);
    transportRef.current = transport;

    const unsubscribeSnapshot = transport.onSnapshot((snap) => {
      setSnapshot(snap);
      currentTickRef.current = snap.tick;
      gameSceneRef.current?.update(snap);

      const me = snap.players.find(p => p.id === playerIdRef.current);
      if (me) {
        setMyPlayer(me);
        if (!isHost && me.is_host) {
          setIsHost(true);
        }
      }

      if (snap.phase === 'scramble' && phase !== 'playing') {
        setInGame(true);
        setPhase('playing');
      } else if ((snap.phase === 'match_end' || snap.phase === 'round_end') && phase === 'playing') {
        setPhase('ended');
      }
    });

    const unsubscribeMessage = transport.onMessage((msg) => {
      if (msg.message_type === 'welcome') {
        playerIdRef.current = msg.payload.player_id as string;
      }
    });

    const unsubscribeError = transport.onError((err) => {
      setError(err.message);
      setConnected(false);
    });

    const unsubscribeConnect = transport.onConnect(() => {
      setConnected(true);
    });

    const unsubscribeDisconnect = transport.onDisconnect(() => {
      setConnected(false);
      setInGame(false);
    });

    try {
      await transport.connect(roomCode, playerName, plushieType, isGuest);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect');
      cleanup();
    }

    return () => {
      unsubscribeSnapshot();
      unsubscribeMessage();
      unsubscribeError();
      unsubscribeConnect();
      unsubscribeDisconnect();
    };
  }, [roomCode, playerName, plushieType, isGuest, phase, cleanup, isHost]);

  useEffect(() => {
    if (connected && !inGame) {
      const interval = setInterval(handleInput, 1000 / 30); // 30Hz
      return () => clearInterval(interval);
    }
  }, [connected, inGame, handleInput]);

  const handleLeaveRoom = () => {
    cleanup();
    setPhase('lobby');
    onLeaveRoom?.();
  };

  const handleStartGame = () => {
    transportRef.current?.requestStart();
  };

  const handleReadyToggle = (ready: boolean) => {
    transportRef.current?.setReady(ready);
  };

  if (!connected) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, p: 4, minHeight: '60vh' }}>
        <Typography variant="h3" component="h1">Bonkimals: Plushie Knockout</Typography>
        <Paper sx={{ p: 3, width: '100%', maxWidth: 400 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="Room Code"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="ABC123"
              autoFocus
              fullWidth
              inputProps={{ maxLength: 6 }}
            />
            <TextField
              label="Player Name"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Your name"
              fullWidth
              inputProps={{ maxLength: 16 }}
            />
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              {PLUSHIE_TYPES.map(type => (
                <Button
                  key={type}
                  variant={plushieType === type ? 'contained' : 'outlined'}
                  onClick={() => setPlushieType(type)}
                  sx={{ textTransform: 'capitalize' }}
                >
                  {type}
                </Button>
              ))}
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <input
                type="checkbox"
                id="guest-check"
                checked={isGuest}
                onChange={(e) => setIsGuest(e.target.checked)}
              />
              <label htmlFor="guest-check">Play as Guest</label>
            </Box>
            {error && <Alert severity="error">{error}</Alert>}
            <Button
              variant="contained"
              size="large"
              fullWidth
              onClick={connectToRoom}
              disabled={!playerName.trim() || !roomCode.trim()}
            >
              {isGuest ? 'Join as Guest' : 'Join Room'}
            </Button>
          </Box>
        </Paper>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      <Box
        component="canvas"
        ref={canvasRef}
        sx={{ flex: 1, width: '100%', height: '100%', touchAction: 'none' }}
        tabIndex={0}
      />
      
      <Box
        sx={{
          position: 'absolute',
          top: 2,
          left: 2,
          right: 2,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          pointerEvents: 'none',
        }}
      >
        <Paper elevation={3} sx={{ p: 1.5, pointerEvents: 'auto' }}>
          <Typography variant="h6" component="h2">Room: {roomCode}</Typography>
          <Typography variant="body2" color="text.secondary">
            Phase: {snapshot?.phase || 'unknown'} | Tick: {snapshot?.tick || 0}
          </Typography>
          {phase === 'lobby' && (
            <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
              <Button
                variant={myPlayer ? 'contained' : 'outlined'}
                onClick={() => handleReadyToggle(!myPlayer)}
                size="small"
              >
                {myPlayer ? 'Ready' : 'Not Ready'}
              </Button>
              {isHost && (
                <Button variant="contained" onClick={handleStartGame} size="small">
                  Start Game
                </Button>
              )}
            </Box>
          )}
        </Paper>

        <Paper elevation={3} sx={{ p: 1.5, pointerEvents: 'auto', minWidth: 200 }}>
          <Typography variant="subtitle1">Players ({snapshot?.players.length || 0}/{roomConfig.max_players})</Typography>
          {snapshot?.players.map(p => (
            <Box key={p.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.5 }}>
              <Box
                sx={{
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  backgroundColor: p.is_eliminated ? '#888' : p.id === playerIdRef.current ? '#38bdf8' : '#22c55e',
                }}
              />
              <Typography variant="body2" sx={{ fontWeight: p.id === playerIdRef.current ? 600 : 400 }}>
                {p.name} {p.is_host && '👑'} {p.is_eliminated && '(ELIM)'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {p.score} pts | {Math.round(p.stamina)}/{Math.round(p.max_stamina)} stam
              </Typography>
            </Box>
          ))}
        </Paper>
      </Box>

      <Box
        sx={{
          position: 'absolute',
          bottom: 2,
          left: 2,
          right: 2,
          display: 'flex',
          justifyContent: 'center',
          gap: 2,
          pointerEvents: 'none',
        }}
      >
        <Paper elevation={3} sx={{ p: 1, pointerEvents: 'auto', display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            onClick={handleLeaveRoom}
            startIcon={<span>←</span>}
            size="small"
          >
            Leave Room
          </Button>
        </Paper>
      </Box>

      {phase === 'ended' && snapshot && (
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'auto',
            zIndex: 10,
          }}
        >
          <Paper elevation={6} sx={{ p: 4, textAlign: 'center', minWidth: 300 }}>
            <Typography variant="h4" component="h2" gutterBottom>
              {snapshot.phase === 'match_end' ? 'Match Complete!' : 'Round Over'}
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Winner: {snapshot.players.sort((a, b) => b.score - a.score)[0]?.name || 'None'}
            </Typography>
            <Button variant="contained" size="large" onClick={handleLeaveRoom} sx={{ mt: 2 }}>
              Return to Lobby
            </Button>
          </Paper>
        </Box>
      )}
    </Box>
  );
};

export default BonkimalsGame;