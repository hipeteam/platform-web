import { describe, it, expect, vi } from 'vitest';
import {
  buildInputsJson,
  extractLocalPosition,
  isUuid,
  mapIdToU8,
  WasmPredictor,
} from '../lib/wasmPrediction';
import type { BMMapId, RoomSnapshot } from '../transport/roomSnapshot';

function makeSnapshot(
  playerId: string,
  position: [number, number, number],
): RoomSnapshot {
  return {
    room_code: 'TEST',
    mode: 'plushie_knockout',
    map_id: 'steaming_dimsum_table',
    phase: 'scramble',
    tick: 1,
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
  function makeFakeModule() {
    const world = {
      add_player: vi.fn(),
      step: vi.fn((json: string) => {
        const inputs = JSON.parse(json) as Array<{ player_id: string }>;
        const pid = inputs[0]?.player_id ?? 'none';
        return JSON.stringify({
          players: { [pid]: { id: pid, position: [5, 6, 7] } },
        });
      }),
      get_snapshot: vi.fn(() => '{}'),
      free: vi.fn(),
    };
    const WasmWorld = vi.fn(function FakeWasmWorld() {
      return world;
    });
    return { world, WasmWorld, mod: { default: vi.fn(), WasmWorld } };
  }

  it('reconciles and predicts the local player position', () => {
    const { world, WasmWorld, mod } = makeFakeModule();
    const predictor = new WasmPredictor(mod as never);
    const pid = '00000000-0000-0000-0000-000000000001';

    predictor.reconcile(makeSnapshot(pid, [1, 2, 3]), pid);

    expect(WasmWorld).toHaveBeenCalledTimes(1);
    expect(world.add_player).toHaveBeenCalledWith(
      pid,
      'Tester',
      'bo',
      true,
      1,
      2,
      3,
    );

    const pos = predictor.predictLocal({ dx: 1, dy: 0 }, 3);
    expect(pos).toEqual({ x: 5, y: 6, z: 7 });
    expect(world.step).toHaveBeenCalledTimes(3);
  });

  it('ignores reconcile for non-UUID player ids', () => {
    const { world, WasmWorld, mod } = makeFakeModule();
    const predictor = new WasmPredictor(mod as never);
    predictor.reconcile(
      makeSnapshot('guest_player', [0, 0, 0]),
      'guest_player',
    );
    expect(WasmWorld).not.toHaveBeenCalled();
    expect(world.step).not.toHaveBeenCalled();
  });

  it('returns null when no world is ready', () => {
    const { mod } = makeFakeModule();
    const predictor = new WasmPredictor(mod as never);
    expect(predictor.predictLocal({ dx: 1, dy: 0 }, 1)).toBeNull();
  });
});