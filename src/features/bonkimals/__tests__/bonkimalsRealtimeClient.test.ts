import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeReconnectDelayMs,
  MAX_RECONNECT_ATTEMPTS,
  moveFlags,
  RECONNECT_GRACE_WINDOW_MS,
} from '../hooks/useBonkimalsSocket';
import { BonkimalsRealtimeClient } from '../services/bonkimalsRealtimeClient';
import { decodeBinaryPacket, encodeBinaryPacket } from '../transport/binaryCodec';
import { InputRingBuffer } from '../transport/inputBuffer';
import { BMInputFlags, type RoomSnapshot } from '../transport/roomSnapshot';

class FakeWebSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;

  static instances: FakeWebSocket[] = [];

  binaryType: BinaryType = 'blob';
  readyState = FakeWebSocket.CONNECTING;
  sent: Array<string | Uint8Array | ArrayBuffer> = [];
  onopen: ((ev: Event) => void) | null = null;
  onmessage: ((ev: MessageEvent) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  onclose: ((ev: CloseEvent) => void) | null = null;

  constructor(public readonly url: string) {
    FakeWebSocket.instances.push(this);
  }

  send(data: string | Uint8Array | ArrayBuffer): void {
    this.sent.push(data);
  }

  close(code = 1000, reason = ''): void {
    this.readyState = FakeWebSocket.CLOSED;
    this.onclose?.({ code, reason } as CloseEvent);
  }

  emitOpen(): void {
    this.readyState = FakeWebSocket.OPEN;
    this.onopen?.({} as Event);
  }

  emitMessage(data: string | ArrayBuffer): void {
    this.onmessage?.({ data } as MessageEvent);
  }

  emitUnexpectedClose(code = 1006, reason = 'network drop'): void {
    this.readyState = FakeWebSocket.CLOSED;
    this.onclose?.({ code, reason } as CloseEvent);
  }
}

