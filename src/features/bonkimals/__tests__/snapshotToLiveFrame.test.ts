import { describe, it, expect } from 'vitest';
import { mapRoomSnapshotToLiveFrame } from '../lib/snapshotToLiveFrame';
import type { RoomSnapshot } from '../transport/roomSnapshot';

describe('mapRoomSnapshotToLiveFrame - Y-up coordinate mapping', () => {
  it('should map Y-up position to Three.js Y-up horizontal plane correctly', () => {
    const snap: RoomSnapshot = {
      room_code: 'TEST',
      mode: 'plushie_knockout',
      map_id: 'steaming_dimsum_table',
      phase: 'scramble',
      tick: 100,
      round_number: 1,
      max_rounds: 3,
      win_target: 1,
      round_time_remaining: 30,
      players: [
        {
          id: 'p1',
          name: 'Test',
          plushie_type: 'bo',
          position: [3.0, 2.5, 7.0], // Y-up: x=3, y_up=2.5, z=7
          rotation: [0, 0, 0, 1],
          linear_velocity: [1.5, 0.8, -0.5],
          angular_velocity: [0, 0, 0],
          state: 'running',
          stamina: 80,
          max_stamina: 100,
          score: 0,
          round_wins: 0,
          is_host: false,
          is_eliminated: false,
        },
      ],
      hazards: [],
      ground_items: [],
      ghosts: [],
      podium: [],
      winner_id: null,
    };

    const frame = mapRoomSnapshotToLiveFrame(snap, null);
    const p = frame.players[0];

    // Horizontal plane: x = position[0], y = position[2] (mapped to world Y in scene)
    expect(p.x).toBe(3.0);
    expect(p.y).toBe(7.0); // position[2] → world Y (horizontal depth)
    expect(p.z).toBe(2.5); // position[1] (height) → z in LiveRenderPlayer

    // Velocity: horizontal = (vx, vz), vertical = vy
    expect(p.vx).toBe(1.5); // linear_velocity[0]
    expect(p.vy).toBe(-0.5); // linear_velocity[2] → vy (horizontal velocity in Y direction)
  });

  it('should extract yaw from rotation quaternion', () => {
    // Quaternion representing 90° rotation around Y axis: (0, sin(45°), 0, cos(45°))
    const sqrt2_2 = Math.sqrt(2) / 2;
    const snap: RoomSnapshot = {
      room_code: 'TEST',
      mode: 'color_rush',
      map_id: 'gummy_spring_box',
      phase: 'scramble',
      tick: 50,
      round_number: 1,
      max_rounds: 3,
      win_target: 1,
      round_time_remaining: 25,
      players: [
        {
          id: 'p2',
          name: 'YawTest',
          plushie_type: 'bo',
          position: [5, 0, 5],
          rotation: [0, sqrt2_2, 0, sqrt2_2], // 90° around Y
          linear_velocity: [0, 0, 0],
          angular_velocity: [0, 0, 0],
          state: 'idle',
          stamina: 100,
          max_stamina: 100,
          score: 0,
          round_wins: 0,
          is_host: false,
          is_eliminated: false,
        },
      ],
      hazards: [],
      ground_items: [],
      ghosts: [],
      podium: [],
      winner_id: null,
    };

    const frame = mapRoomSnapshotToLiveFrame(snap, null);
    const p = frame.players[0];

    // yaw should be ~π/2 (90°)
    expect(p.yaw).toBeCloseTo(Math.PI / 2, 5);
  });

  it('should preserve rig_poses from snapshot', () => {
    const rigPoses: Array<[number, number, number, number]> = [
      [0, 0, 0, 1],
      [0, 0, 0, 1],
      [0, 0, 0, 1],
      [0, 0, 0, 1],
      [0, 0, 0, 1],
      [0, 0, 0, 1],
    ];
    const snap: RoomSnapshot = {
      room_code: 'TEST',
      mode: 'plushie_knockout',
      map_id: 'steaming_dimsum_table',
      phase: 'scramble',
      tick: 1,
      round_number: 1,
      max_rounds: 1,
      win_target: 1,
      round_time_remaining: 10,
      players: [
        {
          id: 'p3',
          name: 'RigTest',
          plushie_type: 'bo',
          position: [0, 0, 0],
          rotation: [0, 0, 0, 1],
          linear_velocity: [0, 0, 0],
          angular_velocity: [0, 0, 0],
          state: 'ragdoll',
          stamina: 0,
          max_stamina: 100,
          score: 0,
          round_wins: 0,
          is_host: false,
          is_eliminated: false,
          rig_poses: rigPoses,
        },
      ],
      hazards: [],
      ground_items: [],
      ghosts: [],
      podium: [],
      winner_id: null,
    };

    const frame = mapRoomSnapshotToLiveFrame(snap, null);
    expect(frame.players[0].rig_poses).toEqual(rigPoses);
    expect(frame.isOnline).toBe(true);
  });

  it('should prefer look_yaw over quaternion yaw at low speed', () => {
    const snap: RoomSnapshot = {
      room_code: 'TEST',
      mode: 'plushie_knockout',
      map_id: 'steaming_dimsum_table',
      phase: 'scramble',
      tick: 2,
      round_number: 1,
      max_rounds: 3,
      win_target: 1,
      round_time_remaining: 20,
      players: [
        {
          id: 'p4',
          name: 'LookYawTest',
          plushie_type: 'miu',
          position: [0, 0, 0],
          rotation: [0, 0, 0, 1],
          linear_velocity: [0.05, 0, 0.05],
          angular_velocity: [0, 0, 0],
          state: 'idle',
          stamina: 100,
          max_stamina: 100,
          score: 0,
          round_wins: 0,
          is_host: true,
          is_eliminated: false,
          look_yaw: 1.25,
        },
      ],
      hazards: [],
      ground_items: [],
      ghosts: [],
      podium: [],
      winner_id: null,
    };

    const frame = mapRoomSnapshotToLiveFrame(snap, 'p4');
    expect(frame.players[0].yaw).toBeCloseTo(1.25, 5);
    expect(frame.players[0].isMe).toBe(true);
  });

  it('should map steamer, moving_lid, and tilt_platform hazards', () => {
    const snap: RoomSnapshot = {
      room_code: 'HAZ1',
      mode: 'plushie_knockout',
      map_id: 'steaming_dimsum_table',
      phase: 'scramble',
      tick: 10,
      round_number: 1,
      max_rounds: 3,
      win_target: 2,
      round_time_remaining: 60,
      players: [],
      hazards: [
        {
          id: 'h-steam',
          hazard_type: 'steamer',
          position: [2, 0.5, 3],
          rotation: [0, 0, 0, 1],
          scale: [1, 1, 1],
          active: true,
          params: { radius: 2 },
        },
        {
          id: 'h-lid',
          hazard_type: 'moving_lid',
          position: [-1.5, 2.0, 0.5],
          rotation: [0, 0, 0, 1],
          scale: [1.2, 1, 1.2],
          active: true,
          params: {},
        },
        {
          id: 'h-tilt',
          hazard_type: 'tilt_platform',
          position: [0, 0, 0],
          rotation: [0.1, 0, 0.05, 0.9937],
          scale: [1, 1, 1],
          active: true,
          params: {},
        },
      ],
      ground_items: [],
      ghosts: [],
      podium: [],
      winner_id: null,
    };

    const frame = mapRoomSnapshotToLiveFrame(snap, null);
    expect(frame.hazards).toHaveLength(3);
    expect(frame.hazards?.[0]).toMatchObject({
      id: 'h-steam',
      hazardType: 'steamer',
      position: [2, 0.5, 3],
      active: true,
    });
    expect(frame.hazards?.[1].hazardType).toBe('moving_lid');
    expect(frame.hazards?.[2].hazardType).toBe('tilt_platform');
    expect(frame.hazards?.[2].rotation).toEqual([0.1, 0, 0.05, 0.9937]);
  });
});