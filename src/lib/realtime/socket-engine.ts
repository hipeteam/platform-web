import { computeReconnectDelay } from './backoff';
import { OutboundMessageBuffer, type ThrottleCoalescer } from './message-buffer';
import type {
  HeartbeatOptions,
  RealtimeConnectionState,
  RealtimeSocketEngineOptions,
  RealtimeTelemetry,
  SendMessageOptions,
} from './types';

const DEFAULT_UNRECOVERABLE_CLOSE_CODES: ReadonlyArray<number> = [1008, 4001, 4003, 4401, 4403];
const DEFAULT_MAX_BUFFERED_AMOUNT = 256 * 1024;
const DEFAULT_HEARTBEAT_INTERVAL_MS = 15000;
const DEFAULT_HEARTBEAT_TIMEOUT_MS = 10000;
const DEFAULT_MAX_RECONNECT_ATTEMPTS = 10;

function defaultIsPongMessage(data: unknown): boolean {
  if (!data || typeof data !== 'object' || !('type' in data)) return false;
  const msgType = (data as { type: unknown }).type;
  return typeof msgType === 'string' && msgType.toUpperCase() === 'PONG';
}

function defaultExtractPingTimestamp(data: unknown): number | null {
  if (!data || typeof data !== 'object' || !('timestamp' in data)) return null;
  const ts = (data as { timestamp: unknown }).timestamp;
  return typeof ts === 'number' && Number.isFinite(ts) ? ts : null;
}

function defaultParseMessage<TInbound>(rawData: string): TInbound {
  return JSON.parse(rawData) as TInbound;
}

function serializePayload(payload: unknown): string {
  return typeof payload === 'string' ? payload : JSON.stringify(payload);
}

/**
 * Unified WebSocket client engine implementing:
 * - Explicit Finite State Machine (`IDLE` -> `CONNECTING` -> `AUTHENTICATING` -> `CONNECTED` -> `RECONNECTING`)
 * - Bounded FIFO outbound buffer with TTL across handshakes and transient drops
 * - Bidirectional heartbeat + EWMA RTT telemetry + zombie socket detection
 * - Exponential backoff with jitter + browser online/visibility immediate recovery
 * - Socket generation guard preventing stale callbacks and unmount timer leaks
 */
export class RealtimeSocketEngine<TInbound = unknown> {
  private ws: WebSocket | null = null;
  private state: RealtimeConnectionState = 'IDLE';
  private generation = 0;
  private disposed = false;

  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private zombieTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private networkListenersAttached = false;

  private reconnectAttempts = 0;
  private rttMs: number | null = null;
  private lastInboundAt: number | null = null;
  private lastOutboundAt: number | null = null;

  private readonly outboundBuffer: OutboundMessageBuffer;
  private readonly maxBufferedAmount: number;
  private readonly unrecoverableCloseCodes: Set<number>;

  constructor(private readonly options: RealtimeSocketEngineOptions<TInbound>) {
    this.outboundBuffer = new OutboundMessageBuffer(
      options.bufferMaxSize ?? 64,
      options.bufferTtlMs ?? 15000,
    );
    this.maxBufferedAmount = options.maxBufferedAmount ?? DEFAULT_MAX_BUFFERED_AMOUNT;
    this.unrecoverableCloseCodes = new Set(
      options.unrecoverableCloseCodes ?? DEFAULT_UNRECOVERABLE_CLOSE_CODES,
    );
  }

  public get currentState(): RealtimeConnectionState {
    return this.state;
  }

  public getTelemetry(): RealtimeTelemetry {
    return {
      reconnectAttempts: this.reconnectAttempts,
      rttMs: this.rttMs,
      lastInboundAt: this.lastInboundAt,
      lastOutboundAt: this.lastOutboundAt,
      queuedMessages: this.outboundBuffer.size,
    };
  }

  public connect(): void {
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    this.disposed = false;
    this.clearReconnectTimer();
    this.detachNetworkListeners();

    const attemptGeneration = ++this.generation;
    this.setState('CONNECTING');

    let urlOrPromise: string | Promise<string>;
    try {
      urlOrPromise = typeof this.options.url === 'function' ? this.options.url() : this.options.url;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to resolve WebSocket URL';
      this.handleConnectFailure(msg, attemptGeneration);
      return;
    }

    if (typeof urlOrPromise === 'string') {
      this.openSocket(urlOrPromise, attemptGeneration);
      return;
    }

    void urlOrPromise
      .then((resolvedUrl) => {
        if (this.disposed || this.generation !== attemptGeneration) return;
        this.openSocket(resolvedUrl, attemptGeneration);
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Failed to resolve WebSocket URL';
        this.handleConnectFailure(msg, attemptGeneration);
      });
  }

  public disconnect(code = 1000, reason = 'Client disconnect'): void {
    this.disposed = true;
    this.generation += 1;
    this.clearReconnectTimer();
    this.stopHeartbeat();
    this.detachNetworkListeners();
    this.outboundBuffer.clear();

    const socket = this.ws;
    this.ws = null;
    if (socket) {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onerror = null;
      socket.onclose = null;
      if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
        try {
          socket.close(code, reason);
        } catch {
          // Ignore errors when closing an already closing/closed socket
        }
      }
    }

