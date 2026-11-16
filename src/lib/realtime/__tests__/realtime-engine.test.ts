import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildRealtimeWebSocketUrl,
  computeReconnectDelay,
  CrossTabChannel,
  OutboundMessageBuffer,
  RealtimeSocketEngine,
  resolveRealtimeWebSocketUrl,
  SequenceTracker,
  ThrottleCoalescer,
  type RealtimeConnectionState,
} from '../index';

class MockWebSocket {
  public static readonly CONNECTING = 0;
  public static readonly OPEN = 1;
  public static readonly CLOSING = 2;
  public static readonly CLOSED = 3;

  public static instances: MockWebSocket[] = [];

  public readyState = MockWebSocket.CONNECTING;
  public bufferedAmount = 0;
  public url: string;
  public protocols?: string | string[];
  public onopen: ((event: Event) => void) | null = null;
  public onmessage: ((event: MessageEvent) => void) | null = null;
  public onerror: ((event: Event) => void) | null = null;
  public onclose: ((event: CloseEvent) => void) | null = null;
  public sentMessages: string[] = [];
  public closeCalls: Array<{ code?: number; reason?: string }> = [];

  constructor(url: string, protocols?: string | string[]) {
    this.url = url;
    this.protocols = protocols;
    MockWebSocket.instances.push(this);
  }

  public send(payload: string): void {
    this.sentMessages.push(payload);
  }

  public close(code = 1000, reason = ''): void {
    this.closeCalls.push({ code, reason });
    if (this.readyState === MockWebSocket.CLOSED) return;
    this.readyState = MockWebSocket.CLOSED;
    this.onclose?.({ code, reason, wasClean: code === 1000 } as CloseEvent);
  }

  public triggerOpen(): void {
    this.readyState = MockWebSocket.OPEN;
    this.onopen?.({ type: 'open' } as Event);
  }

  public triggerMessage(payload: unknown): void {
    const data = typeof payload === 'string' ? payload : JSON.stringify(payload);
    this.onmessage?.({ data } as MessageEvent);
  }

  public triggerUnexpectedClose(code = 1006, reason = 'Abnormal closure'): void {
    this.readyState = MockWebSocket.CLOSED;
    this.onclose?.({ code, reason, wasClean: false } as CloseEvent);
  }
}

class MockBroadcastChannel {
  private static channels = new Map<string, Set<MockBroadcastChannel>>();

  public onmessage: ((event: MessageEvent) => void) | null = null;
  private readonly name: string;
  private closed = false;

  constructor(name: string) {
    this.name = name;
    const set = MockBroadcastChannel.channels.get(name) ?? new Set<MockBroadcastChannel>();
    set.add(this);
    MockBroadcastChannel.channels.set(name, set);
  }

  public static resetAll(): void {
    MockBroadcastChannel.channels.clear();
  }

  public postMessage(data: unknown): void {
    if (this.closed) return;
    const listeners = MockBroadcastChannel.channels.get(this.name);
    if (!listeners) return;
    for (const peer of listeners) {
      if (peer !== this && !peer.closed) {
        peer.onmessage?.({ data } as MessageEvent);
      }
    }
  }

  public close(): void {
    this.closed = true;
    MockBroadcastChannel.channels.get(this.name)?.delete(this);
  }
}

function createFakeEventHost() {
  const listeners = new Map<string, Set<(event?: unknown) => void>>();
  return {
    addEventListener: (type: string, cb: (event?: unknown) => void) => {
      const set = listeners.get(type) ?? new Set();
      set.add(cb);
      listeners.set(type, set);
    },
    removeEventListener: (type: string, cb: (event?: unknown) => void) => {
      listeners.get(type)?.delete(cb);
    },
    emit: (type: string) => {
      listeners.get(type)?.forEach((cb) => cb({ type }));
    },
    listenerCount: (type: string) => listeners.get(type)?.size ?? 0,
  };
}

