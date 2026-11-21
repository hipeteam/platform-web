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
import { computeArenaBotInput, normalizeBotDifficulty, type BotDifficulty } from './arenaBotAi';
import { getPlushieStats } from './plushieStats';

export type { HCGroundItemKind, HCHeldItemKind };

export interface KillFeedEvent {
  id: string;
  victimId: string;
  victimName: string;
  killerId?: string | null;
  killerName?: string | null;
  cause: 'ring_out' | 'bonk' | 'hazard' | 'weapon';
  timestamp: number;
}

export const ARENA_WEAPON_SPAWN_KINDS: readonly HCGroundItemKind[] = [
  'toy_hammer',
  'frying_pan',
  'lollipop_bat',
  'banana',
  'bomb',
  'freeze_gun',
  'taser_gun',
];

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
  hazards?: Array<{
    x: number;
    y: number;
    radius: number;
    damage: number;
    knockback: number;
    lift?: number;
    periodicIntervalTicks?: number;
  }>;
  movingPlatforms?: Array<{ x: number; y: number; w: number; h: number; path: Array<{ x: number; y: number }>; speed: number }>;
}

const MAP_CONFIGS: Record<HCMapId, MapPhysicsConfig> = {
  gummy_spring_box: {
    hazards: [
      { x: 3, y: 2, radius: 0.6, damage: 0, knockback: 4, lift: 1.5 },
      { x: 8, y: 5, radius: 0.6, damage: 0, knockback: 4, lift: 1.5 },
    ],
  },
  tet_candy_tray: {
    hazards: [
      { x: 6, y: 4, radius: 0.8, damage: 0, knockback: 3 },
    ],
    conveyorBelts: [
      { x: 0, y: 0, w: 12, h: 1, vx: 0.3, vy: 0 },
      { x: 0, y: 7, w: 12, h: 1, vx: -0.3, vy: 0 },
    ],
  },
  steaming_dimsum_table: {
    // Plushie Knockout: Periodic steam knockback bursts at 4 corners
    hazards: [
      { x: 2.2, y: 2.0, radius: 0.6, damage: 0, knockback: 5.5, lift: 1.6, periodicIntervalTicks: 180 },
      { x: 9.8, y: 2.0, radius: 0.6, damage: 0, knockback: 5.5, lift: 1.6, periodicIntervalTicks: 180 },
      { x: 2.2, y: 6.0, radius: 0.6, damage: 0, knockback: 5.5, lift: 1.6, periodicIntervalTicks: 180 },
      { x: 9.8, y: 6.0, radius: 0.6, damage: 0, knockback: 5.5, lift: 1.6, periodicIntervalTicks: 180 },
    ],
    movingPlatforms: [
      { x: 5, y: 3.5, w: 2, h: 1, path: [{ x: 5, y: 3.5 }, { x: 7, y: 3.5 }], speed: 0.8 },
    ],
  },
  floating_ducky_tub: {
    // Plushie Knockout: Tilted rocking deck + oscillating wave push
    gravity: 0.22,
    windForce: { x: 2.4, y: 0.6, interval: 3 },
  },
  boba_milk_tea_factory: {
    hazards: [
      { x: 4, y: 3, radius: 1, damage: 0, knockback: 0 },
      { x: 8, y: 5, radius: 1, damage: 0, knockback: 0 },
    ],
    conveyorBelts: [
      { x: 6, y: 0, w: 1, h: 8, vx: 0, vy: 0.4 },
    ],
  },
  toy_train_station: {
    movingPlatforms: [
      { x: 0, y: 4, w: 3, h: 1, path: [{ x: -3, y: 4 }, { x: 15, y: 4 }], speed: 2.5 },
    ],
    hazards: [
      { x: 6, y: 4, radius: 1.5, damage: 10, knockback: 8 },
    ],
  },
  velvet_valley: {
    // Plushie Knockout: Smooth velvet slopes with opposing conveyor currents
    friction: 0.72,
    conveyorBelts: [
      { x: 1.5, y: 1.0, w: 9, h: 1.2, vx: 2.2, vy: 0 },
      { x: 1.5, y: 5.8, w: 9, h: 1.2, vx: -2.2, vy: 0 },
    ],
  },
  sweet_canyon: {
    hazards: [
      { x: 5.5, y: 1.5, radius: 0.6, damage: 0, knockback: 3.5 },
      { x: 5.5, y: 6.5, radius: 0.6, damage: 0, knockback: 3.5 },
    ],
  },
  marshmallow_maze: {
    // Plushie Knockout: Soft marshmallow bounce blocks + center belt
    hazards: [
      { x: 4.5, y: 2.6, radius: 0.65, damage: 0, knockback: 5.0, lift: 1.2 },
      { x: 7.5, y: 2.6, radius: 0.65, damage: 0, knockback: 5.0, lift: 1.2 },
      { x: 4.5, y: 5.4, radius: 0.65, damage: 0, knockback: 5.0, lift: 1.2 },
      { x: 7.5, y: 5.4, radius: 0.65, damage: 0, knockback: 5.0, lift: 1.2 },
    ],
    conveyorBelts: [
      { x: 4.8, y: 3.5, w: 2.4, h: 1.0, vx: 1.8, vy: 0 },
    ],
  },
  gummy_plains: {},
  cotton_peaks: {
    // Plushie Knockout: Periodic alpine wind gusts + cotton launch ridges
    gravity: 0.12,
    windForce: { x: 3.2, y: 0.8, interval: 4 },
    hazards: [
      { x: 3.2, y: 4.0, radius: 0.55, damage: 0, knockback: 4.2, lift: 2.4 },
      { x: 8.8, y: 4.0, radius: 0.55, damage: 0, knockback: 4.2, lift: 2.4 },
    ],
  },
  bouncy_arena: {
    // Plushie Knockout: 4 corner spring launch pads
    hazards: [
      { x: 3.2, y: 2.4, radius: 0.6, damage: 0, knockback: 6.2, lift: 3.0 },
      { x: 8.8, y: 2.4, radius: 0.6, damage: 0, knockback: 6.2, lift: 3.0 },
      { x: 3.2, y: 5.6, radius: 0.6, damage: 0, knockback: 6.2, lift: 3.0 },
      { x: 8.8, y: 5.6, radius: 0.6, damage: 0, knockback: 6.2, lift: 3.0 },
    ],
  },
};

