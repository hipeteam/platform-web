/**
 * HappyClubLocalClient — Tier 1 Local/Bot mode client using CrossTabChannel + HostAuthoritativeRelay.
 * Provides the same interface as HappyClubRealtimeClient but runs locally without WebSocket.
 */

import { CrossTabChannel, type CrossTabInputPayload, getCrossTabChannel, disposeCrossTabChannel } from '../lib/CrossTabChannel';
import { HostAuthoritativeRelay, getHostAuthoritativeRelay, disposeHostAuthoritativeRelay } from '../lib/HostAuthoritativeRelay';
import type { HCGameMode, HCMapId, HCTeamId, HCPlushieId, HCSnapshotMessage } from '../types';
import type { HCPlushieAccessory } from '../theme';
import { PartyPhysicsEngine, type PhysicsGameState } from '../engine/partyPhysicsEngine';

export type HappyClubLocalStatus = 'idle' | 'connecting' | 'connected' | 'closed' | 'error';

export interface HappyClubLocalHandlers {
  onStatus?: (status: HappyClubLocalStatus, message?: string) => void;
  onSnapshot?: (snapshot: HCSnapshotMessage) => void;
  onError?: (code: string, message: string) => void;
  onHostChanged?: (isHost: boolean) => void;
}

export interface HappyClubLocalConfig {
  roomCode: string;
  mode: HCGameMode;
  mapId: HCMapId;
  maxRounds: number;
  players: Array<{
    id: string;
    name: string;
    plushieId: HCPlushieId;
    color: string | null;
    accessory: HCPlushieAccessory;
    teamId: HCTeamId;
    isHost: boolean;
    isLocal: boolean;
  }>;
  localPlayerId: string;
  localPlayerName: string;
  localPlayerPlushieId: HCPlushieId;
  localPlayerColor: string | null;
  localPlayerAccessory: HCPlushieAccessory;
  localPlayerTeamId: HCTeamId;
  isPartyCup: boolean;
}

const LOCAL_TICK_HZ = 30;
const LOCAL_DT = 1 / LOCAL_TICK_HZ;

export class HappyClubLocalClient {
  private status: HappyClubLocalStatus = 'idle';
  private handlers: HappyClubLocalHandlers;
  private crossTabChannel: CrossTabChannel;
  private hostRelay: HostAuthoritativeRelay;
  private physicsEngine: PartyPhysicsEngine | null = null;
  private config: HappyClubLocalConfig | null = null;
  private running = false;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private accumulator = 0;
  private localInputs: Map<string, CrossTabInputPayload> = new Map();
  private inputBuffer: Map<string, CrossTabInputPayload[]> = new Map();
  private snapshotInterval = 0;
  private lastSnapshotTick = 0;
  private playerId: string;
  private playerName: string;

  constructor(handlers: HappyClubLocalHandlers = {}) {
    this.handlers = handlers;
    this.crossTabChannel = getCrossTabChannel();
    this.hostRelay = getHostAuthoritativeRelay();
    this.playerId = '';
    this.playerName = '';
    
    // Set up cross-tab listeners for local client (non-host tabs)
    this.setupCrossTabListeners();
  }

  private setStatus(status: HappyClubLocalStatus, message?: string): void {
    this.status = status;
    this.handlers.onStatus?.(status, message);
  }

  /** Get current connection status. */
  getStatus(): HappyClubLocalStatus {
    return this.status;
  }

  /** Initialize and connect to local session. */
  async connect(config: HappyClubLocalConfig): Promise<void> {
    this.config = config;
    this.playerId = config.localPlayerId;
    this.playerName = config.localPlayerName;
    
    this.setStatus('connecting');
    
    // Initialize physics engine for local rendering
    this.physicsEngine = new PartyPhysicsEngine(
      config.mode,
      config.mapId,
      config.players.map((p) => ({
        id: p.id,
        name: p.name,
        plushieId: p.plushieId,
        color: p.color ?? '',
        accessory: p.accessory,
        teamId: p.teamId,
        isHost: p.isHost,
        isLocal: p.isLocal,
      })),
      config.localPlayerId,
      config.maxRounds
    );

    this.physicsEngine.setStateChangeCallback((state) => {
      const tick = this.physicsEngine?.getTick?.() ?? 0;
      this.handlers.onSnapshot?.(this.convertToSnapshotMessage(state, tick));
    });

    // Initialize host relay
    this.hostRelay.initialize({
      mode: config.mode,
      mapId: config.mapId,
      maxRounds: config.maxRounds,
      players: config.players,
      localPlayerId: config.localPlayerId,
      isPartyCup: config.isPartyCup,
      onStateChange: (state) => {
        const tick = this.physicsEngine?.getTick?.() ?? 0;
        this.handlers.onSnapshot?.(this.convertToSnapshotMessage(state, tick));
      },
      onSnapshot: (_snapshot) => {
        // Host broadcasts snapshot
      },
      onHostChanged: (isHost) => {
        this.handlers.onHostChanged?.(isHost);
      },
    });

    // Start host relay (will claim authority if needed)
    this.hostRelay.start();
    
    this.setStatus('connected');
    
    // Start local render loop
    this.running = true;
    this.lastTimestamp = performance.now();
    this.tick();
  }

