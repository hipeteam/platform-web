/**
 * HostAuthoritativeRelay — Runs 30Hz physics simulation on the host tab for Tier 1 Local/Bot mode.
 * Receives inputs from all tabs via CrossTabChannel, steps the physics engine, and broadcasts snapshots.
 */

import { PartyPhysicsEngine, type PhysicsGameState, type InputSnapshot } from '../engine/partyPhysicsEngine';
import { CrossTabChannel, type CrossTabInputPayload, type CrossTabSnapshotPayload, getCrossTabChannel } from './CrossTabChannel';
import type { HCGameMode, HCMapId, HCTeamId } from '../types';
import type { HCPlushieAccessory } from '../theme';

export interface HostRelayConfig {
  mode: HCGameMode;
  mapId: HCMapId;
  maxRounds: number;
  players: Array<{
    id: string;
    name: string;
    plushieId: string;
    color: string | null;
    accessory: HCPlushieAccessory;
    teamId: HCTeamId;
    isHost: boolean;
    isLocal: boolean;
  }>;
  localPlayerId: string;
  isPartyCup: boolean;
  onStateChange?: (state: PhysicsGameState) => void;
  onSnapshot?: (snapshot: CrossTabSnapshotPayload) => void;
  onHostChanged?: (isHost: boolean) => void;
}

const PHYSICS_TICK_HZ = 30; // 30Hz for host authoritative simulation
const PHYSICS_DT = 1 / PHYSICS_TICK_HZ;

export class HostAuthoritativeRelay {
  private physicsEngine: PartyPhysicsEngine | null = null;
  private crossTabChannel: CrossTabChannel;
  private config: HostRelayConfig | null = null;
  private running = false;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private accumulator = 0;
  private localInputs: Map<string, CrossTabInputPayload> = new Map();
  private inputBuffer: Map<string, CrossTabInputPayload[]> = new Map();
  private isHost = false;
  private hostCheckInterval: number | null = null;
  private snapshotInterval = 0;
  private lastSnapshotTick = 0;
  private tabId: string;
  private lastActiveChaosCardId: string | null = null;

  constructor() {
    this.crossTabChannel = getCrossTabChannel();
    this.tabId = this.crossTabChannel.getTabId();
    this.setupCrossTabListeners();
  }

  /** Initialize the relay with game configuration. */
  initialize(config: HostRelayConfig): void {
    this.config = config;
    
    // Create physics engine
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

    // Set up physics engine callbacks
    this.physicsEngine.setStateChangeCallback((state) => {
      this.config?.onStateChange?.(state);
      
      // Detect new chaos card draw and broadcast VFX
      if (this.isHost && state.activeChaosCard && state.activeChaosCard.id !== this.lastActiveChaosCardId) {
        this.lastActiveChaosCardId = state.activeChaosCard.id;
        this.broadcastChaosCardVFX(state.activeChaosCard);
      } else if (!state.activeChaosCard) {
        this.lastActiveChaosCardId = null;
      }
    });

    this.snapshotInterval = Math.round(60 / PHYSICS_TICK_HZ); // snapshot every 2 physics ticks = 15Hz
  }

  /** Broadcast chaos card VFX to all tabs. */
  private broadcastChaosCardVFX(card: { id: string; name: string; description: string; rarity: string; vfxKey: string; sfxKey: string; duration: number }): void {
    this.crossTabChannel.broadcastChaosCardDraw({
      card: {
        id: card.id,
        name: card.name,
        description: card.description,
        rarity: card.rarity,
        vfxKey: card.vfxKey,
        sfxKey: card.sfxKey,
        duration: card.duration,
      },
    });
  }

  /** Start the host relay (claim authority and begin simulation). */
  start(): void {
    if (this.running) return;
    this.running = true;
    
    // Claim host authority
    this.claimHostAuthority();
    
    // Start the simulation loop
    this.lastTimestamp = performance.now();
    this.tick();
  }