export type PhysicsActionState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'dash'
  | 'jump_up'
  | 'fall'
  | 'land'
  | 'slap'
  | 'punch_l'
  | 'punch_r'
  | 'grab'
  | 'grab_l'
  | 'grab_r'
  | 'throw'
  | 'kick'
  | 'dropkick'
  | 'roll_dodge'
  | 'block'
  | 'headbutt'
  | 'skill'
  | 'skill_windup'
  | 'ultimate'
  | 'ultimate_windup'
  | 'hit_react'
  | 'hit_light'
  | 'hit_heavy'
  | 'stunned'
  | 'dizzy_stagger'
  | 'ko_fly'
  | 'exhausted'
  | 'ledge_grab'
  | 'emote'
  | 'win'
  | 'lose';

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
  actionState: PhysicsActionState;
  actionTimer?: number;
  emoteIndex?: number;
  heldItem: HCHeldItemKind;
  dizzyUntil: number;
  teamId: HCTeamId;
  score: number;
  safeRounds: number;
  connected: boolean;
  isHost: boolean;
  isLocal: boolean;
  isBot?: boolean;
  skillCooldown?: number;
  ultimateCharge?: number; // 0–100, charged by dealing KO/damage
  ultimateCooldown?: number;
  puffReflectTimer?: number;
  lastHitById?: string | null;
  lastHitByName?: string | null;
  lastHitCause?: KillFeedEvent['cause'] | null;
  lastHitAtTick?: number;
    input: {
      dx: number;
      dy: number;
      bump: boolean;
      slap: boolean;
      grab: boolean;
      skill: boolean;
      ultimate: boolean;
      emote: number;
      mash: boolean;
      haunt: boolean;
      jump?: boolean;
      punchLeft?: boolean;
      punchRight?: boolean;
      grabLeft?: boolean;
      grabRight?: boolean;
      dropkick?: boolean;
      kick?: boolean;
      throwAction?: boolean;
      block?: boolean;
      headbutt?: boolean;
      dash?: boolean;
      dropWeapon?: boolean;
      climb?: boolean;
      commandoRoll?: boolean;
    };
  // Animation state
  animTime: number;
  animState: string;
  squashY: number;
  rigPoses?: Array<[number, number, number, number]>;
  // Hitstop remaining seconds — skip physics while > 0
  hitstopRemaining: number;
  // Camera impulse magnitude for this player's last impact
  cameraImpulse: number;
  // === Grab → Carry → Throw & Active Mash ===
  // Linked partner id for carry (for carrier: victim id; for victim: carrier id).
  carriedPlayerId: string | null;
  // True ONLY for the victim riding overhead (carrier stays mobile and can walk/throw).
  isBeingCarried?: boolean;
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
  killFeed: KillFeedEvent[];
  roundWinnerId: string | null;
  roundWinnerName: string | null;
  botDifficulty: BotDifficulty;
  chaosEnabled: boolean;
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
  ultimate: boolean;
  emote: number;
  mash: boolean;
  haunt: boolean;
  jump?: boolean;
  punchLeft?: boolean;
  punchRight?: boolean;
  grabLeft?: boolean;
  grabRight?: boolean;
  dropkick?: boolean;
  kick?: boolean;
  throwAction?: boolean;
  block?: boolean;
  headbutt?: boolean;
  dash?: boolean;
  dropWeapon?: boolean;
  climb?: boolean;
  commandoRoll?: boolean;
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
  private prevGrabState: Map<string, boolean> = new Map();
  private prevClimbState: Map<string, boolean> = new Map();
  private prevRollState: Map<string, boolean> = new Map();
  private prevDropWeaponState: Map<string, boolean> = new Map();
  private prevThrowState: Map<string, boolean> = new Map();
  private killFeedSeq = 0;

  constructor(
    mode: HCGameMode,
    mapId: HCMapId,
    players: Array<{ id: string; name: string; plushieId: string; color: string; accessory: HCPlushieAccessory; teamId: HCTeamId; isHost: boolean; isLocal: boolean; isBot?: boolean }>,
    localPlayerId: string,
    maxRounds = 6,
    options?: { botDifficulty?: string; chaosEnabled?: boolean },
  ) {
    this.localPlayerId = localPlayerId;
    
    // Initialize players
    const playerMap = new Map<string, PhysicsPlayerState>();
    const partyCupScores = new Map<string, number>();
    
    const arenaSpawns = [
      { x: 4.0, y: 3.4 },
      { x: 8.0, y: 3.4 },
      { x: 4.0, y: 4.8 },
      { x: 8.0, y: 4.8 },
      { x: 6.0, y: 2.6 },
      { x: 6.0, y: 5.4 },
      { x: 5.0, y: 4.0 },
      { x: 7.0, y: 4.0 },
    ];
    players.forEach((p, i) => {
      const sp = arenaSpawns[i % arenaSpawns.length];
      const spawnX = sp.x;
      const spawnY = sp.y;
      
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
        isBot: Boolean(p.isBot || p.id.startsWith('bot_')),
        skillCooldown: 0,
        ultimateCharge: 0,
        ultimateCooldown: 0,
        puffReflectTimer: 0,
        lastHitById: null,
        lastHitByName: null,
        lastHitCause: null,
        lastHitAtTick: 0,
        input: { dx: 0, dy: 0, bump: false, slap: false, grab: false, skill: false, ultimate: false, emote: 0, mash: false, haunt: false },
        animTime: 0,
        animState: 'idle',
        squashY: 1,
        hitstopRemaining: 0,
        cameraImpulse: 0,
        carriedPlayerId: null,
        isBeingCarried: false,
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
      killFeed: [],
      roundWinnerId: null,
      roundWinnerName: null,
      botDifficulty: normalizeBotDifficulty(options?.botDifficulty),
      chaosEnabled: options?.chaosEnabled !== false,
    };

    this.inputBuffer.set(localPlayerId, []);
  }

  private arenaScale = 1.0;

  public setArenaScale(scale: number): void {
    const next = Number.isFinite(scale) ? Math.max(0.6, Math.min(1.6, scale)) : 1.0;
    if (Math.abs(next - this.arenaScale) < 1e-4) return;
    this.arenaScale = next;
    this.state.knockoutZone = this.getKnockoutZone(this.state.mapId);
    this.notifyStateChange();
  }

  private getKnockoutZone(mapId: HCMapId): { minX: number; maxX: number; minY: number; maxY: number } {
    let base: { minX: number; maxX: number; minY: number; maxY: number };
    switch (mapId) {
      case 'steaming_dimsum_table':
        base = { minX: 1, maxX: 11, minY: 1, maxY: 7 };
        break;
      case 'floating_ducky_tub':
        base = { minX: 1.5, maxX: 10.5, minY: 1.5, maxY: 6.5 };
        break;
      default:
        base = { minX: KNOCKOUT_EDGE_MARGIN, maxX: WORLD_WIDTH - KNOCKOUT_EDGE_MARGIN, minY: KNOCKOUT_EDGE_MARGIN, maxY: WORLD_HEIGHT - KNOCKOUT_EDGE_MARGIN };
        break;
    }
    if (Math.abs(this.arenaScale - 1.0) < 1e-4) return base;
    const cx = (base.minX + base.maxX) * 0.5;
    const cy = (base.minY + base.maxY) * 0.5;
    const halfX = ((base.maxX - base.minX) * 0.5) * this.arenaScale;
    const halfY = ((base.maxY - base.minY) * 0.5) * this.arenaScale;
    return {
      minX: cx - halfX,
      maxX: cx + halfX,
      minY: cy - halfY,
      maxY: cy + halfY,
    };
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

  public setLocalInput(input: {
    dx: number;
    dy: number;
    bump: boolean;
    slap: boolean;
    grab: boolean;
    skill: boolean;
    ultimate?: boolean;
    emote: number;
    mash?: boolean;
    haunt?: boolean;
    jump?: boolean;
    punchLeft?: boolean;
    punchRight?: boolean;
    grabLeft?: boolean;
    grabRight?: boolean;
    dropkick?: boolean;
    kick?: boolean;
    throwAction?: boolean;
    block?: boolean;
    headbutt?: boolean;
    dash?: boolean;
    dropWeapon?: boolean;
    climb?: boolean;
    commandoRoll?: boolean;
  }) {
    if (!this.localPlayerId) return;
    this.pendingInputs.set(this.localPlayerId, {
      tick: this.tick,
      ...input,
      mash: input.mash ?? false,
      haunt: input.haunt ?? false,
      ultimate: input.ultimate ?? false,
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
    this.state.knockoutZone = this.getKnockoutZone(this.state.mapId);
    this.state.roundWinnerId = null;
    this.state.roundWinnerName = null;
    this.state.killFeed = [];
    // Schedule the first chaos draw ~12s into the match and first arena weapon spawn ~5s in.
    this.state.chaosDrawAtTick = this.tick + 12 * PHYSICS_TICK_HZ;
    this.state.nextItemSpawnAtTick = this.tick + 5 * PHYSICS_TICK_HZ;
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
      
      // Stamina drain for grab/ledge (only carrier drains grab stamina, victim rides overhead)
      if (player.actionState === 'grab' && !player.isBeingCarried) {
        player.stamina = Math.max(0, player.stamina - STAMINA_COST_GRAB_PER_S * PHYSICS_DT);
        if (player.stamina <= 0) {
          player.actionState = 'exhausted';
          player.heldItem = 'none';
          if (player.carriedPlayerId) {
            const carriedVictim = this.state.players.get(player.carriedPlayerId);
            if (carriedVictim && carriedVictim.carriedPlayerId === player.id) {
              carriedVictim.carriedPlayerId = null;
              carriedVictim.isBeingCarried = false;
              carriedVictim.actionState = 'idle';
            }
          }
          player.carriedPlayerId = null;
          player.isBeingCarried = false;
        }
      }
      if (player.actionState === 'ledge_grab') {
        player.stamina = Math.max(0, player.stamina - STAMINA_COST_LEDGE_PER_S * PHYSICS_DT);
        if (player.stamina <= 0) {
          player.actionState = 'exhausted';
        }
      }
      
      // Only the carried victim rides overhead above their carrier; the carrier stays mobile to walk & throw.
      if (player.carriedPlayerId && player.isBeingCarried) {
        const carrier = player.carriedPlayerId === player.id ? undefined : this.state.players.get(player.carriedPlayerId);
        if (!carrier || carrier.carriedPlayerId !== player.id || carrier.eliminated || !carrier.connected || carrier.actionState === 'exhausted') {
          player.carriedPlayerId = null;
          player.isBeingCarried = false;
          if (player.actionState === 'grab') player.actionState = 'idle';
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
      } else if (player.carriedPlayerId && !player.isBeingCarried) {
        const victim = this.state.players.get(player.carriedPlayerId);
        if (!victim || victim.carriedPlayerId !== player.id || victim.eliminated || !victim.connected) {
          player.carriedPlayerId = null;
      player.isBeingCarried = false;
        }
      }
      
      // Tick down timed action states & skill/reflect cooldowns on the fixed 60Hz clock
      if ((player.skillCooldown ?? 0) > 0) {
        player.skillCooldown = Math.max(0, (player.skillCooldown ?? 0) - PHYSICS_DT);
      }
      if ((player.ultimateCooldown ?? 0) > 0) {
        player.ultimateCooldown = Math.max(0, (player.ultimateCooldown ?? 0) - PHYSICS_DT);
      }
      if ((player.puffReflectTimer ?? 0) > 0) {
        player.puffReflectTimer = Math.max(0, (player.puffReflectTimer ?? 0) - PHYSICS_DT);
      }
      if ((player.actionTimer ?? 0) > 0) {
        player.actionTimer = Math.max(0, (player.actionTimer ?? 0) - PHYSICS_DT);
        if (player.actionTimer <= 0) {
          const timedStates: readonly PhysicsActionState[] = [
            'dash', 'slap', 'punch_l', 'punch_r', 'throw', 'kick', 'dropkick',
            'headbutt', 'skill', 'skill_windup', 'ultimate', 'ultimate_windup',
            'land', 'hit_react', 'emote',
          ];
          if (timedStates.includes(player.actionState)) {
            if (player.actionState === 'skill_windup') {
              // Telegraph finished — the skill "explodes".
              this.executeSkill(player);
            } else if (player.actionState === 'ultimate_windup') {
              this.executeUltimate(player);
            } else {
              player.actionState = 'idle';
              player.emoteIndex = 0;
            }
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

      const grabHeld = Boolean(input.grab || input.grabLeft || input.grabRight);
      const prevGrab = this.prevGrabState.get(id) ?? false;
      const grabRisingEdge = grabHeld && !prevGrab;
      this.prevGrabState.set(id, grabHeld);

      const climbHeld = Boolean(input.climb);
      const climbRising = climbHeld && !(this.prevClimbState.get(id) ?? false);
      this.prevClimbState.set(id, climbHeld);

      const rollHeld = Boolean(input.commandoRoll);
      const rollRising = rollHeld && !(this.prevRollState.get(id) ?? false);
      this.prevRollState.set(id, rollHeld);

      const dropWeaponHeld = Boolean(input.dropWeapon);
      const dropWeaponRising = dropWeaponHeld && !(this.prevDropWeaponState.get(id) ?? false);
      this.prevDropWeaponState.set(id, dropWeaponHeld);

      const throwHeld = Boolean(input.throwAction);
      const throwRising = throwHeld && !(this.prevThrowState.get(id) ?? false);
      this.prevThrowState.set(id, throwHeld);

      // A stunned/carried victim can still mash but cannot move or attack; the carrier stays mobile.
      const isIncapacitated =
        player.actionState === 'stunned' ||
        player.actionState === 'ko_fly' ||
        player.actionState === 'skill_windup' ||
        player.actionState === 'ultimate_windup' ||
        Boolean(player.isBeingCarried) ||
        player.hitstopRemaining > 0;

      // Skip physics if exhausted/hitstop (stunned handled below)
      if (
        player.actionState === 'exhausted' ||
        player.hitstopRemaining > 0
      ) {
        // Apply damping only — but allow a carrier to still throw a carried rival.
        player.vx *= PLAYER_DAMPING;
        player.vy *= PLAYER_DAMPING;
        if (player.carriedPlayerId && !player.isBeingCarried && (grabRisingEdge || throwRising)) {
          this.applyThrow(player);
        }
      } else if (!isIncapacitated && (isScramble || phase === 'COUNTDOWN' || phase === 'ANNOUNCE')) {
        // Normal movement physics
        this.applyMovementPhysics(player, input, config);

        // Emote trigger
        if (input.emote > 0 && player.actionState !== 'emote') {
          player.actionState = 'emote';
          player.emoteIndex = input.emote;
          player.actionTimer = 1.1;
        }

        // Drop Weapon (F) — rising edge only
        if (dropWeaponRising && player.heldItem !== 'none') {
          this.applyDropWeapon(player);
        }

        // Combo: Climb (Hold LMB + Spacebar) — rising edge only
        if (climbRising && player.z < 1.6) {
          player.vz = 4.6;
          player.z = Math.max(player.z, 0.14);
          player.vx += Math.cos(player.yaw) * 2.2;
          player.vy += Math.sin(player.yaw) * 2.2;
          player.squashY = 1.22;
          player.actionState = 'ledge_grab';
          player.actionTimer = 0.28;
        } else if (input.jump && player.z <= 0.05) {
          // Jump (Space)
          player.vz = 4.2;
          player.z = 0.06;
          player.squashY = 1.24;
          player.actionState = 'jump_up';
          player.actionTimer = 0.25;
        }

        // Combo: Commando Roll (Hold Left Shift + MMB / Scroll / C) — rising edge only
        if (rollRising && player.stamina >= 16 && player.actionState !== 'dash') {
          this.applyCommandoRoll(player);
        }

        // Dropkick (Spacebar + RMB)
        if (input.dropkick && player.actionState !== 'dropkick') {
          this.applyDropkick(player);
        }

        // Kick (RMB)
        if (input.kick && player.actionState !== 'kick' && player.stamina >= 10) {
          this.applyKick(player);
        }

        // Throw (Hold LMB + RMB) — rising edge only
        if (throwRising) {
          if (player.carriedPlayerId || player.heldItem !== 'none') {
            this.applyThrow(player);
          } else if (player.actionState !== 'throw') {
            player.actionState = 'throw';
            player.actionTimer = 0.2;
            player.squashY = 0.88;
          }
        }

        // Headbutt / Block (MMB / Wheel / C)
        if (input.headbutt && player.actionState !== 'headbutt' && player.stamina >= 12) {
          this.applyHeadbutt(player);
        } else if (input.block && (player.actionTimer ?? 0) <= 0) {
          player.actionState = 'block';
        } else if (!input.block && player.actionState === 'block') {
          player.actionState = 'idle';
        }

        // Dash / Belly Bump (explicit input.bump only — holding Shift sprint uses input.dash in movement)
        if (input.bump && player.stamina >= STAMINA_COST_BUMP && player.actionState !== 'dash') {
          this.applyBump(player);
        }

        // Left / Right Punch / Slap (LMB tap)
        if (input.punchLeft && player.stamina >= STAMINA_COST_SLAP && player.actionState !== 'punch_l') {
          this.applySlap(player, 'left');
        } else if ((input.punchRight || input.slap) && player.stamina >= STAMINA_COST_SLAP && player.actionState !== 'punch_r' && player.actionState !== 'punch_l') {
          this.applySlap(player, 'right');
        }

        // Left / Right Grab (LMB hold or Q / E)
        if (grabRisingEdge) {
          this.applyGrab(player, input);
        }
        if (grabHeld && !player.carriedPlayerId && player.heldItem === 'none' && (player.actionTimer ?? 0) <= 0) {
          player.actionState = input.grabLeft && !input.grabRight ? 'grab_l' : 'grab_r';
        } else if (!grabHeld && (player.actionState === 'grab_l' || player.actionState === 'grab_r')) {
          player.actionState = 'idle';
        }

        // Special Skill (R) — telegraph wind-up 0.3–0.5s before the move fires.
        if (input.skill && player.actionState !== 'skill' && player.actionState !== 'skill_windup') {
          this.beginSkillWindup(player);
        }

        // Ultimate (F2 / Q+R) — charges by dealing KO/damage, fires at 100 charge.
        if (
          input.ultimate &&
          (player.ultimateCharge ?? 0) >= 100 &&
          (player.ultimateCooldown ?? 0) <= 0 &&
          player.actionState !== 'skill' &&
          player.actionState !== 'skill_windup' &&
          player.actionState !== 'ultimate' &&
          player.actionState !== 'ultimate_windup'
        ) {
          this.beginUltimateWindup(player);
        }
      } else if (isIncapacitated) {
        // Stunned / KO-flying players still carry knockback momentum across the arena!
        if (!player.isBeingCarried && player.hitstopRemaining <= 0) {
          player.x += player.vx * PHYSICS_DT;
          player.y += player.vy * PHYSICS_DT;
          const airDrag = player.actionState === 'ko_fly' ? 0.96 : PLAYER_DAMPING;
          player.vx *= airDrag;
          player.vy *= airDrag;
        } else {
          player.vx *= PLAYER_DAMPING;
          player.vy *= PLAYER_DAMPING;
        }
      }

      // Vertical jump/knockup gravity integration for non-carried players
      if (!player.isBeingCarried && (player.z > 0 || player.vz !== 0)) {
        const prevZ = player.z;
        player.z += player.vz * PHYSICS_DT;
        player.vz -= GRAVITY * PHYSICS_DT;
        if (player.z <= 0) {
          player.z = 0;
          if (prevZ > 0.08 && player.vz < -1.2 && player.actionState !== 'stunned' && player.actionState !== 'ko_fly') {
            player.squashY = 0.74;
            player.actionState = 'land';
            player.actionTimer = 0.16;
          }
          player.vz = 0;
          if (player.actionState === 'ko_fly') {
            player.actionState = 'stunned';
          }
        } else if (
          player.z > 0.08 &&
          player.actionState !== 'dropkick' &&
          player.actionState !== 'skill' &&
          player.actionState !== 'stunned' &&
          player.actionState !== 'ko_fly'
        ) {
          player.actionState = player.vz > 0.1 ? 'jump_up' : 'fall';
        }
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

    // Gradually shrink knockout zone during active arena scramble & check last-survivor win
    if (mode === 'plushie_knockout' && isScramble) {
      this.shrinkKnockoutZoneStep();
      this.checkArenaRoundSurvivor();
    }

    // Advance chaos / item systems while a round is live.
    if (phase !== 'WAITING' && phase !== 'FINISHED' && phase !== 'CANCELLED') {
      this.updateChaosAndItems();
    }
    
    // Chaos card timer
    if (this.state.chaosCard && this.tick >= this.state.chaosCardEndsAt) {
      this.state.chaosCard = null;
    }
  }

  private shrinkKnockoutZoneStep() {
    // Sudden Death: keep full arena for first 60s, only shrink in final 30s
    const remainingTicks = Math.max(0, this.state.phaseEndsAt - this.tick);
    if (remainingTicks > 30 * PHYSICS_TICK_HZ) return;
    const kz = this.state.knockoutZone;
    const minSpanX = 5.4;
    const minSpanY = 4.0;
    const rate = 0.065 * PHYSICS_DT; // smooth shrink during 30s Sudden Death
    if (kz.maxX - kz.minX > minSpanX) {
      kz.minX += rate;
      kz.maxX -= rate;
    }
    if (kz.maxY - kz.minY > minSpanY) {
      kz.minY += rate * 0.72;
      kz.maxY -= rate * 0.72;
    }
  }

  private checkArenaRoundSurvivor() {
    if (this.state.players.size < 2 || this.state.phase !== 'SCRAMBLE') return;
    const alive = Array.from(this.state.players.values()).filter((p) => p.connected && !p.eliminated);
    if (alive.length <= 1) {
      const winner = alive[0] ?? null;
      if (winner) {
        this.state.roundWinnerId = winner.id;
        this.state.roundWinnerName = winner.name;
        winner.safeRounds += 1;
        winner.score += 25;
      }
      this.state.phase = 'RESOLVE';
      this.state.phaseEndsAt = this.tick + Math.round(2.5 * PHYSICS_TICK_HZ);
      this.notifyStateChange();
    }
  }

  private recordHitAttribution(
    victim: PhysicsPlayerState,
    attacker: PhysicsPlayerState | null,
    cause: KillFeedEvent['cause'],
  ) {
    victim.lastHitById = attacker ? attacker.id : null;
    victim.lastHitByName = attacker ? attacker.name : null;
    victim.lastHitCause = cause;
    victim.lastHitAtTick = this.tick;

    // Dealing dizzy/damage charges the victim's attacker toward their Ultimate.
    if (attacker && attacker.id !== victim.id) {
      attacker.ultimateCharge = Math.min(100, (attacker.ultimateCharge ?? 0) + 3);
      if (attacker.ultimateCharge >= 100) attacker.ultimateCharge = 100;
    }
  }

  private pushKillFeed(victim: PhysicsPlayerState, fallbackCause: KillFeedEvent['cause'] = 'ring_out') {
    const recentHit =
      victim.lastHitById &&
      victim.lastHitById !== victim.id &&
      this.tick - (victim.lastHitAtTick ?? 0) <= 4 * PHYSICS_TICK_HZ;
    const killerId = recentHit ? (victim.lastHitById ?? null) : null;
    const killerName = recentHit ? (victim.lastHitByName ?? null) : null;
    const cause: KillFeedEvent['cause'] = recentHit
      ? (victim.lastHitCause ?? fallbackCause)
      : fallbackCause;

    if (killerId) {
      const killer = this.state.players.get(killerId);
      if (killer) killer.score += 10;
    }

    this.state.killFeed.push({
      id: `kf_${++this.killFeedSeq}_${this.tick}`,
      victimId: victim.id,
      victimName: victim.name,
      killerId,
      killerName,
      cause,
      timestamp: Date.now(),
    });
    if (this.state.killFeed.length > 8) {
      this.state.killFeed.splice(0, this.state.killFeed.length - 8);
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
    if (buffer && buffer.length > 0) {
      const input = buffer.find(i => i.tick === tick);
      if (input) return input;
      
      // Return latest available input (extrapolation)
      const latest = buffer[buffer.length - 1];
      if (latest && latest.tick < tick) {
        return { ...latest, tick };
      }
    }

    // Smart Arena Bot AI for bot players during active scramble
    const player = this.state.players.get(playerId);
    if (player?.isBot && this.state.phase === 'SCRAMBLE') {
      return computeArenaBotInput(
        player,
        this.state,
        tick,
        this.state.botDifficulty,
        (player.skillCooldown ?? 0) <= 0,
      );
    }
    
    // Default empty input
    return { tick, dx: 0, dy: 0, bump: false, slap: false, grab: false, skill: false, ultimate: false, emote: 0, mash: false, haunt: false };
  }

  private applyMovementPhysics(player: PhysicsPlayerState, input: InputSnapshot, config: MapPhysicsConfig) {
    const stats = getPlushieStats(player.plushieId);
    const isMoving = Math.abs(input.dx) > 0.01 || Math.abs(input.dy) > 0.01;
    const isSprinting = Boolean(input.dash) && isMoving && player.stamina > 2;
    if (isSprinting) {
      player.stamina = Math.max(0, player.stamina - 10 * PHYSICS_DT);
    }
    const carryFactor = player.carriedPlayerId && !player.isBeingCarried ? 0.78 : 1.0;
    const maxSpeed = PLAYER_MAX_SPEED * stats.speedMul * (isSprinting ? 1.28 : 1.0) * carryFactor;
    
    // Apply input acceleration
    if (input.dx !== 0 || input.dy !== 0) {
      const targetVx = input.dx * maxSpeed;
      const targetVy = input.dy * maxSpeed;
      
      const currentSpeed = Math.hypot(player.vx, player.vy);
      const dot = currentSpeed > 0.1 ? (player.vx * input.dx + player.vy * input.dy) / currentSpeed : 1.0;
      const isSharpCut = dot < -0.25 && currentSpeed > 1.2;
      const accelFactor = isSharpCut ? 0.14 : 0.28;

      player.vx += (targetVx - player.vx) * accelFactor;
      player.vy += (targetVy - player.vy) * accelFactor;

      if (isSharpCut) {
        player.squashY = Math.max(0.80, (player.squashY ?? 1.0) - 0.08);
      }

      const targetYaw = Math.atan2(input.dy, input.dx);
      let yawDiff = targetYaw - player.yaw;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;

      const maxTurnStep = 16.0 * PHYSICS_DT;
      const stepYaw = Math.max(-maxTurnStep, Math.min(maxTurnStep, yawDiff));
      player.yaw += stepYaw;
    }
    
    // Apply conveyor belts
    if (config.conveyorBelts) {
      for (const belt of config.conveyorBelts) {
        if (player.x >= belt.x && player.x < belt.x + belt.w &&
            player.y >= belt.y && player.y < belt.y + belt.h) {
          player.vx += belt.vx * PHYSICS_DT * 2.5;
          player.vy += belt.vy * PHYSICS_DT * 2.5;
        }
      }
    }
    
    // Apply periodic wind gusts / ocean wave pushes (alternating direction cleanly)
    if (config.windForce && config.windForce.interval > 0) {
      const periodTicks = Math.max(30, Math.round(config.windForce.interval * PHYSICS_TICK_HZ));
      const phaseInCycle = this.tick % periodTicks;
      if (phaseInCycle < 45) {
        const dirSign = Math.floor(this.tick / periodTicks) % 2 === 0 ? 1 : -1;
        player.vx += config.windForce.x * dirSign * PHYSICS_DT;
        player.vy += config.windForce.y * dirSign * PHYSICS_DT;
      }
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
    player.actionTimer = 0.22;
    player.squashY = 0.72;

    // Dash impulse in facing direction
    const dashVx = Math.cos(player.yaw) * BUMP_IMPULSE;
    const dashVy = Math.sin(player.yaw) * BUMP_IMPULSE;
    player.vx = dashVx;
    player.vy = dashVy;
    player.vz = 1.1;
  }

  private applyCommandoRoll(player: PhysicsPlayerState) {
    player.stamina = Math.max(0, player.stamina - 16);
    player.actionState = 'roll_dodge';
    player.actionTimer = 0.28;
    player.squashY = 0.62;
    player.dizzyUntil = Math.max(0, player.dizzyUntil - 0.35);
    player.vx = Math.cos(player.yaw) * BUMP_IMPULSE * 1.25;
    player.vy = Math.sin(player.yaw) * BUMP_IMPULSE * 1.25;
    player.vz = 0.85;
  }

  private applyDropWeapon(player: PhysicsPlayerState) {
    if (player.heldItem === 'none') return;
    if (player.heldItem === 'giant_candy') {
      if (this.state.giantCandy && this.state.giantCandy.holderId === player.id) {
        this.state.giantCandy.holderId = null;
        this.state.giantCandy.x = player.x + Math.cos(player.yaw) * 0.5;
        this.state.giantCandy.y = player.y + Math.sin(player.yaw) * 0.5;
      }
    } else {
      const kind = player.heldItem;
      this.state.groundItems.push({
        id: `gitem_${this.state.nextGroundItemId++}`,
        kind: kind as HCGroundItemKind,
        x: player.x + Math.cos(player.yaw) * 0.45,
        y: player.y + Math.sin(player.yaw) * 0.45,
        z: 0.25,
        vz: 0.6,
        vx: Math.cos(player.yaw) * 1.2,
        vy: Math.sin(player.yaw) * 1.2,
        fuse: kind === 'bomb' || kind === 'water_balloon' ? Math.max(1.5, player.itemFuse) : 0,
      });
    }
    player.heldItem = 'none';
    player.itemUsesLeft = 0;
    player.itemFuse = 0;
    this.notifyStateChange();
  }

  private applyMeleeConeStrike(
    attacker: PhysicsPlayerState,
    opts: {
      range: number;
      force: number;
      lift: number;
      dizzy: number;
      heavy: boolean;
      cause?: KillFeedEvent['cause'];
    },
  ): boolean {
    const attackerStats = getPlushieStats(attacker.plushieId);
    const fx = Math.cos(attacker.yaw);
    const fy = Math.sin(attacker.yaw);
    const reach = opts.range * attackerStats.reachMul;
    let landed = false;

    this.state.players.forEach((other, id) => {
      if (id === attacker.id || !other.connected || other.eliminated || other.isBeingCarried) return;
      const dx = other.x - attacker.x;
      const dy = other.y - attacker.y;
      const dist = Math.hypot(dx, dy);
      if (dist > reach) return;
      const nx = dist > 0.01 ? dx / dist : fx;
      const ny = dist > 0.01 ? dy / dist : fy;
      if (dist >= PLAYER_RADIUS * 2.1 && nx * fx + ny * fy < 0.35) return;

      if ((other.puffReflectTimer ?? 0) > 0) {
        attacker.vx -= nx * 5.8;
        attacker.vy -= ny * 5.8;
        attacker.vz = 1.2;
        attacker.actionState = 'stunned';
        attacker.dizzyUntil = Math.max(attacker.dizzyUntil, 0.7);
        other.puffReflectTimer = 0;
        this.recordHitAttribution(attacker, other, 'bonk');
        this.triggerHitstop(0.06);
        landed = true;
        return;
      }

      const otherStats = getPlushieStats(other.plushieId);
      const guardFactor = other.actionState === 'block' ? 0.45 : 1.0;
      const force = ((opts.force * attackerStats.powerMul) / otherStats.weightMul) * guardFactor;
      other.vx += nx * force;
      other.vy += ny * force;
      other.vz = Math.max(other.vz, opts.lift * guardFactor);
      this.recordHitAttribution(other, attacker, opts.cause ?? 'bonk');

      if (other.actionState === 'block') {
        other.actionState = 'hit_react';
        other.actionTimer = 0.2;
        this.triggerHitstop(0.04);
      } else {
        other.actionState = opts.heavy ? 'ko_fly' : 'stunned';
        other.dizzyUntil = Math.max(other.dizzyUntil, opts.dizzy);
        if (other.mashEscapeGrace <= 0) {
          other.mashRemaining = Math.max(other.mashRemaining, 2.4);
          other.mashPresses = 0;
          other.mashRequired = 8;
        }
        this.triggerHitstop(opts.heavy ? 0.06 : 0.045);
      }
      landed = true;
    });

    return landed;
  }

  private applyKick(player: PhysicsPlayerState) {
    if (player.stamina < 10) return;
    player.stamina -= 10;
    player.actionState = 'kick';
    player.actionTimer = 0.24;
    player.squashY = 0.9;
    player.vx += Math.cos(player.yaw) * 2.4;
    player.vy += Math.sin(player.yaw) * 2.4;
    player.cameraImpulse = 0.55;
    this.applyMeleeConeStrike(player, {
      range: 1.35,
      force: 4.4,
      lift: 1.25,
      dizzy: 0.75,
      heavy: false,
    });
  }

  private applyDropkick(player: PhysicsPlayerState) {
    player.stamina = Math.max(0, player.stamina - 18);
    player.actionState = 'dropkick';
    player.actionTimer = 0.36;
    player.squashY = 1.14;
    player.vx = Math.cos(player.yaw) * BUMP_IMPULSE * 1.15;
    player.vy = Math.sin(player.yaw) * BUMP_IMPULSE * 1.15;
    player.vz = 2.4;
    player.z = Math.max(player.z, 0.08);
    player.cameraImpulse = 0.75;
    this.applyMeleeConeStrike(player, {
      range: 1.5,
      force: 5.4,
      lift: 1.9,
      dizzy: 1.15,
      heavy: true,
    });
  }

  private applyHeadbutt(player: PhysicsPlayerState) {
    player.stamina = Math.max(0, player.stamina - 12);
    player.actionState = 'headbutt';
    player.actionTimer = 0.24;
    player.squashY = 0.86;
    player.vx += Math.cos(player.yaw) * 3.2;
    player.vy += Math.sin(player.yaw) * 3.2;
    player.cameraImpulse = 0.7;
    this.applyMeleeConeStrike(player, {
      range: 1.25,
      force: 4.8,
      lift: 1.3,
      dizzy: 1.0,
      heavy: true,
    });
  }

  private applySlap(player: PhysicsPlayerState, hand: 'left' | 'right' = 'right') {
    if (player.stamina < STAMINA_COST_SLAP) return;

    const held = player.heldItem;
    const meleeSpec = held !== 'none' ? MELEE_WEAPON_SPECS[held as HCGroundItemKind] : undefined;
    const gadgetSpec = held !== 'none' ? GADGET_WEAPON_SPECS[held as HCGroundItemKind] : undefined;
    const hasWeapon = (meleeSpec || gadgetSpec) && player.itemUsesLeft > 0;

    player.stamina -= hasWeapon ? Math.round(STAMINA_COST_SLAP * 0.5) : STAMINA_COST_SLAP;
    player.actionState = hand === 'left' ? 'punch_l' : 'punch_r';
    player.actionTimer = 0.24;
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
            other.vz = 1.6;
            other.actionState = 'ko_fly';
            other.dizzyUntil = Math.max(other.dizzyUntil, gadgetSpec.dizzy);
            this.recordHitAttribution(other, player, 'weapon');
            if (other.mashEscapeGrace <= 0) {
              other.mashRemaining = Math.max(other.mashRemaining, 2.2);
              other.mashPresses = 0;
              other.mashRequired = 8;
            }
          }
        }
      });
    } else if (meleeSpec && player.itemUsesLeft > 0) {
      this.applyMeleeConeStrike(player, {
        range: 1.55,
        force: meleeSpec.force,
        lift: 1.9,
        dizzy: meleeSpec.dizzy,
        heavy: true,
        cause: 'weapon',
      });
    } else {
      this.applyMeleeConeStrike(player, {
        range: 1.25,
        force: 3.6,
        lift: 0.95,
        dizzy: 0.75,
        heavy: false,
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

    // 1) Try to grab a stunned/dizzy/exhausted rival in range (Party Animals style carry).
    let grabbed: PhysicsPlayerState | null = null;
    this.state.players.forEach((other, id) => {
      if (grabbed) return;
      if (id === player.id) return;
      if (!other.connected || other.eliminated || other.isBeingCarried || other.mashEscapeGrace > 0) return;
      if (other.actionState !== 'stunned' && other.actionState !== 'exhausted' && other.dizzyUntil <= 0.2) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      if (Math.sqrt(dx * dx + dy * dy) <= GRAB_RANGE) {
        grabbed = other;
      }
    });
    if (grabbed) {
      const victim = grabbed as PhysicsPlayerState;
      player.carriedPlayerId = victim.id;
      player.isBeingCarried = false;
      player.actionState = 'grab';
      player.stamina = Math.max(0, player.stamina - 8);
      victim.carriedPlayerId = player.id;
      victim.isBeingCarried = true;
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
      player.isBeingCarried = false;
      player.actionState = 'throw';
      player.actionTimer = 0.24;
      player.squashY = 0.8;
      player.hitstopRemaining = 0.04;
      if (victim) {
        victim.carriedPlayerId = null;
        victim.isBeingCarried = false;
        victim.actionState = 'ko_fly';
        victim.dizzyUntil = 1.2;
        victim.mashRemaining = 0;
        victim.vx = Math.cos(player.yaw) * THROW_IMPULSE;
        victim.vy = Math.sin(player.yaw) * THROW_IMPULSE;
        victim.vz = THROW_LIFT;
        victim.z = Math.max(victim.z, 0.2);
        victim.hitstopRemaining = 0.04;
        this.recordHitAttribution(victim, player, 'bonk');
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

  // Special Skill (R) — 0.3–0.5s telegraph wind-up before the move fires.
  private beginSkillWindup(player: PhysicsPlayerState) {
    if ((player.skillCooldown ?? 0) > 0) return;
    player.actionState = 'skill_windup';
    player.actionTimer = 0.4; // telegraph 0.3–0.5s
    player.squashY = 0.72; // anticipation squash
    player.cameraImpulse = 0.25;
  }

  private executeSkill(player: PhysicsPlayerState) {
    const stats = getPlushieStats(player.plushieId);
    player.skillCooldown = stats.skillCooldownSec;

    // Species signature arena skills
    const skills: Record<string, () => void> = {
      bo: () => this.skillButtSlam(player), // Corgi: Hip Bump 180° knockback
      miu: () => this.skillPounce(player), // Cat: Quick Pounce lunge
      mochi: () => this.skillSpringJump(player), // Rabbit: Bunny Hop leap + shockwave
      bep: () => this.skillQuackWave(player), // Duck: Sonic Quack 360° push
      com: () => this.skillPuffCounter(player), // Frog: Puff Shield reflect/pull
      bong: () => this.skillFluffyRoll(player), // Red Panda: Fluff Roll bowling charge
      hatde: () => this.skillTangerineSlide(player), // Capybara: Tangerine Drop hazard peel
      bu: () => this.skillDinoStomp(player), // Dino: Dino Stomp AoE stun
      bang: () => this.skillIceSlide(player),
      suong: () => this.skillSnowPuff(player),
      gai: () => this.skillQuillBurst(player),
      bot: () => this.skillBubbleBurst(player),
      li: () => this.skillRiverDash(player),
      mai: () => this.skillShellBash(player),
    };

    const skillFn = skills[player.plushieId];
    if (skillFn) {
      skillFn();
    }
    this.triggerHitstop(0.05);
    player.actionState = 'skill';
    player.actionTimer = 0.14;
  }

  // Ultimate (F2 / Q+R) — charges by dealing KO/damage (max 100), fires after a 0.4s telegraph.
  private beginUltimateWindup(player: PhysicsPlayerState) {
    player.actionState = 'ultimate_windup';
    player.actionTimer = 0.4;
    player.squashY = 0.65;
    player.cameraImpulse = 0.4;
  }

  private executeUltimate(player: PhysicsPlayerState) {
    player.ultimateCharge = 0;
    player.ultimateCooldown = 40;
    this.triggerHitstop(0.08);

    const ultimates: Record<string, () => void> = {
      bo: () => this.ultimateZoomies(player), // Corgi: speed ×1.6 + strong contact knockback
      miu: () => this.ultimateNineLives(player), // Cat: clear dizzy + brief invuln/reflect
      mochi: () => this.ultimateCarrotBarrage(player), // Rabbit: high leap + big shockwave
      bep: () => this.ultimateRubberDuckFlood(player), // Duck: 360° big push + slip
      com: () => this.ultimateBigPuff(player), // Frog: reflect window + pull + stun
      bong: () => this.ultimateBambooRoll(player), // Red Panda: long bowling charge
      hatde: () => this.ultimateTangerineSlide(player), // Capybara: big slide + banana peels
      bu: () => this.ultimateMegaStomp(player), // Dino: massive AoE stun
      bang: () => this.ultimateIceSlide(player),
      suong: () => this.ultimateSnowPuff(player),
      gai: () => this.ultimateQuillBurst(player),
      bot: () => this.ultimateBubbleBurst(player),
      li: () => this.ultimateRiverDash(player),
      mai: () => this.ultimateShellBash(player),
    };

    const fn = ultimates[player.plushieId];
    if (fn) fn();
    player.actionState = 'ultimate';
    player.actionTimer = 0.16;
  }

  private ultimateZoomies(player: PhysicsPlayerState) {
    const stats = getPlushieStats(player.plushieId);
    const fx = Math.cos(player.yaw);
    const fy = Math.sin(player.yaw);
    player.vx = fx * BUMP_IMPULSE * 1.6;
    player.vy = fy * BUMP_IMPULSE * 1.6;
    player.vz = 1.4;
    player.squashY = 0.7;
    this.state.players.forEach((other) => {
      if (other.id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 3.0 * stats.reachMul && dist > 0.05) {
        const nx = dx / dist;
        const ny = dy / dist;
        other.vx += nx * 9;
        other.vy += ny * 9;
        other.vz = 1.8;
        other.actionState = 'ko_fly';
        other.dizzyUntil = Math.max(other.dizzyUntil, 1.2);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private ultimateNineLives(player: PhysicsPlayerState) {
    player.dizzyUntil = 0;
    player.puffReflectTimer = 5; // brief invuln / reflect window
    player.squashY = 1.4;
    this.state.players.forEach((other) => {
      if (other.id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2.6 && dist > 0.05) {
        const nx = dx / dist;
        const ny = dy / dist;
        other.vx += nx * 5;
        other.vy += ny * 5;
        other.vz = 1.2;
        other.actionState = 'hit_react';
        other.dizzyUntil = Math.max(other.dizzyUntil, 0.8);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private ultimateCarrotBarrage(player: PhysicsPlayerState) {
    player.vz = 4.2;
    player.z = Math.max(player.z, 0.2);
    player.squashY = 1.3;
    this.state.players.forEach((other) => {
      if (other.id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2.8 && dist > 0.05) {
        const nx = dx / dist;
        const ny = dy / dist;
        other.vx += nx * 7;
        other.vy += ny * 7;
        other.vz = 1.8;
        other.actionState = 'hit_react';
        other.dizzyUntil = Math.max(other.dizzyUntil, 1.0);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private ultimateRubberDuckFlood(player: PhysicsPlayerState) {
    this.state.players.forEach((other) => {
      if (other.id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 3.4 && dist > 0.05) {
        const nx = dx / dist;
        const ny = dy / dist;
        other.vx += nx * 7;
        other.vy += ny * 7;
        other.vz = 1.0;
        other.actionState = 'stunned';
        other.dizzyUntil = Math.max(other.dizzyUntil, 1.1);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
    // Leave slippery banana peels around the stage.
    for (let i = 0; i < 5; i += 1) {
      const angle = (i / 5) * Math.PI * 2;
      this.state.groundItems.push({
        id: `gitem_${this.state.nextGroundItemId++}`,
        kind: 'banana',
        x: player.x + Math.cos(angle) * 2.2,
        y: player.y + Math.sin(angle) * 2.2,
        z: 0,
        vz: 0,
        vx: 0,
        vy: 0,
        fuse: 0,
      });
    }
    this.notifyStateChange();
  }

  private ultimateBigPuff(player: PhysicsPlayerState) {
    player.puffReflectTimer = 6;
    player.squashY = 1.35;
    const fx = Math.cos(player.yaw);
    const fy = Math.sin(player.yaw);
    this.state.players.forEach((other) => {
      if (other.id === player.id || !other.connected || other.eliminated) return;
      const dx = player.x - other.x;
      const dy = player.y - other.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 3.0 && dist > 0.5) {
        other.vx += (dx / dist) * 4.5;
        other.vy += (dy / dist) * 4.5;
        other.vz = 1.0;
        other.actionState = 'hit_react';
        other.dizzyUntil = Math.max(other.dizzyUntil, 0.9);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
    player.vx -= fx * 3;
    player.vy -= fy * 3;
  }

  private ultimateBambooRoll(player: PhysicsPlayerState) {
    const stats = getPlushieStats(player.plushieId);
    const fx = Math.cos(player.yaw);
    const fy = Math.sin(player.yaw);
    player.vx = fx * BUMP_IMPULSE * 1.8;
    player.vy = fy * BUMP_IMPULSE * 1.8;
    player.vz = 0.9;
    player.squashY = 0.68;
    this.state.players.forEach((other) => {
      if (other.id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2.4 * stats.reachMul && dist > 0.05 && (dx * fx + dy * fy) / dist >= 0.2) {
        const nx = dx / dist;
        const ny = dy / dist;
        other.vx += nx * 8.5;
        other.vy += ny * 8.5;
        other.vz = 1.6;
        other.actionState = 'ko_fly';
        other.dizzyUntil = Math.max(other.dizzyUntil, 1.1);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private ultimateTangerineSlide(player: PhysicsPlayerState) {
    const fx = Math.cos(player.yaw);
    const fy = Math.sin(player.yaw);
    player.vx = fx * BUMP_IMPULSE * 1.5;
    player.vy = fy * BUMP_IMPULSE * 1.5;
    player.squashY = 0.7;
    for (let i = 0; i < 4; i += 1) {
      const offset = (i - 1.5) * 0.9;
      this.state.groundItems.push({
        id: `gitem_${this.state.nextGroundItemId++}`,
        kind: 'banana',
        x: player.x - fx * 0.9 + -fy * offset,
        y: player.y - fy * 0.9 + fx * offset,
        z: 0.15,
        vz: 0.6,
        vx: -fx * 0.8,
        vy: -fy * 0.8,
        fuse: 0,
      });
    }
    this.notifyStateChange();
  }

  private ultimateMegaStomp(player: PhysicsPlayerState) {
    player.squashY = 0.6;
    this.triggerHitstop(0.08);
    this.state.players.forEach((other) => {
      if (other.id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 3.2 && dist > 0.05) {
        const nx = dx / dist;
        const ny = dy / dist;
        other.vx += nx * 7.5;
        other.vy += ny * 7.5;
        other.vz = 2.0;
        other.actionState = 'stunned';
        other.dizzyUntil = Math.max(other.dizzyUntil, 1.6);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private ultimateIceSlide(player: PhysicsPlayerState) {
    const stats = getPlushieStats(player.plushieId);
    const fx = Math.cos(player.yaw);
    const fy = Math.sin(player.yaw);
    player.vx = fx * BUMP_IMPULSE * 1.4;
    player.vy = fy * BUMP_IMPULSE * 1.4;
    player.squashY = 0.72;
    this.state.players.forEach((other) => {
      if (other.id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 3.0 * stats.reachMul && dist > 0.05 && (dx * fx + dy * fy) / dist >= 0.3) {
        const nx = dx / dist;
        const ny = dy / dist;
        other.vx += nx * 7;
        other.vy += ny * 7;
        other.vz = 1.1;
        other.actionState = 'hit_react';
        other.dizzyUntil = Math.max(other.dizzyUntil, 0.9);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private ultimateSnowPuff(player: PhysicsPlayerState) {
    this.state.players.forEach((other) => {
      if (other.id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 3.3 && dist > 0.05) {
        const nx = dx / dist;
        const ny = dy / dist;
        other.vx += nx * 6.5;
        other.vy += ny * 6.5;
        other.vz = 1.0;
        other.actionState = 'stunned';
        other.dizzyUntil = Math.max(other.dizzyUntil, 0.85);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private ultimateQuillBurst(player: PhysicsPlayerState) {
    player.squashY = 1.25;
    this.state.players.forEach((other) => {
      if (other.id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2.5 && dist > 0.05) {
        const nx = dx / dist;
        const ny = dy / dist;
        other.vx += nx * 8;
        other.vy += ny * 8;
        other.vz = 0.9;
        other.dizzyUntil = Math.max(other.dizzyUntil, 0.7);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private ultimateBubbleBurst(player: PhysicsPlayerState) {
    player.squashY = 1.3;
    this.state.players.forEach((other) => {
      if (other.id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 3.1 && dist > 0.05) {
        const nx = dx / dist;
        const ny = dy / dist;
        other.vx += nx * 5.5;
        other.vy += ny * 5.5;
        other.vz = 2.2;
        other.actionState = 'hit_react';
        other.dizzyUntil = Math.max(other.dizzyUntil, 0.9);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private ultimateRiverDash(player: PhysicsPlayerState) {
    const stats = getPlushieStats(player.plushieId);
    const fx = Math.cos(player.yaw);
    const fy = Math.sin(player.yaw);
    player.vx = fx * BUMP_IMPULSE * 1.5;
    player.vy = fy * BUMP_IMPULSE * 1.5;
    player.squashY = 0.7;
    this.state.players.forEach((other) => {
      if (other.id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2.7 * stats.reachMul && dist > 0.05 && (dx * fx + dy * fy) / dist >= 0.25) {
        const nx = dx / dist;
        const ny = dy / dist;
        other.vx += nx * 6.5;
        other.vy += ny * 6.5;
        other.vz = 1.3;
        other.actionState = 'stunned';
        other.dizzyUntil = Math.max(other.dizzyUntil, 0.8);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private ultimateShellBash(player: PhysicsPlayerState) {
    const stats = getPlushieStats(player.plushieId);
    const fx = Math.cos(player.yaw);
    const fy = Math.sin(player.yaw);
    player.vx = fx * BUMP_IMPULSE * 1.1;
    player.vy = fy * BUMP_IMPULSE * 1.1;
    player.squashY = 0.72;
    this.triggerHitstop(0.05);
    this.state.players.forEach((other) => {
      if (other.id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2.6 * stats.reachMul && dist > 0.05 && (dx * fx + dy * fy) / dist >= 0.15) {
        const nx = dx / dist;
        const ny = dy / dist;
        other.vx += nx * 7;
        other.vy += ny * 7;
        other.vz = 1.5;
        other.actionState = 'stunned';
        other.dizzyUntil = Math.max(other.dizzyUntil, 1.2);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private skillButtSlam(player: PhysicsPlayerState) {
    // Corgi (Bơ): Hip Bump 180° backward-arc knockback
    const stats = getPlushieStats(player.plushieId);
    player.vx = -Math.cos(player.yaw) * BUMP_IMPULSE * 1.15;
    player.vy = -Math.sin(player.yaw) * BUMP_IMPULSE * 1.15;
    player.vz = 1.0;
    player.squashY = 0.65;
    this.state.players.forEach((other, id) => {
      if (id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2.3 * stats.reachMul && dist > 0.05) {
        const otherStats = getPlushieStats(other.plushieId);
        const knock = (7.2 * stats.powerMul) / otherStats.weightMul;
        other.vx += (dx / dist) * knock;
        other.vy += (dy / dist) * knock;
        other.vz = 1.6;
        other.actionState = 'ko_fly';
        other.dizzyUntil = Math.max(other.dizzyUntil, 0.9);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private skillPounce(player: PhysicsPlayerState) {
    // Cat (Miu): Quick Pounce forward lunge clearing stun & striking target
    const stats = getPlushieStats(player.plushieId);
    player.vx = Math.cos(player.yaw) * BUMP_IMPULSE * 1.35;
    player.vy = Math.sin(player.yaw) * BUMP_IMPULSE * 1.35;
    player.vz = 1.3;
    player.dizzyUntil = 0;
    const fx = Math.cos(player.yaw);
    const fy = Math.sin(player.yaw);
    this.state.players.forEach((other, id) => {
      if (id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2.2 * stats.reachMul && dist > 0.05 && (dx * fx + dy * fy) / dist >= 0.35) {
        const otherStats = getPlushieStats(other.plushieId);
        const knock = (6.4 * stats.powerMul) / otherStats.weightMul;
        other.vx += (dx / dist) * knock;
        other.vy += (dy / dist) * knock;
        other.vz = 1.2;
        other.actionState = 'stunned';
        other.dizzyUntil = Math.max(other.dizzyUntil, 0.85);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private skillSpringJump(player: PhysicsPlayerState) {
    // Rabbit (Mochi): Bunny Hop high leap + shockwave push
    const stats = getPlushieStats(player.plushieId);
    player.vz = 3.4;
    player.z = Math.max(player.z, 0.2);
    player.squashY = 1.28;
    this.state.players.forEach((other, id) => {
      if (id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2.2 * stats.reachMul && dist > 0.05) {
        const otherStats = getPlushieStats(other.plushieId);
        const knock = (5.6 * stats.powerMul) / otherStats.weightMul;
        other.vx += (dx / dist) * knock;
        other.vy += (dy / dist) * knock;
        other.vz = 1.8;
        other.actionState = 'hit_react';
        other.actionTimer = 0.24;
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private skillQuackWave(player: PhysicsPlayerState) {
    // Duck (Bép): Sonic Quack 360° sound wave pushes & dizzies nearby rivals
    const stats = getPlushieStats(player.plushieId);
    this.state.players.forEach((other, id) => {
      if (id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= 2.7 * stats.reachMul && dist > 0.05) {
        const otherStats = getPlushieStats(other.plushieId);
        const knock = (6.6 * stats.powerMul) / otherStats.weightMul;
        other.vx += (dx / dist) * knock;
        other.vy += (dy / dist) * knock;
        other.vz = 1.1;
        other.actionState = 'stunned';
        other.dizzyUntil = Math.max(other.dizzyUntil, 1.0);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private skillPuffCounter(player: PhysicsPlayerState) {
    // Frog (Cốm): Puff Shield — reflects incoming hits for 1.4s & tugs nearby rival off-balance
    const stats = getPlushieStats(player.plushieId);
    player.squashY = 1.32;
    player.puffReflectTimer = 1.4;
    this.state.players.forEach((other, id) => {
      if (id === player.id || !other.connected || other.eliminated) return;
      const dx = player.x - other.x;
      const dy = player.y - other.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2.4 * stats.reachMul && dist > 0.5) {
        other.vx += (dx / dist) * 3.8;
        other.vy += (dy / dist) * 3.8;
        other.actionState = 'hit_react';
        other.actionTimer = 0.22;
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private skillFluffyRoll(player: PhysicsPlayerState) {
    // Red Panda (Bông): Fluff Roll bowling charge knocking enemies aside
    const stats = getPlushieStats(player.plushieId);
    player.vx = Math.cos(player.yaw) * BUMP_IMPULSE * 1.35;
    player.vy = Math.sin(player.yaw) * BUMP_IMPULSE * 1.35;
    player.squashY = 0.72;
    this.state.players.forEach((other, id) => {
      if (id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 1.9 * stats.reachMul && dist > 0.05) {
        const otherStats = getPlushieStats(other.plushieId);
        const knock = (6.8 * stats.powerMul) / otherStats.weightMul;
        other.vx += (dx / dist) * knock;
        other.vy += (dy / dist) * knock;
        other.vz = 1.4;
        other.actionState = 'ko_fly';
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private skillTangerineSlide(player: PhysicsPlayerState) {
    // Capybara (Hạt Dẻ): Tangerine Drop — forward slide + drops slippery peel hazard behind
    player.vx = Math.cos(player.yaw) * BUMP_IMPULSE * 1.25;
    player.vy = Math.sin(player.yaw) * BUMP_IMPULSE * 1.25;
    this.state.groundItems.push({
      id: `tangerine_${this.state.nextGroundItemId++}`,
      kind: 'banana',
      x: player.x - Math.cos(player.yaw) * 0.75,
      y: player.y - Math.sin(player.yaw) * 0.75,
      z: 0.15,
      vz: 0.8,
      vx: -Math.cos(player.yaw) * 1.2,
      vy: -Math.sin(player.yaw) * 1.2,
      fuse: 0,
    });
    this.notifyStateChange();
  }

  private skillDinoStomp(player: PhysicsPlayerState) {
    // Dino (Bự): Dino Stomp heavy AoE shockwave stun
    const stats = getPlushieStats(player.plushieId);
    player.squashY = 0.7;
    this.triggerHitstop(0.06);
    this.state.players.forEach((other, id) => {
      if (id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= 2.4 * stats.reachMul) {
        const otherStats = getPlushieStats(other.plushieId);
        const nx = dist > 0.05 ? dx / dist : 1;
        const ny = dist > 0.05 ? dy / dist : 0;
        const knock = (6.5 * stats.powerMul) / otherStats.weightMul;
        other.vx += nx * knock;
        other.vy += ny * knock;
        other.actionState = 'stunned';
        other.dizzyUntil = Math.max(other.dizzyUntil, 1.5);
        other.vz = 1.6;
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private skillIceSlide(player: PhysicsPlayerState) {
    const stats = getPlushieStats(player.plushieId);
    const fx = Math.cos(player.yaw);
    const fy = Math.sin(player.yaw);
    player.vx = fx * BUMP_IMPULSE * 1.15;
    player.vy = fy * BUMP_IMPULSE * 1.15;
    player.squashY = 0.78;
    this.state.players.forEach((other, id) => {
      if (id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2.5 * stats.reachMul && dist > 0.05 && (dx * fx + dy * fy) / dist >= 0.35) {
        const otherStats = getPlushieStats(other.plushieId);
        const knock = (6.1 * stats.powerMul) / otherStats.weightMul;
        other.vx += (dx / dist) * knock;
        other.vy += (dy / dist) * knock;
        other.vz = 1.0;
        other.actionState = 'hit_react';
        other.actionTimer = 0.24;
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private skillSnowPuff(player: PhysicsPlayerState) {
    const stats = getPlushieStats(player.plushieId);
    this.state.players.forEach((other, id) => {
      if (id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2.8 * stats.reachMul && dist > 0.05) {
        const otherStats = getPlushieStats(other.plushieId);
        const knock = (5.8 * stats.powerMul) / otherStats.weightMul;
        other.vx += (dx / dist) * knock;
        other.vy += (dy / dist) * knock;
        other.vz = 1.0;
        other.actionState = 'stunned';
        other.dizzyUntil = Math.max(other.dizzyUntil, 0.75);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private skillQuillBurst(player: PhysicsPlayerState) {
    const stats = getPlushieStats(player.plushieId);
    player.squashY = 1.18;
    this.state.players.forEach((other, id) => {
      if (id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2.0 * stats.reachMul && dist > 0.05) {
        const otherStats = getPlushieStats(other.plushieId);
        const knock = (7.1 * stats.powerMul) / otherStats.weightMul;
        other.vx += (dx / dist) * knock;
        other.vy += (dy / dist) * knock;
        other.vz = 0.8;
        other.dizzyUntil = Math.max(other.dizzyUntil, 0.55);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private skillBubbleBurst(player: PhysicsPlayerState) {
    const stats = getPlushieStats(player.plushieId);
    player.squashY = 1.22;
    this.state.players.forEach((other, id) => {
      if (id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2.6 * stats.reachMul && dist > 0.05) {
        const otherStats = getPlushieStats(other.plushieId);
        const knock = (4.8 * stats.powerMul) / otherStats.weightMul;
        other.vx += (dx / dist) * knock;
        other.vy += (dy / dist) * knock;
        other.vz = 2.0;
        other.actionState = 'hit_react';
        other.actionTimer = 0.24;
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private skillRiverDash(player: PhysicsPlayerState) {
    const stats = getPlushieStats(player.plushieId);
    const fx = Math.cos(player.yaw);
    const fy = Math.sin(player.yaw);
    player.vx = fx * BUMP_IMPULSE * 1.3;
    player.vy = fy * BUMP_IMPULSE * 1.3;
    player.squashY = 0.76;
    this.state.players.forEach((other, id) => {
      if (id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2.3 * stats.reachMul && dist > 0.05 && (dx * fx + dy * fy) / dist >= 0.25) {
        const otherStats = getPlushieStats(other.plushieId);
        const knock = (5.8 * stats.powerMul) / otherStats.weightMul;
        other.vx += (dx / dist) * knock;
        other.vy += (dy / dist) * knock;
        other.vz = 1.2;
        other.actionState = 'stunned';
        other.dizzyUntil = Math.max(other.dizzyUntil, 0.7);
        this.recordHitAttribution(other, player, 'bonk');
      }
    });
  }

  private skillShellBash(player: PhysicsPlayerState) {
    const stats = getPlushieStats(player.plushieId);
    const fx = Math.cos(player.yaw);
    const fy = Math.sin(player.yaw);
    player.vx = fx * BUMP_IMPULSE * 0.9;
    player.vy = fy * BUMP_IMPULSE * 0.9;
    player.squashY = 0.72;
    this.triggerHitstop(0.04);
    this.state.players.forEach((other, id) => {
      if (id === player.id || !other.connected || other.eliminated) return;
      const dx = other.x - player.x;
      const dy = other.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 2.2 * stats.reachMul && dist > 0.05 && (dx * fx + dy * fy) / dist >= 0.1) {
        const otherStats = getPlushieStats(other.plushieId);
        const knock = (6.0 * stats.powerMul) / otherStats.weightMul;
        other.vx += (dx / dist) * knock;
        other.vy += (dy / dist) * knock;
        other.vz = 1.4;
        other.actionState = 'stunned';
        other.dizzyUntil = Math.max(other.dizzyUntil, 1.0);
        this.recordHitAttribution(other, player, 'bonk');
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
    if (player.eliminated) return;

    // Check if player is out of bounds -> Ring-Out KO!
    if (
      player.x < knockoutZone.minX ||
      player.x > knockoutZone.maxX ||
      player.y < knockoutZone.minY ||
      player.y > knockoutZone.maxY
    ) {
      player.connected = false; // becomes ghost
      player.eliminated = true;
      if (player.carriedPlayerId) {
        const partner = this.state.players.get(player.carriedPlayerId);
        if (partner && partner.carriedPlayerId === player.id) {
          partner.carriedPlayerId = null;
          partner.isBeingCarried = false;
          if (partner.actionState === 'grab') partner.actionState = 'idle';
        }
        player.carriedPlayerId = null;
        player.isBeingCarried = false;
      }
      player.actionState = 'stunned';
      player.dizzyUntil = 999; // permanent until next round
      player.vx = 0;
      player.vy = 0;
      player.vz = 1; // float up
      player.hauntCooldown = 0; // ready to haunt immediately
      this.pushKillFeed(player, 'ring_out');
      this.notifyStateChange();
      return;
    }

    // Ledge grab mechanic (only triggers when moving slowly near edge — hard knockbacks ring out!)
    const speed = Math.hypot(player.vx, player.vy);
    const margin = 0.28;
    const nearLeftEdge = player.x - PLAYER_RADIUS < knockoutZone.minX + margin && player.vx < 0;
    const nearRightEdge = player.x + PLAYER_RADIUS > knockoutZone.maxX - margin && player.vx > 0;
    const nearTopEdge = player.y - PLAYER_RADIUS < knockoutZone.minY + margin && player.vy < 0;
    const nearBottomEdge = player.y + PLAYER_RADIUS > knockoutZone.maxY - margin && player.vy > 0;

    if (
      (nearLeftEdge || nearRightEdge || nearTopEdge || nearBottomEdge) &&
      speed < 4.8 &&
      player.actionState !== 'stunned' &&
      player.actionState !== 'ko_fly' &&
      player.stamina > 0 &&
      player.actionState !== 'ledge_grab'
    ) {
      player.actionState = 'ledge_grab';
      player.vx = 0;
      player.vy = 0;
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
    
    // Hazards (launch pads, steam bursts, bounce blocks)
    if (config.hazards) {
      const pStats = getPlushieStats(player.plushieId);
      for (const hazard of config.hazards) {
        if (hazard.periodicIntervalTicks && this.tick % hazard.periodicIntervalTicks > 36) {
          continue;
        }
        const dx = player.x - hazard.x;
        const dy = player.y - hazard.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= hazard.radius + PLAYER_RADIUS) {
          if (hazard.knockback > 0) {
            const nx = dist > 0.05 ? dx / dist : Math.cos(player.yaw);
            const ny = dist > 0.05 ? dy / dist : Math.sin(player.yaw);
            const kb = hazard.knockback / pStats.weightMul;
            player.vx += nx * kb;
            player.vy += ny * kb;
            player.vz = Math.max(player.vz, hazard.lift ?? 0.9);
            player.z = Math.max(player.z, 0.06);
            this.recordHitAttribution(player, null, 'hazard');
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

        // A carried victim rides overhead — skip physical separation with their carrier or others.
        if (a.isBeingCarried || b.isBeingCarried) continue;
        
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

          const isAttacking = (st: PhysicsActionState) =>
            st === 'dash' ||
            st === 'slap' ||
            st === 'punch_l' ||
            st === 'punch_r' ||
            st === 'kick' ||
            st === 'dropkick' ||
            st === 'headbutt' ||
            st === 'skill';
          const isHeavyStrike = (st: PhysicsActionState) =>
            st === 'dropkick' || st === 'headbutt' || st === 'skill';
          const isSlapStrike = (st: PhysicsActionState) =>
            st === 'slap' || st === 'punch_l' || st === 'punch_r' || st === 'kick' || isHeavyStrike(st);

          const aMelee = a.heldItem !== 'none' && a.itemUsesLeft > 0 && isSlapStrike(a.actionState)
            ? MELEE_WEAPON_SPECS[a.heldItem as HCGroundItemKind]
            : undefined;
          const bMelee = b.heldItem !== 'none' && b.itemUsesLeft > 0 && isSlapStrike(b.actionState)
            ? MELEE_WEAPON_SPECS[b.heldItem as HCGroundItemKind]
            : undefined;

          // Attack collision resolution (with species power/weight multipliers & Puff Shield reflect)
          const aStats = getPlushieStats(a.plushieId);
          const bStats = getPlushieStats(b.plushieId);
          const nx = dx / dist;
          const ny = dy / dist;

          if (isAttacking(a.actionState) && (b.lastHitAtTick ?? -1) < this.tick) {
            if ((b.puffReflectTimer ?? 0) > 0) {
              // Frog Puff Shield reflects knockback back onto attacker!
              a.vx -= nx * 5.8;
              a.vy -= ny * 5.8;
              a.vz = 1.2;
              a.actionState = 'stunned';
              a.dizzyUntil = Math.max(a.dizzyUntil, 0.7);
              b.puffReflectTimer = 0;
              this.recordHitAttribution(a, b, 'bonk');
              this.triggerHitstop(0.06);
            } else {
              const guardFactor = b.actionState === 'block' ? 0.45 : 1.0;
              const baseForce = aMelee ? aMelee.force : isHeavyStrike(a.actionState) ? 5.2 : 3.4;
              const force = ((baseForce * aStats.powerMul) / bStats.weightMul) * guardFactor;
              b.vx += nx * force;
              b.vy += ny * force;
              b.vz = isHeavyStrike(a.actionState) ? 2.1 * guardFactor : 0.95 * guardFactor;
              this.recordHitAttribution(b, a, aMelee ? 'weapon' : 'bonk');
              if (b.actionState === 'block') {
                b.actionState = 'hit_react';
                b.actionTimer = 0.2;
                this.triggerHitstop(0.04);
              } else if (isSlapStrike(a.actionState) || b.actionState === 'stunned') {
                b.actionState = isHeavyStrike(a.actionState) || aMelee ? 'ko_fly' : 'stunned';
                b.dizzyUntil = aMelee ? aMelee.dizzy : isHeavyStrike(a.actionState) ? 1.2 : 0.8;
                this.triggerHitstop(aMelee || isHeavyStrike(a.actionState) ? 0.06 : 0.045);
                if (b.mashEscapeGrace <= 0) {
                  b.mashRemaining = Math.max(b.mashRemaining, 2.5);
                  b.mashPresses = 0;
                  b.mashRequired = 8;
                }
              }
            }
          }
          if (isAttacking(b.actionState) && (a.lastHitAtTick ?? -1) < this.tick) {
            if ((a.puffReflectTimer ?? 0) > 0) {
              b.vx += nx * 5.8;
              b.vy += ny * 5.8;
              b.vz = 1.2;
              b.actionState = 'stunned';
              b.dizzyUntil = Math.max(b.dizzyUntil, 0.7);
              a.puffReflectTimer = 0;
              this.recordHitAttribution(b, a, 'bonk');
              this.triggerHitstop(0.06);
            } else {
              const guardFactor = a.actionState === 'block' ? 0.45 : 1.0;
              const baseForce = bMelee ? bMelee.force : isHeavyStrike(b.actionState) ? 5.2 : 3.4;
              const force = ((baseForce * bStats.powerMul) / aStats.weightMul) * guardFactor;
              a.vx -= nx * force;
              a.vy -= ny * force;
              a.vz = isHeavyStrike(b.actionState) ? 2.1 * guardFactor : 0.95 * guardFactor;
              this.recordHitAttribution(a, b, bMelee ? 'weapon' : 'bonk');
              if (a.actionState === 'block') {
                a.actionState = 'hit_react';
                a.actionTimer = 0.2;
                this.triggerHitstop(0.04);
              } else if (isSlapStrike(b.actionState) || a.actionState === 'stunned') {
                a.actionState = isHeavyStrike(b.actionState) || bMelee ? 'ko_fly' : 'stunned';
                a.dizzyUntil = bMelee ? bMelee.dizzy : isHeavyStrike(b.actionState) ? 1.2 : 0.8;
                this.triggerHitstop(bMelee || isHeavyStrike(b.actionState) ? 0.06 : 0.045);
                if (a.mashEscapeGrace <= 0) {
                  a.mashRemaining = Math.max(a.mashRemaining, 2.5);
                  a.mashPresses = 0;
                  a.mashRequired = 8;
                }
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
    const carried = Boolean(player.isBeingCarried && player.carriedPlayerId !== null);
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
          carrier.isBeingCarried = false;
          carrier.actionState = 'idle';
          carrier.stamina = Math.max(0, carrier.stamina - 10);
        }
        player.carriedPlayerId = null;
        player.isBeingCarried = false;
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
    if (deck && this.state.chaosEnabled) {
      deck.update(PHYSICS_DT);
      if (this.tick >= this.state.chaosDrawAtTick) {
        this.drawChaosCard();
        // Draw a new card every 22–28s.
        this.state.chaosDrawAtTick = this.tick + (22 + Math.floor(Math.random() * 6)) * PHYSICS_TICK_HZ;
      }
    }
    if (this.state.activeChaosCard && this.tick >= this.state.activeChaosEndsAt) {
      this.state.activeChaosCard = null;
    }
    this.updateGroundItems();
    if (this.tick >= this.state.nextItemSpawnAtTick && this.state.groundItems.length < 6) {
      this.spawnRandomItem();
      const intervalSec = this.state.mode === 'plushie_knockout' ? 4 : 7;
      this.state.nextItemSpawnAtTick = this.tick + (intervalSec + Math.floor(Math.random() * 4)) * PHYSICS_TICK_HZ;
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
    const pool =
      this.state.mode === 'plushie_knockout' ? ARENA_WEAPON_SPAWN_KINDS : ALL_GROUND_ITEM_KINDS;
    const kind = pool[Math.floor(Math.random() * pool.length)];
    const kz = this.state.knockoutZone;
    const minX = Math.min(kz.maxX - 1, kz.minX + 1.0);
    const maxX = Math.max(minX + 0.5, kz.maxX - 1.0);
    const minY = Math.min(kz.maxY - 1, kz.minY + 1.0);
    const maxY = Math.max(minY + 0.5, kz.maxY - 1.0);
    const x = minX + Math.random() * (maxX - minX);
    const y = minY + Math.random() * (maxY - minY);
    this.state.groundItems.push({
      id: `gitem_${this.state.nextGroundItemId++}`,
      kind,
      x,
      y,
      z: 0.4,
      vz: 0,
      vx: 0,
      vy: 0,
      fuse: 0,
    });
    this.notifyStateChange();
  }

  /** Brief hitstop for weighty impacts (~60ms on heavy hits). */
  private triggerHitstop(seconds: number) {
    const duration = Math.min(0.065, Math.max(0.03, seconds));
    for (const p of this.state.players.values()) {
      if (p.connected) {
        p.hitstopRemaining = Math.max(p.hitstopRemaining, duration);
      }
    }
  }

  private updateAnimationState(player: PhysicsPlayerState) {
    player.animTime += PHYSICS_DT;

    const speed = Math.sqrt(player.vx * player.vx + player.vy * player.vy);

    if (player.actionState !== 'idle' && player.actionState !== 'walk' && player.actionState !== 'run') {
      player.animState = player.actionState;
    } else if (player.carriedPlayerId) {
      player.animState = 'grab';
    } else if (speed > 2.2) {
      player.animState = 'run';
    } else if (speed > 0.35) {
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

  private resetArenaForNextRound() {
    this.state.knockoutZone = this.getKnockoutZone(this.state.mapId);
    this.state.roundWinnerId = null;
    this.state.roundWinnerName = null;
    this.state.groundItems = [];
    this.state.nextItemSpawnAtTick = this.tick + 5 * PHYSICS_TICK_HZ;
    const arenaSpawns = [
      { x: 4.0, y: 3.4 },
      { x: 8.0, y: 3.4 },
      { x: 4.0, y: 4.8 },
      { x: 8.0, y: 4.8 },
      { x: 6.0, y: 2.6 },
      { x: 6.0, y: 5.4 },
      { x: 5.0, y: 4.0 },
      { x: 7.0, y: 4.0 },
    ];
    let i = 0;
    this.prevGrabState.clear();
    this.prevClimbState.clear();
    this.prevRollState.clear();
    this.prevDropWeaponState.clear();
    this.prevThrowState.clear();
    this.state.players.forEach((player) => {
      const sp = arenaSpawns[i % arenaSpawns.length];
      player.x = sp.x;
      player.y = sp.y;
      player.z = 0;
      player.vx = 0;
      player.vy = 0;
      player.vz = 0;
      player.stamina = STAMINA_MAX;
      player.actionState = 'idle';
      player.actionTimer = 0;
      player.dizzyUntil = 0;
      player.heldItem = 'none';
      player.itemUsesLeft = 0;
      player.carriedPlayerId = null;
      player.isBeingCarried = false;
      player.mashRemaining = 0;
      player.mashPresses = 0;
      player.eliminated = false;
      player.connected = true;
      player.hauntCooldown = 0;
      player.skillCooldown = 0;
      player.ultimateCharge = 0;
      player.ultimateCooldown = 0;
      player.puffReflectTimer = 0;
      player.lastHitById = null;
      player.lastHitByName = null;
      player.lastHitCause = null;
      i += 1;
    });
  }

  private advancePhase() {
    const { phase, roundNumber, maxRounds, mode } = this.state;

    switch (phase) {
      case 'COUNTDOWN':
        if (mode === 'plushie_knockout') {
          this.state.phase = 'SCRAMBLE';
          this.state.phaseEndsAt = this.tick + 90 * PHYSICS_TICK_HZ;
        } else {
          this.state.phase = 'ANNOUNCE';
          this.state.phaseEndsAt = this.tick + 2 * PHYSICS_TICK_HZ;
          this.state.safeColor = this.pickSafeColor();
          this.state.tileGrid = this.generateTileGrid(this.getCurrentSubMode());
        }
        break;

      case 'ANNOUNCE':
        this.state.phase = 'SCRAMBLE';
        this.state.phaseEndsAt = this.tick + 5 * PHYSICS_TICK_HZ;
        break;

      case 'SCRAMBLE':
        this.state.phase = 'RESOLVE';
        this.state.phaseEndsAt = this.tick + Math.round(2.5 * PHYSICS_TICK_HZ);
        this.resolveRound();
        break;

      case 'RESOLVE':
        if (roundNumber >= maxRounds) {
          this.state.phase = 'FINISHED';
        } else {
          this.state.roundNumber += 1;
          if (mode === 'plushie_knockout') {
            this.resetArenaForNextRound();
            if (this.state.chaosEnabled) {
              this.drawChaosCard();
            }
            this.state.phase = 'COUNTDOWN';
            this.state.phaseEndsAt = this.tick + 3 * PHYSICS_TICK_HZ;
          } else {
            this.state.phase = 'ANNOUNCE';
            this.state.phaseEndsAt = this.tick + 2 * PHYSICS_TICK_HZ;
            this.state.safeColor = this.pickSafeColor();
            this.state.tileGrid = this.generateTileGrid(this.getCurrentSubMode());
          }
        }
        break;

      case 'FINISHED':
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

      case 'plushie_knockout': {
        // Award round win to surviving player (or highest-score survivor on timeout)
        if (!this.state.roundWinnerId) {
          const alive = Array.from(players.values())
            .filter((p) => p.connected && !p.eliminated)
            .sort((a, b) => b.score - a.score);
          const winner = alive[0] ?? null;
          if (winner) {
            this.state.roundWinnerId = winner.id;
            this.state.roundWinnerName = winner.name;
            winner.safeRounds += 1;
            winner.score += 25;
          }
        }
        break;
      }

      case 'gummy_candy_rush':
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
      this.prevGrabState.clear();
    this.prevClimbState.clear();
    this.prevRollState.clear();
    this.prevDropWeaponState.clear();
    this.prevThrowState.clear();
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
          ...(p.rigPoses ? { rigPoses: p.rigPoses } : {}),
          mashRemaining: p.mashRemaining,
          mashPresses: p.mashPresses,
          mashRequired: p.mashRequired,
          carriedPlayerId: p.carriedPlayerId,
          itemUsesLeft: p.itemUsesLeft,
          eliminated: p.eliminated,
          hauntCooldown: p.hauntCooldown,
          ultimateCharge: p.ultimateCharge,
          ultimateCooldown: p.ultimateCooldown,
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
    this.prevGrabState.clear();
    this.prevClimbState.clear();
    this.prevRollState.clear();
    this.prevDropWeaponState.clear();
    this.prevThrowState.clear();
  }
}

export { MAP_CONFIGS };