  /** Send move input. */
  sendMove(dx: number, dy: number): void {
    const tick = this.physicsEngine?.getTick?.() ?? 0;
    this.setLocalInput({ 
      playerId: this.playerId, 
      tick,
      dx, 
      dy, 
      bump: false, 
      slap: false, 
      grab: false, 
      skill: false, 
      emote: 0,
      mash: false,
      haunt: false,
    });
  }

  /** Send action input. */
  sendAction(payload: { type: string; dx?: number; dy?: number; emoteIndex?: number }): void {
    const tick = this.physicsEngine?.getTick?.() ?? 0;
    const input: CrossTabInputPayload = {
      playerId: this.playerId,
      tick,
      dx: 0,
      dy: 0,
      bump: false,
      slap: false,
      grab: false,
      skill: false,
      emote: 0,
      mash: false,
      haunt: false,
    };
    
    if (payload.type === 'bump') {
      input.bump = true;
      input.dx = payload.dx ?? 0;
      input.dy = payload.dy ?? 0;
    } else if (payload.type === 'slap') {
      input.slap = true;
      input.dx = payload.dx ?? 0;
      input.dy = payload.dy ?? 0;
    } else if (payload.type === 'grab') {
      input.grab = true;
    } else if (payload.type === 'skill') {
      input.skill = true;
    } else if (payload.type === 'mash') {
      input.mash = true;
    } else if (payload.type === 'haunt') {
      input.haunt = true;
    } else if (payload.type === 'emote') {
      input.emote = payload.emoteIndex ?? 1;
    }
    this.setLocalInput(input);
  }

  /** Send sync request. */
  sendSync(): void {
    this.crossTabChannel.requestSync();
  }

  /** Disconnect from local session. */
  disconnect(): void {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.hostRelay.stop();
    this.physicsEngine?.dispose();
    this.setStatus('closed');
  }

  /** Set local player input and broadcast to other tabs. */
  private setLocalInput(input: CrossTabInputPayload): void {
    if (!this.config) return;
    
    const fullInput: CrossTabInputPayload = {
      ...input,
    };
    
    this.localInputs.set(this.playerId, fullInput);
    this.crossTabChannel.broadcastInput(fullInput);
  }

