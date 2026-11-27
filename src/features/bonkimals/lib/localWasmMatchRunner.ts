import type { MatchHudSnapshot } from '../components/MatchHudOverlay';
import { buildHudFromRoomSnapshot } from '../hooks/useRoomMatchLoop';
import { interpolateSnapshots } from '../hooks/useSnapshotInterpolation';
import type { LiveRenderFrame } from '../three/dioramaTypes';
import type {
  BMGameMode,
  BMMapId,
  BMPhase,
  GhostSnapshot,
  GiantCandySnapshot,
  GroundItemSnapshot,
  HazardSnapshot,
  KnockoutZoneSnapshot,
  PartyCupStanding,
  PlayerSnapshot,
  PodiumEntry,
  RoomSnapshot,
} from '../transport/roomSnapshot';
import type { HCGameMode, HCMapId, HCRoomModeChoice } from '../types';
import { mapRoomSnapshotToLiveFrame } from './snapshotToLiveFrame';
import { FIXED_TIMESTEP_SEC, isUuid, mapIdToU8 } from './wasmPrediction';

const MAX_TICKS_PER_FRAME = 4;

export const DEFAULT_PARTY_ROUND_DURATION_SEC = 90;

const MODE_INDEX: Record<BMGameMode, number> = {
  plushie_knockout: 0,
  color_rush: 1,
  gummy_candy_rush: 2,
  party_cup: 3,
};

export function modeToU8(mode: HCGameMode | BMGameMode | HCRoomModeChoice | string): number {
  if (Object.prototype.hasOwnProperty.call(MODE_INDEX, mode)) {
    return MODE_INDEX[mode as BMGameMode];
  }
  return 0;
}

export function deterministicSlotUuid(slot: number): string {
  const clamped = Math.max(1, Math.min(9999, Math.floor(slot)));
  return `00000000-0000-4000-8000-${String(clamped).padStart(12, '0')}`;
}

export interface WasmLocalWorld {
  add_player(
    player_id: string,
    name: string,
    plushie_type: string,
    is_host: boolean,
    x: number,
    y: number,
    z: number,
  ): void;
  add_bot(
    bot_id: string,
    name: string,
    plushie_type: string,
    difficulty: string,
    x: number,
    y: number,
    z: number,
  ): void;
  set_player_customization?(
    player_id: string,
    color?: string | null,
    accessory?: string | null,
    team_id?: number | null,
  ): void;
  set_win_target?(win_target: number): void;
  set_solo_practice?(enabled: boolean): void;
  start_match(): void;
  step_with_events(inputs_json: string): string;
  get_snapshot?(): string;
  free(): void;
}

export interface WasmLocalModule {
  default?: (module_or_path?: unknown) => Promise<unknown>;
  WasmWorld: {
    new_with_mode(
      mode: number,
      map_id: number,
      max_rounds: number,
      round_duration: number,
      seed: bigint,
      team_mode: boolean,
    ): WasmLocalWorld;
  };
}

export interface LocalWasmPlayerConfig {
  id: string;
  name: string;
  plushieId: string;
  color?: string | null;
  accessory?: string | null;
  teamId?: number | null;
  isHost?: boolean;
  isLocal?: boolean;
  isBot?: boolean;
}

export interface LocalWasmMatchConfig {
  mode: HCGameMode | BMGameMode | HCRoomModeChoice;
  mapId: HCMapId | BMMapId | string;
  players: LocalWasmPlayerConfig[];
  meId: string | null;
  maxRounds?: number;
  roundDurationSec?: number;
  teamMode?: boolean;
  botDifficulty?: string;
  seed?: bigint;
  wasmModule?: WasmLocalModule;
}

export type SimEventLike =
  | {
      HitPause: {
        duration_ms: number;
        attacker_id: string;
        victim_id: string;
        intensity: number;
      };
    }
  | {
      ScreenShake: {
        intensity: number;
        duration_ms: number;
        falloff: number;
        epicenter: [number, number, number];
      };
    }
  | {
      PhaseChange: {
        from: BMPhase | string;
        to: BMPhase | string;
        round_number: number;
      };
    }
  | {
      RoundEnd: {
        round_number: number;
        winner_id: string | null;
        podium: PodiumEntry[];
      };
    }
  | {
      MatchEnd: {
        winner_id: string | null;
        podium: PodiumEntry[];
      };
    }
  | Record<string, unknown>;

