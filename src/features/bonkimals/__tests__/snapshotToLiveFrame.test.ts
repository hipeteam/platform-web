import { describe, it, expect } from 'vitest';
import {
  ALL_BM_PLAYER_STATES,
  mapPhysicsStateToLiveFrame,
  mapRoomSnapshotToLiveFrame,
} from '../lib/snapshotToLiveFrame';
import { ALL_GROUND_ITEM_KINDS, PartyPhysicsEngine } from '../engine/partyPhysicsEngine';
import type { RoomSnapshot } from '../transport/roomSnapshot';

describe('mapRoomSnapshotToLiveFrame - Y-up coordinate & full v2 state mapping', () => {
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

    expect(p.x).toBe(3.0);
    expect(p.y).toBe(7.0); // position[2] -> world Y (horizontal depth)
    expect(p.z).toBe(2.5); // position[1] (height) -> z in LiveRenderPlayer
    expect(p.vx).toBe(1.5);
    expect(p.vy).toBe(-0.5);
  });

  it('should extract yaw from rotation quaternion', () => {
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
          rotation: [0, sqrt2_2, 0, sqrt2_2],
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
    expect(frame.players[0].yaw).toBeCloseTo(Math.PI / 2, 5);
  });

  it('should preserve 12-bone rig_poses, rigPoses, muscleStrength, heldItem, and ghosts', () => {
    const rigPoses12: Array<[number, number, number, number]> = Array.from(
      { length: 12 },
      (_, idx) => [0, idx * 0.01, 0, 1],
    );
    const snap: RoomSnapshot = {
      room_code: 'TEST',
      mode: 'plushie_knockout',
      map_id: 'steaming_dimsum_table',
      phase: 'scramble',
      tick: 1,
      round_number: 1,
      max_rounds: 1,
      win_target: 1,
      round_time_remaining: 10.2,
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
          rig_poses: rigPoses12,
          muscle_strength: 0.25,
        },
        {
          id: 'p-ghost',
          name: 'Ghosty',
          plushie_type: 'miu',
          position: [0, -12, 0],
          rotation: [0, 0, 0, 1],
          linear_velocity: [0, 0, 0],
          angular_velocity: [0, 0, 0],
          state: 'ghost',
          stamina: 100,
          max_stamina: 100,
          score: 0,
          round_wins: 0,
          is_host: false,
          is_eliminated: true,
        },
      ],
      hazards: [],
      ground_items: [
        {
          id: 'item-held',
          item_type: 'toy_hammer',
          position: [0, 0.5, 0],
          rotation: [0, 0, 0, 1],
          held_by: 'p3',
          state: 'held',
        },
        {
          id: 'item-ground',
          item_type: 'banana',
          position: [2, 0.25, -1],
          rotation: [0, 0, 0, 1],
          held_by: null,
          state: 'ground',
        },
      ],
      ghosts: [
        {
          id: 'g-1',
          player_id: 'p-ghost',
          position: [1.5, 4.0, -2.0],
          haunt_cooldown: 3.5,
        },
      ],
      podium: [],
      winner_id: null,
    };

    const activeChaosCard = {
      id: 'low_gravity',
      name: 'Low Gravity',
      description: 'Float higher!',
      rarity: 'rare',
    };
    const frame = mapRoomSnapshotToLiveFrame(snap, 'p3', { activeChaosCard });

    expect(frame.isOnline).toBe(true);
    expect(frame.roundTimeRemaining).toBeCloseTo(10.2, 5);
    expect(frame.remainingSec).toBe(11);
    expect(frame.chaosCard).toBe('low_gravity');
    expect(frame.activeChaosCard).toEqual(activeChaosCard);

    expect(frame.players[0].rig_poses).toEqual(rigPoses12);
    expect(frame.players[0].rigPoses).toEqual(rigPoses12);
    expect(frame.players[0].muscleStrength).toBe(0.25);
    expect(frame.players[0].heldItem).toBe('toy_hammer');
    expect(frame.players[0].heldItemName).toBe('toy_hammer');
    expect(frame.players[0].grabRight).toBe(true);

    expect(frame.players[1].eliminated).toBe(true);
    expect(frame.players[1].hauntCooldown).toBe(3.5);

    expect(frame.groundItems).toEqual([
      { id: 'item-ground', kind: 'banana', x: 2, y: -1, z: 0.25, fuse: 0 },
    ]);
    expect(frame.ghosts).toEqual([
      { id: 'g-1', playerId: 'p-ghost', position: [1.5, 4.0, -2.0], hauntCooldown: 3.5 },
    ]);
  });

  it('should map all 24 BMPlayerState variants cleanly', () => {
    expect(ALL_BM_PLAYER_STATES).toHaveLength(24);
    const snap: RoomSnapshot = {
      room_code: 'ST15',
      mode: 'plushie_knockout',
      map_id: 'steaming_dimsum_table',
      phase: 'scramble',
      tick: 5,
      round_number: 1,
      max_rounds: 3,
      win_target: 2,
      round_time_remaining: 45,
      players: ALL_BM_PLAYER_STATES.map((state, idx) => ({
        id: `p-${idx}`,
        name: `P${idx}`,
        plushie_type: 'bo',
        position: [idx, 1, 0],
        rotation: [0, 0, 0, 1],
        linear_velocity: [0, 0, 0],
        angular_velocity: [0, 0, 0],
        state,
        stamina: 100,
        max_stamina: 100,
        score: 0,
        round_wins: 0,
        is_host: idx === 0,
        is_eliminated: state === 'eliminated' || state === 'ghost',
      })),
      hazards: [],
      ground_items: [],
      ghosts: [],
      podium: [],
      winner_id: null,
    };

    const frame = mapRoomSnapshotToLiveFrame(snap, 'p-0');
    expect(frame.players.map((p) => p.actionState)).toEqual(ALL_BM_PLAYER_STATES);
    expect(frame.players[5].grabLeft).toBe(true);
    expect(frame.players[13].eliminated).toBe(true);
    expect(frame.players[14].eliminated).toBe(true);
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

  it('maps local PartyPhysicsEngine weapons, ghosts, safeIcon, teamScores, and KO muscleStrength', () => {
    expect(ALL_GROUND_ITEM_KINDS).toHaveLength(13);
    const engine = new PartyPhysicsEngine(
      'color_rush',
      'gummy_spring_box',
      [
        { id: 'p1', name: 'A', plushieId: 'bo', color: '#ff0000', accessory: 'crown', teamId: 'red', isHost: true, isLocal: true },
        { id: 'p2', name: 'B', plushieId: 'miu', color: '#0000ff', accessory: 'none', teamId: 'blue', isHost: false, isLocal: false },
      ],
      'p1',
    );
    const st = engine.getState();
    st.safeColor = 'purple';
    const p1 = st.players.get('p1')!;
    const p2 = st.players.get('p2')!;
    p1.score = 4;
    p1.heldItem = 'freeze_gun';
    p1.dizzyUntil = 2.0;
    p2.score = 2;
    p2.eliminated = true;
    p2.hauntCooldown = 1.5;

    const frame = mapPhysicsStateToLiveFrame(st, 'p1');
    expect(frame.safeIcon).toBe('moon');
    expect(frame.teamScores).toEqual([4, 2]);
    expect(frame.ghosts).toHaveLength(1);
    expect(frame.ghosts?.[0]).toMatchObject({ playerId: 'p2', hauntCooldown: 1.5 });
    const f1 = frame.players.find((p) => p.id === 'p1')!;
    expect(f1.heldItemName).toBe('freeze_gun');
    expect(f1.grabRight).toBe(true);
    expect(f1.muscleStrength).toBe(0.0);
    expect(f1.koRemaining).toBe(2.0);
  });
});
