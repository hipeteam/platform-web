import { describe, expect, it, vi, beforeEach } from 'vitest';
import * as THREE from 'three';
import {
  isDizzyStarState,
  resolveMovementSurfaceSfx,
  RESTING_PELVIS_Y,
  StageActorManager,
} from '../StageActorManager';
import { StageCamera } from '../StageCamera';
import type { VfxSystem } from '../VfxSystem';
import { sound } from '../../lib/sound';
import { spatialAudio } from '../../engine/audio';

function createMockVfx(): VfxSystem {
  return {
    syncDizzyStars: vi.fn(),
    pruneDizzyStars: vi.fn(),
    spawnImpactRing: vi.fn(),
    spawnBonkStars: vi.fn(),
    spawnFluffBurst: vi.fn(),
    spawnBonkText: vi.fn(),
    spawnTaserArc: vi.fn(),
    spawnIceBurst: vi.fn(),
    spawnDropkickTrail: vi.fn(),
    spawnSlideDust: vi.fn(),
    addTrauma: vi.fn(),
    triggerHitStop: vi.fn(),
  } as unknown as VfxSystem;
}

describe('Task 2: StageActorManager Foley SFX, Weight-Aware Voices & KO Visuals', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('resolveMovementSurfaceSfx returns ice_skid, slime_squelch, or footstep_plush by map and coordinates', () => {
    expect(resolveMovementSurfaceSfx('cotton_peaks', 0, 0)).toBe('ice_skid');
    expect(resolveMovementSurfaceSfx('slippery_ice_breaker', 1, 1)).toBe('ice_skid');
    expect(resolveMovementSurfaceSfx('sweet_canyon', 4.6, 0)).toBe('slime_squelch');
    expect(resolveMovementSurfaceSfx('marshmallow_maze', 0, -4.8)).toBe('slime_squelch');
    expect(resolveMovementSurfaceSfx('sweet_canyon', 1.0, 1.0)).toBe('footstep_plush');
    expect(resolveMovementSurfaceSfx('steaming_dimsum_table', 0, 0)).toBe('footstep_plush');
  });

  it('isDizzyStarState activates for ko_front, ko_back, ko_side, dizzy_stagger, koRemaining > 0, and high dizzy', () => {
    expect(isDizzyStarState('ko_front', 0, 0)).toBe(true);
    expect(isDizzyStarState('ko_back', 0, 0)).toBe(true);
    expect(isDizzyStarState('ko_side', 0, 0)).toBe(true);
    expect(isDizzyStarState('dizzy_stagger', 0, 0)).toBe(true);
    expect(isDizzyStarState('idle', 0, 1.8)).toBe(true);
    expect(isDizzyStarState('idle', 90, 0)).toBe(true);
    expect(isDizzyStarState('idle', 20, 0)).toBe(false);
  });

  it('triggers footstep/ice/cloth/exhausted Foley SFX, weight-aware vocal grunt, and dizzy stars on KO states', () => {
    const impactSpy = vi.spyOn(spatialAudio, 'playImpactSfx').mockImplementation(() => undefined);
    const gruntSpy = vi.spyOn(sound, 'playPlushieGrunt').mockImplementation(() => undefined);

    const scene = new THREE.Scene();
    const shadowGeo = new THREE.CircleGeometry(0.5, 8);
    const mgr = new StageActorManager(scene, shadowGeo, null);
    const cam = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    const stageCam = new StageCamera();
    const vfx = createMockVfx();
    const container = { clientWidth: 800, clientHeight: 450 } as HTMLElement;
    const telemetry = { isMobile: false, lowPower: false, actorCount: 1 };

    // Frame 1: running on ice with grab and low stamina -> triggers ice_skid, cloth_rustle, exhausted_pant
    mgr.syncMatchPlayers(
      [
        {
          id: 'p1',
          name: 'Mochi',
          plushieId: 'mochi',
          color: null,
          accessory: 'none',
          heldItem: '',
          x: 0,
          y: 0,
          z: RESTING_PELVIS_Y,
          vx: 3.5,
          vy: 0,
          yaw: 0,
          stamina: 12,
          actionState: 'running',
          isMe: true,
          grabLeft: true,
        },
      ],
      true,
      '3d-glb',
      1 / 60,
      1 / 60,
      1.0,
      false,
      cam,
      container,
      null,
      telemetry,
      vfx,
      stageCam,
      'plushie_knockout',
      'cotton_peaks',
    );

    expect(impactSpy).toHaveBeenCalledWith('ice_skid', expect.any(Object));
    expect(impactSpy).toHaveBeenCalledWith('cloth_rustle', expect.any(Object));
    expect(impactSpy).toHaveBeenCalledWith('exhausted_pant', expect.any(Object));

    // Frame 2: knocked into ko_front -> triggers weight-aware playPlushieGrunt('ko') and dizzy stars = true
    mgr.syncMatchPlayers(
      [
        {
          id: 'p1',
          name: 'Mochi',
          plushieId: 'mochi',
          color: null,
          accessory: 'none',
          heldItem: '',
          x: 0.2,
          y: 0,
          z: 0,
          vx: 0,
          vy: 0,
          yaw: 0,
          stamina: 12,
          actionState: 'ko_front',
          koRemaining: 2.8,
          isMe: true,
        },
      ],
      true,
      '3d-glb',
      1 / 60,
      1 / 60,
      1.3,
      false,
      cam,
      container,
      null,
      telemetry,
      vfx,
      stageCam,
      'plushie_knockout',
      'cotton_peaks',
    );

    expect(gruntSpy).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'mochi', weightClass: 'light' }),
      'ko',
      expect.any(Object),
    );
    expect(vfx.syncDizzyStars).toHaveBeenLastCalledWith(
      'p1',
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      true,
      1.3,
    );

    mgr.clearAll();
    shadowGeo.dispose();
  });
});