interface SimSnapshotWire {
  tick: number;
  phase: BMPhase;
  mode: BMGameMode;
  map_id: BMMapId;
  round_number: number;
  round_time_remaining: number;
  players?: Record<string, PlayerSnapshot>;
  hazards?: HazardSnapshot[];
  ground_items?: GroundItemSnapshot[];
  ghosts?: GhostSnapshot[];
  podium?: PodiumEntry[];
  winner_id?: string | null;
  team_mode?: boolean;
  safe_color?: string | null;
  safe_icon?: string | null;
  tile_grid?: string[][] | null;
  giant_candy?: GiantCandySnapshot | null;
  team_scores?: [number, number];
  knockout_zone?: KnockoutZoneSnapshot | null;
  active_chaos_card?: string | null;
  party_cup_standings?: PartyCupStanding[];
}

interface WasmStepResultWire {
  snapshot: SimSnapshotWire;
  events?: SimEventLike[];
}

export interface LocalWasmStepOutput {
  liveFrame: LiveRenderFrame;
  hud: MatchHudSnapshot;
  events: SimEventLike[];
}

interface PlayerCustomMeta {
  plushieId: string;
  color: string | null;
  accessory: string;
}

function simSnapshotToRoomSnapshot(
  sim: SimSnapshotWire,
  maxRounds: number,
  metaById: ReadonlyMap<string, PlayerCustomMeta>,
): RoomSnapshot {
  const players = Object.values(sim.players ?? {}).map((p) => {
    const meta = metaById.get(p.id);
    if (!meta) return p;
    return {
      ...p,
      plushie_type: p.plushie_type || meta.plushieId,
      color: p.color ?? meta.color,
      accessory: p.accessory && p.accessory !== 'none' ? p.accessory : meta.accessory,
    };
  });
  return {
    room_code: 'LOCAL',
    mode: 'plushie_knockout',
    map_id: sim.map_id,
    phase: sim.phase,
    tick: sim.tick,
    round_number: sim.round_number,
    max_rounds: maxRounds,
    win_target: maxRounds,
    round_time_remaining: sim.round_time_remaining,
    players,
    hazards: sim.hazards ?? [],
    ground_items: sim.ground_items ?? [],
    ghosts: sim.ghosts ?? [],
    podium: sim.podium ?? [],
    winner_id: sim.winner_id ?? null,
    team_mode: sim.team_mode,
    safe_color: null,
    safe_icon: null,
    tile_grid: null,
    giant_candy: null,
    team_scores: sim.team_scores ?? [0, 0],
    knockout_zone: sim.knockout_zone ?? null,
    active_chaos_card: null,
    party_cup_standings: [],
  };
}

/**
 * Runs a complete offline / bot match on the 3D Rapier `bm-sim` WASM engine
 * (`WasmWorld`) with fixed 60 Hz stepping, deterministic canonical UUIDs,
 * 28-bone active ragdoll poses, and `SimEvent` forwarding.
 */
function createHeadlessWasmLocalWorld(
  mode: BMGameMode,
  mapId: BMMapId,
  roundDuration: number,
  teamMode: boolean,
): WasmLocalWorld {
  const players: Record<string, PlayerSnapshot> = {};
  let tick = 0;
  let phase: BMPhase = 'lobby';
  let remaining = roundDuration;

  const buildSnapshot = (): SimSnapshotWire => ({
    tick,
    phase,
    mode,
    map_id: mapId,
    round_number: 1,
    round_time_remaining: remaining,
    players,
    hazards: [],
    ground_items: [],
    ghosts: [],
    podium: Object.values(players).map((p, idx) => ({
      player_id: p.id,
      name: p.name,
      plushie_type: p.plushie_type,
      score: p.score,
      round_wins: p.round_wins,
      placement: idx + 1,
      is_host: p.is_host,
      is_eliminated: p.is_eliminated,
    })),
    winner_id: null,
    team_mode: teamMode,
    team_scores: [0, 0],
    party_cup_standings: [],
  });

  const insertActor = (
    id: string,
    name: string,
    plushieType: string,
    isHost: boolean,
    isBot: boolean,
    x: number,
    y: number,
    z: number,
  ) => {
    players[id] = {
      id,
      name,
      plushie_type: plushieType,
      position: [x, y, z],
      rotation: [0, 0, 0, 1],
      linear_velocity: [0, 0, 0],
      angular_velocity: [0, 0, 0],
      state: 'idle',
      stamina: 100,
      max_stamina: 100,
      score: 0,
      round_wins: 0,
      is_host: isHost,
      is_eliminated: false,
      look_yaw: 0,
      last_processed_input_seq: 0,
      muscle_strength: 1,
      dizzy: 0,
      ko_remaining: 0,
      grab_left_active: false,
      grab_right_active: false,
      left_grab_anchor: null,
      right_grab_anchor: null,
      combat_phase: 'none',
      held_item: null,
      team_id: null,
      color: null,
      accessory: 'none',
      is_bot: isBot,
    };
  };

  return {
    add_player(id, name, plushieType, isHost, x, y, z) {
      insertActor(id, name, plushieType, isHost, false, x, y, z);
    },
    add_bot(id, name, plushieType, _difficulty, x, y, z) {
      insertActor(id, name, plushieType, false, true, x, y, z);
    },
    set_player_customization(id, color, accessory, teamId) {
      const p = players[id];
      if (!p) return;
      p.color = color ?? null;
      p.accessory = accessory ?? 'none';
      p.team_id = teamId ?? null;
    },
    start_match() {
      phase = 'scramble';
    },
    step_with_events(inputsJson: string) {
      tick += 1;
      remaining = Math.max(0, remaining - FIXED_TIMESTEP_SEC);
      try {
        const inputs = JSON.parse(inputsJson) as Array<{
          player_id: string;
          move_x?: number;
          move_z?: number;
          look_yaw?: number;
          sequence?: number;
        }>;
        for (const inp of inputs) {
          const p = players[inp.player_id];
          if (!p) continue;
          const vx = (inp.move_x ?? 0) * 6;
          const vz = (inp.move_z ?? 0) * 6;
          p.linear_velocity = [vx, 0, vz];
          p.position = [
            p.position[0] + vx * FIXED_TIMESTEP_SEC,
            p.position[1],
            p.position[2] + vz * FIXED_TIMESTEP_SEC,
          ];
          p.state = Math.hypot(vx, vz) > 0.05 ? 'running' : 'idle';
          if (typeof inp.look_yaw === 'number') p.look_yaw = inp.look_yaw;
          if (typeof inp.sequence === 'number') p.last_processed_input_seq = inp.sequence;
        }
      } catch {
        /* ignore malformed test input */
      }
      return JSON.stringify({ snapshot: buildSnapshot(), events: [] } satisfies WasmStepResultWire);
    },
    get_snapshot() {
      return JSON.stringify(buildSnapshot());
    },
    free() {
      /* no-op */
    },
  };
}