describe('BonkimalsRealtimeClient', () => {
  afterEach(() => {
    FakeWebSocket.instances = [];
    vi.unstubAllGlobals();
  });

  it('sets binaryType=arraybuffer, decodes binary Snapshot/InputAck & all JSON events, and shares InputRingBuffer sequences', async () => {
    vi.stubGlobal('WebSocket', FakeWebSocket);

    const pid = '11112222-3333-4444-5555-666677778888';
    const inputBuffer = new InputRingBuffer(128);

    const events = {
      welcome: vi.fn(),
      roomState: vi.fn(),
      playerJoined: vi.fn(),
      playerLeft: vi.fn(),
      inputAck: vi.fn(),
      snapshot: vi.fn(),
      phaseChange: vi.fn(),
      roundEnd: vi.fn(),
      matchEnd: vi.fn(),
      error: vi.fn(),
      ping: vi.fn(),
      pong: vi.fn(),
      chaosCard: vi.fn(),
      skillTriggered: vi.fn(),
      itemEvent: vi.fn(),
      ghostHaunt: vi.fn(),
      unexpectedClose: vi.fn(),
    };

    const client = new BonkimalsRealtimeClient(
      {
        onWelcome: events.welcome,
        onRoomState: events.roomState,
        onPlayerJoined: events.playerJoined,
        onPlayerLeft: events.playerLeft,
        onInputAck: events.inputAck,
        onSnapshot: events.snapshot,
        onPhaseChange: events.phaseChange,
        onRoundEnd: events.roundEnd,
        onMatchEnd: events.matchEnd,
        onError: events.error,
        onPing: events.ping,
        onPong: events.pong,
        onChaosCard: events.chaosCard,
        onSkillTriggered: events.skillTriggered,
        onItemEvent: events.itemEvent,
        onGhostHaunt: events.ghostHaunt,
        onUnexpectedClose: events.unexpectedClose,
      },
      inputBuffer,
    );

    const connectPromise = client.connect('wss://api.test/ws/v2', 'tkt-1', 'ROOM99', {
      playerName: 'Bơ',
      plushieType: 'bo',
      isGuest: false,
    });

    expect(FakeWebSocket.instances).toHaveLength(1);
    const ws = FakeWebSocket.instances[0];
    expect(ws.binaryType).toBe('arraybuffer');

    ws.emitOpen();
    await connectPromise;

    expect(ws.sent).toHaveLength(1);
    expect(JSON.parse(ws.sent[0] as string)).toMatchObject({
      message_type: 'join_room',
      payload: { room_code: 'ROOM99', player_name: 'Bơ' },
    });

    // Welcome JSON
    ws.emitMessage(
      JSON.stringify({
        message_type: 'welcome',
        payload: { player_id: pid, room_code: 'ROOM99' },
      }),
    );
    expect(events.welcome).toHaveBeenCalledWith({ player_id: pid, room_code: 'ROOM99' });

    // Send 2 binary inputs using shared sequence buffer
    const in1 = client.sendInput(BMInputFlags.MOVE_RIGHT, 1, 0, 1.57, 0, 10);
    const in2 = client.sendInput(BMInputFlags.JUMP, 1, 0, 1.57, 0, 11);
    expect(in1?.sequence).toBe(1);
    expect(in2?.sequence).toBe(2);
    expect(inputBuffer.size).toBe(2);

    const sentBin1 = ws.sent[1] as Uint8Array;
    expect(sentBin1).toBeInstanceOf(Uint8Array);
    const decodedIn1 = decodeBinaryPacket(sentBin1);
    expect(decodedIn1.payload.type).toBe('input');
    if (decodedIn1.payload.type === 'input') {
      expect(decodedIn1.payload.input.sequence).toBe(1);
      expect(decodedIn1.payload.input.player_id).toBe(pid);
    }

    // Incoming binary InputAck trims ring buffer up to sequence 1
    const ackBytes = encodeBinaryPacket({
      type: 'input_ack',
      player_id: pid,
      last_processed_input_seq: 1,
      server_tick: 120,
    });
    ws.emitMessage(ackBytes.buffer.slice(ackBytes.byteOffset, ackBytes.byteOffset + ackBytes.byteLength));
    expect(events.inputAck).toHaveBeenCalledWith({
      player_id: pid,
      last_processed_input_seq: 1,
      server_tick: 120,
    });
    expect(inputBuffer.getUnacked().map((i) => i.sequence)).toEqual([2]);

    // Incoming binary Snapshot
    const snap: RoomSnapshot = {
      room_code: 'ROOM99',
      mode: 'plushie_knockout',
      map_id: 'steaming_dimsum_table',
      phase: 'scramble',
      tick: 123,
      round_number: 1,
      max_rounds: 3,
      win_target: 2,
      round_time_remaining: 90,
      players: [],
      hazards: [],
      ground_items: [],
      ghosts: [],
      podium: [],
      winner_id: null,
    };
    const snapBytes = encodeBinaryPacket({ type: 'snapshot', snapshot: snap });
    ws.emitMessage(snapBytes.buffer.slice(snapBytes.byteOffset, snapBytes.byteOffset + snapBytes.byteLength));
    expect(events.snapshot).toHaveBeenCalledTimes(1);
    expect(events.snapshot.mock.calls[0][0].tick).toBe(123);

    // Dispatch remaining JSON ServerMessageTypes
    const jsonMessages = [
      { message_type: 'room_state', payload: { room_code: 'ROOM99', state: 'waiting', players: [], host_id: pid } },
      { message_type: 'player_joined', payload: { player_id: pid } },
      { message_type: 'player_left', payload: { player_id: pid } },
      { message_type: 'phase_change', payload: { from: 'countdown', to: 'scramble', round_number: 1 } },
      { message_type: 'round_end', payload: { round_number: 1, winner_id: pid, podium: [] } },
      { message_type: 'match_end', payload: { winner_id: pid, podium: [] } },
      { message_type: 'error', payload: { error: 'boom' } },
      { message_type: 'ping', payload: { ts: 1 } },
      { message_type: 'pong', payload: { ts: 1 } },
      { message_type: 'chaos_card', payload: { id: 'low_gravity', name: 'Low Gravity', duration: 15 } },
      { message_type: 'skill_triggered', payload: { player_id: pid, plushie_type: 'bo', position: [0, 1, 0], look_yaw: 0 } },
      { message_type: 'item_spawned', payload: { item_id: pid, item_type: 'bomb', position: [0, 1, 0] } },
      { message_type: 'item_picked_up', payload: { item_id: pid, item_type: 'bomb', player_id: pid } },
      { message_type: 'item_used', payload: { item_id: pid, item_type: 'bomb', player_id: pid, position: [0, 1, 0] } },
      { message_type: 'item_dropped', payload: { item_id: pid, item_type: 'bomb' } },
      { message_type: 'ghost_haunt', payload: { ghost_id: pid, player_id: pid, target_player_id: null, position: [0, 3, 0] } },
    ];
    for (const m of jsonMessages) {
      ws.emitMessage(JSON.stringify(m));
    }

    expect(events.roomState).toHaveBeenCalledTimes(1);
    expect(events.playerJoined).toHaveBeenCalledTimes(1);
    expect(events.playerLeft).toHaveBeenCalledTimes(1);
    expect(events.phaseChange).toHaveBeenCalledTimes(1);
    expect(events.roundEnd).toHaveBeenCalledTimes(1);
    expect(events.matchEnd).toHaveBeenCalledTimes(1);
    expect(events.error).toHaveBeenCalledTimes(1);
    expect(events.ping).toHaveBeenCalledTimes(1);
    expect(events.pong).toHaveBeenCalledTimes(1);
    expect(events.chaosCard).toHaveBeenCalledTimes(1);
    expect(events.skillTriggered).toHaveBeenCalledTimes(1);
    expect(events.itemEvent).toHaveBeenCalledTimes(4);
    expect(events.ghostHaunt).toHaveBeenCalledTimes(1);

    // Unexpected close invokes onUnexpectedClose; client disconnect does not
    ws.emitUnexpectedClose(1006, 'lost');
    expect(events.unexpectedClose).toHaveBeenCalledWith(1006, 'lost');

    client.disconnect();
    expect(events.unexpectedClose).toHaveBeenCalledTimes(1);
  });

  it('computes bounded exponential reconnect delays within the 15s grace window and derives moveFlags', () => {
    const delays: Array<number | null> = [];
    let elapsed = 0;
    for (let attempt = 0; attempt <= MAX_RECONNECT_ATTEMPTS; attempt += 1) {
      const d = computeReconnectDelayMs(attempt, elapsed);
      delays.push(d);
      if (d !== null) elapsed += d;
    }

    expect(delays).toEqual([250, 500, 1000, 2000, 4000, 4000, null]);
    expect(elapsed).toBeLessThanOrEqual(RECONNECT_GRACE_WINDOW_MS);
    expect(computeReconnectDelayMs(0, RECONNECT_GRACE_WINDOW_MS)).toBeNull();

    expect(moveFlags(-1, 0)).toBe(BMInputFlags.MOVE_LEFT);
    expect(moveFlags(1, -1)).toBe(BMInputFlags.MOVE_RIGHT | BMInputFlags.MOVE_FORWARD);
    expect(moveFlags(0, 1)).toBe(BMInputFlags.MOVE_BACKWARD);
    expect(moveFlags(0.05, -0.05)).toBe(BMInputFlags.NONE);
  });
});
