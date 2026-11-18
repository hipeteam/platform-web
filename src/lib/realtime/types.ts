export type RealtimeConnectionState =
  | 'IDLE'
  | 'CONNECTING'
  | 'AUTHENTICATING'
  | 'CONNECTED'
  | 'RECONNECTING'
  | 'DISCONNECTED'
  | 'ERROR';

export type SequenceEvaluationResult =
  | 'ACCEPT'
  | 'DUPLICATE_OR_STALE'
  | 'AWAITING_RESYNC'
  | 'GAP_DETECTED';

export interface BackoffOptions {
  initialDelayMs?: number;
  maxDelayMs?: number;
  factor?: number;
  jitterRatio?: number;
  maxAttempts?: number;
}

export interface HeartbeatOptions {
  intervalMs?: number;
  timeoutMs?: number;
  buildPingMessage?: (timestamp: number) => unknown;
  isPongMessage?: (data: unknown) => boolean;
  extractPingTimestamp?: (data: unknown) => number | null;
}

export interface RealtimeTelemetry {
  reconnectAttempts: number;
  rttMs: number | null;
  lastInboundAt: number | null;
  lastOutboundAt: number | null;
  queuedMessages: number;
}

export interface SendMessageOptions {
  bufferIfDisconnected?: boolean;
}

export interface CrossTabEnvelope<TPayload = unknown> {
  senderSessionId: string;
  timestamp: number;
  payload: TPayload;
}

export interface BuildRealtimeWebSocketUrlOptions {
  pageOrigin?: string;
  apiBaseUrl?: string;
  isDevelopment?: boolean;
  wsHost?: string;
}

export interface RealtimeSocketEngineOptions<TInbound = unknown> {
  url: string | (() => string | Promise<string>);
  protocols?: string | string[];
  requireAuthAck?: boolean;
  authenticate?: (sendRaw: (data: unknown) => boolean) => void | Promise<void>;
  parseMessage?: (rawData: string) => TInbound;
  heartbeat?: HeartbeatOptions | false;
  backoff?: BackoffOptions | false;
  maxBufferedAmount?: number;
  bufferMaxSize?: number;
  bufferTtlMs?: number;
  unrecoverableCloseCodes?: ReadonlyArray<number>;
  onStateChange?: (state: RealtimeConnectionState, error?: string) => void;
  onMessage?: (message: TInbound) => void;
  onRawMessage?: (rawData: unknown) => void;
  onOpen?: (socket: WebSocket) => void;
  onClose?: (event: CloseEvent) => void;
  onError?: (message: string) => void;
  onTelemetry?: (telemetry: RealtimeTelemetry) => void;
}