  /** Stop the relay and yield authority. */
  stop(): void {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.yieldHostAuthority();
    
    if (this.hostCheckInterval) {
      clearInterval(this.hostCheckInterval);
      this.hostCheckInterval = null;
    }
  }

  /** Set local player input (called from the local tab's input handler). */
  setLocalInput(input: Omit<CrossTabInputPayload, 'playerId' | 'tick'>): void {
    if (!this.config) return;
    const playerId = this.config.localPlayerId;
    const tick = this.physicsEngine?.getTick?.() ?? 0;
    
    const fullInput: CrossTabInputPayload = {
      playerId,
      tick,
      ...input,
    };
    
    this.localInputs.set(playerId, fullInput);
    
    // Broadcast to other tabs
    this.crossTabChannel.broadcastInput(fullInput);
  }

  /** Get current physics engine for debugging. */
  getPhysicsEngine(): PartyPhysicsEngine | null {
    return this.physicsEngine;
  }

  /** Check if this tab is the host. */
  getIsHost(): boolean {
    return this.isHost;
  }

  /** Claim host authority. */
  private claimHostAuthority(): void {
    if (this.isHost) return;
    this.isHost = true;
    this.crossTabChannel.claimHost(true);
    this.config?.onHostChanged?.(true);
    
    // Start host check interval to detect if we lost authority
    this.hostCheckInterval = window.setInterval(() => {
      if (!this.crossTabChannel.isHostTab()) {
        this.lostHostAuthority();
      }
    }, 1000);
  }

  /** Yield host authority. */
  private yieldHostAuthority(): void {
    if (!this.isHost) return;
    this.isHost = false;
    this.crossTabChannel.yieldHost();
    this.config?.onHostChanged?.(false);
    
    if (this.hostCheckInterval) {
      clearInterval(this.hostCheckInterval);
      this.hostCheckInterval = null;
    }
  }

  /** Handle loss of host authority. */
  private lostHostAuthority(): void {
    this.yieldHostAuthority();
    // Request sync from new host
    this.crossTabChannel.requestSync();
  }

  /** Set up cross-tab channel listeners. */
  private setupCrossTabListeners(): void {
    // Listen for input from other tabs
    this.crossTabChannel.on('input', (payload: unknown, fromTabId: string) => {
      const input = payload as CrossTabInputPayload;
      // Don't process our own inputs (we already have them in localInputs)
      if (fromTabId !== this.tabId) {
        this.inputBuffer.set(input.playerId, [...(this.inputBuffer.get(input.playerId) || []), input]);
      }
    });

    // Listen for host claims
    this.crossTabChannel.on('host-claim', (payload: unknown, fromTabId: string) => {
      const claim = payload as { preferred: boolean };
      if (claim.preferred && fromTabId !== this.tabId) {
        // Another tab wants to be host
        if (this.isHost) {
          // We yield if the other tab prefers host
          this.yieldHostAuthority();
        }
      }
    });

    // Listen for host yield
    this.crossTabChannel.on('host-yield', (_payload: unknown, fromTabId: string) => {
      if (this.isHost && fromTabId === this.tabId) {
        // We yielded, check if we should reclaim
      } else if (!this.isHost && fromTabId !== this.tabId) {
        // Previous host yielded, we might become host
        this.claimHostAuthority();
      }
    });

    // Listen for sync requests (host only)
    this.crossTabChannel.on('sync-request', (payload: unknown, fromTabId: string) => {
      if (!this.isHost) return;
      const request = payload as { requestId: string };
      this.sendSyncResponse(request.requestId, fromTabId);
    });

    // Listen for sync responses
    this.crossTabChannel.on('sync-response', (payload: unknown, _fromTabId: string) => {
      if (this.isHost) return; // Only clients handle sync responses
      const response = payload as { requestId: string; state: CrossTabSnapshotPayload };
      // Apply the synced state
      this.applySyncedState(response.state);
    });

    // Listen for player join/leave
    this.crossTabChannel.on('player-join', (payload: unknown) => {
      const join = payload as {
        playerId: string;
        name: string;
        plushieId: string;
        color: string | null;
        accessory: HCPlushieAccessory;
        teamId: HCTeamId;
        isLocal: boolean;
        isHost: boolean;
      };
      // Add player to physics engine if not local
      if (!join.isLocal && this.physicsEngine) {
        // Note: PartyPhysicsEngine doesn't have dynamic player addition yet
        // This would need to be implemented for full multi-tab support
      }
    });

    this.crossTabChannel.on('player-leave', (_payload: unknown) => {
      // const leave = payload as { playerId: string };
      // Mark player as disconnected
      if (this.physicsEngine) {
        // Would need implementation in PartyPhysicsEngine
      }
    });
  }