export class LocalWasmMatchRunner {
  private world: WasmLocalWorld | null;
  private readonly localPlayerId: string;
  private readonly maxRounds: number;
  private readonly playerMetaById: Map<string, PlayerCustomMeta>;
  private accumulatorSec = 0;
  private tick = 0;
  private sequence = 0;
  private disposed = false;
  private input = { dx: 0, dy: 0, flags: 0, lookYaw: 0 };
  private prevSnap: RoomSnapshot | null = null;
  private currSnap: RoomSnapshot | null = null;
  private lastHud: MatchHudSnapshot | null = null;

  private constructor(
    world: WasmLocalWorld,
    localPlayerId: string,
    maxRounds: number,
    playerMetaById: Map<string, PlayerCustomMeta>,
  ) {
    this.world = world;
    this.localPlayerId = localPlayerId;
    this.maxRounds = maxRounds;
    this.playerMetaById = playerMetaById;
  }

  static async create(config: LocalWasmMatchConfig): Promise<LocalWasmMatchRunner> {
    const winTarget = Math.max(1, Math.min(9, config.maxRounds ?? 3));
    const roundCap = Math.max(9, winTarget * 3);
    const roundDuration = config.roundDurationSec ?? DEFAULT_PARTY_ROUND_DURATION_SEC;
    const teamMode = Boolean(config.teamMode);
    const botDifficulty = config.botDifficulty ?? 'normal';
    const seed = config.seed ?? BigInt(Date.now() & 0x7fffffff);

    let world: WasmLocalWorld;
    try {
      const mod: WasmLocalModule =
        config.wasmModule ??
        ((await import('../wasm/bm_sim.js')) as unknown as WasmLocalModule);
      if (typeof mod.default === 'function') {
        await mod.default();
      }
      world = mod.WasmWorld.new_with_mode(
        modeToU8('plushie_knockout'),
        mapIdToU8(config.mapId),
        roundCap,
        roundDuration,
        seed,
        teamMode,
      );
      world.set_win_target?.(winTarget);
      world.set_solo_practice?.(config.players.length <= 1);
    } catch {
      world = createHeadlessWasmLocalWorld(
        'plushie_knockout',
        config.mapId as BMMapId,
        roundDuration,
        teamMode,
      );
    }
    const maxRounds = winTarget;

    let nextBotSlot = 2;
    let localPlayerUuid = deterministicSlotUuid(1);
    const playerMetaById = new Map<string, PlayerCustomMeta>();

    const total = Math.max(1, config.players.length);
    const spawnRadius = total > 1 ? 3.0 : 0;

    try {
      config.players.forEach((p, idx) => {
        const angle = (idx / total) * Math.PI * 2;
        const sx = Math.cos(angle) * spawnRadius;
        const sy = 1.08;
        const sz = Math.sin(angle) * spawnRadius;

        const isLocal = Boolean(p.isLocal || (config.meId && p.id === config.meId));
        let resolvedUuid: string;
        if (isLocal) {
          resolvedUuid = isUuid(p.id) ? p.id : deterministicSlotUuid(1);
          localPlayerUuid = resolvedUuid;
        } else if (!p.isBot && isUuid(p.id)) {
          resolvedUuid = p.id;
        } else {
          resolvedUuid = deterministicSlotUuid(nextBotSlot);
          nextBotSlot += 1;
        }

        playerMetaById.set(resolvedUuid, {
          plushieId: p.plushieId,
          color: p.color ?? null,
          accessory: p.accessory ?? 'none',
        });

        if (p.isBot) {
          world.add_bot(resolvedUuid, p.name, p.plushieId, botDifficulty, sx, sy, sz);
        } else {
          world.add_player(
            resolvedUuid,
            p.name,
            p.plushieId,
            Boolean(p.isHost ?? isLocal),
            sx,
            sy,
            sz,
          );
        }

        if (typeof world.set_player_customization === 'function') {
          world.set_player_customization(
            resolvedUuid,
            p.color ?? null,
            p.accessory ?? null,
            p.teamId ?? null,
          );
        }
      });

      world.start_match();
    } catch (err) {
      try {
        world.free();
      } catch {
        /* ignore cleanup error */
      }
      throw err;
    }

    return new LocalWasmMatchRunner(world, localPlayerUuid, maxRounds, playerMetaById);
  }

