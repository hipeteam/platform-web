import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { RealtimeSocketEngine } from './socket-engine';
import type {
  RealtimeConnectionState,
  RealtimeSocketEngineOptions,
  RealtimeTelemetry,
  SendMessageOptions,
} from './types';

export interface UseRealtimeSocketOptions<TInbound = unknown>
  extends Omit<
    RealtimeSocketEngineOptions<TInbound>,
    'onStateChange' | 'onMessage' | 'onError' | 'onTelemetry'
  > {
  enabled?: boolean;
  connectionKey?: string;
  invalidateQueryKeys?: ReadonlyArray<QueryKey>;
  onStateChange?: (state: RealtimeConnectionState, error?: string) => void;
  onMessage?: (message: TInbound) => void;
  onError?: (message: string) => void;
  onTelemetry?: (telemetry: RealtimeTelemetry) => void;
}

export interface UseRealtimeSocketResult<TInbound = unknown> {
  status: RealtimeConnectionState;
  connected: boolean;
  telemetry: RealtimeTelemetry;
  lastMessage: TInbound | null;
  error: string | null;
  send: (payload: unknown, options?: SendMessageOptions) => boolean;
  sendNow: (payload: unknown) => boolean;
  markAuthenticated: () => void;
  connect: () => void;
  disconnect: () => void;
  getEngine: () => RealtimeSocketEngine<TInbound> | null;
}

const INITIAL_TELEMETRY: RealtimeTelemetry = {
  reconnectAttempts: 0,
  rttMs: null,
  lastInboundAt: null,
  lastOutboundAt: null,
  queuedMessages: 0,
};

/**
 * React 18 Strict-Mode-safe hook wrapping `RealtimeSocketEngine` with optional
 * TanStack Query cache invalidation upon incoming server events.
 */
export function useRealtimeSocket<TInbound = unknown>(
  options: UseRealtimeSocketOptions<TInbound>,
): UseRealtimeSocketResult<TInbound> {
  const queryClient = useQueryClient();
  const { enabled = true, connectionKey, url } = options;

  const [status, setStatus] = useState<RealtimeConnectionState>('IDLE');
  const [telemetry, setTelemetry] = useState<RealtimeTelemetry>(INITIAL_TELEMETRY);
  const [lastMessage, setLastMessage] = useState<TInbound | null>(null);
  const [error, setError] = useState<string | null>(null);

  const engineRef = useRef<RealtimeSocketEngine<TInbound> | null>(null);
  const latestOptionsRef = useRef(options);
  useEffect(() => {
    latestOptionsRef.current = options;
  }, [options]);

  const resolvedConnectionKey = connectionKey ?? (typeof url === 'string' ? url : '__dynamic__');

  useEffect(() => {
    if (!enabled) {
      engineRef.current?.disconnect();
      engineRef.current = null;
      setStatus('IDLE');
      setError(null);
      return;
    }

    const activeOpts = latestOptionsRef.current;
    const engine = new RealtimeSocketEngine<TInbound>({
      url: activeOpts.url,
      protocols: activeOpts.protocols,
      requireAuthAck: activeOpts.requireAuthAck,
      heartbeat: activeOpts.heartbeat,
      backoff: activeOpts.backoff,
      maxBufferedAmount: activeOpts.maxBufferedAmount,
      bufferMaxSize: activeOpts.bufferMaxSize,
      bufferTtlMs: activeOpts.bufferTtlMs,
      unrecoverableCloseCodes: activeOpts.unrecoverableCloseCodes,
      authenticate: (sendRaw) => latestOptionsRef.current.authenticate?.(sendRaw),
      parseMessage: activeOpts.parseMessage,
      onOpen: (socket) => latestOptionsRef.current.onOpen?.(socket),
      onClose: (ev) => latestOptionsRef.current.onClose?.(ev),
      onRawMessage: (raw) => latestOptionsRef.current.onRawMessage?.(raw),
      onStateChange: (nextState, errMsg) => {
        setStatus(nextState);
        if (nextState === 'CONNECTED') {
          setError(null);
        } else if (errMsg) {
          setError(errMsg);
        }
        latestOptionsRef.current.onStateChange?.(nextState, errMsg);
      },
      onMessage: (msg) => {
        setLastMessage(msg);
        const queryKeys = latestOptionsRef.current.invalidateQueryKeys;
        if (queryKeys && queryKeys.length > 0) {
          for (const queryKey of queryKeys) {
            void queryClient.invalidateQueries({ queryKey });
          }
        }
        latestOptionsRef.current.onMessage?.(msg);
      },
      onError: (errMsg) => {
        setError(errMsg);
        latestOptionsRef.current.onError?.(errMsg);
      },
      onTelemetry: (nextTelemetry) => {
        setTelemetry(nextTelemetry);
        latestOptionsRef.current.onTelemetry?.(nextTelemetry);
      },
    });

    engineRef.current = engine;
    setError(null);
    engine.connect();

    return () => {
      engine.disconnect();
      if (engineRef.current === engine) {
        engineRef.current = null;
      }
    };
  }, [enabled, resolvedConnectionKey, queryClient]);

  const send = useCallback((payload: unknown, sendOptions?: SendMessageOptions) => {
    return engineRef.current?.send(payload, sendOptions) ?? false;
  }, []);

  const sendNow = useCallback((payload: unknown) => {
    return engineRef.current?.sendNow(payload) ?? false;
  }, []);

  const markAuthenticated = useCallback(() => {
    engineRef.current?.markAuthenticated();
  }, []);

  const connect = useCallback(() => {
    engineRef.current?.connect();
  }, []);

  const disconnect = useCallback(() => {
    engineRef.current?.disconnect();
  }, []);

  const getEngine = useCallback(() => engineRef.current, []);

  return useMemo(
    () => ({
      status,
      connected: status === 'CONNECTED',
      telemetry,
      lastMessage,
      error,
      send,
      sendNow,
      markAuthenticated,
      connect,
      disconnect,
      getEngine,
    }),
    [status, telemetry, lastMessage, error, send, sendNow, markAuthenticated, connect, disconnect, getEngine],
  );
}
