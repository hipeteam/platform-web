import { describe, it, expect, vi } from 'vitest';
import {
  buildInputsJson,
  extractLocalPosition,
  FIXED_TIMESTEP_SEC,
  isUuid,
  mapIdToU8,
  WasmPredictor,
} from '../lib/wasmPrediction';
import { InputRingBuffer } from '../transport/inputBuffer';
import { BMInputFlags, type BMMapId, type RoomSnapshot } from '../transport/roomSnapshot';

function makeSnapshot(
  playerId: string,
  position: [number, number, number],
  overrides: Partial<RoomSnapshot['players'][number]> & {
    tick?: number;
    map_id?: BMMapId;
  } = {},
): RoomSnapshot {
  const { tick = 1, map_id = 'steaming_dimsum_table', ...playerOverrides } = overrides;
  return {
    room_code: 'TEST',
    mode: 'plushie_knockout',
    map_id,
    phase: 'scramble',
    tick,
    round_number: 1,
    max_rounds: 3,
    win_target: 1,
    round_time_remaining: 30,
    players: [
      {
        id: playerId,
        name: 'Tester',
        plushie_type: 'bo',
        position,
        rotation: [0, 0, 0, 1],
        linear_velocity: [0, 0, 0],
        angular_velocity: [0, 0, 0],
        state: 'running',
        stamina: 100,
        max_stamina: 100,
        score: 0,
        round_wins: 0,
        is_host: true,
        is_eliminated: false,
        look_yaw: 0,
        last_processed_input_seq: 0,
        muscle_strength: 1.0,
        ...playerOverrides,
      },
    ],
    hazards: [],
    ground_items: [],
    ghosts: [],
    podium: [],
    winner_id: null,
  };
}

describe('wasmPrediction helpers', () => {
  it('maps protocol map_id to WasmWorld u8 index', () => {
    const protocolMapIds: BMMapId[] = [
      'steaming_dimsum_table',
      'floating_ducky_tub',
      'gummy_spring_box',
      'tet_candy_tray',
      'boba_milk_tea_factory',
      'toy_train_station',
      'velvet_valley',
      'sweet_canyon',
      'marshmallow_maze',
      'gummy_plains',
      'cotton_peaks',
      'bouncy_arena',
    ];

    expect(protocolMapIds.map(mapIdToU8)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);
    expect(mapIdToU8('unknown_map')).toBe(0);
  });

  it('recognises canonical UUIDs', () => {
    expect(isUuid('00000000-0000-0000-0000-000000000001')).toBe(true);
    expect(isUuid('guest_player')).toBe(false);
    expect(isUuid('')).toBe(false);
  });

  it('builds a single-element ClientInput JSON array', () => {
    const json = buildInputsJson('p1', { dx: 1, dy: -0.5 }, 10, 3, 5);
    const parsed = JSON.parse(json) as Array<Record<string, unknown>>;
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({
      player_id: 'p1',
      sequence: 3,
      tick: 10,
      flags: 5,
      move_x: 1,
      move_z: -0.5,
    });
  });

  it('extracts the local player position from a SimSnapshot JSON', () => {
    const snap = JSON.stringify({
      players: { p1: { id: 'p1', position: [1, 2, 3] } },
    });
    expect(extractLocalPosition(snap, 'p1')).toEqual({ x: 1, y: 2, z: 3 });
    expect(extractLocalPosition(snap, 'missing')).toBeNull();
    expect(extractLocalPosition('not json', 'p1')).toBeNull();
  });
});

