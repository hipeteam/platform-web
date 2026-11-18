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
  ActiveSkillId,
  MatchMode,
  MapVariantId,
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
  connect: (overrideRoomId?: string) => Promise<void>;
  disconnect: () => void;
  leaveMatch: () => void;
  sendInput: (input: { dx: number; dy: number; facing: 'LEFT' | 'RIGHT'; isRunning?: boolean }) => void;
  sendAction: (action: {
    actionType: ActionType;
    skillId?: ActiveSkillId;
    targetX?: number;
    targetY?: number;
    targetEntityId?: string;
  }) => string;
  setReady: (ready: boolean) => void;
  startMatch: (matchMode?: MatchMode, mapVariant?: MapVariantId, skipCountdown?: boolean) => void;
  cancelStartMatch: () => void;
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
  const activeRoomIdRef = useRef<string | null>(null);

  const disconnect = useCallback(() => {
    connectionAttemptRef.current += 1;
    const client = clientRef.current;
    clientRef.current = null;
    client?.disconnect();
    setStatus('DISCONNECTED');
  }, []);

  const leaveMatch = useCallback(() => {
    const client = clientRef.current;
    if (!client) return;
    client.leaveMatch();
    clientRef.current = null;
    connectionAttemptRef.current += 1;
    setStatus('DISCONNECTED');
  }, []);

  const connect = useCallback(async (overrideRoomId?: string) => {
    const activeRoomId = (overrideRoomId ?? roomId).trim();
    if (!activeRoomId) return;
    if (activeRoomIdRef.current !== activeRoomId) {
      activeRoomIdRef.current = activeRoomId;
      setPlayerId(null);
      setSnapshot(null);
      setLastEvent(null);
      setLastActionAck(null);
      setLobby(null);
    }
    const previousClient = clientRef.current;
    clientRef.current = null;
    previousClient?.disconnect();
    const connectionAttempt = ++connectionAttemptRef.current;
    setError(null);
    setStatus('CONNECTING');

    try {
      // 1. Fetch ticket from FastAPI
      const ticketRes = await fetchFactionSurvivalTicket(activeRoomId, preferredRole);
      if (connectionAttempt !== connectionAttemptRef.current) return;
      setPlayerId(ticketRes.player_id);

      // 2. Resolve WebSocket URL
      const resolvedWsUrl = resolveRealtimeWebSocketUrl(
        ticketRes.ws_url,
        window.location.origin,
        import.meta.env.VITE_API_URL,
        import.meta.env.DEV,
        import.meta.env.VITE_WS_HOST,
      );
      if (connectionAttempt !== connectionAttemptRef.current) return;

      // 3. Instantiate client
      const client = new FactionSurvivalClient({
        wsUrl: resolvedWsUrl,
        roomId: activeRoomId,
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
    (action: {
      actionType: ActionType;
      skillId?: ActiveSkillId;
      targetX?: number;
      targetY?: number;
      targetEntityId?: string;
    }) => {
      if (!clientRef.current) return '';
      return clientRef.current.sendActionIntent(action);
    },
    []
  );

  const setReady = useCallback((ready: boolean) => {
    clientRef.current?.setReady(ready);
  }, []);

  const startMatch = useCallback((matchMode?: MatchMode, mapVariant?: MapVariantId, skipCountdown = false) => {
    clientRef.current?.startMatch(matchMode, mapVariant, skipCountdown);
  }, []);

  const cancelStartMatch = useCallback(() => {
    clientRef.current?.cancelStartMatch();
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
    leaveMatch,
    sendInput,
    sendAction,
    setReady,
    startMatch,
    cancelStartMatch,
  };
}
