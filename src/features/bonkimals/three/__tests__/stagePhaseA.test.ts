import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { StageErrorBoundary } from '../../components/StageErrorBoundary';
import { ArenaRenderer, getActiveFloorSurfaceY } from '../ArenaRenderer';
import { StageActorManager, createSoftShadowTexture } from '../StageActorManager';
import { StageCamera } from '../StageCamera';
import { worldToScene } from '../dioramaTypes';
import { VfxSystem } from '../VfxSystem';

describe('Bonkimals Phase A: StageCamera, bright arena sky, and StageErrorBoundary', () => {
  it('StageCamera.updateMatch never produces NaN when activeCount=0 / Infinity bounds and recovers from NaN state', () => {
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam.startMatchIntro(false);

    // Empty framing (Infinity / -Infinity) that previously produced (Infinity + -Infinity) * 0.15 = NaN
    cam.updateMatch(
      camera,
      0.016,
      {
        minX: Infinity,
        maxX: -Infinity,
        minZ: Infinity,
        maxZ: -Infinity,
        activeCount: 0,
        focusX: 0,
        focusZ: 0,
        hasFocus: false,
      },
      new THREE.Vector3(0, 0, 0),
    );

    expect(Number.isFinite(camera.position.x)).toBe(true);
    expect(Number.isFinite(camera.position.y)).toBe(true);
    expect(Number.isFinite(camera.position.z)).toBe(true);

    // Also recover if camera.position or shakeOffset ever had non-finite numbers
    cam.startMatchIntro(true);
    camera.position.set(NaN, NaN, NaN);
    cam.updateMatch(
      camera,
      0.016,
      {
        minX: -4,
        maxX: 3.5,
        minZ: -2,
        maxZ: 1,
        activeCount: 4,
        focusX: -1,
        focusZ: -0.5,
        hasFocus: true,
      },
      new THREE.Vector3(NaN, 0, NaN),
    );

    expect(Number.isFinite(camera.position.x)).toBe(true);
    expect(Number.isFinite(camera.position.y)).toBe(true);
    expect(Number.isFinite(camera.position.z)).toBe(true);
  });

  it('StageCamera keeps all 4 default BOT-PARTY plushie_knockout spawn positions inside camera frustum', () => {
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam.startMatchIntro(true);

    const spawns = [0, 1, 2, 3].map((i) => worldToScene(-3.75 + (i % 4) * 2.5, -2.0 + Math.floor(i / 4) * 3));
    const minX = Math.min(...spawns.map((s) => s.sx));
    const maxX = Math.max(...spawns.map((s) => s.sx));
    const minZ = Math.min(...spawns.map((s) => s.sz));
    const maxZ = Math.max(...spawns.map((s) => s.sz));

    for (let step = 0; step < 60; step += 1) {
      cam.updateMatch(
        camera,
        1 / 60,
        {
          minX,
          maxX,
          minZ,
          maxZ,
          activeCount: 4,
          focusX: spawns[0].sx * 0.25,
          focusZ: spawns[0].sz * 0.25,
          hasFocus: true,
        },
        new THREE.Vector3(),
      );
    }

    camera.updateMatrixWorld();
    const frustum = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (const s of spawns) {
      expect(frustum.containsPoint(new THREE.Vector3(s.sx, 0.4, s.sz))).toBe(true);
    }
  });

  it('ArenaRenderer uses bright warm sky colors even in dark UI mode (never #231942 void)', () => {
    const scene = new THREE.Scene();
    const arena = new ArenaRenderer(scene, true);
    arena.updateMatch(null, 'plushie_knockout', 'steaming_dimsum_table', true, 0.016, 0, false, {
      spawnImpactRing: () => undefined,
      spawnFluffBurst: () => undefined,
    } as never);

    expect(scene.background).toBeInstanceOf(THREE.Color);
    const bg = scene.background as THREE.Color;
    const luminance = bg.r * 0.299 + bg.g * 0.587 + bg.b * 0.114;
    expect(luminance).toBeGreaterThan(0.7);
    expect(bg.getHexString()).not.toBe('231942');

    arena.dispose();
  });

  it('StageErrorBoundary captures errors and renders fallback UI', () => {
    const err = new Error('Simulated WebGL failure');
    const derived = StageErrorBoundary.getDerivedStateFromError(err);
    expect(derived.error).toBe(err);

    const onError = vi.fn();
    const boundary = new StageErrorBoundary({
      children: React.createElement('div', null, '3D'),
      fallback: (e) => React.createElement('div', { 'data-fallback': '1' }, e.message),
      onError,
    });
    boundary.componentDidCatch(err, { componentStack: '' });
    expect(onError).toHaveBeenCalledTimes(1);

    boundary.state = derived;
    const html = renderToStaticMarkup(boundary.render() as React.ReactElement);
    expect(html).toContain('data-fallback="1"');
    expect(html).toContain('Simulated WebGL failure');
  });

  it('StageCamera supports 360° orbit yaw, pitch clamping [0.24..1.05], sensitivity scaling, and floor height guard (>= 1.8)', () => {
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam.startMatchIntro(true);

    expect(cam.getOrbitYaw()).toBe(0);
    expect(cam.getOrbitPitch()).toBeCloseTo(0.58, 3);

    // Apply horizontal + vertical mouse delta with sensitivity 1.0
    cam.applyOrbitDelta(100, -500, 1.0);
    const yawAfter1 = cam.getOrbitYaw();
    expect(yawAfter1).not.toBe(0);
    // Vertical pitch should be clamped to [0.24, 1.05]
    expect(cam.getOrbitPitch()).toBeGreaterThanOrEqual(0.24);
    expect(cam.getOrbitPitch()).toBeLessThanOrEqual(1.05);

    // Extreme downward delta clamps to max pitch 1.05
    cam.applyOrbitDelta(0, 100000, 1.5);
    expect(cam.getOrbitPitch()).toBeCloseTo(1.05, 5);

    // Extreme upward delta clamps to min pitch 0.24
    cam.applyOrbitDelta(0, -100000, 1.5);
    expect(cam.getOrbitPitch()).toBeCloseTo(0.24, 5);

    // Sensitivity scaling: sensitivity 2.0 produces 2x yaw delta compared to 1.0
    cam.resetOrbit();
    cam.applyOrbitDelta(50, 0, 1.0);
    const deltaSens1 = cam.getOrbitYaw();
    cam.resetOrbit();
    cam.applyOrbitDelta(50, 0, 2.0);
    const deltaSens2 = cam.getOrbitYaw();
    expect(deltaSens2).toBeCloseTo(deltaSens1 * 2, 5);

    // Non-finite inputs are ignored safely
    cam.applyOrbitDelta(NaN, Infinity, NaN);
    expect(Number.isFinite(cam.getOrbitYaw())).toBe(true);
    expect(Number.isFinite(cam.getOrbitPitch())).toBe(true);

    // Update match with minimum pitch still enforces camera height >= 1.8 above floor
    for (let i = 0; i < 30; i += 1) {
      cam.updateMatch(
        camera,
        1 / 60,
        {
          minX: -2,
          maxX: 2,
          minZ: -2,
          maxZ: 2,
          activeCount: 2,
          focusX: 0,
          focusZ: 0,
          hasFocus: true,
        },
        new THREE.Vector3(0, -10, 0),
      );
    }
    expect(camera.position.y).toBeGreaterThanOrEqual(1.8);
  });

  it('StageActorManager returns raw local player world coords as focusX/focusZ (not scaled by 0.25)', () => {
    const scene = new THREE.Scene();
    const shadowGeo = new THREE.PlaneGeometry(1, 1);
    const mgr = new StageActorManager(scene, shadowGeo, createSoftShadowTexture());
    const vfx = new VfxSystem(scene);
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    const container = { clientWidth: 1280, clientHeight: 720 } as HTMLElement;

    const framing = mgr.syncMatchPlayers(
      [
        {
          id: 'p1',
          name: 'Me',
          plushieId: 'bo',
          color: null,
          accessory: 'none',
          isMe: true,
          x: 10,
          y: 4,
          z: 0,
          vx: 0,
          vy: 0,
          yaw: 0,
          actionState: 'idle',
          eliminated: false,
          koRemaining: 0,
          dizzy: 0,
          squashY: 1,
          grabLeft: false,
          grabRight: false,
          carriedPlayerId: null,
          stamina: 100,
          heldItem: '',
        },
      ],
      false,
      '3d-glb',
      1 / 60,
      1 / 60,
      1.0,
      false,
      camera,
      container,
      null,
      { isMobile: false, reducedMotion: false },
      vfx,
      cam,
      'plushie_knockout',
    );

    const expected = worldToScene(10, 4);
    expect(Math.abs(framing.focusX - expected.sx)).toBeLessThan(0.1);
    expect(Math.abs(framing.focusZ - expected.sz)).toBeLessThan(0.1);

    mgr.clearAll();
    vfx.dispose();
    shadowGeo.dispose();
  });

  it('StageActorManager uses 1:1 vertical heightOffset and skips fake chassis roll when rigPoses present', () => {
    const scene = new THREE.Scene();
    const shadowGeo = new THREE.PlaneGeometry(1, 1);
    const mgr = new StageActorManager(scene, shadowGeo, createSoftShadowTexture());
    const vfx = new VfxSystem(scene);
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    const container = { clientWidth: 1280, clientHeight: 720 } as HTMLElement;

    const rigPoses28: Array<[number, number, number, number]> = Array.from({ length: 28 }, () => [0, 0, 0, 1]);

    // Pre-create actor and populate bonesByName so PlushieRigV2 enters hasPhysicsRig path
    const preActor = mgr.getOrCreateActor(
      'p1',
      'bo',
      null,
      'none',
      'Me',
      true,
      true,
      '3d-glb',
      null,
      { isMobile: false, reducedMotion: false },
    );
    preActor.z = 2.0;
    preActor.prevZ = 2.0;
    if (preActor.rigV2) {
      const rigInternal = preActor.rigV2 as unknown as { bonesByName: Record<string, THREE.Object3D> };
      rigInternal.bonesByName = { pelvis: new THREE.Bone() };
    }

    mgr.syncMatchPlayers(
      [
        {
          id: 'p1',
          name: 'Me',
          plushieId: 'bo',
          color: null,
          accessory: 'none',
          isMe: true,
          x: 6,
          y: 4,
          z: 2.0,
          vx: 3.5,
          vy: 0,
          yaw: 0,
          actionState: 'run',
          eliminated: false,
          koRemaining: 0,
          dizzy: 0,
          squashY: 1,
          grabLeft: false,
          grabRight: false,
          carriedPlayerId: null,
          stamina: 100,
          heldItem: '',
          rigPoses: rigPoses28,
        },
      ],
      false,
      '3d-glb',
      1 / 60,
      1 / 60,
      1.0,
      false,
      camera,
      container,
      null,
      { isMobile: false, reducedMotion: false },
      vfx,
      cam,
      'plushie_knockout',
    );

    const actor = mgr.actors.get('p1')!;
    const floorY = getActiveFloorSurfaceY('plushie_knockout');
    expect(actor.rig.group.position.y).toBeCloseTo(floorY + 2.0, 3);
    expect(Math.abs(actor.rig.group.rotation.x)).toBeLessThan(1e-4);
    expect(Math.abs(actor.rig.group.rotation.z)).toBeLessThan(1e-4);

    // Also verify PlushieRigV2.updateFrame skips applyProceduralActionPose when rigPoses is present
    // (when bonesByName is populated, group.position.y stays 0 instead of procedural bounce)
    if (actor.rigV2) {
      const rigInternal = actor.rigV2 as unknown as { bonesByName: Record<string, THREE.Object3D> };
      rigInternal.bonesByName = { pelvis: new THREE.Bone() };
      actor.rigV2.group.position.set(0, 0, 0);
      actor.rigV2.updateFrame({
        dt: 1 / 60,
        timeSec: 0.5,
        actionState: 'run',
        speed: 4.0,
        rigPoses: rigPoses28,
      });
      expect(actor.rigV2.group.position.y).toBe(0);
    }

    mgr.clearAll();
    vfx.dispose();
    shadowGeo.dispose();
  });
});
