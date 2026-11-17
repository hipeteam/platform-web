import type { RoomSnapshot, ClientInput, ServerMessage, ClientMessage } from './protocol';

export interface BMGameTransport {
  connect(roomCode: string, playerName: string, plushieType: string, isGuest: boolean): Promise<void>;
  disconnect(): void;
  sendInput(input: ClientInput): void;
  sendMessage(message: ClientMessage): void;
  onSnapshot(callback: (snapshot: RoomSnapshot) => void): () => void;
  onMessage(callback: (message: ServerMessage) => void): () => void;
  onError(callback: (error: Error) => void): () => void;
  onConnect(callback: () => void): () => void;
  onDisconnect(callback: () => void): () => void;
  requestStart(): void;
  setReady(ready: boolean): void;
  useSkill(skillId: string): void;
  mash(): void;
  haunt(): void;
}

export interface TransportConfig {
  backendUrl: string;
  wsUrl: string;
  useRustBackend: boolean;
}

export type TransportFactory = (config: TransportConfig) => BMGameTransport;