    this.reconnectAttempts = 0;
    this.setState('DISCONNECTED');
    this.emitTelemetry();
  }

  public markAuthenticated(): void {
    if (this.disposed || this.state !== 'AUTHENTICATING') return;
    this.setState('CONNECTED');
    this.flushOutboundBuffer();
  }

  public send(payload: unknown, options?: SendMessageOptions): boolean {
    const serialized = serializePayload(payload);

    if (
      this.state === 'CONNECTED' &&
      this.ws &&
      this.ws.readyState === WebSocket.OPEN &&
      this.ws.bufferedAmount <= this.maxBufferedAmount
    ) {
      this.ws.send(serialized);
      this.lastOutboundAt = Date.now();
      this.emitTelemetry();
      return true;
    }

    const shouldBuffer = options?.bufferIfDisconnected !== false;
    if (
      shouldBuffer &&
      !this.disposed &&
      this.state !== 'DISCONNECTED' &&
      this.state !== 'ERROR'
    ) {
      this.outboundBuffer.enqueue(serialized);
      this.emitTelemetry();
    }

    return false;
  }

  public sendNow(payload: unknown): boolean {
    return this.send(payload, { bufferIfDisconnected: false });
  }

  public sendThrottled(
    throttler: ThrottleCoalescer,
    intervalMs: number,
    payload: unknown,
    now: number = Date.now(),
  ): boolean {
    if (this.state !== 'CONNECTED' || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    if (!throttler.shouldSend(intervalMs, now)) {
      return false;
    }
    return this.sendNow(payload);
  }

  private openSocket(resolvedUrl: string, attemptGeneration: number): void {
    if (this.disposed || this.generation !== attemptGeneration) return;

    let socket: WebSocket;
    try {
      socket = this.options.protocols !== undefined
        ? new WebSocket(resolvedUrl, this.options.protocols)
        : new WebSocket(resolvedUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to instantiate WebSocket';
      this.handleConnectFailure(msg, attemptGeneration);
      return;
    }

    this.ws = socket;

    socket.onopen = () => {
      if (this.disposed || this.ws !== socket || this.generation !== attemptGeneration) {
        return;
      }

      this.reconnectAttempts = 0;
      this.lastInboundAt = Date.now();
      this.detachNetworkListeners();
      this.options.onOpen?.(socket);

      if (this.options.requireAuthAck) {
        this.setState('AUTHENTICATING');
      } else {
        this.setState('CONNECTED');
      }

      this.startHeartbeat(socket);

      if (this.options.authenticate) {
        try {
          const authResult = this.options.authenticate((data) => this.sendRawForSocket(socket, data));
          if (authResult instanceof Promise) {
            void authResult.catch((err: unknown) => {
              if (this.disposed || this.ws !== socket) return;
              const msg = err instanceof Error ? err.message : 'WebSocket authentication failed';
              this.options.onError?.(msg);
              socket.close(4001, 'Authentication failed');
            });
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'WebSocket authentication failed';
          this.options.onError?.(msg);
          socket.close(4001, 'Authentication failed');
          return;
        }
      }

      if (!this.options.requireAuthAck) {
        this.flushOutboundBuffer();
      }
      this.emitTelemetry();
    };

    socket.onmessage = (event: MessageEvent) => {
      if (this.disposed || this.ws !== socket) return;

      this.lastInboundAt = Date.now();
      this.resetZombieTimer(socket);
      this.options.onRawMessage?.(event.data);

      if (typeof event.data !== 'string') return;

      try {
        const parse = this.options.parseMessage ?? defaultParseMessage<TInbound>;
        const parsed = parse(event.data);
        this.updateRttFromInbound(parsed);
        this.options.onMessage?.(parsed);
      } catch {
        // Ignore unparseable frames to keep stream resilient
      }

      this.emitTelemetry();
    };

    socket.onerror = () => {
      if (this.disposed || this.ws !== socket) return;
      this.options.onError?.('WebSocket connection error');
    };

    socket.onclose = (event: CloseEvent) => {
      if (this.ws !== socket) return;

      this.stopHeartbeat();
      this.ws = null;
      this.options.onClose?.(event);

      if (this.disposed) {
        this.setState('DISCONNECTED');
        return;
      }

      if (this.unrecoverableCloseCodes.has(event.code)) {
        const reason = event.reason || `WebSocket closed (${event.code})`;
        this.options.onError?.(reason);
        this.setState('ERROR', reason);
        this.emitTelemetry();
        return;
      }

      this.scheduleReconnect(`Closed (${event.code})`);
    };
  }

  private handleConnectFailure(message: string, attemptGeneration: number): void {
    if (this.disposed || this.generation !== attemptGeneration) return;
    this.options.onError?.(message);
    this.scheduleReconnect(message);
  }

  private scheduleReconnect(reason?: string): void {
    if (this.disposed) return;

    if (this.options.backoff === false) {
      this.setState('ERROR', reason ?? 'Connection closed');
      this.emitTelemetry();
      return;
    }

    const maxAttempts = this.options.backoff?.maxAttempts ?? DEFAULT_MAX_RECONNECT_ATTEMPTS;
    if (this.reconnectAttempts >= maxAttempts) {
      const msg = reason ?? 'Maximum reconnect attempts exceeded';
      this.options.onError?.(msg);
      this.setState('ERROR', msg);
      this.emitTelemetry();
      return;
    }

    const delayMs = computeReconnectDelay(this.reconnectAttempts, this.options.backoff);
    this.reconnectAttempts += 1;
    this.setState('RECONNECTING', reason);
    this.emitTelemetry();

    this.attachNetworkListeners();
    this.clearReconnectTimer();
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.disposed && this.state === 'RECONNECTING') {
        this.connect();
      }
    }, delayMs);
  }

  private sendRawForSocket(socket: WebSocket, payload: unknown): boolean {
    if (this.disposed || this.ws !== socket || socket.readyState !== WebSocket.OPEN) {
      return false;
    }
    socket.send(serializePayload(payload));
    this.lastOutboundAt = Date.now();
    this.emitTelemetry();
    return true;
  }

  private flushOutboundBuffer(): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || this.state !== 'CONNECTED') {
      return;
    }
    const messages = this.outboundBuffer.drain();
    for (const msg of messages) {
      if (this.ws.readyState !== WebSocket.OPEN || this.ws.bufferedAmount > this.maxBufferedAmount) {
        break;
      }
      this.ws.send(msg);
      this.lastOutboundAt = Date.now();
    }
    this.emitTelemetry();
  }

  private startHeartbeat(socket: WebSocket): void {
    this.stopHeartbeat();
    if (this.options.heartbeat === false) return;

    const hb = this.getHeartbeatConfig();
    this.resetZombieTimer(socket);

    this.heartbeatTimer = setInterval(() => {
      if (this.disposed || this.ws !== socket || socket.readyState !== WebSocket.OPEN) {
        return;
      }
      const pingPayload = hb.buildPingMessage(Date.now());
      this.sendRawForSocket(socket, pingPayload);
    }, hb.intervalMs);
  }

  private resetZombieTimer(socket: WebSocket): void {
    if (this.zombieTimer) {
      clearTimeout(this.zombieTimer);
      this.zombieTimer = null;
    }
    if (this.options.heartbeat === false) return;

    const hb = this.getHeartbeatConfig();
    if (hb.timeoutMs <= 0) return;

    this.zombieTimer = setTimeout(() => {
      if (this.disposed || this.ws !== socket || socket.readyState !== WebSocket.OPEN) {
        return;
      }
      try {
        socket.close(4000, 'Heartbeat timeout');
      } catch {
        // Ignore close errors
      }
    }, hb.intervalMs + hb.timeoutMs);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.zombieTimer) {
      clearTimeout(this.zombieTimer);
      this.zombieTimer = null;
    }
  }

  private getHeartbeatConfig(): Required<HeartbeatOptions> {
    const cfg = this.options.heartbeat || {};
    return {
      intervalMs: cfg.intervalMs ?? DEFAULT_HEARTBEAT_INTERVAL_MS,
      timeoutMs: cfg.timeoutMs ?? DEFAULT_HEARTBEAT_TIMEOUT_MS,
      buildPingMessage: cfg.buildPingMessage ?? ((timestamp: number) => ({ type: 'PING', timestamp })),
      isPongMessage: cfg.isPongMessage ?? defaultIsPongMessage,
      extractPingTimestamp: cfg.extractPingTimestamp ?? defaultExtractPingTimestamp,
    };
  }

  private updateRttFromInbound(parsed: TInbound): void {
    if (this.options.heartbeat === false) return;
    const hb = this.getHeartbeatConfig();
    if (!hb.isPongMessage(parsed)) return;

    const pingTs = hb.extractPingTimestamp(parsed);
    if (pingTs === null) return;

    const sampleRtt = Math.max(0, Date.now() - pingTs);
    this.rttMs = this.rttMs === null ? sampleRtt : Math.round(this.rttMs * 0.8 + sampleRtt * 0.2);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private readonly handleOnlineRecovery = (): void => {
    if (this.disposed || this.state !== 'RECONNECTING') return;
    this.clearReconnectTimer();
    this.connect();
  };

  private readonly handleVisibilityRecovery = (): void => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
    this.handleOnlineRecovery();
  };

  private attachNetworkListeners(): void {
    if (this.networkListenersAttached) return;
    this.networkListenersAttached = true;

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('online', this.handleOnlineRecovery);
    }
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', this.handleVisibilityRecovery);
    }
  }

  private detachNetworkListeners(): void {
    if (!this.networkListenersAttached) return;
    this.networkListenersAttached = false;

    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('online', this.handleOnlineRecovery);
    }
    if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
      document.removeEventListener('visibilitychange', this.handleVisibilityRecovery);
    }
  }

  private setState(nextState: RealtimeConnectionState, error?: string): void {
    this.state = nextState;
    this.options.onStateChange?.(nextState, error);
  }

  private emitTelemetry(): void {
    this.options.onTelemetry?.(this.getTelemetry());
  }
}
