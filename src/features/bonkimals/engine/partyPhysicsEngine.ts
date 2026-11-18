// Party Physics Engine — 60Hz fixed-timestep client-side simulation
// Supports Color Rush, Plushie Knockout, Gummy Candy Rush + Party Cup rotation
// Run in requestAnimationFrame with exponential interpolation for 60fps smooth rendering

import type {
  HCGameMode,
  HCMapId,
  HCTeamId,
  HCSnapshotMessage,
  HCGroundItemKind,
  HCHeldItemKind,
} from '../types';
import type { HCPlushieAccessory } from '../theme';
import { ChaosDeck } from './chaos/ChaosDeck';
import type { HCChaosCard } from './chaos/chaosCards';

export type { HCGroundItemKind, HCHeldItemKind };

export const ALL_GROUND_ITEM_KINDS: readonly HCGroundItemKind[] = [
  'toy_hammer',
  'lollipop_bat',
  'plastic_shovel',
  'frying_pan',
  'racket',
  'sticky_plunger',
  'freeze_gun',
  'taser_gun',
  'plunger_crossbow',
  'water_blaster',
  'bomb',
  'banana',
  'water_balloon',
];

const MELEE_WEAPON_SPECS: Partial<Record<HCGroundItemKind, { uses: number; force: number; dizzy: number }>> = {
  toy_hammer: { uses: 3, force: 4.5, dizzy: 1.4 },
  lollipop_bat: { uses: 4, force: 4.2, dizzy: 1.3 },
  plastic_shovel: { uses: 4, force: 3.8, dizzy: 1.1 },
  frying_pan: { uses: 4, force: 4.0, dizzy: 1.8 },
  racket: { uses: 5, force: 4.3, dizzy: 1.2 },
  sticky_plunger: { uses: 4, force: 3.2, dizzy: 1.1 },
};

const GADGET_WEAPON_SPECS: Partial<Record<HCGroundItemKind, { uses: number; range: number; force: number; dizzy: number }>> = {
  freeze_gun: { uses: 3, range: 6.5, force: 0.5, dizzy: 2.5 },
  taser_gun: { uses: 3, range: 5.5, force: 1.2, dizzy: 2.2 },
  plunger_crossbow: { uses: 4, range: 6.0, force: -5.5, dizzy: 1.0 },
  water_blaster: { uses: 6, range: 5.0, force: 5.5, dizzy: 0.8 },
};

// Physics constants
const PHYSICS_TICK_HZ = 60;
const PHYSICS_DT = 1 / PHYSICS_TICK_HZ;
const WORLD_WIDTH = 12;
const WORLD_HEIGHT = 8;

// Player physics constants
const PLAYER_RADIUS = 0.4;
const PLAYER_MAX_SPEED = 3.5;
const PLAYER_DAMPING = 0.92;
const BUMP_IMPULSE = 8.5;
const GRAB_RANGE = 0.8;
const KNOCKOUT_EDGE_MARGIN = 0.5;
const THROW_IMPULSE = 10.5;
const THROW_LIFT = 4.2;
const GRAVITY = 9.8;
// Ghost spectator haunt tuning (Phase 3.2).
const HAUNT_COOLDOWN_S = 5.0;
const BANANA_SLIP_S = 1.2;

// Stamina constants (from types)
const STAMINA_MAX = 100;
const STAMINA_COST_BUMP = 35;
const STAMINA_COST_SLAP = 20;
const STAMINA_COST_GRAB_PER_S = 12;
const STAMINA_COST_LEDGE_PER_S = 12;
const STAMINA_REGEN_PER_S = 28;

// Map-specific physics modifiers
export interface MapPhysicsConfig {
  gravity?: number;
  friction?: number;
  windForce?: { x: number; y: number; interval: number };
  conveyorBelts?: Array<{ x: number; y: number; w: number; h: number; vx: number; vy: number }>;
  hazards?: Array<{ x: number; y: number; radius: number; damage: number; knockback: number }>;
  movingPlatforms?: Array<{ x: number; y: number; w: number; h: number; path: Array<{ x: number; y: number }>; speed: number }>;
}

const MAP_CONFIGS: Record<HCMapId, MapPhysicsConfig> = {
  gummy_spring_box: {
    // Color Rush: Spring bumpers on certain tiles
    hazards: [
      { x: 3, y: 2, radius: 0.6, damage: 0, knockback: 4 },
      { x: 8, y: 5, radius: 0.6, damage: 0, knockback: 4 },
    ],
  },
  tet_candy_tray: {
    // Color Rush: Lotus bumpers that push players
    hazards: [
      { x: 6, y: 4, radius: 0.8, damage: 0, knockback: 3 },
    ],
    conveyorBelts: [
      { x: 0, y: 0, w: 12, h: 1, vx: 0.3, vy: 0 },
      { x: 0, y: 7, w: 12, h: 1, vx: -0.3, vy: 0 },
    ],
  },
  steaming_dimsum_table: {
    // Plushie Knockout: Steam pillars knock players
    hazards: [
      { x: 2, y: 2, radius: 0.5, damage: 0, knockback: 5 },
      { x: 10, y: 2, radius: 0.5, damage: 0, knockback: 5 },
      { x: 2, y: 6, radius: 0.5, damage: 0, knockback: 5 },
      { x: 10, y: 6, radius: 0.5, damage: 0, knockback: 5 },
    ],
    movingPlatforms: [
      { x: 5, y: 4, w: 2, h: 1, path: [{ x: 5, y: 4 }, { x: 7, y: 4 }], speed: 0.8 },
    ],
  },
  floating_ducky_tub: {
    // Plushie Knockout: Tilted floor with waves
    gravity: 0.15, // slight slide toward center
    windForce: { x: 0.3, y: 0, interval: 3 }, // periodic wave push
  },
  boba_milk_tea_factory: {
    // Gummy Candy Rush: Syrup puddles slow, pearls bounce
    hazards: [
      { x: 4, y: 3, radius: 1, damage: 0, knockback: 0 }, // syrup puddle (slow)
      { x: 8, y: 5, radius: 1, damage: 0, knockback: 0 },
    ],
    conveyorBelts: [
      { x: 6, y: 0, w: 1, h: 8, vx: 0, vy: 0.4 }, // vertical conveyor
    ],
  },
  toy_train_station: {
    // Gummy Candy Rush: Train cuts through
    movingPlatforms: [
      { x: 0, y: 4, w: 3, h: 1, path: [{ x: -3, y: 4 }, { x: 15, y: 4 }], speed: 2.5 },
    ],
    hazards: [
      { x: 6, y: 4, radius: 1.5, damage: 10, knockback: 8 }, // train hitbox
    ],
  },
  velvet_valley: {
    friction: 0.72,
    conveyorBelts: [
      { x: 2, y: 0, w: 2, h: 1, vx: 0.4, vy: 0 },
      { x: 8, y: 7, w: 2, h: 1, vx: -0.4, vy: 0 },
    ],
  },
  sweet_canyon: {
    hazards: [
      { x: 5.5, y: 1.5, radius: 0.6, damage: 0, knockback: 3 },
      { x: 5.5, y: 6.5, radius: 0.6, damage: 0, knockback: 3 },
    ],
  },
  marshmallow_maze: {
    hazards: [
      { x: 5.5, y: 2.5, radius: 0.55, damage: 0, knockback: 4 },
      { x: 5.5, y: 5.5, radius: 0.55, damage: 0, knockback: 4 },
    ],
  },
  gummy_plains: {},
  cotton_peaks: {
    gravity: 0.92,
    windForce: { x: 0.25, y: 0, interval: 4 },
  },
  bouncy_arena: {
    hazards: [
      { x: 4, y: 2, radius: 0.5, damage: 0, knockback: 6 },
      { x: 8, y: 6, radius: 0.5, damage: 0, knockback: 6 },
    ],
  },
};

