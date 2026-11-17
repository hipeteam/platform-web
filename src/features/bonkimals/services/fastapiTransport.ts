import { BMGameTransport, TransportConfig } from '../types/transport';
import { RoomSnapshot, ClientInput, ClientMessage, ServerMessage, JoinRoomPayload, ClientMessageType } from '../types/protocol';

export class FastAPITransport implements BMGameTransport {
  private ws: WebSocket | null = null;
  private config: TransportConfig;
  private snapshotCallbacks: Set<(snapshot: RoomSnapshot) => void> = new Set();
  private messageCallbacks: Set<(message: ServerMessage) => void> = new Set();
  private errorCallbacks: Set<(error: Error) => void> = new Set();
  private connectCallbacks: Set<() => void> = new Set();
  private disconnectCallbacks: Set<() => void> = new Set();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private roomCode = '';
  private playerName = '';
  private plushieType = '';
  private isGuest = false;

  constructor(config: TransportConfig) {
    this.config = config;
  }

  connect(roomCode: string, playerName: string, plushieType: string, isGuest: boolean): Promise<void> {
    this.roomCode = roomCode;
    this.playerName = playerName;
    this.plushieType = plushieType;
    this.isGuest = isGuest;

    return new Promise((resolve, reject) => {
      const wsUrl = `${this.config.wsUrl}/api/happy-club/ws/${roomCode}`;
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        this.reconnectAttempts = 0;
        const payload: JoinRoomPayload = {
          room_code: roomCode,
          player_name: playerName,
          plushie_type: plushieType,
          is_guest: isGuest,
        };
        this.sendMessage({
          message_type: ClientMessageType.JoinRoom,
          payload: payload as unknown as Record<string, unknown>,
        });
        this.connectCallbacks.forEach(cb => cb());
        resolve();
      };

      this.ws.onmessage = (event) => {
        try {
          const message: ServerMessage = JSON.parse(event.data);
          this.handleMessage(message);
        } catch (err) {
          console.error('Failed to parse server message:', err);
        }
      };

      this.ws.onerror = (_event) => {
        const error = new Error('WebSocket error');
        this.errorCallbacks.forEach(cb => cb(error));
        if (this.ws?.readyState === WebSocket.CONNECTING) {
          reject(error);
        }
      };

      this.ws.onclose = () => {
        this.disconnectCallbacks.forEach(cb => cb());
        this.attemptReconnect();
      };
    });
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnect attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    setTimeout(() => {
      this.connect(this.roomCode, this.playerName, this.plushieType, this.isGuest).catch(() => {});
    }, delay);
  }

  private handleMessage(message: ServerMessage): void {
    switch (message.message_type) {
      case 'snapshot': {
        const snapshot = message.payload as unknown as RoomSnapshot;
        this.snapshotCallbacks.forEach(cb => cb(snapshot));
        break;
      }
      default:
        this.messageCallbacks.forEach(cb => cb(message));
    }
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  sendInput(input: ClientInput): void {
    this.sendMessage({
      message_type: ClientMessageType.Input,
      payload: input as unknown as Record<string, unknown>,
    });
  }

  sendMessage(message: ClientMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  onSnapshot(callback: (snapshot: RoomSnapshot) => void): () => void {
    this.snapshotCallbacks.add(callback);
    return () => this.snapshotCallbacks.delete(callback);
  }

  onMessage(callback: (message: ServerMessage) => void): () => void {
    this.messageCallbacks.add(callback);
    return () => this.messageCallbacks.delete(callback);
  }

  onError(callback: (error: Error) => void): () => void {
    this.errorCallbacks.add(callback);
    return () => this.errorCallbacks.delete(callback);
  }

  onConnect(callback: () => void): () => void {
    this.connectCallbacks.add(callback);
    return () => this.connectCallbacks.delete(callback);
  }

  onDisconnect(callback: () => void): () => void {
    this.disconnectCallbacks.add(callback);
    return () => this.disconnectCallbacks.delete(callback);
  }

  requestStart(): void {
    this.sendMessage({ message_type: ClientMessageType.RequestStart, payload: {} });
  }

  setReady(ready: boolean): void {
    this.sendMessage({ message_type: ClientMessageType.Ready, payload: { ready } });
  }

  useSkill(skillId: string): void {
    this.sendMessage({ message_type: ClientMessageType.UseSkill, payload: { skill_id: skillId } });
  }

  mash(): void {
    this.sendMessage({ message_type: ClientMessageType.Mash, payload: {} });
  }

  haunt(): void {
    this.sendMessage({ message_type: ClientMessageType.Haunt, payload: {} });
  }
}

export function createFastAPITransport(config: TransportConfig): BMGameTransport {
  return new FastAPITransport(config);
}