import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getApiErrorMessage } from '@/services/api';
import { issueBonkimalsTicket, reconnectBonkimalsRoom } from '../api/bonkimalsApi';
import { BonkimalsRealtimeClient, type BonkimalsSocketStatus } from '../services/bonkimalsRealtimeClient';
import { InputRingBuffer } from '../transport/inputBuffer';
import {
  BMInputFlags,
  type ChaosCardPayload,
  type ClientInput,
  type EmoteTriggeredPayload,
  type GhostHauntPayload,
  type InputAckPayload,
  type ItemEventPayload,
  type MatchEndPayload,
  type PhaseChangePayload,
  type PlayerJoinedPayload,
  type PlayerLeftPayload,
  type RoomSnapshot,
  type RoomStatePayload,
  type RoundEndPayload,
  type SkillTriggeredPayload,
  type UpdateConfigPayload,
  type UpdateCustomizationPayload,
} from '../transport/roomSnapshot';

export type BonkimalsAction =
  | 'bump'
  | 'jump'
  | 'slap'
  | 'charged_slap'
  | 'kick'
  | 'headbutt'
  | 'dropkick'
  | 'grab'
  | 'grab_left'
  | 'grab_right'
  | 'throw'
  | 'wake_up'
  | 'skill'
  | 'mash'
  | 'haunt'
  | 'ultimate';

export const RECONNECT_GRACE_WINDOW_MS = 14_500;
export const MAX_RECONNECT_ATTEMPTS = 6;
const RECONNECT_BASE_DELAY_MS = 250;
const RECONNECT_MAX_DELAY_MS = 4_000;

/**
 * Bounded exponential backoff inside the 15s server reconnect grace window.
 * Returns `null` once attempts or the grace window are exhausted.
 */
export function computeReconnectDelayMs(attempt: number, elapsedMs: number): number | null {
  if (!Number.isFinite(attempt) || !Number.isFinite(elapsedMs) || attempt < 0 || attempt >= MAX_RECONNECT_ATTEMPTS) {
    return null;
  }
  const safeElapsed = Math.max(0, elapsedMs);
  const delayMs = Math.min(
    RECONNECT_MAX_DELAY_MS,
    RECONNECT_BASE_DELAY_MS * 2 ** attempt,
  );
  if (safeElapsed + delayMs > RECONNECT_GRACE_WINDOW_MS) return null;
  return delayMs;
}

/** Map UI actions to Rust `BMInputFlags` bits. */
export const ACTION_FLAGS: Record<BonkimalsAction, number> = {
  bump: BMInputFlags.DASH,
  jump: BMInputFlags.JUMP,
  slap: BMInputFlags.SLAP,
  charged_slap: BMInputFlags.CHARGED_SLAP,
  kick: BMInputFlags.KICK,
  headbutt: BMInputFlags.HEADBUTT,
  dropkick: BMInputFlags.DROPKICK,
  grab: BMInputFlags.GRAB,
  grab_left: BMInputFlags.GRAB_LEFT,
  grab_right: BMInputFlags.GRAB_RIGHT,
  throw: BMInputFlags.THROW,
  wake_up: BMInputFlags.WAKE_UP,
  skill: BMInputFlags.SKILL,
  mash: BMInputFlags.MASH,
  haunt: BMInputFlags.HAUNT,
  ultimate: BMInputFlags.ULTIMATE,
};

/** Derive directional + optional action bit flags from an analog stick vector. */
export function moveFlags(dx: number, dy: number, extraFlags = 0): number {
  let flags = extraFlags;
  if (dx < -0.15) flags |= BMInputFlags.MOVE_LEFT;
  else if (dx > 0.15) flags |= BMInputFlags.MOVE_RIGHT;
  if (dy < -0.15) flags |= BMInputFlags.MOVE_FORWARD;
  else if (dy > 0.15) flags |= BMInputFlags.MOVE_BACKWARD;
  return flags;
}

function isTerminalReconnectError(err: unknown): boolean {
  if (typeof err === 'object' && err !== null && 'response' in err) {
    const resp = (err as { response?: { status?: number } }).response;
    if (resp?.status === 403 || resp?.status === 404 || resp?.status === 410) {
      return true;
    }
  }
  return false;
}