// Player state for physics simulation
export interface PhysicsPlayerState {
  id: string;
  name: string;
  plushieId: string;
  color: string;
  accessory: HCPlushieAccessory;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  stamina: number;
  actionState: 'idle' | 'dash' | 'slap' | 'grab' | 'throw' | 'stunned' | 'exhausted' | 'ledge_grab';
  heldItem: HCHeldItemKind;
  dizzyUntil: number;
  teamId: HCTeamId;
  score: number;
  safeRounds: number;
  connected: boolean;
  isHost: boolean;
  isLocal: boolean;
  input: { dx: number; dy: number; bump: boolean; slap: boolean; grab: boolean; skill: boolean; emote: number; mash: boolean; haunt: boolean };
  // Animation state
  animTime: number;
  animState: string;
  squashY: number;
  // Hitstop remaining seconds — skip physics while > 0
  hitstopRemaining: number;
  // Camera impulse magnitude for this player's last impact
  cameraImpulse: number;
  // === Grab → Carry → Throw & Active Mash ===
  // Player this player is currently carrying (null when not carrying anyone).
  carriedPlayerId: string | null;
  // Active Mash: when > 0 this player is mashing to escape a stun/grab.
  mashRemaining: number;
  mashPresses: number;
  mashRequired: number;
  // Brief post-stun invulnerability window so mash escapes are not instantly re-grabbed.
  mashEscapeGrace: number;
  // Item usage bookkeeping (toy_hammer charges, bomb fuse).
  itemUsesLeft: number;
  itemFuse: number;
  // === Ghost Toy / Spectator Haunt (Phase 3.2) ===
  // True once this player is knocked out of Plushie Knockout / Gummy Candy Rush.
  // Eliminated players become ghost toys that can haunt the living from the sidelines.
  eliminated: boolean;
  // Cooldown (seconds) until this ghost can haunt again.
  hauntCooldown: number;
}

// Game state
export interface PhysicsGameState {
  mode: HCGameMode | 'party_cup';
  mapId: HCMapId;
  phase: 'WAITING' | 'COUNTDOWN' | 'ANNOUNCE' | 'SCRAMBLE' | 'RESOLVE' | 'INTER_ROUND' | 'FINISHED' | 'CANCELLED';
  roundNumber: number;
  maxRounds: number;
  phaseEndsAt: number;
  safeColor: string | null;
  tileGrid: string[][];
  players: Map<string, PhysicsPlayerState>;
  giantCandy: { x: number; y: number; holderId: string | null } | null;
  candyBases: { teamId: HCTeamId; x: number; y: number }[];
  knockoutZone: { minX: number; maxX: number; minY: number; maxY: number };
  chaosCard: string | null;
  chaosCardEndsAt: number;
  // Chaos Card System (engine/chaos) — deck-driven card + active modifiers.
  chaosDeck: ChaosDeck | null;
  activeChaosCard: HCChaosCard | null;
  activeChaosEndsAt: number;
  chaosDrawAtTick: number;
  // Ground items (12 weapons + traps/throwables) that players can pick up.
  groundItems: Array<{
    id: string;
    kind: HCGroundItemKind;
    x: number;
    y: number;
    vz: number;
    z: number;
    vx: number;
    vy: number;
    fuse: number;
  }>;
  nextItemSpawnAtTick: number;
  nextGroundItemId: number;
  partyCupScores: Map<string, number>;
  partyCupRound: number;
}

// Input snapshot for reconciliation
export interface InputSnapshot {
  tick: number;
  dx: number;
  dy: number;
  bump: boolean;
  slap: boolean;
  grab: boolean;
  skill: boolean;
  emote: number;
  mash: boolean;
  haunt: boolean;
}

/**
 * Party Physics Engine — 60Hz fixed timestep
 * Handles all 3 game modes + Party Cup rotation
 */
export class PartyPhysicsEngine {
  private state: PhysicsGameState;
  private accumulator = 0;
  private lastTimestamp = 0;
  private tick = 0;
  private inputBuffer: Map<string, InputSnapshot[]> = new Map();
  private pendingInputs: Map<string, InputSnapshot> = new Map();
  private onStateChange: ((state: PhysicsGameState) => void) | null = null;
  private onSnapshot: ((snapshot: HCSnapshotMessage) => void) | null = null;
  private snapshotInterval = 0;
  private lastSnapshotTick = 0;
  private localPlayerId: string | null = null;

  constructor(
    mode: HCGameMode,
    mapId: HCMapId,
    players: Array<{ id: string; name: string; plushieId: string; color: string; accessory: HCPlushieAccessory; teamId: HCTeamId; isHost: boolean; isLocal: boolean }>,
    localPlayerId: string,
    maxRounds = 6
  ) {
    this.localPlayerId = localPlayerId;
    
    // Initialize players
    const playerMap = new Map<string, PhysicsPlayerState>();
    const partyCupScores = new Map<string, number>();
    
    players.forEach((p, i) => {
      const spawnX = 2 + (i % 4) * 2.5;
      const spawnY = 2 + Math.floor(i / 4) * 3;
      
      playerMap.set(p.id, {
        id: p.id,
        name: p.name,
        plushieId: p.plushieId,
        color: p.color,
        accessory: p.accessory,
        x: spawnX,
        y: spawnY,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: 0,
        stamina: STAMINA_MAX,
        actionState: 'idle',
        heldItem: 'none',
        dizzyUntil: 0,
        teamId: p.teamId,
        score: 0,
        safeRounds: 0,
        connected: true,
        isHost: p.isHost,
        isLocal: p.isLocal,
        input: { dx: 0, dy: 0, bump: false, slap: false, grab: false, skill: false, emote: 0, mash: false, haunt: false },
        animTime: 0,
        animState: 'idle',
        squashY: 1,
        hitstopRemaining: 0,
        cameraImpulse: 0,
        carriedPlayerId: null,
        mashRemaining: 0,
        mashPresses: 0,
        mashRequired: 12,
        mashEscapeGrace: 0,
        itemUsesLeft: 0,
        itemFuse: 0,
        eliminated: false,
        hauntCooldown: 0,
      });
      partyCupScores.set(p.id, 0);
    });

    // Determine knockout zone based on map
    const knockoutZone = this.getKnockoutZone(mapId);
    
    // Initialize candy bases for Gummy Candy Rush
    const candyBases = this.getCandyBases(mapId);

    this.state = {
      mode,
      mapId,
      phase: 'WAITING',
      roundNumber: 0,
      maxRounds,
      phaseEndsAt: 0,
      safeColor: null,
      tileGrid: this.generateTileGrid(mode),
      players: playerMap,
      giantCandy: { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2, holderId: null },
      candyBases,
      knockoutZone,
      chaosCard: null,
      chaosCardEndsAt: 0,
      chaosDeck: new ChaosDeck(),
      activeChaosCard: null,
      activeChaosEndsAt: 0,
      chaosDrawAtTick: 0,
      groundItems: [],
      nextItemSpawnAtTick: 0,
      nextGroundItemId: 1,
      partyCupScores,
      partyCupRound: 0,
    };

    this.inputBuffer.set(localPlayerId, []);
  }

  private getKnockoutZone(mapId: HCMapId): { minX: number; maxX: number; minY: number; maxY: number } {
    switch (mapId) {
      case 'steaming_dimsum_table':
        return { minX: 1, maxX: 11, minY: 1, maxY: 7 };
      case 'floating_ducky_tub':
        return { minX: 1.5, maxX: 10.5, minY: 1.5, maxY: 6.5 };
      default:
        return { minX: KNOCKOUT_EDGE_MARGIN, maxX: WORLD_WIDTH - KNOCKOUT_EDGE_MARGIN, minY: KNOCKOUT_EDGE_MARGIN, maxY: WORLD_HEIGHT - KNOCKOUT_EDGE_MARGIN };
    }
  }

  private getCandyBases(mapId: HCMapId): Array<{ teamId: HCTeamId; x: number; y: number }> {
    const bases: Array<{ teamId: HCTeamId; x: number; y: number }> = [];
    const teams: HCTeamId[] = ['red', 'blue', 'green', 'yellow'];
    
    switch (mapId) {
      case 'boba_milk_tea_factory':
        bases.push({ teamId: 'red', x: 1, y: 1 });
        bases.push({ teamId: 'blue', x: WORLD_WIDTH - 1, y: 1 });
        bases.push({ teamId: 'green', x: 1, y: WORLD_HEIGHT - 1 });
        bases.push({ teamId: 'yellow', x: WORLD_WIDTH - 1, y: WORLD_HEIGHT - 1 });
        break;
      case 'toy_train_station':
        bases.push({ teamId: 'red', x: 1, y: WORLD_HEIGHT / 2 });
        bases.push({ teamId: 'blue', x: WORLD_WIDTH - 1, y: WORLD_HEIGHT / 2 });
        break;
      default:
        teams.forEach((team, i) => {
          const angle = (i / teams.length) * Math.PI * 2;
          bases.push({
            teamId: team,
            x: WORLD_WIDTH / 2 + Math.cos(angle) * 4,
            y: WORLD_HEIGHT / 2 + Math.sin(angle) * 3,
          });
        });
    }
    return bases;
  }

