import { buildRealtimeWebSocketUrl } from '@/lib/realtime';
import { decodeBinaryPacket, encodeBinaryInput } from '../transport/binaryCodec';
import { InputRingBuffer } from '../transport/inputBuffer';
import type {
  ChaosCardPayload,
  ClientInput,
  ClientMessage,
  ConfigureBotsPayload,
  EmotePayload,
  EmoteTriggeredPayload,
  GhostHauntPayload,
  InputAckPayload,
  ItemEventKind,
  ItemEventPayload,
  JoinRoomPayload,
  MatchEndPayload,
  PhaseChangePayload,
  PlayerJoinedPayload,
  PlayerLeftPayload,
  RoomSnapshot,
  RoomStatePayload,
  RoundEndPayload,
  SelectTeamPayload,
  ServerMessage,
  SkillTriggeredPayload,
  UpdateConfigPayload,
  UpdateCustomizationPayload,
  WelcomePayload,
} from '../transport/roomSnapshot';

export type BonkimalsSocketStatus = 'idle' | 'connecting' | 'connected' | 'closed' | 'error';

export interface BonkimalsSocketHandlers {
  onStatus?: (status: BonkimalsSocketStatus, message?: string) => void;
  onWelcome?: (payload: WelcomePayload) => void;
  onSnapshot?: (snapshot: RoomSnapshot) => void;
  onRoomState?: (payload: RoomStatePayload) => void;
  onPlayerJoined?: (payload: PlayerJoinedPayload) => void;
  onPlayerLeft?: (payload: PlayerLeftPayload) => void;
  onInputAck?: (payload: InputAckPayload) => void;
  onPhaseChange?: (payload: PhaseChangePayload) => void;
  onRoundEnd?: (payload: RoundEndPayload) => void;
  onMatchEnd?: (payload: MatchEndPayload) => void;
  onChaosCard?: (payload: ChaosCardPayload) => void;
  onSkillTriggered?: (payload: SkillTriggeredPayload) => void;
  onItemEvent?: (payload: ItemEventPayload) => void;
  onGhostHaunt?: (payload: GhostHauntPayload) => void;
  onEmoteTriggered?: (payload: EmoteTriggeredPayload) => void;
  onPing?: (payload: Record<string, unknown>) => void;
  onPong?: (payload: Record<string, unknown>) => void;
  onUnexpectedClose?: (code: number, reason: string) => void;
  onError?: (message: string, raw?: ServerMessage) => void;
}

export interface BonkimalsJoinOptions {
  playerName: string;
  plushieType: string;
  isGuest: boolean;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuidString(value: string): boolean {
  return UUID_RE.test(value);
}

/**
 * WebSocket client for the Rust `bm-realtime` server (ws/v2).
 *
 * Wire contract (mirrors `bm-protocol`):
 * - Connect to `{ws_url}?room_code=<code>&token=<ticket>` with `ws.binaryType = 'arraybuffer'`.
 * - First frame is `{ message_type: 'join_room', payload: JoinRoomPayload }`.
 * - Incoming `ArrayBuffer` frames decode via `decodeBinaryPacket` (`magic = "BM"`, `version = 2`)
 *   for 20 Hz `Snapshot` and 60 Hz `InputAck` packets; incoming JSON text frames dispatch all
 *   `ServerMessageType` events (`welcome`, `room_state`, `phase_change`, `chaos_card`, etc.).
 * - Outgoing `ClientInput` frames allocate sequences from one shared `InputRingBuffer` and encode
 *   as binary `BinaryPacketPayload::Input` whenever `player_id` is a valid UUID.
 */
export class BonkimalsRealtimeClient {
  private ws: WebSocket | null = null;
  private status: BonkimalsSocketStatus = 'idle';
  private playerId: string | null = null;
  private closedByClient = false;
  private readonly inputBuffer: InputRingBuffer;

  constructor(
    private handlers: BonkimalsSocketHandlers = {},
    inputBuffer?: InputRingBuffer,
  ) {
    this.inputBuffer = inputBuffer ?? new InputRingBuffer();
  }

  get connectionStatus(): BonkimalsSocketStatus {
    return this.status;
  }

  get currentPlayerId(): string | null {
    return this.playerId;
  }

  get inputRingBuffer(): InputRingBuffer {
    return this.inputBuffer;
  }

  nextSequence(): number {
    return this.inputBuffer.nextSequence();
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
    this.setStatus('connecting');

    const resolved = buildRealtimeWebSocketUrl(wsUrl, {
      room_code: roomCode,
      token: ticket,
    });
    const ws = new WebSocket(resolved);
    ws.binaryType = 'arraybuffer';
    this.ws = ws;

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const fail = (msg: string) => {
        if (settled) return;
        settled = true;
        this.setStatus('error', msg);
        reject(new Error(msg));
      };

      ws.onmessage = (event) => {
        this.handleSocketData(event.data);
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

      ws.onerror = () => {
        if (!settled) {
          fail('WebSocket connection error');
          return;
        }
        if (this.closedByClient) return;
        this.setStatus('error', 'WebSocket error');
      };

      ws.onclose = (ev) => {
        this.ws = null;
        if (!settled) {
          fail(`WebSocket closed (${ev.code})`);
          return;
        }
        if (this.closedByClient) {
          this.setStatus('closed');
        } else if (ev.code === 1000) {
          this.setStatus('closed', `Closed (${ev.code})`);
        } else {
          this.setStatus('error', `Closed (${ev.code})`);
          this.handlers.onUnexpectedClose?.(ev.code, ev.reason ?? '');
        }
      };
    });
  }

