// Client-side prediction for Bonkimals online matches.
//
// The Rust `bm-sim` crate is compiled to `bm-sim-wasm` (see
// `games/bonkimals/bm-sim`) and instantiated in the browser to predict the
// local player's position between authoritative server snapshots. The local
// player's locomotion is deterministic from its own input, so stepping the wasm
// world with the local input yields a responsive prediction that is reconciled
// (snapped back to authoritative) on every incoming server snapshot.
//
// The server does not broadcast its RNG seed, so hazard timing diverges from
// the authoritative world. That only affects knockback from hazards, which is
// corrected on the next reconcile; local locomotion prediction stays accurate.

import type { WasmWorld } from '../wasm/bm_sim.js';
import type { BMMapId, RoomSnapshot } from '../transport/roomSnapshot';

/** Y-up position tuple as produced by Rapier / `SimSnapshot`. */
export interface PredictedPosition {
  x: number;
  y: number;
  z: number;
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
};

function isBMMapId(mapId: string): mapId is BMMapId {
  return Object.prototype.hasOwnProperty.call(MAP_ID_INDEX, mapId);
}

export function mapIdToU8(mapId: string): number {
  return isBMMapId(mapId)
    ? MAP_ID_INDEX[mapId]
    : 0;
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
): string {
  return JSON.stringify([
    {
      player_id: playerId,
      sequence,
      tick,
      flags,
      move_x: move.dx,
      move_z: move.dy,
      look_yaw: 0,
      look_pitch: 0,
      timestamp_ms: Date.now(),
    },
  ]);
}

interface SimPlayerSnapshot {
  id: string;
  position: [number, number, number];
}

interface SimSnapshot {
  players: Record<string, SimPlayerSnapshot>;
}

/** Extract the local player's predicted position from a `SimSnapshot` JSON. */
export function extractLocalPosition(
  snapshotJson: string,
  playerId: string,
): PredictedPosition | null {
  let snap: SimSnapshot;
  try {
    snap = JSON.parse(snapshotJson) as SimSnapshot;
  } catch {
    return null;
  }
  const player = snap.players?.[playerId];
  if (!player || !Array.isArray(player.position)) return null;
  const [x, y, z] = player.position;
  return { x, y, z };
}

/**
 * Wraps a `WasmWorld` and predicts the local player's position by stepping the
 * simulation with the local input between server snapshots.
 */
export class WasmPredictor {
  private world: WasmWorld | null = null;
  private playerId: string | null = null;
  private tick = 0;
  private sequence = 0;

  constructor(private readonly mod: WasmModule) {}

  /** Load the wasm module and construct a predictor. */
  static async create(): Promise<WasmPredictor> {
    const mod = (await import('../wasm/bm_sim.js')) as unknown as WasmModule;
    if (typeof mod.default === 'function') {
      await mod.default();
    }
    return new WasmPredictor(mod);
  }

  /** Rebuild the prediction world from an authoritative server snapshot. */
  reconcile(snapshot: RoomSnapshot, playerId: string): void {
    const me = snapshot.players.find((p) => p.id === playerId);
    if (!me || !isUuid(playerId)) {
      this.dispose();
      return;
    }
    this.dispose();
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
    this.tick = 0;
    this.sequence = 0;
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
      this.sequence += 1;
      const inputsJson = buildInputsJson(
        this.playerId,
        move,
        this.tick,
        this.sequence,
        flags,
      );
      snapshotJson = this.world.step(inputsJson);
    }
    return extractLocalPosition(snapshotJson, this.playerId);
  }

  /** Release the wasm world. */
  dispose(): void {
    if (this.world) {
      try {
        this.world.free();
      } catch {
        /* ignore */
      }
      this.world = null;
    }
    this.playerId = null;
  }
}