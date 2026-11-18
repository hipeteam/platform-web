import { describe, expect, it } from 'vitest';
import {
  interpolatePlayers,
  interpolateSnapshots,
  RENDER_DELAY_MS,
  slerpQuat,
} from '../hooks/useSnapshotInterpolation';
import type { PlayerSnapshot, RoomSnapshot } from '../transport/roomSnapshot';

function makePlayer(
  id: string,
  x: number,
  overrides: Partial<PlayerSnapshot> = {},
): PlayerSnapshot {
  return {
    id,
    name: id,
    plushie_type: 'bo',
    position: [x, 0, 0],
    rotation: [0, 0, 0, 1],
    linear_velocity: [0, 0, 0],
    angular_velocity: [0, 0, 0],
    state: 'idle',
    stamina: 100,
    max_stamina: 100,
    score: 0,
    round_wins: 0,
    is_host: false,
    is_eliminated: false,
    muscle_strength: 1.0,
    ...overrides,
  };
}

describe('interpolatePlayers & snapshot interpolation', () => {
  it('uses 85ms render delay for 20Hz snapshot buffering', () => {
    expect(RENDER_DELAY_MS).toBe(85);
  });

  it('includes newly joined players while interpolating existing players', () => {
    const existingFrom = makePlayer('existing', 0);
    const existingTo = makePlayer('existing', 10);
    const joined = makePlayer('joined', 20);

    const result = interpolatePlayers([existingFrom], [existingTo, joined], 0.5);

    expect(result.map((player) => player.id)).toEqual(['existing', 'joined']);
    expect(result[0].position[0]).toBe(5);
    expect(result[1]).toEqual(joined);
  });

  it('retains players removed from the newer snapshot', () => {
    const leaving = makePlayer('leaving', 4);

    expect(interpolatePlayers([leaving], [], 0.5)).toEqual([leaving]);
  });

  it('slerps 12-bone rig_poses along shortest arc and interpolates muscle_strength', () => {
    const q90Y: [number, number, number, number] = [0, Math.SQRT1_2, 0, Math.SQRT1_2];
    const rigFrom: Array<[number, number, number, number]> = Array.from(
      { length: 12 },
      () => [0, 0, 0, 1],
    );
    // Use antipodal sign on bone 0 to verify shortest-path slerp!
    const rigTo: Array<[number, number, number, number]> = Array.from(
      { length: 12 },
      (_, idx) => (idx === 0 ? [-q90Y[0], -q90Y[1], -q90Y[2], -q90Y[3]] : q90Y),
    );

    const pFrom = makePlayer('p1', 0, {
      rig_poses: rigFrom,
      muscle_strength: 0.2,
      stamina: 40,
      look_yaw: 0,
    });
    const pTo = makePlayer('p1', 4, {
      rig_poses: rigTo,
      muscle_strength: 1.0,
      stamina: 80,
      look_yaw: Math.PI / 2,
    });

    const [interp] = interpolatePlayers([pFrom], [pTo], 0.5);
    expect(interp.muscle_strength).toBeCloseTo(0.6, 5);
    expect(interp.stamina).toBeCloseTo(60, 5);
    expect(interp.look_yaw).toBeCloseTo(Math.PI / 4, 5);
    expect(interp.rig_poses).toHaveLength(12);

    const expected45 = slerpQuat([0, 0, 0, 1], q90Y, 0.5);
    for (let i = 0; i < 12; i += 1) {
      const q = interp.rig_poses![i];
      const dot = Math.abs(
        q[0] * expected45[0] + q[1] * expected45[1] + q[2] * expected45[2] + q[3] * expected45[3],
      );
      expect(dot).toBeGreaterThan(0.9999);
    }
  });

  it('interpolates round_time_remaining, ghosts, and ground_items in snapshots', () => {
    const base: RoomSnapshot = {
      room_code: 'INT1',
      mode: 'plushie_knockout',
      map_id: 'steaming_dimsum_table',
      phase: 'scramble',
      tick: 100,
      round_number: 1,
      max_rounds: 3,
      win_target: 2,
      round_time_remaining: 50,
      players: [makePlayer('p1', 0)],
      hazards: [],
      ground_items: [
        {
          id: 'it1',
          item_type: 'bomb',
          position: [0, 2, 0],
          rotation: [0, 0, 0, 1],
          held_by: null,
          state: 'falling',
        },
      ],
      ghosts: [
        {
          id: 'g1',
          player_id: 'p2',
          position: [0, 4, 0],
          haunt_cooldown: 4,
        },
      ],
      podium: [],
      winner_id: null,
    };

    const next: RoomSnapshot = {
      ...base,
      tick: 103,
      round_time_remaining: 48,
      players: [makePlayer('p1', 2)],
      ground_items: [
        {
          ...base.ground_items[0],
          position: [0, 0, 0],
        },
      ],
      ghosts: [
        {
          ...base.ghosts[0],
          position: [4, 4, 2],
          haunt_cooldown: 2,
        },
      ],
    };

    const mid = interpolateSnapshots(base, next, 0.5);
    expect(mid.round_time_remaining).toBeCloseTo(49, 5);
    expect(mid.ground_items[0].position[1]).toBeCloseTo(1, 5);
    expect(mid.ghosts[0].position).toEqual([2, 4, 1]);
    expect(mid.ghosts[0].haunt_cooldown).toBeCloseTo(3, 5);
  });
});
