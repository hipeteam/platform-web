/**
 * CrossTabChannel — BroadcastChannel-based communication for Tier 1 Local/Bot mode.
 * Enables multiple browser tabs to share game state and input for local multiplayer.
 */

export type CrossTabMessageType =
  | 'input'           // Player input from any tab
  | 'snapshot'        // Physics snapshot from host tab (30Hz)
  | 'host-claim'      // Tab claims host authority
  | 'host-yield'      // Host tab yields authority
  | 'player-join'     // New player joins (tab opens)
  | 'player-leave'    // Player leaves (tab closes)
  | 'sync-request'    // Request full state sync
  | 'sync-response'   // Full state response
  | 'vfx-trigger'     // VFX trigger (particles, chaos card effects)
  | 'chaos-card-draw'; // Chaos card drawn with full card data

export interface CrossTabMessage<T = unknown> {
  type: CrossTabMessageType;
  fromTabId: string;
  timestamp: number;
  payload: T;
}

export interface CrossTabInputPayload {
  playerId: string;
  tick: number;
  dx: number;
  dy: number;
  bump: boolean;
  slap: boolean;
  grab: boolean;
  skill: boolean;
  emote: number;
  mash: boolean;
  haunt?: boolean;
}

export interface CrossTabSnapshotPayload {
  tick: number;
  state: {
    mode: string;
    mapId: string;
    phase: string;
    roundNumber: number;
    maxRounds: number;
    phaseEndsAt: number;
    safeColor: string | null;
    tileGrid: string[][];
    players: Array<{
      id: string;
      name: string;
      x: number;
      y: number;
      vx: number;
      vy: number;
      score: number;
      connected: boolean;
      stamina: number;
      actionState: string;
      heldItem: string;
      plushieId: string;
      color: string | null;
      accessory: string;
      teamId: string | null;
    }>;
    giantCandy: { x: number; y: number; holderId: string | null } | null;
    candyBases: Array<{ teamId: string; x: number; y: number }>;
    knockoutZone: { minX: number; maxX: number; minY: number; maxY: number };
    chaosCard: string | null;
    activeChaosCard: {
      id: string;
      name: string;
      description: string;
      rarity: string;
      vfxKey: string;
      sfxKey: string;
      duration: number;
    } | null;
    partyCupScores: Record<string, number>;
    partyCupRound: number;
  };
}

export interface CrossTabHostClaimPayload {
  preferred: boolean; // true if this tab wants to be host
}

export interface CrossTabPlayerJoinPayload {
  playerId: string;
  name: string;
  plushieId: string;
  color: string | null;
  accessory: string;
  teamId: string | null;
  isLocal: boolean;
  isHost: boolean;
}

export interface CrossTabPlayerLeavePayload {
  playerId: string;
}

export interface CrossTabVFXPayload {
  type: 'confetti' | 'sparks' | 'pop' | 'hearts' | 'stars' | 'victory-stars';
  x: number;
  y: number;
  count: number;
  vfxKey?: string; // Chaos card VFX key
}

export interface CrossTabChaosCardDrawPayload {
  card: {
    id: string;
    name: string;
    description: string;
    rarity: string;
    vfxKey: string;
    sfxKey: string;
    duration: number;
  };
  targetPlayerIds?: string[];
}

const CHANNEL_NAME = 'bonkimals-localsession';