describe('Unified Realtime Infrastructure (src/lib/realtime)', () => {
  beforeEach(() => {
    MockWebSocket.instances = [];
    MockBroadcastChannel.resetAll();
    vi.stubGlobal('WebSocket', MockWebSocket);
    vi.stubGlobal('BroadcastChannel', MockBroadcastChannel);
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-16T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  describe('url-resolver', () => {
    it('resolves relative dev proxy paths and production API hosts cleanly', () => {
      expect(
        resolveRealtimeWebSocketUrl(
          '/api/admin/agentflow/runs/events',
          'http://localhost:3000',
          'https://api.example.com/api',
          true,
        ),
      ).toBe('ws://localhost:3000/api/admin/agentflow/runs/events');

      expect(
        resolveRealtimeWebSocketUrl(
          '/api/admin/agentflow/runs/events',
          'https://app.example.com',
          'https://api.example.com/api',
          false,
        ),
      ).toBe('wss://api.example.com/api/admin/agentflow/runs/events');
    });

    it('builds WebSocket URLs with filtered query params and preserves existing query strings', () => {
      expect(
        buildRealtimeWebSocketUrl(
          '/api/admin/agentflow/runs/events',
          {
            run_ids: 'run-1,run-2',
            empty: '',
            omitted: undefined,
            nil: null,
            active: true,
          },
          {
            pageOrigin: 'https://app.example.com',
            apiBaseUrl: 'https://api.example.com/api',
            isDevelopment: false,
          },
        ),
      ).toBe('wss://api.example.com/api/admin/agentflow/runs/events?run_ids=run-1%2Crun-2&active=true');

      expect(
        buildRealtimeWebSocketUrl(
          'http://localhost:8000/api/slither/ws/lobby?existing=1',
          { player_id: 'p-1' },
          { pageOrigin: 'http://localhost:3000', isDevelopment: true },
        ),
      ).toBe('ws://localhost:8000/api/slither/ws/lobby?existing=1&player_id=p-1');
    });
  });

  describe('backoff', () => {
    it('computes exponential backoff with bounded jitter', () => {
      expect(
        computeReconnectDelay(0, { initialDelayMs: 1000, maxDelayMs: 15000, factor: 1.8, jitterRatio: 0 }),
      ).toBe(1000);
      expect(
        computeReconnectDelay(1, { initialDelayMs: 1000, maxDelayMs: 15000, factor: 1.8, jitterRatio: 0 }),
      ).toBe(1800);
      expect(
        computeReconnectDelay(10, { initialDelayMs: 1000, maxDelayMs: 15000, factor: 1.8, jitterRatio: 0 }),
      ).toBe(15000);

      const minJitter = computeReconnectDelay(
        1,
        { initialDelayMs: 1000, maxDelayMs: 15000, factor: 2, jitterRatio: 0.25 },
        () => 0,
      );
      const maxJitter = computeReconnectDelay(
        1,
        { initialDelayMs: 1000, maxDelayMs: 15000, factor: 2, jitterRatio: 0.25 },
        () => 1,
      );
      expect(minJitter).toBe(1500);
      expect(maxJitter).toBe(2500);
    });
  });

  describe('SequenceTracker', () => {
    it('accepts snapshots, rejects stale events, detects gaps, and recovers on resync', () => {
      const tracker = new SequenceTracker();

      expect(tracker.acceptSnapshot(4)).toBe(true);
      expect(tracker.acceptSnapshot(2)).toBe(false);
      expect(tracker.lastSeen).toBe(4);

      expect(tracker.evaluateEvent(5)).toBe('ACCEPT');
      expect(tracker.evaluateEvent(5)).toBe('DUPLICATE_OR_STALE');
      expect(tracker.evaluateEvent(-1)).toBe('DUPLICATE_OR_STALE');
      expect(tracker.evaluateEvent(Number.NaN)).toBe('DUPLICATE_OR_STALE');

      expect(tracker.evaluateEvent(7)).toBe('GAP_DETECTED');
      expect(tracker.isAwaitingResync).toBe(true);
      expect(tracker.evaluateEvent(8)).toBe('AWAITING_RESYNC');

      expect(tracker.acceptSnapshot(8)).toBe(true);
      expect(tracker.isAwaitingResync).toBe(false);
      expect(tracker.evaluateEvent(9)).toBe('ACCEPT');
    });
  });

  describe('OutboundMessageBuffer & ThrottleCoalescer', () => {
    it('enforces FIFO maxSize and TTL expiry in OutboundMessageBuffer', () => {
      const buffer = new OutboundMessageBuffer(2, 5000);
      buffer.enqueue('msg-1', 1000);
      buffer.enqueue('msg-2', 2000);
      buffer.enqueue('msg-3', 3000);

      expect(buffer.size).toBe(2);
      expect(buffer.drain(4000)).toEqual(['msg-2', 'msg-3']);
      expect(buffer.size).toBe(0);

      buffer.enqueue('expired', 1000);
      buffer.enqueue('fresh', 5000);
      expect(buffer.drain(7000)).toEqual(['fresh']);
    });

    it('throttles sends to the configured interval', () => {
      const throttler = new ThrottleCoalescer();
      expect(throttler.shouldSend(33, 1000)).toBe(true);
      expect(throttler.shouldSend(33, 1020)).toBe(false);
      expect(throttler.shouldSend(33, 1034)).toBe(true);
      throttler.reset();
      expect(throttler.shouldSend(33, 1035)).toBe(true);
    });
  });

  describe('RealtimeSocketEngine', () => {
    it('buffers outbound messages while connecting and drains them after auth acknowledgement', () => {
      const states: RealtimeConnectionState[] = [];
      const engine = new RealtimeSocketEngine({
        url: 'ws://localhost:3000/api/game/ws',
        requireAuthAck: true,
        authenticate: (sendRaw) => {
          sendRaw({ type: 'JOIN', token: 'secret-ticket' });
        },
        onStateChange: (state) => states.push(state),
      });

      engine.connect();
      expect(states).toEqual(['CONNECTING']);

      // Sent before socket is open -> buffered
      expect(engine.send({ type: 'READY' })).toBe(false);
      expect(engine.getTelemetry().queuedMessages).toBe(1);

      const ws = MockWebSocket.instances[0];
      ws.triggerOpen();
      expect(states).toEqual(['CONNECTING', 'AUTHENTICATING']);

      // Only the handshake should have been sent so far
      expect(ws.sentMessages.map((m) => JSON.parse(m))).toEqual([
        { type: 'JOIN', token: 'secret-ticket' },
      ]);

      // Server acknowledges join -> caller marks authenticated -> queued READY drains
      engine.markAuthenticated();
      expect(states).toEqual(['CONNECTING', 'AUTHENTICATING', 'CONNECTED']);
      expect(ws.sentMessages.map((m) => JSON.parse(m))).toEqual([
        { type: 'JOIN', token: 'secret-ticket' },
        { type: 'READY' },
      ]);
      expect(engine.getTelemetry().queuedMessages).toBe(0);

      engine.disconnect();
    });

    it('sends heartbeats, computes EWMA RTT on PONG, and reconnects zombie sockets', () => {
      const states: RealtimeConnectionState[] = [];
      const engine = new RealtimeSocketEngine({
        url: 'ws://localhost:3000/api/game/ws',
        heartbeat: {
          intervalMs: 10000,
          timeoutMs: 5000,
        },
        backoff: { initialDelayMs: 1000, maxDelayMs: 5000, factor: 2, jitterRatio: 0 },
        onStateChange: (state) => states.push(state),
      });

      engine.connect();
      const ws1 = MockWebSocket.instances[0];
      ws1.triggerOpen();

      // Advance 10s -> sends first PING
      vi.advanceTimersByTime(10000);
      const pingMsg = JSON.parse(ws1.sentMessages[0]);
      expect(pingMsg.type).toBe('PING');

      // Reply 80ms later -> updates rttMs
      vi.advanceTimersByTime(80);
      ws1.triggerMessage({ type: 'PONG', timestamp: pingMsg.timestamp });
      expect(engine.getTelemetry().rttMs).toBe(80);

      // Simulate silent network drop (no inbound messages for > interval + timeout = 15s)
      vi.advanceTimersByTime(15001);
      expect(ws1.closeCalls.length).toBe(1);
      expect(states[states.length - 1]).toBe('RECONNECTING');

      // Backoff (1000ms) fires and opens a new socket
      vi.advanceTimersByTime(1000);
      expect(MockWebSocket.instances).toHaveLength(2);
      engine.disconnect();
    });

    it('reconnects with backoff on unexpected close, honors online event, and stops on disconnect()', () => {
      const fakeWindow = createFakeEventHost();
      const fakeDocument = { ...createFakeEventHost(), visibilityState: 'visible' };
      vi.stubGlobal('window', fakeWindow);
      vi.stubGlobal('document', fakeDocument);

      const states: RealtimeConnectionState[] = [];
      const engine = new RealtimeSocketEngine({
        url: 'ws://localhost:3000/api/agentflow/runs/events',
        heartbeat: false,
        backoff: { initialDelayMs: 4000, maxDelayMs: 15000, factor: 2, jitterRatio: 0 },
        onStateChange: (state) => states.push(state),
      });

      engine.connect();
      const ws1 = MockWebSocket.instances[0];
      ws1.triggerOpen();
      ws1.triggerUnexpectedClose(1006, 'Network dropped');

      expect(states).toContain('RECONNECTING');
      expect(fakeWindow.listenerCount('online')).toBe(1);

      // Browser fires 'online' event -> immediately triggers reconnect without waiting 4000ms
      fakeWindow.emit('online');
      expect(MockWebSocket.instances).toHaveLength(2);

      // Manual disconnect cancels everything and prevents further reconnects
      engine.disconnect();
      expect(states[states.length - 1]).toBe('DISCONNECTED');
      expect(fakeWindow.listenerCount('online')).toBe(0);

      vi.advanceTimersByTime(20000);
      expect(MockWebSocket.instances).toHaveLength(2);
    });

    it('stops reconnecting on unrecoverable close codes', () => {
      const states: RealtimeConnectionState[] = [];
      const engine = new RealtimeSocketEngine({
        url: 'ws://localhost:3000/api/game/ws',
        heartbeat: false,
        onStateChange: (state) => states.push(state),
      });

      engine.connect();
      const ws = MockWebSocket.instances[0];
      ws.triggerOpen();
      ws.triggerUnexpectedClose(4001, 'Unauthorized');

      expect(states[states.length - 1]).toBe('ERROR');
      vi.advanceTimersByTime(30000);
      expect(MockWebSocket.instances).toHaveLength(1);
    });
  });

  describe('CrossTabChannel', () => {
    it('broadcasts to peer tabs and ignores self-originated messages', () => {
      const receivedA: Array<{ kind: string }> = [];
      const receivedB: Array<{ kind: string }> = [];

      const tabA = new CrossTabChannel<{ kind: string }>('room_alpha', 'session_a', (msg) => {
        receivedA.push(msg);
      });
      const tabB = new CrossTabChannel<{ kind: string }>('room_alpha', 'session_b', (msg) => {
        receivedB.push(msg);
      });

      tabA.publish({ kind: 'HELLO_FROM_A' });
      expect(receivedA).toEqual([]);
      expect(receivedB).toEqual([{ kind: 'HELLO_FROM_A' }]);

      tabB.publish({ kind: 'REPLY_FROM_B' });
      expect(receivedA).toEqual([{ kind: 'REPLY_FROM_B' }]);

      tabA.close();
      tabB.close();
    });
  });
});
