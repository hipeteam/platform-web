// Party Physics Engine — 60Hz fixed-timestep client-side simulation
// Supports Color Rush, Plushie Knockout, Gummy Candy Rush + Party Cup rotation
// Run in requestAnimationFrame with exponential interpolation for 60fps smooth rendering

import type {
  HCGameMode,
  HCMapId,
  HCTeamId,
  HCSnapshotMessage,
} from '../types';
import type { HCPlushieAccessory } from '../theme';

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

// Stamina constants (from types)
const STAMINA_MAX = 100;
const STAMINA_COST_BUMP = 35;
const STAMINA_COST_SLAP = 20;
const STAMINA_COST_GRAB_PER_S = 12;
const STAMINA_COST_LEDGE_PER_S = 12;
const STAMINA_REGEN_PER_S = 28;

// Map-specific physics modifiers
interface MapPhysicsConfig {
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
  heldItem: 'none' | 'giant_candy' | 'banana' | 'water_balloon' | 'toy_hammer' | 'bomb';
  dizzyUntil: number;
  teamId: HCTeamId;
  score: number;
  safeRounds: number;
  connected: boolean;
  isHost: boolean;
  isLocal: boolean;
  input: { dx: number; dy: number; bump: boolean; slap: boolean; grab: boolean; skill: boolean; emote: number };
  // Animation state
  animTime: number;
  animState: string;
  squashY: number;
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
  partyCupScores: Map<string, number>;
  partyCupRound: number;
}

// Input snapshot for reconciliation
interface InputSnapshot {
  tick: number;
  dx: number;
  dy: number;
  bump: boolean;
  slap: boolean;
  grab: boolean;
  skill: boolean;
  emote: number;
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
        input: { dx: 0, dy: 0, bump: false, slap: false, grab: false, skill: false, emote: 0 },
        animTime: 0,
        animState: 'idle',
        squashY: 1,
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