  /** Main local render loop. */
  private tick = (timestamp = performance.now()): void => {
    if (!this.running) return;

    const deltaTime = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    this.accumulator += deltaTime;

    // Process inputs at 30Hz
    while (this.accumulator >= LOCAL_DT) {
      this.processInputs();
      this.accumulator -= LOCAL_DT;
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  /** Process inputs for local physics step. */
  private processInputs(): void {
    if (!this.physicsEngine) return;

    // Collect inputs
    const inputs = new Map<string, { dx: number; dy: number; bump: boolean; slap: boolean; grab: boolean; skill: boolean; emote: number; mash: boolean; haunt: boolean }>();
    
    // Local inputs
    this.localInputs.forEach((input, playerId) => {
      inputs.set(playerId, {
        dx: input.dx,
        dy: input.dy,
        bump: input.bump,
        slap: input.slap,
        grab: input.grab,
        skill: input.skill,
        emote: input.emote,
        mash: input.mash,
        haunt: input.haunt ?? false,
      });
    });

    // Buffered remote inputs
    this.inputBuffer.forEach((buffer, playerId) => {
      if (buffer.length > 0) {
        const latest = buffer[buffer.length - 1];
        inputs.set(playerId, {
          dx: latest.dx,
          dy: latest.dy,
          bump: latest.bump,
          slap: latest.slap,
          grab: latest.grab,
          skill: latest.skill,
          emote: latest.emote,
          mash: latest.mash,
          haunt: latest.haunt ?? false,
        });
        this.inputBuffer.set(playerId, buffer.slice(-3));
      }
    });

    // Apply to physics engine
    inputs.forEach((input, playerId) => {
      this.physicsEngine?.setRemoteInput(playerId, {
        tick: this.physicsEngine.getTick?.() ?? 0,
        ...input,
      });
    });

    // Step physics
    this.physicsEngine.step(LOCAL_DT);
  }

  /** Set up cross-tab listeners for non-host tabs. */
  private setupCrossTabListeners(): void {
    // Listen for input from other tabs
    this.crossTabChannel.on('input', (payload: unknown, fromTabId: string) => {
      if (fromTabId === this.crossTabChannel.getTabId()) return;
      const input = payload as CrossTabInputPayload;
      this.inputBuffer.set(input.playerId, [...(this.inputBuffer.get(input.playerId) || []), input]);
    });

    // Listen for snapshots from host
    this.crossTabChannel.on('snapshot', (payload: unknown, fromTabId: string) => {
      if (fromTabId === this.crossTabChannel.getTabId()) return;
      // const snapshot = payload as { state: PhysicsGameState };
      // Update local physics engine state from host snapshot
      // This would require PartyPhysicsEngine to support state sync
    });

    // Listen for host changes
    this.crossTabChannel.on('host-claim', (payload: unknown, fromTabId: string) => {
      if (fromTabId === this.crossTabChannel.getTabId()) return;
      // Host changed, we might need to resync
    });

    this.crossTabChannel.on('host-yield', (_payload: unknown, fromTabId: string) => {
      if (fromTabId === this.crossTabChannel.getTabId()) return;
      // Previous host yielded
    });
  }

  /** Convert PhysicsGameState to HCSnapshotMessage format. */
  private convertToSnapshotMessage(state: PhysicsGameState, tick: number): HCSnapshotMessage {
    return {
      type: 'snapshot',
      protocol: 'happy-club.v2',
      tick,
      timestamp: Date.now(),
      state: {
        mode: state.mode,
        mapId: state.mapId,
        phase: state.phase,
        roundNumber: state.roundNumber,
        maxRounds: state.maxRounds,
        phaseEndsAt: state.phaseEndsAt,
        safeColor: state.safeColor,
        tileGrid: state.tileGrid,
        giantCandy: state.giantCandy,
        candyBases: state.candyBases,
        knockoutZone: state.knockoutZone,
        chaosCard: state.chaosCard,
        activeChaosCard: state.activeChaosCard,
        groundItems: state.groundItems,
        partyCupScores: Object.fromEntries(state.partyCupScores),
        partyCupRound: state.partyCupRound,
        players: Array.from(state.players.values()).map((p) => ({
          player_id: p.id,
          display_name: p.name,
          plushie_id: p.plushieId,
          color: p.color,
          accessory: p.accessory,
          team_id: p.teamId,
          x: p.x,
          y: p.y,
          vx: p.vx,
          vy: p.vy,
          score: p.score,
          stamina: p.stamina,
          actionState: p.actionState,
          heldItem: p.heldItem,
          connected: p.connected,
          squashY: p.squashY,
          mashRemaining: p.mashRemaining,
          mashPresses: p.mashPresses,
          mashRequired: p.mashRequired,
          carriedPlayerId: p.carriedPlayerId,
          itemUsesLeft: p.itemUsesLeft,
          eliminated: p.eliminated,
          hauntCooldown: p.hauntCooldown,
        })),
      },
    };
  }

  /** Clean up resources. */
  dispose(): void {
    this.disconnect();
    disposeHostAuthoritativeRelay();
    disposeCrossTabChannel();
  }
}

/** Create a local client for bot mode. */
export async function createLocalBotClient(
  roomCode: string,
  handlers: HappyClubLocalHandlers
): Promise<HappyClubLocalClient> {
  const client = new HappyClubLocalClient(handlers);
  
  // Default bot room config
  const config: HappyClubLocalConfig = {
    roomCode,
    mode: 'color_rush',
    mapId: 'gummy_spring_box',
    maxRounds: 6,
    players: [
      {
        id: 'player_1',
        name: 'Player 1',
        plushieId: 'bo',
        color: null,
        accessory: 'none',
        teamId: null,
        isHost: true,
        isLocal: true,
      },
      {
        id: 'bot_1',
        name: 'Bot 1',
        plushieId: 'miu',
        color: null,
        accessory: 'none',
        teamId: null,
        isHost: false,
        isLocal: false,
      },
      {
        id: 'bot_2',
        name: 'Bot 2',
        plushieId: 'mochi',
        color: null,
        accessory: 'none',
        teamId: null,
        isHost: false,
        isLocal: false,
      },
      {
        id: 'bot_3',
        name: 'Bot 3',
        plushieId: 'bep',
        color: null,
        accessory: 'none',
        teamId: null,
        isHost: false,
        isLocal: false,
      },
    ],
    localPlayerId: 'player_1',
    localPlayerName: 'Player 1',
    localPlayerPlushieId: 'bo',
    localPlayerColor: null,
    localPlayerAccessory: 'none',
    localPlayerTeamId: null,
    isPartyCup: false,
  };
  
  await client.connect(config);
  return client;
}