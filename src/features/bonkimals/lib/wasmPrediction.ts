// Client-side prediction & reconciliation for Bonkimals online matches.
//
// The Rust `bm-sim` crate is compiled to `bm-sim-wasm` (`wasm/bm_sim.js`)
// and instantiated once per `(playerId, mapId)` session to predict the local
// player's physics at fixed 60 Hz steps with sub-tick extrapolation across
// 60–240 Hz display refresh rates.

import { slerpQuat } from '../hooks/useSnapshotInterpolation';
import { InputRingBuffer } from '../transport/inputBuffer';
import type {
  BMMapId,
  BMPlayerState,
  ClientInput,
  PlayerSnapshot,
  RoomSnapshot,
} from '../transport/roomSnapshot';
import type { WasmWorld } from '../wasm/bm_sim.js';

export const FIXED_TIMESTEP_SEC = 1 / 60;

/** Y-up position tuple as produced by Rapier / `SimSnapshot`. */
export interface PredictedPosition {
  x: number;
  y: number;
  z: number;
}

/** Full predicted kinematic & pose state with sub-tick extrapolation metadata. */
export interface PredictedFrame extends PredictedPosition {
  vx: number;
  vy: number;
  vz: number;
  look_yaw: number;
  state: BMPlayerState | string;
  stamina: number;
  alpha: number;
  ticksStepped: number;
  rig_poses?: Array<[number, number, number, number]>;
  rotation?: [number, number, number, number];
  muscle_strength?: number;
}

interface PredictedFrameState extends PredictedPosition {
  vx: number;
  vy: number;
  vz: number;
  look_yaw: number;
  state: BMPlayerState | string;
  stamina: number;
  rig_poses?: Array<[number, number, number, number]>;
  rotation?: [number, number, number, number];
  muscle_strength?: number;
}

/** Minimal shape of the wasm-pack module (default init + `WasmWorld` class). */
export type WasmModule = {
  default: (module_or_path?: unknown) => Promise<unknown>;
  WasmWorld: new (
    map_id: number,
    max_rounds: number,
    round_duration: number,
    seed: bigint,
  ) => WasmWorld;
};

/** Map the protocol `map_id` string to the u8 index `WasmWorld` expects. */
const MAP_ID_INDEX: Record<BMMapId, number> = {
  steaming_dimsum_table: 0,
  floating_ducky_tub: 1,
  gummy_spring_box: 2,
  tet_candy_tray: 3,
  boba_milk_tea_factory: 4,
  toy_train_station: 5,
  velvet_valley: 6,
  sweet_canyon: 7,
  marshmallow_maze: 8,
  gummy_plains: 9,
  cotton_peaks: 10,
  bouncy_arena: 11,
  clockwork_pendulum_tower: 12,
  laser_toy_foundry: 13,
  sky_trampoline_circus: 14,
  slippery_ice_breaker: 15,
};

function isBMMapId(mapId: string): mapId is BMMapId {
  return Object.prototype.hasOwnProperty.call(MAP_ID_INDEX, mapId);
}

export function mapIdToU8(mapId: string): number {
  return isBMMapId(mapId) ? MAP_ID_INDEX[mapId] : 0;
}

/** True when `id` is a canonical UUID (required by `WasmWorld::add_player`). */
export function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    id,
  );
}

/** Build the `Vec<ClientInput>` JSON payload `WasmWorld::step` deserializes. */
export function buildInputsJson(
  playerId: string,
  move: { dx: number; dy: number },
  tick: number,
  sequence: number,
  flags: number,
  lookYaw = 0,
): string {
  return JSON.stringify([
    {
      player_id: playerId,
      sequence,
      tick,
      flags,
      move_x: move.dx,
      move_z: move.dy,
      look_yaw: lookYaw,
      look_pitch: 0,
      timestamp_ms: Date.now(),
    },
  ]);
}

interface SimPlayerSnapshot {
  id: string;
  position: [number, number, number];
  rotation?: [number, number, number, number];
  linear_velocity?: [number, number, number];
  state?: BMPlayerState | string;
  stamina?: number;
  rig_poses?: Array<[number, number, number, number]>;
  look_yaw?: number;
  muscle_strength?: number;
}