interface UseBonkimalsSocketOptions {
  roomCode?: string | null;
  enabled?: boolean;
  playerName?: string;
  plushieType?: string;
  isGuest?: boolean;
  onSnapshot?: (snapshot: RoomSnapshot) => void;
  onRoomState?: (payload: RoomStatePayload) => void;
  onInputAck?: (payload: InputAckPayload) => void;
  onPhaseChange?: (payload: PhaseChangePayload) => void;
  onRoundEnd?: (payload: RoundEndPayload) => void;
  onMatchEnd?: (payload: MatchEndPayload) => void;
  onChaosCard?: (payload: ChaosCardPayload) => void;
  onSkillTriggered?: (payload: SkillTriggeredPayload) => void;
  onItemEvent?: (payload: ItemEventPayload) => void;
  onGhostHaunt?: (payload: GhostHauntPayload) => void;
  onEmoteTriggered?: (payload: EmoteTriggeredPayload) => void;
  onPlayerJoined?: (payload: PlayerJoinedPayload) => void;
  onPlayerLeft?: (payload: PlayerLeftPayload) => void;
}

export function useBonkimalsSocket({
  roomCode,
  enabled = false,
  playerName,
  plushieType,
  isGuest = false,
  onSnapshot,
  onRoomState,
  onInputAck,
  onPhaseChange,
  onRoundEnd,
  onMatchEnd,
  onChaosCard,
  onSkillTriggered,
  onItemEvent,
  onGhostHaunt,
  onEmoteTriggered,
  onPlayerJoined,
  onPlayerLeft,
}: UseBonkimalsSocketOptions) {
  const [status, setStatus] = useState<BonkimalsSocketStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [latest, setLatest] = useState<RoomSnapshot | null>(null);

  const clientRef = useRef<BonkimalsRealtimeClient | null>(null);
  const inputBufferRef = useRef<InputRingBuffer>(new InputRingBuffer(128));
  const lastMoveRef = useRef({ dx: 0, dy: 0 });
  const manualDisconnectRef = useRef(false);
  const enabledRef = useRef(enabled);
  const sessionIdRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectStartedAtRef = useRef(0);

  const handlersRef = useRef({
    onSnapshot,
    onRoomState,
    onInputAck,
    onPhaseChange,
    onRoundEnd,
    onMatchEnd,
    onChaosCard,
    onSkillTriggered,
    onItemEvent,
    onGhostHaunt,
    onEmoteTriggered,
    onPlayerJoined,
    onPlayerLeft,
  });
  handlersRef.current = {
    onSnapshot,
    onRoomState,
    onInputAck,
    onPhaseChange,
    onRoundEnd,
    onMatchEnd,
    onChaosCard,
    onSkillTriggered,
    onItemEvent,
    onGhostHaunt,
    onEmoteTriggered,
    onPlayerJoined,
    onPlayerLeft,
  };

  const joinRef = useRef({ playerName, plushieType, isGuest });
  useEffect(() => {
    joinRef.current = { playerName, plushieType, isGuest };
  }, [playerName, plushieType, isGuest]);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      globalThis.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const connectRef = useRef<((mode?: 'join' | 'reconnect') => Promise<void>) | null>(null);

  const scheduleReconnect = useCallback(() => {
    if (!roomCode || !enabledRef.current || manualDisconnectRef.current) return;
    if (reconnectTimerRef.current !== null) return;

    const now = Date.now();
    if (reconnectStartedAtRef.current === 0) {
      reconnectStartedAtRef.current = now;
    }
    const attempt = reconnectAttemptRef.current;
    const elapsed = now - reconnectStartedAtRef.current;
    const delayMs = computeReconnectDelayMs(attempt, elapsed);
    if (delayMs === null) {
      setStatus('error');
      setError(
        attempt >= MAX_RECONNECT_ATTEMPTS
          ? 'Connection lost: reconnect attempts exhausted'
          : 'Connection lost: reconnect grace window expired',
      );
      return;
    }

    reconnectAttemptRef.current = attempt + 1;
    const capturedSession = sessionIdRef.current;
    setStatus('connecting');
    reconnectTimerRef.current = globalThis.setTimeout(() => {
      reconnectTimerRef.current = null;
      if (
        manualDisconnectRef.current ||
        !enabledRef.current ||
        capturedSession !== sessionIdRef.current
      ) {
        return;
      }
      void connectRef.current?.('reconnect');
    }, delayMs);
  }, [roomCode]);

  const connect = useCallback(
    async (mode: 'join' | 'reconnect' = 'join') => {
      if (!roomCode) return;
      clearReconnectTimer();
      manualDisconnectRef.current = false;
      const mySession = ++sessionIdRef.current;

      if (mode === 'join') {
        reconnectAttemptRef.current = 0;
        reconnectStartedAtRef.current = 0;
        inputBufferRef.current.reset();
      } else {
        // Keep sequence monotonic across reconnects while clearing stale pre-drop inputs.
        inputBufferRef.current.clear();
      }

      setError(null);
      setStatus('connecting');
      try {
        clientRef.current?.disconnect();
        if (mode === 'reconnect') {
          await reconnectBonkimalsRoom(roomCode);
        }
        const ticket = await issueBonkimalsTicket(roomCode);
        if (mySession !== sessionIdRef.current || manualDisconnectRef.current) {
          return;
        }

        setPlayerId(ticket.player_id);
        const join = joinRef.current;
        const client = new BonkimalsRealtimeClient(
          {
            onStatus: (s, msg) => {
              if (mySession !== sessionIdRef.current) return;
              setStatus(s);
              if (msg && s === 'error') setError(msg);
            },
            onWelcome: (w) => {
              if (mySession !== sessionIdRef.current) return;
              reconnectAttemptRef.current = 0;
              reconnectStartedAtRef.current = 0;
              inputBufferRef.current.clear();
              if (w.player_id) setPlayerId(String(w.player_id));
            },
            onSnapshot: (snap) => {
              if (mySession !== sessionIdRef.current) return;
              setLatest(snap);
              handlersRef.current.onSnapshot?.(snap);
            },
            onRoomState: (payload) => {
              if (mySession !== sessionIdRef.current) return;
              handlersRef.current.onRoomState?.(payload);
            },
            onInputAck: (payload) => {
              if (mySession !== sessionIdRef.current) return;
              handlersRef.current.onInputAck?.(payload);
            },
            onPhaseChange: (payload) => {
              if (mySession !== sessionIdRef.current) return;
              inputBufferRef.current.clear();
              handlersRef.current.onPhaseChange?.(payload);
            },
            onRoundEnd: (payload) => {
              if (mySession !== sessionIdRef.current) return;
              inputBufferRef.current.clear();
              handlersRef.current.onRoundEnd?.(payload);
            },
            onMatchEnd: (payload) => {
              if (mySession !== sessionIdRef.current) return;
              handlersRef.current.onMatchEnd?.(payload);
            },
            onChaosCard: (payload) => {
              if (mySession !== sessionIdRef.current) return;
              handlersRef.current.onChaosCard?.(payload);
            },
            onSkillTriggered: (payload) => {
              if (mySession !== sessionIdRef.current) return;
              handlersRef.current.onSkillTriggered?.(payload);
            },
            onItemEvent: (payload) => {
              if (mySession !== sessionIdRef.current) return;
              handlersRef.current.onItemEvent?.(payload);
            },
            onGhostHaunt: (payload) => {
              if (mySession !== sessionIdRef.current) return;
              handlersRef.current.onGhostHaunt?.(payload);
            },
            onEmoteTriggered: (payload) => {
              if (mySession !== sessionIdRef.current) return;
              handlersRef.current.onEmoteTriggered?.(payload);
            },
            onPlayerJoined: (payload) => {
              if (mySession !== sessionIdRef.current) return;
              handlersRef.current.onPlayerJoined?.(payload);
            },
            onPlayerLeft: (payload) => {
              if (mySession !== sessionIdRef.current) return;
              handlersRef.current.onPlayerLeft?.(payload);
            },
            onUnexpectedClose: () => {
              if (mySession !== sessionIdRef.current) return;
              scheduleReconnect();
            },
            onError: (message) => {
              if (mySession !== sessionIdRef.current) return;
              setError(message);
            },
          },
          inputBufferRef.current,
        );
        clientRef.current = client;
        lastMoveRef.current = { dx: 0, dy: 0 };
        await client.connect(ticket.ws_url, ticket.ticket, roomCode, {
          playerName: join.playerName ?? 'Player',
          plushieType: join.plushieType ?? 'bo',
          isGuest: join.isGuest ?? false,
        });
      } catch (e) {
        if (mySession !== sessionIdRef.current || manualDisconnectRef.current) {
          return;
        }
        setStatus('error');
        setError(getApiErrorMessage(e, e instanceof Error ? e.message : 'Failed to connect'));
        if (mode === 'reconnect' && !isTerminalReconnectError(e)) {
          scheduleReconnect();
        }
      }
    },
    [roomCode, clearReconnectTimer, scheduleReconnect],
  );

  connectRef.current = connect;

  const disconnect = useCallback(() => {
    manualDisconnectRef.current = true;
    sessionIdRef.current += 1;
    clearReconnectTimer();
    reconnectAttemptRef.current = 0;
    reconnectStartedAtRef.current = 0;
    clientRef.current?.disconnect();
    clientRef.current = null;
    setStatus('idle');
  }, [clearReconnectTimer]);

  const sendClientInput = useCallback((input: ClientInput) => {
    clientRef.current?.sendClientInput(input);
  }, []);

  const sendMove = useCallback((dx: number, dy: number, lookYaw?: number) => {
    lastMoveRef.current = { dx, dy };
    const resolvedYaw =
      lookYaw !== undefined
        ? lookYaw
        : Math.hypot(dx, dy) > 0.05
          ? Math.atan2(dx, dy)
          : 0;
    clientRef.current?.sendInput(moveFlags(dx, dy), dx, dy, resolvedYaw);
  }, []);

  const sendAction = useCallback((action: BonkimalsAction) => {
    const { dx, dy } = lastMoveRef.current;
    const flags = moveFlags(dx, dy, ACTION_FLAGS[action] ?? BMInputFlags.NONE);
    const lookYaw = Math.hypot(dx, dy) > 0.05 ? Math.atan2(dx, dy) : 0;
    clientRef.current?.sendInput(flags, dx, dy, lookYaw);
  }, []);

  const sendRawInput = useCallback((flags: number, dx: number, dy: number, lookYaw?: number) => {
    lastMoveRef.current = { dx, dy };
    const resolvedYaw =
      lookYaw !== undefined
        ? lookYaw
        : Math.hypot(dx, dy) > 0.05
          ? Math.atan2(dx, dy)
          : 0;
    clientRef.current?.sendInput(flags, dx, dy, resolvedYaw);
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

  const sendUpdateConfig = useCallback((payload: UpdateConfigPayload) => {
    clientRef.current?.sendUpdateConfig(payload);
  }, []);

  const sendUpdateCustomization = useCallback((payload: UpdateCustomizationPayload) => {
    clientRef.current?.sendUpdateCustomization(payload);
  }, []);

  const sendSelectTeam = useCallback((teamId: number | null) => {
    clientRef.current?.sendSelectTeam(teamId);
  }, []);

  const sendConfigureBots = useCallback((botCount: number, botDifficulty?: string | null) => {
    clientRef.current?.sendConfigureBots(botCount, botDifficulty);
  }, []);

  const sendEmote = useCallback((emoteIndexOrId: number | string, emoteId?: string) => {
    clientRef.current?.sendEmote(emoteIndexOrId, emoteId);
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
      manualDisconnectRef.current = true;
      sessionIdRef.current += 1;
      clearReconnectTimer();
      clientRef.current?.disconnect();
      clientRef.current = null;
    };
  }, [enabled, roomCode, connect, disconnect, clearReconnectTimer]);

  return useMemo(
    () => ({
      status,
      error,
      playerId,
      latest,
      inputBuffer: inputBufferRef.current,
      connect,
      disconnect,
      sendClientInput,
      sendMove,
      sendAction,
      sendRawInput,
      sendReady,
      sendRequestStart,
      sendRematch,
      sendUpdateConfig,
      sendUpdateCustomization,
      sendSelectTeam,
      sendConfigureBots,
      sendEmote,
      sendSync,
    }),
    [
      status,
      error,
      playerId,
      latest,
      connect,
      disconnect,
      sendClientInput,
      sendMove,
      sendAction,
      sendRawInput,
      sendReady,
      sendRequestStart,
      sendRematch,
      sendUpdateConfig,
      sendUpdateCustomization,
      sendSelectTeam,
      sendConfigureBots,
      sendEmote,
      sendSync,
    ],
  );
}