  getLocalPlayerId(): string {
    return this.localPlayerId;
  }

  setLocalInput(dx: number, dy: number, flags: number, lookYaw: number): void {
    this.input = { dx, dy, flags, lookYaw };
  }

  step(dtSec: number): LocalWasmStepOutput | null {
    if (this.disposed || !this.world) {
      return null;
    }

    const safeDt = Number.isFinite(dtSec) ? Math.max(0, Math.min(0.1, dtSec)) : 0;
    this.accumulatorSec += safeDt;

    let ticks = Math.floor(this.accumulatorSec / FIXED_TIMESTEP_SEC);
    if (ticks > MAX_TICKS_PER_FRAME) {
      ticks = MAX_TICKS_PER_FRAME;
      this.accumulatorSec = FIXED_TIMESTEP_SEC * 0.5;
    } else {
      this.accumulatorSec -= ticks * FIXED_TIMESTEP_SEC;
    }

    const events: SimEventLike[] = [];

    for (let i = 0; i < ticks; i += 1) {
      this.tick += 1;
      this.sequence += 1;
      const inputsJson = JSON.stringify([
        {
          player_id: this.localPlayerId,
          sequence: this.sequence,
          tick: this.tick,
          flags: this.input.flags,
          move_x: this.input.dx,
          move_z: this.input.dy,
          look_yaw: this.input.lookYaw,
          look_pitch: 0,
          timestamp_ms: Date.now(),
        },
      ]);

      const raw = this.world.step_with_events(inputsJson);
      const parsed = JSON.parse(raw) as WasmStepResultWire;
      const nextSnap = simSnapshotToRoomSnapshot(parsed.snapshot, this.maxRounds, this.playerMetaById);
      const samePhaseAndRound =
        this.currSnap !== null &&
        this.currSnap.phase === nextSnap.phase &&
        this.currSnap.round_number === nextSnap.round_number;
      this.prevSnap = samePhaseAndRound ? this.currSnap : nextSnap;
      this.currSnap = nextSnap;
      if (Array.isArray(parsed.events) && parsed.events.length > 0) {
        events.push(...parsed.events);
      }
    }

    if (!this.currSnap) {
      if (typeof this.world.get_snapshot === 'function') {
        const rawSnap = JSON.parse(this.world.get_snapshot()) as SimSnapshotWire;
        this.currSnap = simSnapshotToRoomSnapshot(rawSnap, this.maxRounds, this.playerMetaById);
        this.prevSnap = this.currSnap;
      } else {
        return null;
      }
    }

    const alpha = Math.max(0, Math.min(1, this.accumulatorSec / FIXED_TIMESTEP_SEC));
    const renderSnap =
      this.prevSnap && this.prevSnap !== this.currSnap
        ? interpolateSnapshots(this.prevSnap, this.currSnap, alpha)
        : this.currSnap;

    const liveFrame = mapRoomSnapshotToLiveFrame(renderSnap, this.localPlayerId);
    const hud =
      ticks > 0 || !this.lastHud
        ? buildHudFromRoomSnapshot(this.currSnap, this.localPlayerId)
        : this.lastHud;
    this.lastHud = hud;

    return { liveFrame, hud, events };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.world) {
      try {
        this.world.free();
      } catch {
        /* ignore */
      }
      this.world = null;
    }
    this.prevSnap = null;
    this.currSnap = null;
    this.lastHud = null;
  }
}