interface SimSnapshot {
  players?: Record<string, SimPlayerSnapshot>;
}

/** Extract the local player's predicted position from a `SimSnapshot` JSON. */
export function extractLocalPosition(
  snapshotJson: string,
  playerId: string,
): PredictedPosition | null {
  const frame = extractLocalFrameState(snapshotJson, playerId);
  if (!frame) return null;
  return { x: frame.x, y: frame.y, z: frame.z };
}

function extractLocalFrameState(
  snapshotJson: string,
  playerId: string,
): PredictedFrameState | null {
  let snap: SimSnapshot;
  try {
    snap = JSON.parse(snapshotJson) as SimSnapshot;
  } catch {
    return null;
  }
  const player = snap.players?.[playerId];
  if (!player || !Array.isArray(player.position)) return null;

  const [x, y, z] = player.position;
  const [vx, vy, vz] = Array.isArray(player.linear_velocity)
    ? player.linear_velocity
    : [0, 0, 0];

  return {
    x,
    y,
    z,
    vx,
    vy,
    vz,
    look_yaw: typeof player.look_yaw === 'number' ? player.look_yaw : 0,
    state: player.state ?? 'idle',
    stamina: typeof player.stamina === 'number' ? player.stamina : 100,
    rig_poses: Array.isArray(player.rig_poses) ? player.rig_poses : undefined,
    rotation: Array.isArray(player.rotation) ? player.rotation : undefined,
    muscle_strength:
      typeof player.muscle_strength === 'number' ? player.muscle_strength : 1.0,
  };
}

function frameStateFromPlayerSnapshot(p: PlayerSnapshot): PredictedFrameState {
  return {
    x: p.position[0],
    y: p.position[1],
    z: p.position[2],
    vx: p.linear_velocity[0],
    vy: p.linear_velocity[1],
    vz: p.linear_velocity[2],
    look_yaw: p.look_yaw ?? 0,
    state: p.state,
    stamina: p.stamina,
    rig_poses: p.rig_poses,
    rotation: p.rotation,
    muscle_strength: p.muscle_strength ?? 1.0,
  };
}

/**
 * Wraps a persistent `WasmWorld` instance, reconciles against authoritative
 * server snapshots with unacked input replay, and provides smooth sub-tick
 * extrapolation for 60–240 Hz `requestAnimationFrame` loops.
 */
export class WasmPredictor {
  private world: WasmWorld | null = null;
  private playerId: string | null = null;
  private mapId: BMMapId | null = null;
  private tick = 0;
  private lastSnapshotTick = 0;
  private lastSteppedSeq = 0;
  private accumulatorSec = 0;
  private inputBuffer: InputRingBuffer;
  private prevState: PredictedFrameState | null = null;
  private currState: PredictedFrameState | null = null;

  constructor(
    private readonly mod: WasmModule,
    inputBuffer?: InputRingBuffer,
  ) {
    this.inputBuffer = inputBuffer ?? new InputRingBuffer(128);
  }

  get inputRingBuffer(): InputRingBuffer {
    return this.inputBuffer;
  }

  setInputBuffer(buffer: InputRingBuffer): void {
    this.inputBuffer = buffer;
  }

  /** Load the wasm module and construct a predictor. */
  static async create(inputBuffer?: InputRingBuffer): Promise<WasmPredictor> {
    const mod = (await import('../wasm/bm_sim.js')) as unknown as WasmModule;
    if (typeof mod.default === 'function') {
      await mod.default();
    }
    return new WasmPredictor(mod, inputBuffer);
  }

