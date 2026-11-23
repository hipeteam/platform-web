import { describe, expect, it } from 'vitest';
import { worldToScene, gridCellToScene } from '../three/dioramaTypes';
import { mapRoomSnapshotToLiveFrame } from '../lib/snapshotToLiveFrame';
import type { RoomSnapshot } from '../transport/roomSnapshot';

describe('Phase 6 — 1:1 Centered Y-Up Coordinate Unification', () => {
  it('worldToScene maps Rapier3D centered meters 1:1 with zero offset', () => {
    expect(worldToScene(0, 0)).toEqual({ sx: 0, sz: 0 });
    expect(worldToScene(3.5, -2.25)).toEqual({ sx: 3.5, sz: -2.25 });
    expect(worldToScene(-4.0, 1.5)).toEqual({ sx: -4.0, sz: 1.5 });
  });

  it('gridCellToScene centers 12x8 ColorRush grid cells around the arena origin', () => {
    expect(gridCellToScene(0, 0)).toEqual({ sx: -5.5, sz: -3.5 });
    expect(gridCellToScene(11, 7)).toEqual({ sx: 5.5, sz: 3.5 });
  });

  it('mapRoomSnapshotToLiveFrame forwards grab anchors and combat phase onto LiveRenderPlayer', () => {
    const snap: RoomSnapshot = {
      room_code: 'TEST01',
      tick: 42,
      phase: 'scramble',
      mode: 'plushie_knockout',
      map_id: 'steaming_dimsum_table',
      round_number: 1,
      max_rounds: 3,
      win_target: 3,
      round_time_remaining: 60,
      podium: [],
      winner_id: null,
      players: [
        {
          id: 'p1',
          name: 'Bo',
          plushie_type: 'bo',
          position: [0.0, 1.05, 0.0],
          rotation: [0, 0, 0, 1],
          linear_velocity: [0, 0, 0],
          angular_velocity: [0, 0, 0],
          state: 'grabbing',
          stamina: 100,
          max_stamina: 100,
          score: 0,
          round_wins: 0,
          is_host: true,
          is_eliminated: false,
          grab_left_active: true,
          grab_right_active: false,
          left_grab_anchor: { world_target: [0.5, 1.2, 0.8], target_player_id: 'p2' },
          right_grab_anchor: null,
          combat_phase: 'active',
        },
      ],
      ground_items: [],
      hazards: [],
      ghosts: [],
    };

    const frame = mapRoomSnapshotToLiveFrame(snap, 'p1');
    const p1 = frame.players[0];
    expect(p1.x).toBe(0);
    expect(p1.y).toBe(0);
    expect(p1.z).toBeCloseTo(1.05, 4);
    expect(p1.leftGrabAnchor).toEqual({
      worldTarget: [0.5, 1.2, 0.8],
      targetPlayerId: 'p2',
    });
    expect(p1.rightGrabAnchor).toBeNull();
    expect(p1.combatPhase).toBe('active');
  });
});
