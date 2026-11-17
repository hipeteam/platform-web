import { buildRealtimeWebSocketUrl } from '@/lib/realtime';
import type {
  ClientMessage,
  ClientInput,
  JoinRoomPayload,
  RoomSnapshot,
  RoomStatePayload,
  ServerMessage,
  WelcomePayload,
} from '../transport/roomSnapshot';

export type BonkimalsSocketStatus = 'idle' | 'connecting' | 'connected' | 'closed' | 'error';

export interface BonkimalsSocketHandlers {
  onStatus?: (status: BonkimalsSocketStatus, message?: string) => void;
  onWelcome?: (payload: WelcomePayload) => void;
  onSnapshot?: (snapshot: RoomSnapshot) => void;
  onRoomState?: (payload: RoomStatePayload) => void;
  onError?: (message: string, raw?: ServerMessage) => void;
}

export interface BonkimalsJoinOptions {
  playerName: string;
  plushieType: string;
  isGuest: boolean;
}

function clamp1(v: number): number {
  if (Number.isNaN(v)) return 0;
  return Math.max(-1, Math.min(1, v));
}

/**
 * WebSocket client for the Rust `bm-realtime` server (ws/v2).
 *
 * Wire contract (mirrors bm-protocol):
 * - Connect to `{ws_url}?room_code=<code>&token=<ticket>`.
 * - First frame is `{ message_type: 'join_room', payload: JoinRoomPayload }`.
 * - Server replies `{ message_type, payload }` frames: `welcome`, `room_state`,
 *   `snapshot`, `error`.
 * - Client sends `input` frames carrying a `ClientInput` payload.
 */
export class BonkimalsRealtimeClient {
  private ws: WebSocket | null = null;
  private status: BonkimalsSocketStatus = 'idle';
  private seq = 0;
  private playerId: string | null = null;
  private closedByClient = false;

  constructor(private handlers: BonkimalsSocketHandlers = {}) {}

  get connectionStatus(): BonkimalsSocketStatus {
    return this.status;
  }

  get currentPlayerId(): string | null {
    return this.playerId;
  }

  async connect(
    wsUrl: string,
    ticket: string,
    roomCode: string,
    join: BonkimalsJoinOptions,
  ): Promise<void> {
    this.disconnect();
    this.closedByClient = false;
    this.playerId = null;
    this.seq = 0;
    this.setStatus('connecting');

    const resolved = buildRealtimeWebSocketUrl(wsUrl, {
      room_code: roomCode,
      token: ticket,
    });
    const ws = new WebSocket(resolved);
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
        const payload: JoinRoomPayload = {
          room_code: roomCode,
          player_name: join.playerName,
          plushie_type: join.plushieType,
          is_guest: join.isGuest,
        };
        this.send({ message_type: 'join_room', payload });
        resolve();
      };
      ws.onerror = () => fail('WebSocket connection error');
      ws.onclose = (ev) => {
        if (!settled) fail(`WebSocket closed (${ev.code})`);
      };
    });

    ws.onmessage = (event) => {
      if (typeof event.data !== 'string') return;
      let msg: ServerMessage;
      try {
        msg = JSON.parse(event.data) as ServerMessage;
      } catch {
        return;
      }
      this.handleMessage(msg);
    };
    ws.onerror = () => {
      if (this.closedByClient) return;
      this.setStatus('error', 'WebSocket error');
    };
    ws.onclose = (ev) => {
      this.ws = null;
      if (this.closedByClient) {
        this.setStatus('closed');
      } else {
        this.setStatus(ev.code === 1000 ? 'closed' : 'error', `Closed (${ev.code})`);
      }
    };
  }

  private handleMessage(msg: ServerMessage): void {
    switch (msg.message_type) {
      case 'welcome': {
        const payload = msg.payload as WelcomePayload;
        if (payload?.player_id) this.playerId = String(payload.player_id);
        this.setStatus('connected');
        if (payload) this.handlers.onWelcome?.(payload);
        break;
      }
      case 'snapshot':
        this.handlers.onSnapshot?.(msg.payload as RoomSnapshot);
        break;
      case 'room_state':
        this.handlers.onRoomState?.(msg.payload as RoomStatePayload);
        break;
      case 'error': {
        const payload = msg.payload as { error?: string; detail?: string } | undefined;
        const text = String(payload?.error ?? payload?.detail ?? 'Realtime error');
        this.handlers.onError?.(text, msg);
        break;
      }
      default:
        break;
    }
  }

  private send<T>(msg: ClientMessage<T>): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    try {
      this.ws.send(JSON.stringify(msg));
    } catch {
      /* ignore */
    }
  }

  /** Send a raw analog + button input frame. */
  sendInput(flags: number, moveX: number, moveZ: number): void {
    if (!this.playerId) return;
    this.seq += 1;
    const input: ClientInput = {
      player_id: this.playerId,
      sequence: this.seq,
      tick: 0,
      flags,
      move_x: clamp1(moveX),
      move_z: clamp1(moveZ),
      look_yaw: 0,
      look_pitch: 0,
      timestamp_ms: Date.now(),
    };
    this.send({ message_type: 'input', payload: input });
  }

  sendReady(ready: boolean): void {
    this.send({ message_type: 'ready', payload: { ready } });
  }

  sendRequestStart(): void {
    this.send({ message_type: 'request_start', payload: {} });
  }

  sendRematch(): void {
    this.send({ message_type: 'rematch', payload: {} });
  }

  sendUseSkill(skillId?: string): void {
    this.send({ message_type: 'use_skill', payload: skillId ? { skill_id: skillId } : {} });
  }

  sendMash(count = 1): void {
    this.send({ message_type: 'mash', payload: { count } });
  }

  sendHaunt(targetPlayerId?: string): void {
    this.send({
      message_type: 'haunt',
      payload: targetPlayerId ? { target_player_id: targetPlayerId } : {},
    });
  }

  sendLeave(): void {
    this.send({ message_type: 'leave_room', payload: {} });
  }

  disconnect(): void {
    this.closedByClient = true;
    const ws = this.ws;
    this.ws = null;
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
      try {
        ws.close(1000, 'Client disconnect');
      } catch {
        /* ignore */
      }
    }
    if (this.status !== 'closed') this.setStatus('idle');
  }

  private setStatus(status: BonkimalsSocketStatus, message?: string): void {
    this.status = status;
    this.handlers.onStatus?.(status, message);
  }
}
