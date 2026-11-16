import { resolveRealtimeWebSocketUrl } from '@/lib/realtime';
import { HC_PROTOCOL, type HCSnapshotMessage, type HCWsActionPayload } from '../types';

export type HappyClubSocketStatus = 'idle' | 'connecting' | 'connected' | 'closed' | 'error';

export interface HappyClubSocketHandlers {
  onStatus?: (status: HappyClubSocketStatus, message?: string) => void;
  onSnapshot?: (snapshot: HCSnapshotMessage) => void;
  onError?: (code: string, message: string, raw?: HCSnapshotMessage) => void;
}

export class HappyClubRealtimeClient {
  private ws: WebSocket | null = null;
  private status: HappyClubSocketStatus = 'idle';
  private seq = 0;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private closedByClient = false;

  constructor(private handlers: HappyClubSocketHandlers = {}) {}

  get connectionStatus(): HappyClubSocketStatus {
    return this.status;
  }

  async connect(wsUrl: string, ticket: string, roomCode: string): Promise<void> {
    this.disconnect();
    this.closedByClient = false;
    this.setStatus('connecting');
    const resolved = resolveRealtimeWebSocketUrl(
      wsUrl,
      window.location.origin,
      import.meta.env.VITE_API_URL,
      import.meta.env.DEV,
    );
    const ws = new WebSocket(resolved, [HC_PROTOCOL]);
    this.ws = ws;

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const fail = (msg: string) => {
        if (settled) return;
        settled = true;
        this.setStatus('error', msg);
        reject(new Error(msg));
      };
      ws.onopen = () => {
        if (settled) return;
        settled = true;
        ws.send(JSON.stringify({ type: 'join', protocol: HC_PROTOCOL, ticket, roomCode }));
        this.startPing();
        resolve();
      };
      ws.onerror = () => fail('WebSocket connection error');
      ws.onclose = (ev) => {
        if (!settled) fail(`WebSocket closed (${ev.code})`);
      };
    });

    ws.onmessage = (event) => {
      if (typeof event.data !== 'string') return;
      try {
        const data = JSON.parse(event.data) as HCSnapshotMessage;
        if (data.type === 'error') {
          this.handlers.onError?.(String(data.code ?? 'ERROR'), String(data.message ?? 'Realtime error'), data);
        }
        if (data.type === 'connected') {
          this.setStatus('connected');
        }
        this.handlers.onSnapshot?.(data);
      } catch {
        // ignore malformed frame
      }
    };
    ws.onerror = () => {
      if (this.closedByClient) return;
      this.setStatus('error', 'WebSocket error');
    };
    ws.onclose = (ev) => {
      this.stopPing();
      this.ws = null;
      if (this.closedByClient) {
        this.setStatus('closed');
      } else {
        this.setStatus(ev.code === 1000 ? 'closed' : 'error', `Closed (${ev.code})`);
      }
    };
  }

  sendMove(dx: number, dy: number): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const clampedDx = Math.max(-1, Math.min(1, dx));
    const clampedDy = Math.max(-1, Math.min(1, dy));
    this.seq += 1;
    this.ws.send(JSON.stringify({ type: 'move', protocol: HC_PROTOCOL, seq: this.seq, dx: clampedDx, dy: clampedDy }));
  }

  sendAction(payload: Omit<HCWsActionPayload, 'protocol' | 'seq'>): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.seq += 1;
    this.ws.send(JSON.stringify({ ...payload, protocol: HC_PROTOCOL, seq: this.seq }));
  }

  sendSync(): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'sync', protocol: HC_PROTOCOL }));
  }

  disconnect(): void {
    this.closedByClient = true;
    this.stopPing();
    const ws = this.ws;
    this.ws = null;
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
      try { ws.close(1000, 'Client disconnect'); } catch { /* ignore */ }
    }
    if (this.status !== 'closed') this.setStatus('idle');
  }

  private startPing(): void {
    this.stopPing();
    this.pingTimer = setInterval(() => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      try { this.ws.send(JSON.stringify({ type: 'ping', protocol: HC_PROTOCOL })); } catch { /* ignore */ }
    }, 10000);
  }

  private stopPing(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private setStatus(status: HappyClubSocketStatus, message?: string): void {
    this.status = status;
    this.handlers.onStatus?.(status, message);
  }
}
