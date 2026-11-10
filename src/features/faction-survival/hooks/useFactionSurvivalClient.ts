/**
 * React hook for Faction Survival Warfare realtime connection.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchFactionSurvivalTicket } from '../api/faction-survival-ticket';
import {
  FactionSurvivalClient,
  type ConnectionStatus,
} from '../services/faction-survival-client';
import type {
  FsActionAcknowledgement,
  FsLobbyState,
  FsMatchEvent,
  FsStateSnapshot,
  PreferredRole,
  ActionType,
} from '../types/protocol';
import { resolveRealtimeWebSocketUrl } from '@/features/anima-arena/services/realtimeWebSocketUrl';

export interface UseFactionSurvivalClientOptions {
  roomId: string;
  preferredRole?: PreferredRole;
  autoConnect?: boolean;
}

export interface UseFactionSurvivalClientResult {
  status: ConnectionStatus;
  error: string | null;
  playerId: string | null;
  snapshot: FsStateSnapshot | null;
  lastEvent: FsMatchEvent | null;
  lastActionAck: FsActionAcknowledgement | null;
  lobby: FsLobbyState | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  sendInput: (input: { dx: number; dy: number; facing: 'LEFT' | 'RIGHT'; isRunning?: boolean }) => void;
  sendAction: (action: { actionType: ActionType; targetX?: number; targetY?: number; targetEntityId?: string }) => string;
  setReady: (ready: boolean) => void;
  startMatch: () => void;
}

export function useFactionSurvivalClient({
  roomId,
  preferredRole,
  autoConnect = false,
}: UseFactionSurvivalClientOptions): UseFactionSurvivalClientResult {
  const [status, setStatus] = useState<ConnectionStatus>('DISCONNECTED');
  const [error, setError] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<FsStateSnapshot | null>(null);
  const [lastEvent, setLastEvent] = useState<FsMatchEvent | null>(null);
  const [lastActionAck, setLastActionAck] = useState<FsActionAcknowledgement | null>(null);
  const [lobby, setLobby] = useState<FsLobbyState | null>(null);

  const clientRef = useRef<FactionSurvivalClient | null>(null);
  const connectionAttemptRef = useRef(0);

  const disconnect = useCallback(() => {
    connectionAttemptRef.current += 1;
    const client = clientRef.current;
    clientRef.current = null;
    client?.disconnect();
    setStatus('DISCONNECTED');
  }, []);

  const connect = useCallback(async () => {
    const previousClient = clientRef.current;
    clientRef.current = null;
    previousClient?.disconnect();
    const connectionAttempt = ++connectionAttemptRef.current;
    setError(null);
    setStatus('CONNECTING');

    try {
      // 1. Fetch ticket from FastAPI
      const ticketRes = await fetchFactionSurvivalTicket(roomId, preferredRole);
      if (connectionAttempt !== connectionAttemptRef.current) return;
      setPlayerId(ticketRes.player_id);

      // 2. Resolve WebSocket URL
      const resolvedWsUrl = resolveRealtimeWebSocketUrl(
        ticketRes.ws_url,
        window.location.origin,
        import.meta.env.VITE_API_URL,
        import.meta.env.DEV
      );
      if (connectionAttempt !== connectionAttemptRef.current) return;

      // 3. Instantiate client
      const client = new FactionSurvivalClient({
        wsUrl: resolvedWsUrl,
        roomId,
        ticket: ticketRes.ticket,
        preferredRole,
        onStatusChange: (newStatus, err) => {
          if (clientRef.current !== client) return;
          setStatus(newStatus);
          if (err) setError(err);
        },
        onSnapshot: (newSnapshot) => {
          if (clientRef.current !== client) return;
          setSnapshot(newSnapshot);
        },
        onEvent: (event) => {
          if (clientRef.current !== client) return;
          setLastEvent(event);
        },
        onActionAck: (ack) => {
          if (clientRef.current !== client) return;
          setLastActionAck(ack);
        },
        onLobbyState: (newLobby) => {
          if (clientRef.current === client) setLobby(newLobby);
        },
        onError: (message) => {
          if (clientRef.current === client) setError(message);
        },
      });

      clientRef.current = client;
      client.connect();
    } catch (err) {
      if (connectionAttempt !== connectionAttemptRef.current) return;
      const msg = err instanceof Error ? err.message : 'Failed to connect to Faction Survival';
      setError(msg);
      setStatus('ERROR');
    }
  }, [roomId, preferredRole]);

  const sendInput = useCallback(
    (input: { dx: number; dy: number; facing: 'LEFT' | 'RIGHT'; isRunning?: boolean }) => {
      clientRef.current?.sendInputIntent(input);
    },
    []
  );

  const sendAction = useCallback(
    (action: { actionType: ActionType; targetX?: number; targetY?: number; targetEntityId?: string }) => {
      if (!clientRef.current) return '';
      return clientRef.current.sendActionIntent(action);
    },
    []
  );

  const setReady = useCallback((ready: boolean) => {
    clientRef.current?.setReady(ready);
  }, []);

  const startMatch = useCallback(() => {
    clientRef.current?.startMatch();
  }, []);

  useEffect(() => {
    if (autoConnect) {
      void connect();
    }
    return () => {
      disconnect();
    };
  }, [autoConnect, connect, disconnect]);

  return {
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
    sendAction,
    setReady,
    startMatch,
  };
}
