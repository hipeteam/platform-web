/**
 * Faction Survival Warfare — Realtime WebSocket Client.
 *
 * Handles socket lifecycle, ticket handshake (FS_JOIN), input streaming,
 * and snapshot/event distribution.
 */

import {
  FS_PROTOCOL_VERSION,
  type FsActionAcknowledgement,
  type FsMatchEvent,
  type FsLobbyState,
  type FsStateSnapshot,
  type PreferredRole,
  type ActionType,
  type ActiveSkillId,
  type MatchMode,
  type MapVariantId,
} from '../types/protocol';

const INPUT_SEND_INTERVAL_MS = 1000 / 30;

export type ConnectionStatus =
  | 'DISCONNECTED'
  | 'CONNECTING'
  | 'WAITING_JOIN_ACK'
  | 'CONNECTED'
  | 'ERROR'
  | 'CLOSED';

export interface FactionSurvivalClientOptions {
  wsUrl: string;
  roomId: string;
  ticket: string;
  preferredRole?: PreferredRole;
  onStatusChange?: (status: ConnectionStatus, error?: string) => void;
  onSnapshot?: (snapshot: FsStateSnapshot) => void;
  onEvent?: (event: FsMatchEvent) => void;
  onActionAck?: (ack: FsActionAcknowledgement) => void;
  onLobbyState?: (state: FsLobbyState) => void;
  onError?: (message: string) => void;
}

export class FactionSurvivalClient {
  private ws: WebSocket | null = null;
  private status: ConnectionStatus = 'DISCONNECTED';
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;
  private lastInputSentAtMs = Number.NEGATIVE_INFINITY;
  private lastSeenSequenceNumber = 0;
  private awaitingSnapshot = false;
  private leaving = false;

  constructor(private readonly options: FactionSurvivalClientOptions) {}

  public get currentStatus(): ConnectionStatus {
    return this.status;
  }