describe('WasmPredictor', () => {
  function makeKinematicModule() {
    let px = 0;
    let py = 0;
    let pz = 0;
    let vx = 0;
    let vy = 0;
    let vz = 0;
    let state = 'idle';
    let stamina = 100;
    let playerId = '';

    const world = {
      add_player: vi.fn((id: string, _n: string, _pt: string, _h: boolean, x: number, y: number, z: number) => {
        playerId = id;
        px = x;
        py = y;
        pz = z;
      }),
      reconcile_player: vi.fn((json: string) => {
        const snap = JSON.parse(json) as {
          id: string;
          position: [number, number, number];
          linear_velocity: [number, number, number];
          state: string;
          stamina: number;
        };
        playerId = snap.id;
        [px, py, pz] = snap.position;
        [vx, vy, vz] = snap.linear_velocity;
        state = snap.state;
        stamina = snap.stamina;
      }),
      set_player_kinematics: vi.fn(),
      step: vi.fn((json: string) => {
        const inputs = JSON.parse(json) as Array<{
          player_id: string;
          move_x: number;
          move_z: number;
        }>;
        const inp = inputs[0];
        if (inp) {
          playerId = inp.player_id;
          // Apply 6 m/s move velocity when input has movement; otherwise preserve existing velocity!
          if (Math.abs(inp.move_x) > 0 || Math.abs(inp.move_z) > 0) {
            vx = inp.move_x * 6;
            vz = inp.move_z * 6;
            state = 'running';
          }
          px += vx * FIXED_TIMESTEP_SEC;
          py += vy * FIXED_TIMESTEP_SEC;
          pz += vz * FIXED_TIMESTEP_SEC;
        }
        return JSON.stringify({
          players: {
            [playerId]: {
              id: playerId,
              position: [px, py, pz],
              linear_velocity: [vx, vy, vz],
              state,
              stamina,
              look_yaw: Math.atan2(vx, vz),
              muscle_strength: 1.0,
            },
          },
        });
      }),
      get_snapshot: vi.fn(() =>
        JSON.stringify({
          players: {
            [playerId]: {
              id: playerId,
              position: [px, py, pz],
              linear_velocity: [vx, vy, vz],
              state,
              stamina,
              look_yaw: 0,
              muscle_strength: 1.0,
            },
          },
        }),
      ),
      free: vi.fn(),
    };

    const WasmWorld = vi.fn(function FakeWasmWorld() {
      return world;
    });

    return { world, WasmWorld, mod: { default: vi.fn(), WasmWorld } };
  }

  it('reconciles lazily without recreating world and preserves velocity via reconcile_player', () => {
    const { world, WasmWorld, mod } = makeKinematicModule();
    const predictor = new WasmPredictor(mod as never);
    const pid = '00000000-0000-0000-0000-000000000001';

    predictor.reconcile(
      makeSnapshot(pid, [1, 0.5, 0], {
        tick: 10,
        linear_velocity: [6, 0, 0],
        state: 'running',
        stamina: 88,
      }),
      pid,
    );
    expect(WasmWorld).toHaveBeenCalledTimes(1);
    expect(world.reconcile_player).toHaveBeenCalledTimes(1);

    // Second 50ms snapshot on same (playerId, map_id): must NOT destroy or recreate WasmWorld!
    predictor.reconcile(
      makeSnapshot(pid, [1.3, 0.5, 0], {
        tick: 13,
        linear_velocity: [6, 0, 0],
        state: 'running',
        stamina: 85,
      }),
      pid,
    );
    expect(WasmWorld).toHaveBeenCalledTimes(1);
    expect(world.free).not.toHaveBeenCalled();
    expect(world.reconcile_player).toHaveBeenCalledTimes(2);

    // Step with zero new move input: preserved velocity (vx=6) still moves player forward!
    const pos = predictor.predictLocal({ dx: 0, dy: 0 }, 1);
    expect(pos?.x).toBeCloseTo(1.4, 4);
  });

  it('trims acknowledged inputs and replays only unacked ring-buffer entries deterministically', () => {
    const { world, mod } = makeKinematicModule();
    const sharedBuf = new InputRingBuffer(128);
    const predictor = new WasmPredictor(mod as never, sharedBuf);
    const pid = '00000000-0000-0000-0000-000000000001';

    // Record 4 outgoing inputs (seq 1..4) in shared buffer
    for (let s = 1; s <= 4; s += 1) {
      sharedBuf.record({
        playerId: pid,
        flags: BMInputFlags.MOVE_RIGHT,
        moveX: 1,
        moveZ: 0,
        tick: 100 + s,
      });
    }

    // Server snapshot acks up through seq 2 at x = 0.2, vx = 6
    predictor.reconcile(
      makeSnapshot(pid, [0.2, 0, 0], {
        tick: 102,
        linear_velocity: [6, 0, 0],
        last_processed_input_seq: 2,
      }),
      pid,
      sharedBuf,
    );

    // Only seq 3 and seq 4 remain unacked and are replayed (2 steps -> +0.2m -> x = 0.4m)
    expect(sharedBuf.getUnacked().map((i) => i.sequence)).toEqual([3, 4]);
    expect(world.step).toHaveBeenCalledTimes(2);
    const replayedSeqs = world.step.mock.calls.map(
      (c) => (JSON.parse(c[0] as string) as Array<{ sequence: number }>)[0].sequence,
    );
    expect(replayedSeqs).toEqual([3, 4]);

    const frame = predictor.predictFrame({ dx: 0, dy: 0 }, 0);
    expect(frame?.x).toBeCloseTo(0.4, 4);
  });

  it('produces monotonic smooth displacement across 144Hz (6.94ms) frames with zero 50ms backward jumps', () => {
    const { mod } = makeKinematicModule();
    const sharedBuf = new InputRingBuffer(128);
    const predictor = new WasmPredictor(mod as never, sharedBuf);
    const pid = '00000000-0000-0000-0000-000000000001';

    predictor.reconcile(
      makeSnapshot(pid, [0, 0, 0], {
        tick: 1,
        linear_velocity: [6, 0, 0],
        state: 'running',
      }),
      pid,
      sharedBuf,
    );

    const dt144Hz = 1 / 144; // ~6.944ms (< 16.67ms fixed step!)
    const positions: number[] = [];
    const sentInputs: number[] = [];

    // Run 15 frames (~104ms) at 144 Hz, reconciling at ~50ms (frame 7)
    for (let f = 0; f < 15; f += 1) {
      if (f === 7) {
        // Server confirms first 2 inputs (tick 2..3 -> x = 0.2, vx = 6)
        const ackedSeq = sentInputs[Math.min(1, sentInputs.length - 1)] ?? 0;
        predictor.reconcile(
          makeSnapshot(pid, [ackedSeq * 0.1, 0, 0], {
            tick: 1 + ackedSeq,
            linear_velocity: [6, 0, 0],
            last_processed_input_seq: ackedSeq,
          }),
          pid,
          sharedBuf,
        );
      }

      const frame = predictor.predictFrame(
        { dx: 1, dy: 0 },
        dt144Hz,
        BMInputFlags.MOVE_RIGHT,
        Math.PI / 2,
        (inp) => sentInputs.push(inp.sequence),
      );
      expect(frame).not.toBeNull();
      positions.push(frame!.x);
    }

    // Every 144 Hz frame (even when ticks === 0!) must strictly advance with zero backward jumps!
    for (let i = 1; i < positions.length; i += 1) {
      expect(positions[i]).toBeGreaterThan(positions[i - 1]);
    }
    expect(positions[positions.length - 1]).toBeGreaterThan(0.55);
  });

  it('ignores reconcile for non-UUID player ids', () => {
    const { world, WasmWorld, mod } = makeKinematicModule();
    const predictor = new WasmPredictor(mod as never);
    predictor.reconcile(
      makeSnapshot('guest_player', [0, 0, 0]),
      'guest_player',
    );
    expect(WasmWorld).not.toHaveBeenCalled();
    expect(world.step).not.toHaveBeenCalled();
  });

  it('returns null when no world is ready', () => {
    const { mod } = makeKinematicModule();
    const predictor = new WasmPredictor(mod as never);
    expect(predictor.predictLocal({ dx: 1, dy: 0 }, 1)).toBeNull();
    expect(predictor.predictFrame({ dx: 1, dy: 0 }, 1 / 144)).toBeNull();
  });
});