  private handleSocketData(data: unknown): void {
    if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
      try {
        const bytes =
          data instanceof ArrayBuffer
            ? new Uint8Array(data)
            : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
        const packet = decodeBinaryPacket(bytes);
        if (packet.payload.type === 'snapshot') {
          this.handlers.onSnapshot?.(packet.payload.snapshot);
        } else if (packet.payload.type === 'input_ack') {
          const ack: InputAckPayload = {
            player_id: packet.payload.player_id,
            last_processed_input_seq: packet.payload.last_processed_input_seq,
            server_tick: packet.payload.server_tick,
          };
          if (this.playerId && ack.player_id === this.playerId) {
            this.inputBuffer.ackSequence(ack.last_processed_input_seq);
          }
          this.handlers.onInputAck?.(ack);
        }
      } catch {
        /* ignore malformed binary frames */
      }
      return;
    }

    if (typeof data !== 'string') return;
    let msg: ServerMessage;
    try {
      msg = JSON.parse(data) as ServerMessage;
    } catch {
      return;
    }
    this.handleMessage(msg);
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
      case 'room_state':
        this.handlers.onRoomState?.(msg.payload as RoomStatePayload);
        break;
      case 'player_joined':
        this.handlers.onPlayerJoined?.(msg.payload as PlayerJoinedPayload);
        break;
      case 'player_left':
        this.handlers.onPlayerLeft?.(msg.payload as PlayerLeftPayload);
        break;
      case 'input_ack': {
        const ack = msg.payload as InputAckPayload | undefined;
        if (ack && typeof ack.last_processed_input_seq === 'number') {
          if (!this.playerId || ack.player_id === this.playerId) {
            this.inputBuffer.ackSequence(ack.last_processed_input_seq);
          }
          this.handlers.onInputAck?.(ack);
        }
        break;
      }
      case 'snapshot':
        this.handlers.onSnapshot?.(msg.payload as RoomSnapshot);
        break;
      case 'phase_change':
        this.handlers.onPhaseChange?.(msg.payload as PhaseChangePayload);
        break;
      case 'round_end':
        this.handlers.onRoundEnd?.(msg.payload as RoundEndPayload);
        break;
      case 'match_end':
        this.handlers.onMatchEnd?.(msg.payload as MatchEndPayload);
        break;
      case 'error': {
        const payload = msg.payload as { error?: string; detail?: string } | undefined;
        const text = String(payload?.error ?? payload?.detail ?? 'Realtime error');
        this.handlers.onError?.(text, msg);
        break;
      }
      case 'ping':
        this.handlers.onPing?.((msg.payload as Record<string, unknown>) ?? {});
        break;
      case 'pong':
        this.handlers.onPong?.((msg.payload as Record<string, unknown>) ?? {});
        break;
      case 'chaos_card':
        this.handlers.onChaosCard?.(msg.payload as ChaosCardPayload);
        break;
      case 'skill_triggered':
        this.handlers.onSkillTriggered?.(msg.payload as SkillTriggeredPayload);
        break;
      case 'item_spawned':
      case 'item_picked_up':
      case 'item_used':
      case 'item_dropped': {
        const kind: ItemEventKind = msg.message_type;
        const raw = (msg.payload as Omit<ItemEventPayload, 'kind'>) ?? {};
        this.handlers.onItemEvent?.({ ...raw, kind });
        break;
      }
      case 'ghost_haunt':
        this.handlers.onGhostHaunt?.(msg.payload as GhostHauntPayload);
        break;
      case 'emote_triggered':
        this.handlers.onEmoteTriggered?.(msg.payload as EmoteTriggeredPayload);
        break;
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

  /** Send a pre-recorded `ClientInput` frame (binary `BM` v2 when UUID, else JSON fallback). */
  sendClientInput(input: ClientInput): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    if (isUuidString(input.player_id)) {
      try {
        this.ws.send(encodeBinaryInput(input));
        return;
      } catch {
        /* fallback to JSON */
      }
    }
    this.send({ message_type: 'input', payload: input });
  }

  /** Allocate a sequence in the shared `InputRingBuffer` and send an input frame. */
  sendInput(
    flags: number,
    moveX: number,
    moveZ: number,
    lookYaw = 0,
    lookPitch = 0,
    tick?: number,
  ): ClientInput | null {
    if (!this.playerId) return null;
    const input = this.inputBuffer.record({
      playerId: this.playerId,
      flags,
      moveX,
      moveZ,
      lookYaw,
      lookPitch,
      tick,
    });
    this.sendClientInput(input);
    return input;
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

  sendUpdateConfig(payload: UpdateConfigPayload): void {
    this.send<UpdateConfigPayload>({
      message_type: 'update_config',
      payload,
    });
  }

  sendUpdateCustomization(payload: UpdateCustomizationPayload): void {
    this.send<UpdateCustomizationPayload>({
      message_type: 'update_customization',
      payload,
    });
  }

  sendSelectTeam(teamId: number | null): void {
    this.send<SelectTeamPayload>({
      message_type: 'select_team',
      payload: { team_id: teamId },
    });
  }

  sendConfigureBots(botCount: number, botDifficulty?: string | null): void {
    this.send<ConfigureBotsPayload>({
      message_type: 'configure_bots',
      payload: { bot_count: botCount, bot_difficulty: botDifficulty ?? null },
    });
  }

  sendEmote(emoteIndexOrId: number | string, emoteId?: string): void {
    const payload: EmotePayload =
      typeof emoteIndexOrId === 'number'
        ? { emote_index: emoteIndexOrId, emote_id: emoteId ?? `emote_${emoteIndexOrId}` }
        : { emote_id: emoteIndexOrId, emote_index: null };
    this.send<EmotePayload>({
      message_type: 'emote',
      payload,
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