  public setLocalInput(input: { dx: number; dy: number; bump: boolean; slap: boolean; grab: boolean; skill: boolean; emote: number }) {
    if (!this.localPlayerId) return;
    this.pendingInputs.set(this.localPlayerId, {
      tick: this.tick,
      ...input,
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
        }
      }
      if (player.actionState === 'ledge_grab') {
        player.stamina = Math.max(0, player.stamina - STAMINA_COST_LEDGE_PER_S * PHYSICS_DT);
        if (player.stamina <= 0) {
          player.actionState = 'exhausted';
        }
      }
      
      // Get input for this tick
      const input = this.getInputForTick(id, this.tick);
      player.input = input;
      
      // Skip physics if stunned/exhausted
      if (player.actionState === 'stunned' || player.actionState === 'exhausted') {
        // Apply damping only
        player.vx *= PLAYER_DAMPING;
        player.vy *= PLAYER_DAMPING;
      } else if (isScramble || phase === 'COUNTDOWN' || phase === 'ANNOUNCE') {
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
    return { tick, dx: 0, dy: 0, bump: false, slap: false, grab: false, skill: false, emote: 0 };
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
    
    player.stamina -= STAMINA_COST_SLAP;
    player.actionState = 'slap';
    player.squashY = 0.85;
    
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
    // Check for grabbable items/players in range
    if (player.heldItem === 'none') {
      // Try to grab giant candy
      if (this.state.giantCandy && !this.state.giantCandy.holderId) {
        const dx = this.state.giantCandy.x - player.x;
        const dy = this.state.giantCandy.y - player.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= GRAB_RANGE) {
          player.heldItem = 'giant_candy';
          player.actionState = 'grab';
          this.state.giantCandy.holderId = player.id;
          return;
        }
      }
      
      // Try to grab other players (for throwing)
      this.state.players.forEach((other, id) => {
        if (id === player.id || other.heldItem !== 'none') return;
        const dx = other.x - player.x;
        const dy = other.y - player.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= GRAB_RANGE) {
          player.heldItem = 'giant_candy'; // reuse for "holding player"
          player.actionState = 'grab';
          other.actionState = 'stunned';
          other.dizzyUntil = 0.5;
        }
      });
    } else {
      // Throw held item/player
      this.applyThrow(player);
    }
  }

  private applyThrow(player: PhysicsPlayerState) {
    if (player.heldItem === 'none') return;
    
    player.actionState = 'throw';
    player.squashY = 0.8;
    
    if (player.heldItem === 'giant_candy') {
      if (this.state.giantCandy && this.state.giantCandy.holderId === player.id) {
        this.state.giantCandy.holderId = null;
        this.state.giantCandy.x = player.x + Math.cos(player.yaw) * 0.8;
        this.state.giantCandy.y = player.y + Math.sin(player.yaw) * 0.8;
      }
    }
    
    player.heldItem = 'none';
    player.actionState = 'idle';
    player.squashY = 1;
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

  private applyKnockoutPhysics(player: PhysicsPlayerState) {
    const { knockoutZone } = this.state;
    
    // Check if player is out of bounds
    if (player.x < knockoutZone.minX || player.x > knockoutZone.maxX ||
        player.y < knockoutZone.minY || player.y > knockoutZone.maxY) {
      // Player knocked out!
      player.connected = false; // becomes ghost
      player.actionState = 'stunned';
      player.dizzyUntil = 999; // permanent until match end
      player.vx = 0;
      player.vy = 0;
      player.vz = 1; // float up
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
          
          // Bump/slap collision resolution
          if (a.actionState === 'dash' || a.actionState === 'slap') {
            b.vx += pushX * 2;
            b.vy += pushY * 2;
            b.vz = 0.5;
            if (a.actionState === 'slap' || b.actionState === 'stunned') {
              b.actionState = 'stunned';
              b.dizzyUntil = 0.8;
            }
          }
          if (b.actionState === 'dash' || b.actionState === 'slap') {
            a.vx -= pushX * 2;
            a.vy -= pushY * 2;
            a.vz = 0.5;
            if (b.actionState === 'slap' || a.actionState === 'stunned') {
              a.actionState = 'stunned';
              a.dizzyUntil = 0.8;
            }
          }
          
          // Candy transfer on collision
          if (a.heldItem === 'giant_candy' && b.actionState !== 'grab') {
            // Candy drops
            a.heldItem = 'none';
            if (this.state.giantCandy && this.state.giantCandy.holderId === a.id) {
              this.state.giantCandy.holderId = null;
            }
          }
          if (b.heldItem === 'giant_candy' && a.actionState !== 'grab') {
            b.heldItem = 'none';
            if (this.state.giantCandy && this.state.giantCandy.holderId === b.id) {
              this.state.giantCandy.holderId = null;
            }
          }
        }
      }
    }
  }

  private updateAnimationState(player: PhysicsPlayerState) {
    player.animTime += PHYSICS_DT;
    
    const speed = Math.sqrt(player.vx * player.vx + player.vy * player.vy);
    
    if (player.actionState === 'stunned') {
      player.animState = 'stunned';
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
    
    // Squash recovery
    if (player.squashY < 1) {
      player.squashY = Math.min(1, player.squashY + PHYSICS_DT * 3);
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
    // Create snapshot for network sync (happy-club.v2 format)
    return {
      type: 'snapshot',
      protocol: 'happy-club.v2',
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
    
    // Apply chaos card effects
    switch (card) {
      case 'candy_rain':
        // Double candy spawn rate
        break;
      case 'super_bounce':
        // All players get 2x bump impulse
        break;
      case 'giant_plushie':
        // Random player becomes giant (2x size, 1.5x speed)
        break;
      case 'hammer_time':
        // All players get toy hammer (slap becomes throw)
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

export type { MapPhysicsConfig, InputSnapshot };
export { MAP_CONFIGS };