  /** Main simulation loop (runs at display refresh rate, steps physics at 30Hz). */
  private tick = (timestamp = performance.now()): void => {
    if (!this.running) return;

    const deltaTime = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    this.accumulator += deltaTime;

    // Step physics at fixed 30Hz
    while (this.accumulator >= PHYSICS_DT) {
      this.physicsStep();
      this.accumulator -= PHYSICS_DT;
    }

    // Send snapshots at interval (15Hz = every 2 physics ticks)
    if (this.isHost && this.physicsEngine) {
      const currentTick = this.physicsEngine.getTick?.() ?? 0;
      if (currentTick - this.lastSnapshotTick >= this.snapshotInterval) {
        this.lastSnapshotTick = currentTick;
        this.broadcastSnapshot();
      }
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  /** Single physics step — process inputs and advance simulation. */
  private physicsStep(): void {
    if (!this.physicsEngine || !this.config) return;

    // Collect inputs for this tick
    const inputs = new Map<string, InputSnapshot>();
    
    // Add local inputs
    this.localInputs.forEach((input, playerId) => {
      inputs.set(playerId, {
        tick: input.tick,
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

    // Add buffered remote inputs
    this.inputBuffer.forEach((buffer, playerId) => {
      if (buffer.length > 0) {
        // Use the latest input for this player
        const latest = buffer[buffer.length - 1];
        inputs.set(playerId, {
          tick: latest.tick,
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
        // Clear processed inputs (keep last few for interpolation)
        this.inputBuffer.set(playerId, buffer.slice(-3));
      }
    });

    // Apply inputs to physics engine
    inputs.forEach((input, playerId) => {
      this.physicsEngine?.setRemoteInput(playerId, input);
    });

    // Step the physics engine
    this.physicsEngine.step(PHYSICS_DT);
  };

  /** Broadcast current state as snapshot to all tabs. */
  private broadcastSnapshot(): void {
    if (!this.physicsEngine || !this.isHost) return;

    const state = this.physicsEngine.getState?.();
    if (!state) return;

    const currentTick = this.physicsEngine.getTick?.() ?? 0;

    const snapshot: CrossTabSnapshotPayload = {
      tick: currentTick,
      state: {
        mode: state.mode,
        mapId: state.mapId,
        phase: state.phase,
        roundNumber: state.roundNumber,
        maxRounds: state.maxRounds,
        phaseEndsAt: state.phaseEndsAt,
        safeColor: state.safeColor,
        tileGrid: state.tileGrid,
        players: Array.from(state.players.values()).map((p) => ({
          id: p.id,
          name: p.name,
          x: p.x,
          y: p.y,
          vx: p.vx,
          vy: p.vy,
          score: p.score,
          connected: p.connected,
          stamina: p.stamina,
          actionState: p.actionState,
          heldItem: p.heldItem,
          plushieId: p.plushieId,
          color: p.color,
          accessory: p.accessory,
          teamId: p.teamId,
        })),
        giantCandy: state.giantCandy,
        candyBases: state.candyBases.map((b) => ({
          teamId: b.teamId ?? '',
          x: b.x,
          y: b.y,
        })),
        knockoutZone: state.knockoutZone,
        chaosCard: state.chaosCard,
        activeChaosCard: state.activeChaosCard
          ? {
              id: state.activeChaosCard.id,
              name: state.activeChaosCard.name,
              description: state.activeChaosCard.description,
              rarity: state.activeChaosCard.rarity,
              vfxKey: state.activeChaosCard.vfxKey,
              sfxKey: state.activeChaosCard.sfxKey,
              duration: state.activeChaosCard.duration,
            }
          : null,
        partyCupScores: Object.fromEntries(state.partyCupScores),
        partyCupRound: state.partyCupRound,
      },
    };

    this.crossTabChannel.broadcastSnapshot(snapshot);
    this.config?.onSnapshot?.(snapshot);
  }

  /** Send sync response to requesting tab. */
  private sendSyncResponse(requestId: string, _targetTabId: string): void {
    if (!this.physicsEngine) return;

    const state = this.physicsEngine.getState?.();
    if (!state) return;

    const currentTick = this.physicsEngine.getTick?.() ?? 0;

    const snapshot: CrossTabSnapshotPayload = {
      tick: currentTick,
      state: {
        mode: state.mode,
        mapId: state.mapId,
        phase: state.phase,
        roundNumber: state.roundNumber,
        maxRounds: state.maxRounds,
        phaseEndsAt: state.phaseEndsAt,
        safeColor: state.safeColor,
        tileGrid: state.tileGrid,
        players: Array.from(state.players.values()).map((p) => ({
          id: p.id,
          name: p.name,
          x: p.x,
          y: p.y,
          vx: p.vx,
          vy: p.vy,
          score: p.score,
          connected: p.connected,
          stamina: p.stamina,
          actionState: p.actionState,
          heldItem: p.heldItem,
          plushieId: p.plushieId,
          color: p.color,
          accessory: p.accessory,
          teamId: p.teamId,
        })),
        giantCandy: state.giantCandy,
        candyBases: state.candyBases.map((b) => ({
          teamId: b.teamId ?? '',
          x: b.x,
          y: b.y,
        })),
        knockoutZone: state.knockoutZone,
        chaosCard: state.chaosCard,
        activeChaosCard: state.activeChaosCard
          ? {
              id: state.activeChaosCard.id,
              name: state.activeChaosCard.name,
              description: state.activeChaosCard.description,
              rarity: state.activeChaosCard.rarity,
              vfxKey: state.activeChaosCard.vfxKey,
              sfxKey: state.activeChaosCard.sfxKey,
              duration: state.activeChaosCard.duration,
            }
          : null,
        partyCupScores: Object.fromEntries(state.partyCupScores),
        partyCupRound: state.partyCupRound,
      },
    };

    this.crossTabChannel.respondSync(requestId, snapshot);
  }

  /** Apply synced state from host. */
  private applySyncedState(_snapshot: CrossTabSnapshotPayload): void {
    if (!this.physicsEngine) return;
    
    // This would require PartyPhysicsEngine to have a method to set state from snapshot
    // For now, we'll rely on the stateChange callback to update the UI
    // A full implementation would need: this.physicsEngine.setState(snapshot.state);
  }

  /** Clean up resources. */
  dispose(): void {
    this.stop();
    this.physicsEngine?.dispose();
    this.physicsEngine = null;
    this.config = null;
  }
}

/** Singleton instance for the session. */
let hostRelayInstance: HostAuthoritativeRelay | null = null;

export function getHostAuthoritativeRelay(): HostAuthoritativeRelay {
  if (!hostRelayInstance) {
    hostRelayInstance = new HostAuthoritativeRelay();
  }
  return hostRelayInstance;
}

export function disposeHostAuthoritativeRelay(): void {
  if (hostRelayInstance) {
    hostRelayInstance.dispose();
    hostRelayInstance = null;
  }
}