  private generateTileGrid(_mode: HCGameMode): string[][] {
    const colors = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];
    const grid: string[][] = [];
    for (let y = 0; y < WORLD_HEIGHT; y++) {
      const row: string[] = [];
      for (let x = 0; x < WORLD_WIDTH; x++) {
        row.push(colors[Math.floor(Math.random() * colors.length)]);
      }
      grid.push(row);
    }
    return grid;
  }

  public setStateChangeCallback(cb: (state: PhysicsGameState) => void) {
    this.onStateChange = cb;
  }

  public setSnapshotCallback(cb: (snapshot: HCSnapshotMessage) => void, intervalHz = 20) {
    this.onSnapshot = cb;
    this.snapshotInterval = PHYSICS_TICK_HZ / intervalHz;
  }

  public setLocalInput(input: { dx: number; dy: number; bump: boolean; slap: boolean; grab: boolean; skill: boolean; emote: number; mash?: boolean; haunt?: boolean }) {
    if (!this.localPlayerId) return;
    this.pendingInputs.set(this.localPlayerId, {
      tick: this.tick,
      ...input,
      mash: input.mash ?? false,
      haunt: input.haunt ?? false,
    });
  }

  public setRemoteInput(playerId: string, input: InputSnapshot) {
    const buffer = this.inputBuffer.get(playerId) || [];
    buffer.push(input);
    // Keep last 120 ticks (2 seconds) of input history
    if (buffer.length > 120) buffer.shift();
    this.inputBuffer.set(playerId, buffer);
  }

  public startMatch() {
    this.state.phase = 'COUNTDOWN';
    this.state.roundNumber = 1;
    this.state.phaseEndsAt = this.tick + 3 * PHYSICS_TICK_HZ; // 3 seconds
    this.state.tileGrid = this.generateTileGrid(this.getCurrentSubMode());
    this.state.safeColor = this.pickSafeColor();
    // Schedule the first chaos draw ~12s into the match and the first item spawn ~8s in.
    this.state.chaosDrawAtTick = this.tick + 12 * PHYSICS_TICK_HZ;
    this.state.nextItemSpawnAtTick = this.tick + 8 * PHYSICS_TICK_HZ;
    this.notifyStateChange();
  }

  private getCurrentSubMode(): HCGameMode {
    if (this.state.mode === 'party_cup') {
      return 'color_rush'; // Party Cup starts with Color Rush
    }
    return this.state.mode;
  }

  private pickSafeColor(): string {
    const colors = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  public step(deltaTime: number) {
    this.accumulator += deltaTime;
    
    while (this.accumulator >= PHYSICS_DT) {
      this.tick++;
      this.physicsStep();
      this.accumulator -= PHYSICS_DT;
    }
    
    // Send snapshots at interval
    if (this.onSnapshot && this.tick - this.lastSnapshotTick >= this.snapshotInterval) {
      this.lastSnapshotTick = this.tick;
      this.onSnapshot(this.createSnapshot());
    }
  }

  private physicsStep() {
    const { mode, phase, players, mapId } = this.state;
    const config = MAP_CONFIGS[mapId];
    const isScramble = phase === 'SCRAMBLE';
    
    // Phase transitions
    if (phase !== 'WAITING' && phase !== 'FINISHED' && phase !== 'CANCELLED') {
      if (this.tick >= this.state.phaseEndsAt) {
        this.advancePhase();
      }
    }

    // Ghost toys (eliminated spectators) can haunt the living from the sidelines.
    this.processGhostHaunt();

    // Process each player
    players.forEach((player, id) => {
      if (!player.connected) return;
      
      // Update dizzy timer
      if (player.dizzyUntil > 0) {
        player.dizzyUntil -= PHYSICS_DT;
        if (player.dizzyUntil <= 0) {
          player.actionState = 'idle';
        }
      }

      // Update hitstop timer
      if (player.hitstopRemaining > 0) {
        player.hitstopRemaining = Math.max(0, player.hitstopRemaining - PHYSICS_DT);
        player.vx *= PLAYER_DAMPING;
        player.vy *= PLAYER_DAMPING;
      }

      // Update post-mash escape grace window
      if (player.mashEscapeGrace > 0) {
        player.mashEscapeGrace = Math.max(0, player.mashEscapeGrace - PHYSICS_DT);
      }

      // Active Mash countdown (player is stunned or carried and must mash to escape)
      if (player.mashRemaining > 0) {
        player.mashRemaining = Math.max(0, player.mashRemaining - PHYSICS_DT);
        if (player.mashRemaining <= 0) {
          this.endMash(player, false);
        }
      }
      
      // Update exhausted timer
      if (player.actionState === 'exhausted') {
        if (player.stamina >= STAMINA_MAX * 0.25) {
          player.actionState = 'idle';
        }
      }
      
      // Stamina regeneration
      if (player.actionState !== 'grab' && player.actionState !== 'ledge_grab') {
        const isMoving = Math.abs(player.vx) > 0.1 || Math.abs(player.vy) > 0.1;
        if (isMoving || player.actionState === 'idle') {
          player.stamina = Math.min(STAMINA_MAX, player.stamina + STAMINA_REGEN_PER_S * PHYSICS_DT);
        }
      }
      
      // Stamina drain for grab/ledge
      if (player.actionState === 'grab') {
        player.stamina = Math.max(0, player.stamina - STAMINA_COST_GRAB_PER_S * PHYSICS_DT);
        if (player.stamina <= 0) {
          player.actionState = 'exhausted';
          player.heldItem = 'none';
          player.carriedPlayerId = null;
        }
      }
      if (player.actionState === 'ledge_grab') {
        player.stamina = Math.max(0, player.stamina - STAMINA_COST_LEDGE_PER_S * PHYSICS_DT);
        if (player.stamina <= 0) {
          player.actionState = 'exhausted';
        }
      }
      
      // Carried players follow their carrier above the head, draining stamina until thrown or escaped.
      if (player.carriedPlayerId) {
        const carrier = player.carriedPlayerId === player.id ? undefined : this.state.players.get(player.carriedPlayerId);
        if (!carrier || carrier.carriedPlayerId !== player.id || carrier.actionState !== 'grab') {
          player.carriedPlayerId = null;
        } else {
          player.x = carrier.x;
          player.y = carrier.y;
          player.z = 1.1;
          player.vx = 0;
          player.vy = 0;
          player.vz = 0;
          player.actionState = 'grab';
          // Victim mashes to break free; the mash window starts on their first mash input.
          if (player.mashRemaining <= 0 && player.mashEscapeGrace <= 0) {
            player.mashPresses = 0;
            player.mashRequired = 12;
          }
        }
      }
      
      // Get input for this tick
      const input = this.getInputForTick(id, this.tick);
      player.input = input;

      // Active Mash input — mashing while stunned/carried shortens the stun or breaks a grab.
      if (input.mash) {
        this.handleMashInput(player);
      }
      
      // A stunned/carried player can still mash but cannot move or attack.
      const isIncapacitated =
        player.actionState === 'stunned' ||
        player.carriedPlayerId !== null ||
        player.hitstopRemaining > 0;

      // Skip physics if exhausted/hitstop (stunned handled below)
      if (
        player.actionState === 'exhausted' ||
        player.hitstopRemaining > 0
      ) {
        // Apply damping only — but allow a carried player to still be thrown.
        player.vx *= PLAYER_DAMPING;
        player.vy *= PLAYER_DAMPING;
        if (player.carriedPlayerId && input.grab) {
          this.applyThrow(player);
        }
      } else if (!isIncapacitated && (isScramble || phase === 'COUNTDOWN' || phase === 'ANNOUNCE')) {
        // Normal movement physics
        this.applyMovementPhysics(player, input, config);
        
        // Actions
        if (input.bump && player.stamina >= STAMINA_COST_BUMP) {
          this.applyBump(player);
        }
        if (input.slap && player.stamina >= STAMINA_COST_SLAP) {
          this.applySlap(player);
        }
        if (input.grab) {
          this.applyGrab(player, input);
        }
        if (input.skill) {
          this.applySkill(player);
        }
      } else if (isIncapacitated) {
        // Stunned or carried players drift with damping and cannot act.
        player.vx *= PLAYER_DAMPING;
        player.vy *= PLAYER_DAMPING;
      }
      
      // Mode-specific physics
      switch (mode) {
        case 'plushie_knockout':
          this.applyKnockoutPhysics(player);
          break;
        case 'gummy_candy_rush':
          this.applyCandyRushPhysics(player);
          break;
      }
      
      // Map-specific physics
      this.applyMapPhysics(player, config);
      
      // Update animation state
      this.updateAnimationState(player);
      
      // Clamp position to world bounds (except knockout which handles edges)
      if (mode !== 'plushie_knockout') {
        player.x = Math.max(PLAYER_RADIUS, Math.min(WORLD_WIDTH - PLAYER_RADIUS, player.x));
        player.y = Math.max(PLAYER_RADIUS, Math.min(WORLD_HEIGHT - PLAYER_RADIUS, player.y));
      }
      
      player.z = Math.max(0, player.z);
    });
    
    // Resolve collisions between players
    this.resolvePlayerCollisions();

    // Advance chaos / item systems while a round is live.
    if (phase !== 'WAITING' && phase !== 'FINISHED' && phase !== 'CANCELLED') {
      this.updateChaosAndItems();
    }
    
    // Chaos card timer
    if (this.state.chaosCard && this.tick >= this.state.chaosCardEndsAt) {
      this.state.chaosCard = null;
    }
  }

  private getInputForTick(playerId: string, tick: number): InputSnapshot {
    // For local player, use pending input
    if (playerId === this.localPlayerId) {
      const pending = this.pendingInputs.get(playerId);
      if (pending && pending.tick <= tick) {
        this.pendingInputs.delete(playerId);
        return pending;
      }
    }
    
    // For remote players, use buffered input
    const buffer = this.inputBuffer.get(playerId);
    if (buffer) {
      const input = buffer.find(i => i.tick === tick);
      if (input) return input;
      
      // Return latest available input (extrapolation)
      const latest = buffer[buffer.length - 1];
      if (latest && latest.tick < tick) {
        return { ...latest, tick };
      }
    }
    
    // Default empty input
    return { tick, dx: 0, dy: 0, bump: false, slap: false, grab: false, skill: false, emote: 0, mash: false, haunt: false };
  }

  private applyMovementPhysics(player: PhysicsPlayerState, input: InputSnapshot, config: MapPhysicsConfig) {
    const maxSpeed = PLAYER_MAX_SPEED;
    
    // Apply input acceleration
    if (input.dx !== 0 || input.dy !== 0) {
      const targetVx = input.dx * maxSpeed;
      const targetVy = input.dy * maxSpeed;
      
      player.vx += (targetVx - player.vx) * 0.3;
      player.vy += (targetVy - player.vy) * 0.3;
      
      // Update yaw to face movement direction
      if (Math.abs(input.dx) > 0.01 || Math.abs(input.dy) > 0.01) {
        player.yaw = Math.atan2(input.dy, input.dx);
      }
    }
    
    // Apply conveyor belts
    if (config.conveyorBelts) {
      for (const belt of config.conveyorBelts) {
        if (player.x >= belt.x && player.x < belt.x + belt.w &&
            player.y >= belt.y && player.y < belt.y + belt.h) {
          player.vx += belt.vx * PHYSICS_DT;
          player.vy += belt.vy * PHYSICS_DT;
        }
      }
    }
    
    // Apply wind force
    if (config.windForce && this.tick % (config.windForce.interval * PHYSICS_TICK_HZ) === 0) {
      player.vx += config.windForce.x * PHYSICS_DT;
      player.vy += config.windForce.y * PHYSICS_DT;
    }
    
    // Apply gravity (for tilted maps)
    if (config.gravity) {
      // Slide toward center
      const cx = WORLD_WIDTH / 2;
      const cy = WORLD_HEIGHT / 2;
      const dx = cx - player.x;
      const dy = cy - player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 0.1) {
        player.vx += (dx / dist) * config.gravity * PHYSICS_DT;
        player.vy += (dy / dist) * config.gravity * PHYSICS_DT;
      }
    }
    
    // Apply velocity
    player.x += player.vx * PHYSICS_DT;
    player.y += player.vy * PHYSICS_DT;
    
    // Damping
    player.vx *= PLAYER_DAMPING;
    player.vy *= PLAYER_DAMPING;
    
    // Clamp velocity
    const speed = Math.sqrt(player.vx * player.vx + player.vy * player.vy);
    if (speed > maxSpeed) {
      player.vx = (player.vx / speed) * maxSpeed;
      player.vy = (player.vy / speed) * maxSpeed;
    }
  }

  private applyBump(player: PhysicsPlayerState) {
    if (player.stamina < STAMINA_COST_BUMP) return;
    
    player.stamina -= STAMINA_COST_BUMP;
    player.actionState = 'dash';
    player.squashY = 0.7;
    
    // Dash impulse in facing direction
    const dashVx = Math.cos(player.yaw) * BUMP_IMPULSE;
    const dashVy = Math.sin(player.yaw) * BUMP_IMPULSE;
    player.vx = dashVx;
    player.vy = dashVy;
    player.vz = 0.5; // slight hop
    
    // Reset dash state after short duration
    setTimeout(() => {
      if (player.actionState === 'dash') {
        player.actionState = 'idle';
        player.squashY = 1;
      }
    }, 150);
  }

  private applySlap(player: PhysicsPlayerState) {
    if (player.stamina < STAMINA_COST_SLAP) return;

    const held = player.heldItem;
    const meleeSpec = held !== 'none' ? MELEE_WEAPON_SPECS[held as HCGroundItemKind] : undefined;
    const gadgetSpec = held !== 'none' ? GADGET_WEAPON_SPECS[held as HCGroundItemKind] : undefined;
    const hasWeapon = (meleeSpec || gadgetSpec) && player.itemUsesLeft > 0;

    player.stamina -= hasWeapon ? Math.round(STAMINA_COST_SLAP * 0.5) : STAMINA_COST_SLAP;
    player.actionState = 'slap';
    player.squashY = 0.85;
    player.hitstopRemaining = hasWeapon ? 0.06 : 0.04;
    player.cameraImpulse = hasWeapon ? 1.0 : 0.6;

    if (gadgetSpec && player.itemUsesLeft > 0) {
      const fx = Math.cos(player.yaw);
      const fy = Math.sin(player.yaw);
      this.state.players.forEach((other, id) => {
        if (id === player.id || !other.connected || other.eliminated) return;
        const dx = other.x - player.x;
        const dy = other.y - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.05 && dist <= gadgetSpec.range) {
          const nx = dx / dist;
          const ny = dy / dist;
          if (nx * fx + ny * fy >= 0.45) {
            other.vx += nx * gadgetSpec.force;
            other.vy += ny * gadgetSpec.force;
            other.vz = 0.8;
            other.actionState = 'stunned';
            other.dizzyUntil = Math.max(other.dizzyUntil, gadgetSpec.dizzy);
            if (other.mashEscapeGrace <= 0) {
              other.mashRemaining = Math.max(other.mashRemaining, 2.2);
              other.mashPresses = 0;
              other.mashRequired = 8;
            }
          }
        }
      });
    }

    if (hasWeapon) {
      player.itemUsesLeft -= 1;
      if (player.itemUsesLeft <= 0) {
        player.heldItem = 'none';
      }
      this.notifyStateChange();
    }
    this.triggerHitstop(hasWeapon ? 0.06 : 0.04);

    // Slap creates a hitbox in front of player
    // The actual hit resolution happens in resolvePlayerCollisions
    setTimeout(() => {
      if (player.actionState === 'slap') {
        player.actionState = 'idle';
        player.squashY = 1;
      }
    }, 100);
  }

  private applyGrab(player: PhysicsPlayerState, _input: InputSnapshot) {
    // Already carrying a player → throw them instead.
    if (player.carriedPlayerId) {
      this.applyThrow(player);
      return;
    }
    // Already holding an item → throw the item.
    if (player.heldItem !== 'none') {
      this.applyThrow(player);
      return;
    }

    // 1) Try to grab a stunned/exhausted rival in range (Party Animals style carry).
    let grabbed: PhysicsPlayerState | null = null;
    this.state.players.forEach((other, id) => {
      if (grabbed) return;
      if (id === player.id) return;
      if (!other.connected || other.mashEscapeGrace > 0) return;
      if (other.actionState !== 'stunned' && other.actionState !== 'exhausted') return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      if (Math.sqrt(dx * dx + dy * dy) <= GRAB_RANGE) {
        grabbed = other;
      }
    });
    if (grabbed) {
      const victim = grabbed as PhysicsPlayerState;
      player.carriedPlayerId = victim.id;
      player.actionState = 'grab';
      player.stamina = Math.max(0, player.stamina - 8);
      victim.carriedPlayerId = player.id;
      victim.actionState = 'grab';
      victim.mashRemaining = 3.5;
      victim.mashPresses = 0;
      victim.mashRequired = 12;
      victim.dizzyUntil = 0;
      this.triggerHitstop(0.05);
      this.notifyStateChange();
      return;
    }

    // 2) Try to pick up a ground item (banana / bomb / water balloon / toy hammer).
    const itemIndex = this.state.groundItems.findIndex((it) => {
      const dx = it.x - player.x;
      const dy = it.y - player.y;
      return Math.sqrt(dx * dx + dy * dy) <= GRAB_RANGE;
    });
    if (itemIndex >= 0) {
      const [item] = this.state.groundItems.splice(itemIndex, 1);
      player.heldItem = item.kind;
      player.actionState = 'grab';
      player.itemUsesLeft =
        MELEE_WEAPON_SPECS[item.kind]?.uses ?? GADGET_WEAPON_SPECS[item.kind]?.uses ?? 1;
      player.itemFuse = item.kind === 'bomb' || item.kind === 'water_balloon' ? 2.5 : 0;
      this.notifyStateChange();
      return;
    }

    // 3) Try to grab the giant candy.
    if (this.state.giantCandy && !this.state.giantCandy.holderId) {
      const dx = this.state.giantCandy.x - player.x;
      const dy = this.state.giantCandy.y - player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= GRAB_RANGE) {
        player.heldItem = 'giant_candy';
        player.actionState = 'grab';
        player.itemUsesLeft = 1;
        this.state.giantCandy.holderId = player.id;
        this.notifyStateChange();
      }
    }
  }

  private applyThrow(player: PhysicsPlayerState) {
    // Throw a carried player in the facing direction with a parabolic arc.
    if (player.carriedPlayerId) {
      const victim = this.state.players.get(player.carriedPlayerId);
      player.carriedPlayerId = null;
      player.actionState = 'throw';
      player.squashY = 0.8;
      player.hitstopRemaining = 0.04;
      if (victim) {
        victim.carriedPlayerId = null;
        victim.actionState = 'stunned';
        victim.dizzyUntil = 1.2;
        victim.mashRemaining = 0;
        victim.vx = Math.cos(player.yaw) * THROW_IMPULSE;
        victim.vy = Math.sin(player.yaw) * THROW_IMPULSE;
        victim.vz = THROW_LIFT;
        victim.z = Math.max(victim.z, 0.2);
        victim.hitstopRemaining = 0.04;
      }
      this.triggerHitstop(0.05);
      this.notifyStateChange();
      return;
    }

    if (player.heldItem === 'none') return;

    player.actionState = 'throw';
    player.squashY = 0.8;

    if (player.heldItem === 'giant_candy') {
      if (this.state.giantCandy && this.state.giantCandy.holderId === player.id) {
        this.state.giantCandy.holderId = null;
        this.state.giantCandy.x = player.x + Math.cos(player.yaw) * 0.8;
        this.state.giantCandy.y = player.y + Math.sin(player.yaw) * 0.8;
      }
      player.heldItem = 'none';
      player.actionState = 'idle';
      player.squashY = 1;
      this.notifyStateChange();
      return;
    }

    // Throw held item / weapon forward as a ground projectile.
    const kind = player.heldItem;
    this.state.groundItems.push({
      id: `gitem_${this.state.nextGroundItemId++}`,
      kind: kind as HCGroundItemKind,
      x: player.x + Math.cos(player.yaw) * 0.6,
      y: player.y + Math.sin(player.yaw) * 0.6,
      z: 0.5,
      vz: THROW_LIFT,
      vx: Math.cos(player.yaw) * THROW_IMPULSE * 0.7,
      vy: Math.sin(player.yaw) * THROW_IMPULSE * 0.7,
      fuse: kind === 'bomb' || kind === 'water_balloon' ? 2.5 : 0,
    });
    player.heldItem = 'none';
    player.itemUsesLeft = 0;
    player.itemFuse = 0;
    player.actionState = 'idle';
    player.squashY = 1;
    this.notifyStateChange();
  }

  private applySkill(player: PhysicsPlayerState) {
    // Plushie-specific ultimate skills (Skill E)
    const skills: Record<string, () => void> = {
      bo: () => this.skillButtSlam(player), // Corgi: Butt Slam 180°
      miu: () => this.skillPounce(player), // Cat: Quick Pounce
      mochi: () => this.skillSpringJump(player), // Rabbit: Spring Jump
      bep: () => this.skillQuackWave(player), // Duck: Quack Wave
      com: () => this.skillPuffCounter(player), // Frog: Puff Counter
      bong: () => this.skillFluffyRoll(player), // Red Panda: Fluffy Roll
      hatde: () => this.skillTangerineSlide(player), // Capybara: Tangerine Slide
      bu: () => this.skillDinoStomp(player), // Dino: Stomp
    };
    
    const skillFn = skills[player.plushieId];
    if (skillFn) {
      skillFn();
    }
  }

  private skillButtSlam(player: PhysicsPlayerState) {
    // Corgi: 180° butt slam - dash backward with huge knockback
    player.actionState = 'dash';
    player.vx = -Math.cos(player.yaw) * BUMP_IMPULSE * 1.5;
    player.vy = -Math.sin(player.yaw) * BUMP_IMPULSE * 1.5;
    player.vz = 0.8;
    player.squashY = 0.6;
  }

  private skillPounce(player: PhysicsPlayerState) {
    // Cat: Quick pounce - instant dash with iframe
    player.actionState = 'dash';
    player.vx = Math.cos(player.yaw) * BUMP_IMPULSE * 1.3;
    player.vy = Math.sin(player.yaw) * BUMP_IMPULSE * 1.3;
    player.dizzyUntil = 0; // clear any stun
  }

  private skillSpringJump(player: PhysicsPlayerState) {
    // Rabbit: High jump over hazards
    player.vz = 2.5;
    player.actionState = 'dash';
  }

  private skillQuackWave(player: PhysicsPlayerState) {
    // Duck: 360° sound wave pushes nearby players
    this.state.players.forEach((other, id) => {
      if (id === player.id) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= 2.5 && dist > 0.1) {
        other.vx += (dx / dist) * 6;
        other.vy += (dy / dist) * 6;
        other.vz = 0.5;
        other.actionState = 'stunned';
        other.dizzyUntil = 1.0;
      }
    });
  }

  private skillPuffCounter(player: PhysicsPlayerState) {
    // Frog: Puff up - reflect next hit
    player.actionState = 'idle'; // special state handled in collision
    player.squashY = 1.3;
    // Would need a "reflect" flag on player
  }

  private skillFluffyRoll(player: PhysicsPlayerState) {
    // Red Panda: Roll into ball - invulnerable, fast movement
    player.actionState = 'dash';
    player.vx = Math.cos(player.yaw) * BUMP_IMPULSE * 1.2;
    player.vy = Math.sin(player.yaw) * BUMP_IMPULSE * 1.2;
    player.squashY = 0.7;
  }

  private skillTangerineSlide(player: PhysicsPlayerState) {
    // Capybara: Slide on tangerine - low friction, high speed
    player.actionState = 'dash';
    player.vx = Math.cos(player.yaw) * BUMP_IMPULSE * 1.4;
    player.vy = Math.sin(player.yaw) * BUMP_IMPULSE * 1.4;
  }

  private skillDinoStomp(player: PhysicsPlayerState) {
    // Dino: Ground stomp - stun nearby, create shockwave
    this.state.players.forEach((other, id) => {
      if (id === player.id) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= 2.0) {
        other.actionState = 'stunned';
        other.dizzyUntil = 1.5;
        other.vz = 0.8;
      }
    });
  }

  /**
   * Ghost Toy / Spectator Haunt (Phase 3.2): eliminated players become translucent
   * ghost toys hovering at the arena edge. On a `haunt` press (5s cooldown) they
   * prank a random living player with a banana slip, keeping spectators engaged.
   */
  private processGhostHaunt() {
    const ghostCapable = this.state.mode === 'plushie_knockout' || this.state.mode === 'gummy_candy_rush';
    if (!ghostCapable || this.state.phase !== 'SCRAMBLE') return;

    this.state.players.forEach((player) => {
      if (player.hauntCooldown > 0) {
        player.hauntCooldown = Math.max(0, player.hauntCooldown - PHYSICS_DT);
      }
      if (!player.eliminated || player.connected) return; // only eliminated ghosts
      const input = this.getInputForTick(player.id, this.tick);
      player.input = input;
      if (!input.haunt || player.hauntCooldown > 0) return;

      const living = Array.from(this.state.players.values()).filter(
        (p) => p.connected && !p.eliminated && p.actionState !== 'stunned',
      );
      if (living.length === 0) return;

      const target = living[Math.floor(Math.random() * living.length)];
      this.applyBananaSlip(target);
      player.hauntCooldown = HAUNT_COOLDOWN_S;
      this.notifyStateChange();
    });
  }

  /** Banana slip: brief stun + slide + decorative banana on the floor. */
  private applyBananaSlip(target: PhysicsPlayerState) {
    if (target.carriedPlayerId || target.mashEscapeGrace > 0) return;
    target.actionState = 'stunned';
    target.dizzyUntil = Math.max(target.dizzyUntil, BANANA_SLIP_S);
    target.mashRemaining = BANANA_SLIP_S;
    target.mashPresses = 0;
    target.mashRequired = 8;
    target.vx += (Math.random() - 0.5) * 2.4;
    target.vy += (Math.random() - 0.5) * 2.4;
    this.state.groundItems.push({
      id: `banana_ghost_${this.state.nextGroundItemId}`,
      kind: 'banana',
      x: target.x,
      y: target.y,
      z: 0,
      vz: 0,
      vx: 0,
      vy: 0,
      fuse: 0,
    });
    this.state.nextGroundItemId += 1;
    this.triggerHitstop(0.04);
  }

  private applyKnockoutPhysics(player: PhysicsPlayerState) {
    const { knockoutZone } = this.state;
    
    // Check if player is out of bounds
    if (player.x < knockoutZone.minX || player.x > knockoutZone.maxX ||
        player.y < knockoutZone.minY || player.y > knockoutZone.maxY) {
      // Player knocked out!
      player.connected = false; // becomes ghost
      player.eliminated = true;
      player.actionState = 'stunned';
      player.dizzyUntil = 999; // permanent until match end
      player.vx = 0;
      player.vy = 0;
      player.vz = 1; // float up
      player.hauntCooldown = 0; // ready to haunt immediately
    }
    
    // Ledge grab mechanic
    const margin = 0.3;
    const nearLeftEdge = player.x - PLAYER_RADIUS < knockoutZone.minX + margin && player.vx < 0;
    const nearRightEdge = player.x + PLAYER_RADIUS > knockoutZone.maxX - margin && player.vx > 0;
    const nearTopEdge = player.y - PLAYER_RADIUS < knockoutZone.minY + margin && player.vy < 0;
    const nearBottomEdge = player.y + PLAYER_RADIUS > knockoutZone.maxY - margin && player.vy > 0;
    
    if ((nearLeftEdge || nearRightEdge || nearTopEdge || nearBottomEdge) && 
        player.stamina > 0 && player.actionState !== 'ledge_grab') {
      // Auto ledge grab
      player.actionState = 'ledge_grab';
      player.vx = 0;
      player.vy = 0;
      // Push back into arena
      if (nearLeftEdge) player.x = knockoutZone.minX + PLAYER_RADIUS + 0.1;
      if (nearRightEdge) player.x = knockoutZone.maxX - PLAYER_RADIUS - 0.1;
      if (nearTopEdge) player.y = knockoutZone.minY + PLAYER_RADIUS + 0.1;
      if (nearBottomEdge) player.y = knockoutZone.maxY - PLAYER_RADIUS - 0.1;
    }
  }

  private applyCandyRushPhysics(player: PhysicsPlayerState) {
    // Giant candy physics
    if (this.state.giantCandy && this.state.giantCandy.holderId === player.id) {
      // Candy follows player
      this.state.giantCandy.x = player.x + Math.cos(player.yaw) * 0.8;
      this.state.giantCandy.y = player.y + Math.sin(player.yaw) * 0.8;
      
      // Check for scoring at base
      for (const base of this.state.candyBases) {
        if (base.teamId === player.teamId) {
          const dx = this.state.giantCandy.x - base.x;
          const dy = this.state.giantCandy.y - base.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist <= 1.0) {
            // SCORE!
            player.score += 100;
            player.heldItem = 'none';
            this.state.giantCandy.holderId = null;
            // Respawn candy at center after delay
            setTimeout(() => {
              if (this.state.giantCandy) {
                this.state.giantCandy.x = WORLD_WIDTH / 2;
                this.state.giantCandy.y = WORLD_HEIGHT / 2;
              }
            }, 3000);
          }
        }
      }
    }
    
    // Syrup puddles slow movement
    if (this.state.mapId === 'boba_milk_tea_factory') {
      for (const hazard of MAP_CONFIGS['boba_milk_tea_factory'].hazards || []) {
        const dx = player.x - hazard.x;
        const dy = player.y - hazard.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= hazard.radius) {
          player.vx *= 0.5;
          player.vy *= 0.5;
        }
      }
    }
  }

  private applyMapPhysics(player: PhysicsPlayerState, config: MapPhysicsConfig) {
    // Moving platforms
    if (config.movingPlatforms) {
      for (const platform of config.movingPlatforms) {
        // Check if player is on platform
        if (player.x >= platform.x && player.x <= platform.x + platform.w &&
            player.y >= platform.y && player.y <= platform.y + platform.h) {
          // Platform movement would be handled here
          // For simplicity, we just note the player is on a platform
        }
      }
    }
    
    // Hazards (damage/knockback)
    if (config.hazards) {
      for (const hazard of config.hazards) {
        const dx = player.x - hazard.x;
        const dy = player.y - hazard.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= hazard.radius + PLAYER_RADIUS) {
          if (hazard.knockback > 0 && dist > 0.1) {
            player.vx += (dx / dist) * hazard.knockback;
            player.vy += (dy / dist) * hazard.knockback;
            player.vz = 0.5;
          }
          if (hazard.damage > 0) {
            // Could implement health system here
          }
        }
      }
    }
  }

  private resolvePlayerCollisions() {
    const players = Array.from(this.state.players.values()).filter(p => p.connected);
    
    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) {
        const a = players[i];
        const b = players[j];

        // A carried player is positioned above its carrier — skip physical separation.
        if (a.carriedPlayerId || b.carriedPlayerId) continue;
        
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const minDist = PLAYER_RADIUS * 2;
        
        if (dist < minDist && dist > 0.01) {
          // Separate players
          const pushX = (dx / dist) * (minDist - dist) * 0.5;
          const pushY = (dy / dist) * (minDist - dist) * 0.5;
          
          a.x -= pushX;
          a.y -= pushY;
          b.x += pushX;
          b.y += pushY;

          const aMelee = a.heldItem !== 'none' && a.itemUsesLeft > 0 && a.actionState === 'slap'
            ? MELEE_WEAPON_SPECS[a.heldItem as HCGroundItemKind]
            : undefined;
          const bMelee = b.heldItem !== 'none' && b.itemUsesLeft > 0 && b.actionState === 'slap'
            ? MELEE_WEAPON_SPECS[b.heldItem as HCGroundItemKind]
            : undefined;

          // Bump/slap collision resolution
          if (a.actionState === 'dash' || a.actionState === 'slap') {
            const force = aMelee ? aMelee.force : 2;
            b.vx += pushX * force;
            b.vy += pushY * force;
            b.vz = 0.5;
            if (a.actionState === 'slap' || b.actionState === 'stunned') {
              b.actionState = 'stunned';
              b.dizzyUntil = aMelee ? aMelee.dizzy : 0.8;
              this.triggerHitstop(aMelee ? 0.06 : 0.04);
              if (b.mashEscapeGrace <= 0) {
                b.mashRemaining = Math.max(b.mashRemaining, 2.5);
                b.mashPresses = 0;
                b.mashRequired = 8;
              }
            }
          }
          if (b.actionState === 'dash' || b.actionState === 'slap') {
            const force = bMelee ? bMelee.force : 2;
            a.vx -= pushX * force;
            a.vy -= pushY * force;
            a.vz = 0.5;
            if (b.actionState === 'slap' || a.actionState === 'stunned') {
              a.actionState = 'stunned';
              a.dizzyUntil = bMelee ? bMelee.dizzy : 0.8;
              this.triggerHitstop(bMelee ? 0.06 : 0.04);
              if (a.mashEscapeGrace <= 0) {
                a.mashRemaining = Math.max(a.mashRemaining, 2.5);
                a.mashPresses = 0;
                a.mashRequired = 8;
              }
            }
          }
          
          // Candy transfer on collision — only when the holder is not actively carrying/grabbing.
          if (a.heldItem === 'giant_candy' && a.actionState !== 'grab' && !a.carriedPlayerId) {
            a.heldItem = 'none';
            if (this.state.giantCandy && this.state.giantCandy.holderId === a.id) {
              this.state.giantCandy.holderId = null;
            }
          }
          if (b.heldItem === 'giant_candy' && b.actionState !== 'grab' && !b.carriedPlayerId) {
            b.heldItem = 'none';
            if (this.state.giantCandy && this.state.giantCandy.holderId === b.id) {
              this.state.giantCandy.holderId = null;
            }
          }
        }
      }
    }
  }

  // === Active Mash (engine/mash/ActiveMash equivalent, embedded for deterministic fixed-step sim) ===
  /** A stunned/carried player mashes to shorten their stun or break free from a grab. */
  private handleMashInput(player: PhysicsPlayerState) {
    const stunned = player.actionState === 'stunned';
    const carried = player.carriedPlayerId !== null;
    if (!stunned && !carried) return;
    // Start the mash window on the first mash press if it is not already running.
    if (player.mashRemaining <= 0) {
      if (!carried) return; // stun with no mash window = mash not applicable
      player.mashRemaining = 3.5;
      player.mashPresses = 0;
      player.mashRequired = 12;
    }

    player.mashPresses += 1;
    player.dizzyUntil = Math.max(0, player.dizzyUntil - 0.12);

    if (player.mashPresses >= player.mashRequired) {
      this.endMash(player, true);
    }
  }

  private endMash(player: PhysicsPlayerState, success: boolean) {
    player.mashRemaining = 0;
    if (success) {
      // Broke free: clear stun, grant a brief re-grab immunity window.
      player.actionState = 'idle';
      player.dizzyUntil = 0;
      player.mashEscapeGrace = 1.2;
      player.mashPresses = 0;
      player.squashY = 1.15;
      if (player.carriedPlayerId) {
        const carrier = this.state.players.get(player.carriedPlayerId);
        if (carrier && carrier.carriedPlayerId === player.id) {
          carrier.carriedPlayerId = null;
          carrier.actionState = 'idle';
          carrier.stamina = Math.max(0, carrier.stamina - 10);
        }
        player.carriedPlayerId = null;
      }
      this.notifyStateChange();
    } else {
      // Mash failed: stun runs its course.
      player.mashPresses = 0;
    }
  }

  // === Chaos Card System (engine/chaos) ===
  private updateChaosAndItems() {
    const deck = this.state.chaosDeck;
    if (deck) {
      deck.update(PHYSICS_DT);
      if (this.tick >= this.state.chaosDrawAtTick) {
        this.drawChaosCard();
        // Draw a new card every 25–30s.
        this.state.chaosDrawAtTick = this.tick + (25 + Math.floor(Math.random() * 6)) * PHYSICS_TICK_HZ;
      }
    }
    if (this.state.activeChaosCard && this.tick >= this.state.activeChaosEndsAt) {
      this.state.activeChaosCard = null;
    }
    this.updateGroundItems();
    if (this.tick >= this.state.nextItemSpawnAtTick) {
      this.spawnRandomItem();
      this.state.nextItemSpawnAtTick = this.tick + (12 + Math.floor(Math.random() * 7)) * PHYSICS_TICK_HZ;
    }
  }

  /** Draw a chaos card from the deck and apply its immediate effect. */
  private drawChaosCard(): HCChaosCard | null {
    const deck = this.state.chaosDeck;
    if (!deck) return null;
    const card = deck.draw();
    if (!card) return null;
    this.applyChaosEffect(card);
    deck.discard(card);
    this.state.chaosCard = card.id;
    this.state.chaosCardEndsAt = this.tick + 10 * PHYSICS_TICK_HZ;
    this.state.activeChaosCard = card;
    this.state.activeChaosEndsAt = this.tick + Math.round(card.duration * PHYSICS_TICK_HZ);
    this.notifyStateChange();
    return card;
  }

  /** Apply a chaos card's gameplay modifier. */
  private applyChaosEffect(card: HCChaosCard) {
    const players = Array.from(this.state.players.values()).filter(p => p.connected);
    switch (card.effect) {
      case 'gravity':
        players.forEach(p => { p.vz = 1.5; p.z = Math.max(p.z, 0.3); });
        break;
      case 'speed':
        players.forEach(p => {
          p.vx *= card.magnitude;
          p.vy *= card.magnitude;
        });
        break;
      case 'scale':
        if (card.affectsAll) {
          players.forEach(p => { p.squashY = card.magnitude; });
        } else if (players.length > 0) {
          const target = players[Math.floor(Math.random() * players.length)];
          target.squashY = card.magnitude;
        }
        break;
      case 'physics':
        players.forEach(p => {
          if (card.magnitude < 0.2) {
            // Ice rink: preserve momentum (slippery).
            p.vx *= 1.2;
            p.vy *= 1.2;
          } else {
            // Sticky floor: dampen.
            p.vx *= card.magnitude;
            p.vy *= card.magnitude;
          }
        });
        break;
      case 'wind':
        players.forEach(p => {
          const angle = Math.random() * Math.PI * 2;
          p.vx += Math.cos(angle) * card.magnitude * 4;
          p.vy += Math.sin(angle) * card.magnitude * 4;
        });
        break;
      case 'magnet':
        players.forEach(p => {
          const dx = WORLD_WIDTH / 2 - p.x;
          const dy = WORLD_HEIGHT / 2 - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          p.vx += (dx / dist) * card.magnitude * 3;
          p.vy += (dy / dist) * card.magnitude * 3;
        });
        break;
      case 'shield':
        players.forEach(p => { p.mashEscapeGrace = Math.max(p.mashEscapeGrace, card.duration); });
        break;
      case 'controls':
      case 'time':
      case 'tiles':
      case 'visibility':
      default:
        // Visual/UI-driven modifiers; no immediate physics impulse required.
        break;
    }
  }

  // === Ground items (banana / bomb / water balloon / toy hammer) ===
  private updateGroundItems() {
    const items = this.state.groundItems;
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      // Projectile flight.
      if (it.z > 0 || it.vz !== 0) {
        it.x += it.vx * PHYSICS_DT;
        it.y += it.vy * PHYSICS_DT;
        it.z += it.vz * PHYSICS_DT;
        it.vz -= GRAVITY * PHYSICS_DT;
        if (it.z <= 0) {
          it.z = 0;
          if (Math.abs(it.vz) > 1.2) {
            it.vz = -it.vz * 0.35; // bounce
          } else {
            it.vz = 0;
            it.vx *= 0.6;
            it.vy *= 0.6;
          }
        }
      }
      // Banana peel slip zone.
      if (it.kind === 'banana' && it.z <= 0.01) {
        for (const p of this.state.players.values()) {
          if (!p.connected || p.actionState === 'stunned') continue;
          const dx = p.x - it.x;
          const dy = p.y - it.y;
          if (Math.sqrt(dx * dx + dy * dy) <= 0.6) {
            p.actionState = 'stunned';
            p.dizzyUntil = 1.2;
            p.vx *= 0.3;
            p.vy *= 0.3;
            p.vz = 0.4;
            if (p.mashEscapeGrace <= 0) {
              p.mashRemaining = Math.max(p.mashRemaining, 2.5);
              p.mashPresses = 0;
              p.mashRequired = 8;
            }
            items.splice(i, 1);
            break;
          }
        }
        continue;
      }
      // Bomb / water balloon fuse → AoE knockback.
      if ((it.kind === 'bomb' || it.kind === 'water_balloon') && it.fuse > 0) {
        it.fuse -= PHYSICS_DT;
        if (it.fuse <= 0) {
          for (const p of this.state.players.values()) {
            if (!p.connected) continue;
            const dx = p.x - it.x;
            const dy = p.y - it.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist <= 2.2) {
              const falloff = 1 - dist / 2.2;
              const nx = dist > 0.01 ? dx / dist : 1;
              const ny = dist > 0.01 ? dy / dist : 0;
              p.vx += nx * 9 * falloff;
              p.vy += ny * 9 * falloff;
              p.vz = 1.2 * falloff;
              if (it.kind === 'water_balloon') {
                p.actionState = 'stunned';
                p.dizzyUntil = 1.2;
                if (p.mashEscapeGrace <= 0) {
                  p.mashRemaining = Math.max(p.mashRemaining, 2.5);
                  p.mashPresses = 0;
                  p.mashRequired = 8;
                }
              }
              this.triggerHitstop(0.05);
            }
          }
          items.splice(i, 1);
          this.notifyStateChange();
          continue;
        }
      }
      // Resting weapons and gadgets decelerate cleanly on floor contact.
      if (it.kind !== 'banana' && it.z <= 0.01) {
        it.vx *= 0.8;
        it.vy *= 0.8;
      }
    }
  }

  private spawnRandomItem() {
    const kind = ALL_GROUND_ITEM_KINDS[Math.floor(Math.random() * ALL_GROUND_ITEM_KINDS.length)];
    // Spawn near a random edge so players must move to collect it.
    const edge = Math.floor(Math.random() * 4);
    let x = 1 + Math.random() * (WORLD_WIDTH - 2);
    let y = 1 + Math.random() * (WORLD_HEIGHT - 2);
    if (edge === 0) y = 0.6;
    else if (edge === 1) y = WORLD_HEIGHT - 0.6;
    else if (edge === 2) x = 0.6;
    else x = WORLD_WIDTH - 0.6;
    this.state.groundItems.push({
      id: `gitem_${this.state.nextGroundItemId++}`,
      kind,
      x,
      y,
      z: 0,
      vz: 0,
      vx: 0,
      vy: 0,
      fuse: 0,
    });
    this.notifyStateChange();
  }

  /** Brief hitstop for weighty impacts (slap/hammer/throw/bomb). */
  private triggerHitstop(seconds: number) {
    const duration = Math.min(0.05, Math.max(0.03, seconds));
    for (const p of this.state.players.values()) {
      if (p.connected) {
        p.hitstopRemaining = Math.max(p.hitstopRemaining, duration);
      }
    }
  }

  private updateAnimationState(player: PhysicsPlayerState) {
    player.animTime += PHYSICS_DT;
    
    const speed = Math.sqrt(player.vx * player.vx + player.vy * player.vy);
    
    if (player.actionState === 'stunned') {
      player.animState = 'stunned';
    } else if (player.carriedPlayerId) {
      player.animState = 'grab';
    } else if (player.actionState === 'dash') {
      player.animState = 'dash';
    } else if (player.actionState === 'slap') {
      player.animState = 'slap';
    } else if (player.actionState === 'grab' || player.actionState === 'throw') {
      player.animState = 'grab';
    } else if (player.actionState === 'ledge_grab') {
      player.animState = 'ledge_grab';
    } else if (player.actionState === 'exhausted') {
      player.animState = 'exhausted';
    } else if (speed > 0.5) {
      player.animState = 'walk';
    } else {
      player.animState = 'idle';
    }

    // Squash & stretch recovery (nén khi tiếp đất, giãn khi bật nhảy / mash break)
    if (player.squashY !== 1) {
      const dir = player.squashY < 1 ? 1 : -1;
      player.squashY += dir * PHYSICS_DT * 3;
      if ((dir > 0 && player.squashY >= 1) || (dir < 0 && player.squashY <= 1)) {
        player.squashY = 1;
      }
    }
  }

  private advancePhase() {
    const { phase, roundNumber, maxRounds } = this.state;
    
    switch (phase) {
      case 'COUNTDOWN':
        this.state.phase = 'ANNOUNCE';
        this.state.phaseEndsAt = this.tick + 2 * PHYSICS_TICK_HZ;
        this.state.safeColor = this.pickSafeColor();
        this.state.tileGrid = this.generateTileGrid(this.getCurrentSubMode());
        break;
        
      case 'ANNOUNCE':
        this.state.phase = 'SCRAMBLE';
        this.state.phaseEndsAt = this.tick + 5 * PHYSICS_TICK_HZ;
        break;
        
      case 'SCRAMBLE':
        this.state.phase = 'RESOLVE';
        this.state.phaseEndsAt = this.tick + 2 * PHYSICS_TICK_HZ;
        this.resolveRound();
        break;
        
      case 'RESOLVE':
        if (roundNumber >= maxRounds) {
          this.state.phase = 'FINISHED';
        } else {
          this.state.roundNumber++;
          this.state.phase = 'ANNOUNCE';
          this.state.phaseEndsAt = this.tick + 2 * PHYSICS_TICK_HZ;
          this.state.safeColor = this.pickSafeColor();
          this.state.tileGrid = this.generateTileGrid(this.getCurrentSubMode());
        }
        break;
        
      case 'FINISHED':
        // Handle Party Cup progression
        if (this.state.mode === 'party_cup') {
          this.advancePartyCup();
        }
        break;
    }
    
    this.notifyStateChange();
  }

  private resolveRound() {
    const { mode, safeColor, tileGrid, players } = this.state;
    
    switch (mode) {
      case 'color_rush':
        players.forEach((player) => {
          if (!player.connected) return;
          const col = Math.floor(player.x);
          const row = Math.floor(player.y);
          if (col >= 0 && col < WORLD_WIDTH && row >= 0 && row < WORLD_HEIGHT) {
            if (tileGrid[row][col] === safeColor) {
              player.score += 100;
              player.safeRounds++;
            }
          }
        });
        break;
        
      case 'plushie_knockout':
        // Score based on survival time / knockouts
        // Handled in knockout physics
        break;
        
      case 'gummy_candy_rush':
        // Scoring handled in candy rush physics when delivering to base
        break;
    }
  }

  private advancePartyCup() {
    const modes: HCGameMode[] = ['color_rush', 'plushie_knockout', 'gummy_candy_rush'];
    const currentMode = this.getCurrentSubMode();
    const currentIndex = modes.indexOf(currentMode);
    
    if (currentIndex < modes.length - 1) {
      // Next mode
      this.state.mode = modes[currentIndex + 1];
      this.state.partyCupRound++;
      this.state.roundNumber = 0;
      this.state.phase = 'COUNTDOWN';
      this.state.phaseEndsAt = this.tick + 3 * PHYSICS_TICK_HZ;
      this.state.tileGrid = this.generateTileGrid(this.getCurrentSubMode());
      
      // Reset player positions
      let i = 0;
      this.state.players.forEach((player) => {
        const spawnX = 2 + (i % 4) * 2.5;
        const spawnY = 2 + Math.floor(i / 4) * 3;
        player.x = spawnX;
        player.y = spawnY;
        player.vx = 0;
        player.vy = 0;
        player.vz = 0;
        player.stamina = STAMINA_MAX;
        player.actionState = 'idle';
        player.heldItem = 'none';
        i++;
      });
      
      this.notifyStateChange();
    } else {
      // Party Cup finished
      this.state.phase = 'FINISHED';
    }
  }

  private notifyStateChange() {
    if (this.onStateChange) {
      this.onStateChange(this.state);
    }
  }

  private createSnapshot() {
    // Create snapshot for network sync (bonkimals.v2 format)
    return {
      type: 'snapshot',
      protocol: 'bonkimals.v2',
      tick: this.tick,
      timestamp: Date.now(),
      state: {
        mode: this.state.mode,
        mapId: this.state.mapId,
        phase: this.state.phase,
        roundNumber: this.state.roundNumber,
        maxRounds: this.state.maxRounds,
        phaseEndsAt: this.state.phaseEndsAt,
        safeColor: this.state.safeColor,
        tileGrid: this.state.tileGrid,
        giantCandy: this.state.giantCandy,
        candyBases: this.state.candyBases,
        knockoutZone: this.state.knockoutZone,
        chaosCard: this.state.chaosCard,
        activeChaosCard: this.state.activeChaosCard,
        groundItems: this.state.groundItems,
        partyCupScores: Object.fromEntries(this.state.partyCupScores),
        partyCupRound: this.state.partyCupRound,
        players: Array.from(this.state.players.values()).map(p => ({
          player_id: p.id,
          display_name: p.name,
          plushie_id: p.plushieId,
          color: p.color,
          accessory: p.accessory,
          x: p.x,
          y: p.y,
          z: p.z,
          vx: p.vx,
          vy: p.vy,
          vz: p.vz,
          yaw: p.yaw,
          stamina: p.stamina,
          actionState: p.actionState,
          heldItem: p.heldItem,
          dizzyUntil: p.dizzyUntil,
          teamId: p.teamId,
          score: p.score,
          safe_rounds: p.safeRounds,
          connected: p.connected,
          isHost: p.isHost,
          animState: p.animState,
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

  public getState(): PhysicsGameState {
    return this.state;
  }

  public getTick(): number {
    return this.tick;
  }

  public getLocalPlayerState(): PhysicsPlayerState | null {
    if (!this.localPlayerId) return null;
    return this.state.players.get(this.localPlayerId) || null;
  }

  public triggerChaosCard(card: string) {
    this.state.chaosCard = card;
    this.state.chaosCardEndsAt = this.tick + 10 * PHYSICS_TICK_HZ; // 10 seconds

    // Apply chaos card effects (legacy id-based hooks kept for network parity).
    switch (card) {
      case 'candy_rain':
        // Double candy spawn rate: drop a bonus ground item immediately.
        this.spawnRandomItem();
        break;
      case 'super_bounce':
        Array.from(this.state.players.values()).forEach(p => { p.vz = 2.0; p.z = Math.max(p.z, 0.2); });
        break;
      case 'giant_plushie':
        Array.from(this.state.players.values()).forEach(p => { p.squashY = 1.5; });
        break;
      case 'hammer_time':
        Array.from(this.state.players.values()).forEach(p => {
          p.heldItem = 'toy_hammer';
          p.itemUsesLeft = 3;
        });
        break;
      default:
        break;
    }
    
    this.notifyStateChange();
  }

  public dispose() {
    this.onStateChange = null;
    this.onSnapshot = null;
    this.inputBuffer.clear();
    this.pendingInputs.clear();
  }
}

export { MAP_CONFIGS };