  /**
   * Reconcile the persistent WASM world with an authoritative server snapshot:
   * lazily creates `WasmWorld` once per `(playerId, mapId)`, restores full
   * position/velocity/state via `reconcile_player`, trims acknowledged inputs
   * (`<= last_processed_input_seq`), and deterministically replays unacked inputs.
   */
  reconcile(
    snapshot: RoomSnapshot,
    playerId: string,
    sharedInputBuffer?: InputRingBuffer,
  ): void {
    const me = snapshot.players.find((p) => p.id === playerId);
    if (!me || !isUuid(playerId)) {
      this.dispose();
      return;
    }

    if (sharedInputBuffer) {
      this.inputBuffer = sharedInputBuffer;
    }

    const needsCreate =
      !this.world || this.playerId !== playerId || this.mapId !== snapshot.map_id;
    if (needsCreate) {
      this.disposeWorldOnly();
      const world = new this.mod.WasmWorld(
        mapIdToU8(snapshot.map_id),
        snapshot.max_rounds || 1,
        60,
        0n,
      );
      const [x, y, z] = me.position;
      world.add_player(me.id, me.name, me.plushie_type, me.is_host, x, y, z);
      this.world = world;
      this.playerId = playerId;
      this.mapId = snapshot.map_id;
      this.tick = snapshot.tick || 0;
      this.lastSnapshotTick = snapshot.tick || 0;
      this.accumulatorSec = 0;
      this.prevState = null;
      this.currState = null;
    } else if (snapshot.tick < this.lastSnapshotTick) {
      // Rematch or round reset: clear stale prediction carry-over.
      this.accumulatorSec = 0;
      this.prevState = null;
      this.tick = snapshot.tick || 0;
      this.inputBuffer.clear();
    }
    this.lastSnapshotTick = snapshot.tick || 0;

    const world = this.world!;
    const normalizedMe: PlayerSnapshot = {
      ...me,
      look_yaw: me.look_yaw ?? 0,
      last_processed_input_seq: me.last_processed_input_seq ?? 0,
      muscle_strength: me.muscle_strength ?? 1.0,
    };

    const fullRoomWorld = world as WasmWorld & {
      reconcile_room_snapshot?: (roomJson: string) => void;
    };
    if (typeof fullRoomWorld.reconcile_room_snapshot === 'function') {
      fullRoomWorld.reconcile_room_snapshot(JSON.stringify(snapshot));
    } else if (typeof world.reconcile_player === 'function') {
      world.reconcile_player(JSON.stringify(normalizedMe));
    } else if (typeof world.set_player_kinematics === 'function') {
      const [px, py, pz] = me.position;
      const [vx, vy, vz] = me.linear_velocity;
      const [ax, ay, az] = me.angular_velocity;
      world.set_player_kinematics(me.id, px, py, pz, vx, vy, vz, ax, ay, az);
    }

    const ackedSeq = normalizedMe.last_processed_input_seq ?? 0;
    this.inputBuffer.ackSequence(ackedSeq);
    const unacked = this.inputBuffer.getUnacked(ackedSeq);

    let lastStepJson = '';
    for (const input of unacked) {
      lastStepJson = world.step(JSON.stringify([input]));
    }

    this.lastSteppedSeq = Math.max(
      ackedSeq,
      unacked.length > 0 ? unacked[unacked.length - 1].sequence : 0,
    );

    let reconciledState: PredictedFrameState | null = null;
    if (lastStepJson) {
      reconciledState = extractLocalFrameState(lastStepJson, playerId);
    } else if (typeof world.get_snapshot === 'function') {
      reconciledState = extractLocalFrameState(world.get_snapshot(), playerId);
    }

    if (!reconciledState) {
      reconciledState = frameStateFromPlayerSnapshot(normalizedMe);
    }

    this.currState = reconciledState;
    if (!this.prevState) {
      this.prevState = reconciledState;
    }
  }

