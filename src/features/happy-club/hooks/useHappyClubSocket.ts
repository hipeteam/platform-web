import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getApiErrorMessage } from '@/services/api';
import { issueHappyClubTicket, reconnectHappyClubRoom } from '../api/happyClubApi';
import { HappyClubRealtimeClient, type HappyClubSocketStatus } from '../services/happyClubRealtimeClient';
import type { HCSnapshotMessage, HCWsActionPayload } from '../types';

interface UseHappyClubSocketOptions {
  roomCode?: string | null;
  enabled?: boolean;
  onSnapshot?: (snapshot: HCSnapshotMessage) => void;
}

export function useHappyClubSocket({ roomCode, enabled = false, onSnapshot }: UseHappyClubSocketOptions) {
  const [status, setStatus] = useState<HappyClubSocketStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [latest, setLatest] = useState<HCSnapshotMessage | null>(null);
  const clientRef = useRef<HappyClubRealtimeClient | null>(null);
  const seqRef = useRef(0);
  const onSnapshotRef = useRef(onSnapshot);

  useEffect(() => { onSnapshotRef.current = onSnapshot; }, [onSnapshot]);

  const connect = useCallback(async (mode: 'join' | 'reconnect' = 'join') => {
    if (!roomCode) return;
    setError(null);
    try {
      clientRef.current?.disconnect();
      if (mode === 'reconnect') {
        await reconnectHappyClubRoom(roomCode);
      }
      const ticket = await issueHappyClubTicket(roomCode);
      setPlayerId(ticket.player_id);
      const client = new HappyClubRealtimeClient({
        onStatus: (s, msg) => {
          setStatus(s);
          if (msg && s === 'error') setError(msg);
        },
        onSnapshot: (snap) => {
          setLatest(snap);
          if (snap.player_id) setPlayerId(String(snap.player_id));
          onSnapshotRef.current?.(snap);
        },
        onError: (code, message) => setError(`${code}: ${message}`),
      });
      clientRef.current = client;
      seqRef.current = 0;
      await client.connect(ticket.ws_url, ticket.ticket, roomCode);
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
    clientRef.current?.sendMove(dx, dy);
  }, []);

  const sendAction = useCallback((payload: Omit<HCWsActionPayload, 'protocol' | 'seq'>) => {
    clientRef.current?.sendAction(payload);
  }, []);

  const sendSync = useCallback(() => {
    clientRef.current?.sendSync();
  }, []);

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

  return useMemo(() => ({ status, error, playerId, latest, connect, disconnect, sendMove, sendAction, sendSync }), [status, error, playerId, latest, connect, disconnect, sendMove, sendAction, sendSync]);
}
