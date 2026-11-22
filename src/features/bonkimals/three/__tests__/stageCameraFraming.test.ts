import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { StageCamera } from '../StageCamera';

function framingInput(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  activeCount: number,
): Parameters<StageCamera['updateMatch']>[2] {
  return {
    minX,
    maxX,
    minZ,
    maxZ,
    activeCount,
    focusX: (minX + maxX) / 2,
    focusZ: (minZ + maxZ) / 2,
    hasFocus: true,
  };
}

describe('StageCamera bounding-sphere framing (Task 5.1: Smart Camera)', () => {
  it('8 dispersed players zoom out to far distance (~18m equivalent)', () => {
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam.startMatchIntro(true);

    // 8 players spread across arena (~12m spread)
    const input = framingInput(-6, 6, -6, 6, 8);
    for (let i = 0; i < 60; i += 1) {
      cam.updateMatch(camera, 1 / 60, input, new THREE.Vector3());
    }

    const dist = camera.position.distanceTo(new THREE.Vector3(0, 0, 0));
    // Camera should be far back to fit all 8 players (>= ~13m for 8-player spread)
    expect(dist).toBeGreaterThan(12);
  });

  it('2 players close together zoom in to near distance (~7.5m equivalent)', () => {
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam.startMatchIntro(true);

    // 2 players within 2m radius
    const input = framingInput(-1, 1, -1, 1, 2);
    for (let i = 0; i < 60; i += 1) {
      cam.updateMatch(camera, 1 / 60, input, new THREE.Vector3());
    }

    const dist = camera.position.distanceTo(new THREE.Vector3(0, 0, 0));
    // Camera should be close for 1v1 duel
    expect(dist).toBeLessThan(14);
  });

  it('camera framing keeps all players within frustum for 4-player brawl', () => {
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam.startMatchIntro(true);

    const spawns = [
      [-4.5, -2.5],
      [4.5, -2.5],
      [-4.5, 2.5],
      [4.5, 2.5],
    ];
    const minX = Math.min(...spawns.map((s) => s[0]));
    const maxX = Math.max(...spawns.map((s) => s[0]));
    const minZ = Math.min(...spawns.map((s) => s[1]));
    const maxZ = Math.max(...spawns.map((s) => s[1]));

    const input = framingInput(minX, maxX, minZ, maxZ, 4);
    for (let i = 0; i < 120; i += 1) {
      cam.updateMatch(camera, 1 / 60, input, new THREE.Vector3());
    }

    camera.updateMatrixWorld();
    const frustum = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (const [sx, sz] of spawns) {
      expect(frustum.containsPoint(new THREE.Vector3(sx, 0.4, sz))).toBe(true);
    }
  });

  it('camera height never drops below MIN_CAMERA_HEIGHT (1.8)', () => {
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam.startMatchIntro(true);

    const input = framingInput(-2, 2, -2, 2, 2);
    for (let i = 0; i < 30; i += 1) {
      cam.updateMatch(camera, 1 / 60, input, new THREE.Vector3(0, -10, 0));
    }
    expect(camera.position.y).toBeGreaterThanOrEqual(1.8);
  });

  it('activeCount=0 uses default spread without NaN', () => {
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam.startMatchIntro(true);

    const input = framingInput(0, 0, 0, 0, 0);
    expect(() => cam.updateMatch(camera, 1 / 60, input, new THREE.Vector3())).not.toThrow();
    expect(Number.isFinite(camera.position.x)).toBe(true);
    expect(Number.isFinite(camera.position.y)).toBe(true);
    expect(Number.isFinite(camera.position.z)).toBe(true);
  });
});