  /**
   * Step any externally queued unacked inputs (such as immediate button actions),
   * advance fixed 60 Hz steps for elapsed `dtSeconds`, and return sub-tick
   * extrapolated position/pose (`pos + vel * alphaDt`) on EVERY RAF frame.
   */
  predictFrame(
    move: { dx: number; dy: number },
    dtSeconds: number,
    flags = 0,
    lookYaw = 0,
    onFixedStep?: (input: ClientInput) => void,
  ): PredictedFrame | null {
    if (!this.world || !this.playerId) return null;

    const pendingExternal = this.inputBuffer.getUnacked(this.lastSteppedSeq);
    for (const extInput of pendingExternal) {
      const json = this.world.step(JSON.stringify([extInput]));
      this.lastSteppedSeq = extInput.sequence;
      const parsed = extractLocalFrameState(json, this.playerId);
      if (parsed) {
        this.prevState = this.currState ?? parsed;
        this.currState = parsed;
      }
    }

    const safeDt = Number.isFinite(dtSeconds) ? Math.max(0, Math.min(0.1, dtSeconds)) : 0;
    this.accumulatorSec += safeDt;

    let ticks = Math.floor(this.accumulatorSec / FIXED_TIMESTEP_SEC);
    if (ticks > 6) {
      ticks = 6;
      this.accumulatorSec = FIXED_TIMESTEP_SEC * 0.5;
    } else {
      this.accumulatorSec -= ticks * FIXED_TIMESTEP_SEC;
    }

    for (let i = 0; i < ticks; i += 1) {
      this.tick += 1;
      const input = this.inputBuffer.record({
        playerId: this.playerId,
        tick: this.tick,
        flags,
        moveX: move.dx,
        moveZ: move.dy,
        lookYaw,
        lookPitch: 0,
      });
      this.lastSteppedSeq = input.sequence;
      const snapshotJson = this.world.step(JSON.stringify([input]));
      onFixedStep?.(input);
      const parsed = extractLocalFrameState(snapshotJson, this.playerId);
      if (parsed) {
        this.prevState = this.currState ?? parsed;
        this.currState = parsed;
      }
    }

    if (!this.currState && typeof this.world.get_snapshot === 'function') {
      this.currState = extractLocalFrameState(this.world.get_snapshot(), this.playerId);
    }
    const base = this.currState;
    if (!base) return null;

    const alphaDt = Math.max(0, Math.min(FIXED_TIMESTEP_SEC, this.accumulatorSec));
    const alpha = alphaDt / FIXED_TIMESTEP_SEC;

    const rigPoses =
      this.prevState?.rig_poses &&
      base.rig_poses &&
      this.prevState.rig_poses.length === base.rig_poses.length
        ? this.prevState.rig_poses.map((q, idx) => slerpQuat(q, base.rig_poses![idx], alpha))
        : base.rig_poses;

    return {
      x: base.x + base.vx * alphaDt,
      y: base.y + base.vy * alphaDt,
      z: base.z + base.vz * alphaDt,
      vx: base.vx,
      vy: base.vy,
      vz: base.vz,
      look_yaw: base.look_yaw,
      state: base.state,
      stamina: base.stamina,
      alpha,
      ticksStepped: ticks,
      rig_poses: rigPoses,
      rotation: base.rotation,
      muscle_strength: base.muscle_strength,
    };
  }

  /**
   * Advance the prediction by `ticks` fixed steps using the local movement
   * input, returning the predicted Y-up position of the local player.
   */
  predictLocal(
    move: { dx: number; dy: number },
    ticks: number,
    flags = 0,
  ): PredictedPosition | null {
    if (!this.world || !this.playerId) return null;
    const steps = Math.max(1, Math.min(6, Math.floor(ticks)));
    let snapshotJson = '';
    for (let i = 0; i < steps; i += 1) {
      this.tick += 1;
      const input = this.inputBuffer.record({
        playerId: this.playerId,
        tick: this.tick,
        flags,
        moveX: move.dx,
        moveZ: move.dy,
        lookYaw: 0,
        lookPitch: 0,
      });
      this.lastSteppedSeq = input.sequence;
      snapshotJson = this.world.step(JSON.stringify([input]));
      const parsed = extractLocalFrameState(snapshotJson, this.playerId);
      if (parsed) {
        this.prevState = this.currState ?? parsed;
        this.currState = parsed;
      }
    }
    return extractLocalPosition(snapshotJson, this.playerId);
  }

  private disposeWorldOnly(): void {
    if (this.world) {
      try {
        this.world.free();
      } catch {
        /* ignore */
      }
      this.world = null;
    }
  }

  /** Release the wasm world and reset prediction state. */
  dispose(): void {
    this.disposeWorldOnly();
    this.playerId = null;
    this.mapId = null;
    this.tick = 0;
    this.lastSnapshotTick = 0;
    this.lastSteppedSeq = 0;
    this.accumulatorSec = 0;
    this.prevState = null;
    this.currState = null;
  }
}
