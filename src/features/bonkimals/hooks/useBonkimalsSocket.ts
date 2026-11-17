import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getApiErrorMessage } from '@/services/api';
import { issueBonkimalsTicket, reconnectBonkimalsRoom } from '../api/bonkimalsApi';
import { BonkimalsRealtimeClient, type BonkimalsSocketStatus } from '../services/bonkimalsRealtimeClient';
import { BMInputFlags, type RoomSnapshot, type RoomStatePayload } from '../transport/roomSnapshot';

export type BonkimalsAction = 'bump' | 'slap' | 'grab' | 'skill' | 'mash' | 'haunt';

/** Map UI actions to Rust `BMInputFlags` bits. */
const ACTION_FLAGS: Record<BonkimalsAction, number> = {
  bump: BMInputFlags.DASH,
  slap: BMInputFlags.SLAP,
  grab: BMInputFlags.GRAB,
  skill: BMInputFlags.SKILL,
  mash: BMInputFlags.MASH,
  haunt: BMInputFlags.HAUNT,
};

/** Derive directional bit flags from an analog stick vector. */
function moveFlags(dx: number, dy: number): number {
  let flags = BMInputFlags.NONE;
  if (dx < -0.15) flags |= BMInputFlags.MOVE_LEFT;
  else if (dx > 0.15) flags |= BMInputFlags.MOVE_RIGHT;
  if (dy < -0.15) flags |= BMInputFlags.MOVE_FORWARD;
  else if (dy > 0.15) flags |= BMInputFlags.MOVE_BACKWARD;
  return flags;
}

interface UseBonkimalsSocketOptions {
  roomCode?: string | null;
  enabled?: boolean;
  playerName?: string;
  plushieType?: string;
  isGuest?: boolean;
  onSnapshot?: (snapshot: RoomSnapshot) => void;
  onRoomState?: (payload: RoomStatePayload) => void;
}

export function useBonkimalsSocket({
  roomCode,
  enabled = false,
  playerName,
  plushieType,
  isGuest = false,
  onSnapshot,
  onRoomState,
}: UseBonkimalsSocketOptions) {
  const [status, setStatus] = useState<BonkimalsSocketStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [latest, setLatest] = useState<RoomSnapshot | null>(null);
  const clientRef = useRef<BonkimalsRealtimeClient | null>(null);
  const lastMoveRef = useRef({ dx: 0, dy: 0 });
  const onSnapshotRef = useRef(onSnapshot);
  const onRoomStateRef = useRef(onRoomState);
  const joinRef = useRef({ playerName, plushieType, isGuest });

  useEffect(() => { onSnapshotRef.current = onSnapshot; }, [onSnapshot]);
  useEffect(() => { onRoomStateRef.current = onRoomState; }, [onRoomState]);
  useEffect(() => {
    joinRef.current = { playerName, plushieType, isGuest };
  }, [playerName, plushieType, isGuest]);

  const connect = useCallback(async (mode: 'join' | 'reconnect' = 'join') => {
    if (!roomCode) return;
    setError(null);
    try {
      clientRef.current?.disconnect();
      if (mode === 'reconnect') {
        await reconnectBonkimalsRoom(roomCode);
      }
      const ticket = await issueBonkimalsTicket(roomCode);
      setPlayerId(ticket.player_id);
      const join = joinRef.current;
      const client = new BonkimalsRealtimeClient({
        onStatus: (s, msg) => {
          setStatus(s);
          if (msg && s === 'error') setError(msg);
        },
        onWelcome: (w) => {
          if (w.player_id) setPlayerId(String(w.player_id));
        },
        onSnapshot: (snap) => {
          setLatest(snap);
          onSnapshotRef.current?.(snap);
        },
        onRoomState: (payload) => {
          onRoomStateRef.current?.(payload);
        },
        onError: (message) => setError(message),
      });
      clientRef.current = client;
      lastMoveRef.current = { dx: 0, dy: 0 };
      await client.connect(ticket.ws_url, ticket.ticket, roomCode, {
        playerName: join.playerName ?? 'Player',
        plushieType: join.plushieType ?? 'bo',
        isGuest: join.isGuest ?? false,
      });
    } catch (e) {
      setStatus('error');
      setError(getApiErrorMessage(e, e instanceof Error ? e.message : 'Failed to connect'));
    }
  }, [roomCode]);

  const disconnect = useCallback(() => {
    clientRef.current?.disconnect();
    clientRef.current = null;
    setStatus('idle');
  }, []);

  const sendMove = useCallback((dx: number, dy: number) => {
    lastMoveRef.current = { dx, dy };
    clientRef.current?.sendInput(moveFlags(dx, dy), dx, dy);
  }, []);

  const sendAction = useCallback((action: BonkimalsAction) => {
    const { dx, dy } = lastMoveRef.current;
    clientRef.current?.sendInput(ACTION_FLAGS[action] ?? BMInputFlags.NONE, dx, dy);
  }, []);

  const sendReady = useCallback((ready: boolean) => {
    clientRef.current?.sendReady(ready);
  }, []);

  const sendRequestStart = useCallback(() => {
    clientRef.current?.sendRequestStart();
  }, []);

  const sendRematch = useCallback(() => {
    clientRef.current?.sendRematch();
  }, []);

  // The Rust server broadcasts snapshots at 20Hz and room_state on every change,
  // so there is no explicit sync request; kept as a no-op for call-site compat.
  const sendSync = useCallback(() => {}, []);

  useEffect(() => {
    if (enabled && roomCode) {
      void connect('join');
    } else {
      disconnect();
    }
    return () => {
      clientRef.current?.disconnect();
      clientRef.current = null;
    };
  }, [enabled, roomCode, connect, disconnect]);

  return useMemo(
    () => ({
      status,
      error,
      playerId,
      latest,
      connect,
      disconnect,
      sendMove,
      sendAction,
      sendReady,
      sendRequestStart,
      sendRematch,
      sendSync,
    }),
    [status, error, playerId, latest, connect, disconnect, sendMove, sendAction, sendReady, sendRequestStart, sendRematch, sendSync],
  );
}