  public connect(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.setStatus('CONNECTING');
    this.lastInputSentAtMs = Number.NEGATIVE_INFINITY;

    try {
      const socket = new WebSocket(this.options.wsUrl);
      this.ws = socket;

      socket.onopen = () => {
        if (this.ws !== socket) return;
        this.setStatus('WAITING_JOIN_ACK');
        this.sendJoinHandshake();
        this.startHeartbeat();
      };

      socket.onmessage = (event: MessageEvent) => {
        if (this.ws === socket) this.handleIncomingMessage(event.data);
      };

      socket.onerror = () => {
        if (this.ws === socket) this.setStatus('ERROR', 'WebSocket error encountered');
      };

      socket.onclose = () => {
        if (this.ws !== socket) return;
        this.stopHeartbeat();
        this.ws = null;
        this.setStatus(this.leaving ? 'DISCONNECTED' : 'CLOSED');
        this.leaving = false;
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to instantiate WebSocket';
      this.setStatus('ERROR', msg);
      return;
    }
  }

  public disconnect(): void {
    this.leaving = false;
    this.stopHeartbeat();
    const socket = this.ws;
    this.ws = null;
    socket?.close();
    this.setStatus('DISCONNECTED');
  }

  public leaveMatch(): void {
    if (this.status !== 'CONNECTED' || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.disconnect();
      return;
    }

    this.leaving = true;
    this.ws.send(JSON.stringify({
      protocol: FS_PROTOCOL_VERSION,
      type: 'FS_LEAVE_MATCH',
      roomId: this.options.roomId,
    }));
  }

  /**
   * Send continuous movement intent to server.
   */
  public sendInputIntent(input: {
    dx: number;
    dy: number;
    facing: 'LEFT' | 'RIGHT';
    isRunning?: boolean;
  }): void {
    if (this.status !== 'CONNECTED' || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    const now = Date.now();
    if (now - this.lastInputSentAtMs < INPUT_SEND_INTERVAL_MS) return;
    this.lastInputSentAtMs = now;

    // Clamp dx, dy to [-1, 1]
    const clampedDx = Math.max(-1, Math.min(1, input.dx));
    const clampedDy = Math.max(-1, Math.min(1, input.dy));

    const payload = {
      protocol: FS_PROTOCOL_VERSION,
      type: 'FS_INPUT_INTENT',
      roomId: this.options.roomId,
      actionId: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      dx: clampedDx,
      dy: clampedDy,
      facing: input.facing,
      isRunning: input.isRunning ?? false,
    };

    this.ws.send(JSON.stringify(payload));
  }

  /**
   * Send single combat or tactical action intent.
   */
  public sendActionIntent(action: {
    actionType: ActionType;
    skillId?: ActiveSkillId;
    targetX?: number;
    targetY?: number;
    targetEntityId?: string;
  }): string {
    const actionId = crypto.randomUUID();

    if (this.status !== 'CONNECTED' || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return actionId;
    }

    const payload = {
      protocol: FS_PROTOCOL_VERSION,
      type: 'FS_ACTION_INTENT',
      roomId: this.options.roomId,
      actionId,
      timestamp: new Date().toISOString(),
      actionType: action.actionType,
      skillId: action.skillId,
      targetX: action.targetX,
      targetY: action.targetY,
      targetEntityId: action.targetEntityId,
    };

    this.ws.send(JSON.stringify(payload));
    return actionId;
  }

  /**
   * Request an immediate state snapshot.
   */
  public requestSnapshot(): void {
    if (this.status !== 'CONNECTED' || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    const payload = {
      protocol: FS_PROTOCOL_VERSION,
      type: 'FS_REQUEST_SNAPSHOT',
      roomId: this.options.roomId,
      timestamp: new Date().toISOString(),
    };

    this.ws.send(JSON.stringify(payload));
  }

  public setReady(ready: boolean): void {
    this.sendRoomCommand({ type: 'FS_SET_READY', ready });
  }

  public startMatch(matchMode?: MatchMode, mapVariant?: MapVariantId): void {
    this.sendRoomCommand({ type: 'FS_START_MATCH', matchMode, mapVariant });
  }

  private sendRoomCommand(command: { type: 'FS_SET_READY'; ready: boolean } | { type: 'FS_START_MATCH'; matchMode?: MatchMode; mapVariant?: MapVariantId }): void {
    if (this.status !== 'CONNECTED' || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }
    this.ws.send(JSON.stringify({
      protocol: FS_PROTOCOL_VERSION,
      roomId: this.options.roomId,
      ...command,
    }));
  }

  private sendJoinHandshake(): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    const joinMessage = {
      protocol: FS_PROTOCOL_VERSION,
      type: 'FS_JOIN',
      roomId: this.options.roomId,
      ticket: this.options.ticket,
      preferredRole: this.options.preferredRole,
      lastSeenSequenceNumber: this.lastSeenSequenceNumber,
    };

    this.ws.send(JSON.stringify(joinMessage));
  }

  private handleIncomingMessage(raw: unknown): void {
    if (typeof raw !== 'string') return;

    try {
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return;

      if (data.type === 'FS_ROOM_JOINED') {
        this.setStatus('CONNECTED');
      } else if (data.type === 'FS_LEAVE_ACK') {
        this.leaving = false;
        this.stopHeartbeat();
        const socket = this.ws;
        this.ws = null;
        this.setStatus('DISCONNECTED');
        socket?.close();
      } else if (data.type === 'FS_LOBBY_STATE') {
        this.options.onLobbyState?.(data as FsLobbyState);
      } else if (data.type === 'FS_ERROR') {
        this.options.onError?.(typeof data.message === 'string' ? data.message : 'Realtime request failed.');
      } else if (data.type === 'FS_STATE_SNAPSHOT') {
        if (this.status === 'WAITING_JOIN_ACK') {
          this.setStatus('CONNECTED');
        }
        const snapshot = data as FsStateSnapshot;
        if (
          !Number.isSafeInteger(snapshot.sequenceNumber) ||
          snapshot.sequenceNumber < this.lastSeenSequenceNumber
        ) {
          return;
        }
        this.lastSeenSequenceNumber = snapshot.sequenceNumber;
        this.awaitingSnapshot = false;
        this.options.onSnapshot?.(snapshot);
      } else if (data.type === 'FS_MATCH_EVENT') {
        if (this.status === 'WAITING_JOIN_ACK') {
          this.setStatus('CONNECTED');
        }
        const matchEvent = data as FsMatchEvent;
        if (!Number.isSafeInteger(matchEvent.sequenceNumber) || matchEvent.sequenceNumber < 0) return;
        if (matchEvent.sequenceNumber <= this.lastSeenSequenceNumber || this.awaitingSnapshot) return;
        if (matchEvent.sequenceNumber !== this.lastSeenSequenceNumber + 1) {
          this.awaitingSnapshot = true;
          this.requestSnapshot();
          return;
        }
        this.lastSeenSequenceNumber = matchEvent.sequenceNumber;
        this.options.onEvent?.(matchEvent);
      } else if (data.type === 'FS_ACTION_ACK') {
        this.options.onActionAck?.(data as FsActionAcknowledgement);
      }
    } catch {
      // Ignore unparseable frames
    }
  }

  private setStatus(status: ConnectionStatus, error?: string): void {
    this.status = status;
    this.options.onStatusChange?.(status, error);
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({
          protocol: FS_PROTOCOL_VERSION,
          type: 'FS_PING',
          timestamp: Date.now(),
        }));
      }
    }, 15000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }
}