/** Generate a unique tab ID for this browser tab. */
function generateTabId(): string {
  return `tab_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export class CrossTabChannel {
  private channel: BroadcastChannel;
  private tabId: string;
  private listeners: Map<CrossTabMessageType, Set<(payload: unknown, fromTabId: string) => void>> = new Map();
  private isHost = false;
  private hostTabId: string | null = null;
  private pendingSync: Map<string, (payload: unknown) => void> = new Map();
  private messageId = 0;

  constructor() {
    this.tabId = generateTabId();
    this.channel = new BroadcastChannel(CHANNEL_NAME);
    this.channel.onmessage = (event) => this.handleMessage(event.data);
  }

  /** Get this tab's unique ID. */
  getTabId(): string {
    return this.tabId;
  }

  /** Check if this tab is currently the host. */
  isHostTab(): boolean {
    return this.isHost;
  }

  /** Get the current host tab ID. */
  getHostTabId(): string | null {
    return this.hostTabId;
  }

  /** Register a listener for a message type. */
  on<T>(type: CrossTabMessageType, handler: (payload: T, fromTabId: string) => void): () => void {
    const set = this.listeners.get(type) || new Set();
    set.add(handler as (payload: unknown, fromTabId: string) => void);
    this.listeners.set(type, set);
    return () => this.off(type, handler);
  }

  /** Remove a listener. */
  off<T>(type: CrossTabMessageType, handler: (payload: T, fromTabId: string) => void): void {
    const set = this.listeners.get(type);
    if (set) {
      set.delete(handler as (payload: unknown, fromTabId: string) => void);
    }
  }

  /** Send a message to all tabs (including self). */
  private send<T>(type: CrossTabMessageType, payload: T): void {
    const message: CrossTabMessage<T> = {
      type,
      fromTabId: this.tabId,
      timestamp: Date.now(),
      payload,
    };
    this.channel.postMessage(message);
  }

  /** Send a message to a specific tab (via broadcast with filter). */
  private sendTo<T>(targetTabId: string, type: CrossTabMessageType, payload: T): void {
    const message: CrossTabMessage<T> = {
      type,
      fromTabId: this.tabId,
      timestamp: Date.now(),
      payload,
    };
    // BroadcastChannel doesn't support direct messaging, so we include target in payload
    // The receiver will filter based on targetTabId in payload if needed
    this.channel.postMessage({ ...message, payload: { ...payload, _targetTabId: targetTabId } as T });
  }

  /** Handle incoming messages. */
  private handleMessage(message: CrossTabMessage): void {
    // Skip our own messages
    if (message.fromTabId === this.tabId) return;

    const { type, fromTabId, payload } = message;

    // Handle host authority messages
    if (type === 'host-claim') {
      const claimPayload = payload as CrossTabHostClaimPayload;
      if (claimPayload.preferred && !this.isHost) {
        // Yield if we were host
        if (this.isHost) {
          this.isHost = false;
          this.send('host-yield', {});
        }
      }
      // New host claimed
      this.hostTabId = fromTabId;
      this.isHost = fromTabId === this.tabId;
    } else if (type === 'host-yield') {
      if (this.hostTabId === fromTabId) {
        this.hostTabId = null;
      }
    }

    // Deliver to listeners
    const handlers = this.listeners.get(type);
    if (handlers) {
      handlers.forEach((handler) => handler(payload, fromTabId));
    }
  }

  /** Claim host authority (call when becoming host). */
  claimHost(preferred = true): void {
    this.isHost = true;
    this.hostTabId = this.tabId;
    this.send('host-claim', { preferred });
  }

  /** Yield host authority. */
  yieldHost(): void {
    if (this.isHost) {
      this.isHost = false;
      this.hostTabId = null;
      this.send('host-yield', {});
    }
  }

  /** Broadcast player input. */
  broadcastInput(input: CrossTabInputPayload): void {
    this.send('input', input);
  }

  /** Broadcast physics snapshot (host only). */
  broadcastSnapshot(snapshot: CrossTabSnapshotPayload): void {
    if (!this.isHost) return;
    this.send('snapshot', snapshot);
  }

  /** Notify others that a player joined. */
  broadcastPlayerJoin(payload: CrossTabPlayerJoinPayload): void {
    this.send('player-join', payload);
  }

  /** Notify others that a player left. */
  broadcastPlayerLeave(payload: CrossTabPlayerLeavePayload): void {
    this.send('player-leave', payload);
  }

  /** Broadcast VFX trigger to all tabs. */
  broadcastVFX(vfx: CrossTabVFXPayload): void {
    this.send('vfx-trigger', vfx);
  }

  /** Broadcast chaos card draw with full card data. */
  broadcastChaosCardDraw(card: CrossTabChaosCardDrawPayload): void {
    this.send('chaos-card-draw', card);
  }

  /** Request full state sync from host. */
  requestSync(): void {
    this.send('sync-request', { requestId: `${this.tabId}_${++this.messageId}` });
  }

  /** Respond to sync request (host only). */
  respondSync(requestId: string, state: CrossTabSnapshotPayload): void {
    if (!this.isHost) return;
    this.send('sync-response', { requestId, state });
  }

  /** Wait for sync response. */
  awaitSync(requestId: string, timeout = 2000): Promise<CrossTabSnapshotPayload> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingSync.delete(requestId);
        reject(new Error('Sync timeout'));
      }, timeout);

      this.pendingSync.set(requestId, (payload: unknown) => {
        clearTimeout(timer);
        const response = payload as { requestId: string; state: CrossTabSnapshotPayload };
        if (response.requestId === requestId) {
          this.pendingSync.delete(requestId);
          resolve(response.state);
        }
      });

      // Listen for sync-response
      const off = this.on('sync-response', (payload) => {
        const response = payload as { requestId: string; state: CrossTabSnapshotPayload };
        const handler = this.pendingSync.get(response.requestId);
        if (handler) {
          handler(payload);
        }
      });

      this.send('sync-request', { requestId });

      // Cleanup
      return () => off();
    });
  }

  /** Clean up the channel. */
  dispose(): void {
    if (this.isHost) {
      this.yieldHost();
    }
    this.channel.close();
    this.listeners.clear();
  }
}

/** Singleton instance for the session. */
let crossTabChannelInstance: CrossTabChannel | null = null;

export function getCrossTabChannel(): CrossTabChannel {
  if (!crossTabChannelInstance) {
    crossTabChannelInstance = new CrossTabChannel();
  }
  return crossTabChannelInstance;
}

export function disposeCrossTabChannel(): void {
  if (crossTabChannelInstance) {
    crossTabChannelInstance.dispose();
    crossTabChannelInstance = null;
  }
}