import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FactionSurvivalClient } from './faction-survival-client';

class MockWebSocket {
  public static readonly CONNECTING = 0;
  public static readonly OPEN = 1;
  public static readonly CLOSING = 2;
  public static readonly CLOSED = 3;

  public static instances: MockWebSocket[] = [];
  public readyState = MockWebSocket.CONNECTING;
  public url: string;
  public onopen: (() => void) | null = null;
  public onmessage: ((event: { data: string }) => void) | null = null;
  public onerror: (() => void) | null = null;
  public onclose: (() => void) | null = null;
  public sentMessages: string[] = [];

  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
  }

  public send(msg: string): void {
    this.sentMessages.push(msg);
  }

  public close(): void {
    this.readyState = MockWebSocket.CLOSED;
    this.onclose?.();
  }

  public triggerOpen(): void {
    this.readyState = MockWebSocket.OPEN;
    this.onopen?.();
  }

  public triggerMessage(data: Record<string, unknown>): void {
    this.onmessage?.({ data: JSON.stringify(data) });
  }
}

describe('FactionSurvivalClient', () => {
  const originalWebSocket = globalThis.WebSocket;

  beforeEach(() => {
    MockWebSocket.instances = [];
    // @ts-expect-error mock websocket
    globalThis.WebSocket = MockWebSocket;
    vi.useFakeTimers();
  });

  afterEach(() => {
    globalThis.WebSocket = originalWebSocket;
    vi.useRealTimers();
  });

  it('manages connection lifecycle and sends FS_JOIN handshake on open', () => {
    const onStatusChange = vi.fn();
    const onSnapshot = vi.fn();

    const client = new FactionSurvivalClient({
      wsUrl: 'ws://localhost:4000/ws',
      roomId: 'room_101',
      ticket: 'test_ticket_token',
      preferredRole: 'VOLUNTEER_ZOMBIE',
      onStatusChange,
      onSnapshot,
    });

    client.connect();
    expect(client.currentStatus).toBe('CONNECTING');
    expect(MockWebSocket.instances).toHaveLength(1);

    const ws = MockWebSocket.instances[0];

    // Trigger open
    ws.triggerOpen();
    expect(client.currentStatus).toBe('WAITING_JOIN_ACK');
    expect(ws.sentMessages).toHaveLength(1);

    const joinMsg = JSON.parse(ws.sentMessages[0]);
    expect(joinMsg.type).toBe('FS_JOIN');
    expect(joinMsg.roomId).toBe('room_101');
    expect(joinMsg.ticket).toBe('test_ticket_token');
    expect(joinMsg.preferredRole).toBe('VOLUNTEER_ZOMBIE');

    // Server acknowledges room membership before sending the lobby state.
    ws.triggerMessage({
      type: 'FS_ROOM_JOINED',
      roomId: 'room_101',
      playerId: 'player_1',
      hostPlayerId: 'player_1',
      isHost: true,
    });

    expect(client.currentStatus).toBe('CONNECTED');
  });

  it('does not report a manual disconnect as an unexpected close', () => {
    const onStatusChange = vi.fn();
    const client = new FactionSurvivalClient({
      wsUrl: 'ws://localhost:4000/ws',
      roomId: 'room_manual_disconnect',
      ticket: 'ticket_manual_disconnect',
      onStatusChange,
    });

    client.connect();
    const ws = MockWebSocket.instances[0];
    ws.triggerOpen();
    client.disconnect();

    expect(client.currentStatus).toBe('DISCONNECTED');
    expect(onStatusChange).not.toHaveBeenLastCalledWith('CLOSED');
  });

  it('eliminates the player on voluntary leave and waits for the server acknowledgement', () => {
    const client = new FactionSurvivalClient({
      wsUrl: 'ws://localhost:4000/ws',
      roomId: 'room_leave',
      ticket: 'ticket_leave',
    });

    client.connect();
    const ws = MockWebSocket.instances[0];
    ws.triggerOpen();
    ws.triggerMessage({ type: 'FS_ROOM_JOINED', roomId: 'room_leave' });
    client.leaveMatch();

    const leaveMessage = ws.sentMessages.map((message) => JSON.parse(message))
      .find((message) => message.type === 'FS_LEAVE_MATCH');
    expect(leaveMessage).toMatchObject({
      protocol: 'v1',
      roomId: 'room_leave',
    });
    expect(client.currentStatus).toBe('CONNECTED');

    ws.triggerMessage({ type: 'FS_LEAVE_ACK', roomId: 'room_leave' });

    expect(client.currentStatus).toBe('DISCONNECTED');
    expect(ws.readyState).toBe(MockWebSocket.CLOSED);
  });

  it('sends clamped input intent and action intent when connected', () => {
    const client = new FactionSurvivalClient({
      wsUrl: 'ws://localhost:4000/ws',
      roomId: 'room_input',
      ticket: 'ticket_abc',
    });

    client.connect();
    const ws = MockWebSocket.instances[0];
    ws.triggerOpen();
    ws.triggerMessage({ type: 'FS_STATE_SNAPSHOT', roomId: 'room_input' });

    // Send input with out-of-bounds dx (5.0) -> must clamp to 1.0
    client.sendInputIntent({ dx: 5.0, dy: -0.5, facing: 'RIGHT', isRunning: true });

    // Find the input message
    const inputMsg = ws.sentMessages.map((m) => JSON.parse(m)).find((m) => m.type === 'FS_INPUT_INTENT');
    expect(inputMsg).toBeDefined();
    expect(inputMsg.dx).toBe(1.0); // Clamped
    expect(inputMsg.dy).toBe(-0.5);
    expect(inputMsg.facing).toBe('RIGHT');
    expect(inputMsg.isRunning).toBe(true);

    // Send action intent
    const actionId = client.sendActionIntent({ actionType: 'HEAVY_STRIKE', targetEntityId: 'mob_1' });
    expect(actionId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

    const actionMsg = ws.sentMessages.map((m) => JSON.parse(m)).find((m) => m.type === 'FS_ACTION_INTENT');
    expect(actionMsg).toBeDefined();
    expect(actionMsg.actionType).toBe('HEAVY_STRIKE');
    expect(actionMsg.targetEntityId).toBe('mob_1');

    client.sendActionIntent({
      actionType: 'USE_SKILL',
      skillId: 'WHIRLWIND',
    });
    const skillMsg = ws.sentMessages
      .map((message) => JSON.parse(message))
      .find((message) => message.actionType === 'USE_SKILL');
    expect(skillMsg).toMatchObject({
      actionType: 'USE_SKILL',
      skillId: 'WHIRLWIND',
    });

    client.setReady(true);
    client.startMatch();
    const roomCommands = ws.sentMessages.map((message) => JSON.parse(message));
    expect(roomCommands.some((message) => message.type === 'FS_SET_READY' && message.ready)).toBe(true);
    expect(roomCommands.some((message) => message.type === 'FS_START_MATCH')).toBe(true);
  });

  it('limits movement intents to the provisional 30 Hz server simulation rate', () => {
    const client = new FactionSurvivalClient({
      wsUrl: 'ws://localhost:4000/ws',
      roomId: 'room_input_rate',
      ticket: 'ticket_input_rate',
    });

    client.connect();
    const ws = MockWebSocket.instances[0];
    ws.triggerOpen();
    ws.triggerMessage({ type: 'FS_ROOM_JOINED', roomId: 'room_input_rate' });

    const input = { dx: 1, dy: 0, facing: 'RIGHT' as const };
    client.sendInputIntent(input);
    client.sendInputIntent(input);
    expect(ws.sentMessages.filter((message) => JSON.parse(message).type === 'FS_INPUT_INTENT')).toHaveLength(1);

    vi.advanceTimersByTime(34);
    client.sendInputIntent(input);
    expect(ws.sentMessages.filter((message) => JSON.parse(message).type === 'FS_INPUT_INTENT')).toHaveLength(2);
  });

  it('requests a full snapshot on a sequence gap and resumes events after synchronization', () => {
    const onSnapshot = vi.fn();
    const onEvent = vi.fn();
    const client = new FactionSurvivalClient({
      wsUrl: 'ws://localhost:4000/ws',
      roomId: 'room_sequence',
      ticket: 'ticket_sequence',
      onSnapshot,
      onEvent,
    });

    client.connect();
    const ws = MockWebSocket.instances[0];
    ws.triggerOpen();
    ws.triggerMessage({ type: 'FS_ROOM_JOINED', roomId: 'room_sequence' });
    ws.triggerMessage({ type: 'FS_STATE_SNAPSHOT', roomId: 'room_sequence', sequenceNumber: 4 });

    ws.triggerMessage({ type: 'FS_MATCH_EVENT', sequenceNumber: 6, eventType: 'PLAYER_DAMAGE' });
    expect(onEvent).not.toHaveBeenCalled();
    expect(ws.sentMessages.map((message) => JSON.parse(message)).some(
      (message) => message.type === 'FS_REQUEST_SNAPSHOT'
    )).toBe(true);

    ws.triggerMessage({ type: 'FS_MATCH_EVENT', sequenceNumber: 7, eventType: 'PLAYER_DOWNED' });
    expect(onEvent).not.toHaveBeenCalled();

    ws.triggerMessage({ type: 'FS_STATE_SNAPSHOT', roomId: 'room_sequence', sequenceNumber: 7 });
    ws.triggerMessage({ type: 'FS_MATCH_EVENT', sequenceNumber: 8, eventType: 'PLAYER_RESCUED' });
    expect(onSnapshot).toHaveBeenCalledTimes(2);
    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(onEvent).toHaveBeenCalledWith(expect.objectContaining({ sequenceNumber: 8 }));
  });

  it('sends a versioned heartbeat message', () => {
    const client = new FactionSurvivalClient({
      wsUrl: 'ws://localhost:4000/ws',
      roomId: 'room_heartbeat',
      ticket: 'ticket_heartbeat',
    });

    client.connect();
    const ws = MockWebSocket.instances[0];
    ws.triggerOpen();
    vi.advanceTimersByTime(15000);

    expect(ws.sentMessages.map((message) => JSON.parse(message)).some(
      (message) => message.type === 'FS_PING' && message.protocol === 'v1'
    )).toBe(true);
    client.disconnect();
  });
});
