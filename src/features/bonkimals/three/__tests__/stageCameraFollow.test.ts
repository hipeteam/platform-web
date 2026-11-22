import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { StageCamera, type GroupFramingInput } from '../StageCamera';

function makeFraming(overrides: Partial<GroupFramingInput> = {}): GroupFramingInput {
  return {
    minX: -1,
    maxX: 1,
    minZ: -1,
    maxZ: 1,
    activeCount: 2,
    focusX: 0,
    focusZ: 0,
    hasFocus: true,
    ...overrides,
  };
}

/**
 * Computes the world point on the horizontal plane y = 0.9 that the camera's
 * forward ray intersects, verifying where the camera is actually looking.
 */
function getCameraLookAtOnPlane(camera: THREE.PerspectiveCamera, planeY = 0.9): THREE.Vector3 {
  camera.updateMatrixWorld();
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  const t = (planeY - camera.position.y) / dir.y;
  return camera.position.clone().addScaledVector(dir, t);
}

describe('StageCamera player-centric clamped framing (Phase 3 Task 7)', () => {
  it('camera lookAt tracks local player near arena edge instead of staying pinned at origin', () => {
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam.startMatchIntro(true);

    // Local player at (5.0, 3.0), opponent at (-5.0, -3.0) -> groupMid = (0, 0)
    // Weighted target = 0.72 * (5, 3) + 0.28 * (0, 0) = (3.6, 2.16), dist from focus = 1.63m (< 4.5m)
    const input = makeFraming({
      minX: -5.0,
      maxX: 5.0,
      minZ: -3.0,
      maxZ: 3.0,
      activeCount: 2,
      focusX: 5.0,
      focusZ: 3.0,
      hasFocus: true,
    });

    for (let i = 0; i < 60; i += 1) {
      cam.updateMatch(camera, 1 / 60, input, new THREE.Vector3());
    }

    const lookPoint = getCameraLookAtOnPlane(camera, 0.9);
    // Expected target is (3.6, 0.9, 2.16) — NOT pinned near origin (0.4 * 3.6 = 1.44)!
    expect(lookPoint.x).toBeGreaterThan(3.0);
    expect(lookPoint.z).toBeGreaterThan(1.7);
    expect(Math.hypot(lookPoint.x - 3.6, lookPoint.z - 2.16)).toBeLessThan(0.5);
  });

  it('camera clamps group centroid pull within 4.5m of local player', () => {
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam.startMatchIntro(true);

    // Local player at (5, 0), opponent way out at (-55, 0) -> groupMid = (-25, 0)
    // Unclamped 0.72*5 + 0.28*(-25) = 3.6 - 7.0 = -3.4 (8.4m away from focus!)
    // Clamped to MAX_FOCUS_OFFSET = 4.5m -> targetX = 5 - 4.5 = 0.5
    const input = makeFraming({
      minX: -55,
      maxX: 5,
      minZ: 0,
      maxZ: 0,
      activeCount: 2,
      focusX: 5,
      focusZ: 0,
      hasFocus: true,
    });

    for (let i = 0; i < 90; i += 1) {
      cam.updateMatch(camera, 1 / 60, input, new THREE.Vector3());
    }

    const lookPoint = getCameraLookAtOnPlane(camera, 0.9);
    expect(lookPoint.x).toBeGreaterThanOrEqual(0.45);
    expect(Math.hypot(lookPoint.x - 5, lookPoint.z - 0)).toBeLessThanOrEqual(4.55);
  });

  it('camera zooms in for 1v1 close fight and zooms out for wide 8-player spread', () => {
    const camClose = new StageCamera();
    const cameraClose = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    camClose.startMatchIntro(true);

    // 1v1 close fight: spread = hypot(2, 0) = 2.0
    const closeInput = makeFraming({
      minX: -1,
      maxX: 1,
      minZ: 0,
      maxZ: 0,
      activeCount: 2,
      focusX: 0,
      focusZ: 0,
      hasFocus: true,
    });
    for (let i = 0; i < 90; i += 1) {
      camClose.updateMatch(cameraClose, 1 / 60, closeInput, new THREE.Vector3());
    }
    const closeDist = cameraClose.position.distanceTo(new THREE.Vector3(0, 0.9, 0));

    const camWide = new StageCamera();
    const cameraWide = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    camWide.startMatchIntro(true);

    // 8-player wide spread: spread = hypot(11, 0) = 11.0
    const wideInput = makeFraming({
      minX: -5.5,
      maxX: 5.5,
      minZ: 0,
      maxZ: 0,
      activeCount: 8,
      focusX: 0,
      focusZ: 0,
      hasFocus: true,
    });
    for (let i = 0; i < 90; i += 1) {
      camWide.updateMatch(cameraWide, 1 / 60, wideInput, new THREE.Vector3());
    }
    const wideDist = cameraWide.position.distanceTo(new THREE.Vector3(0, 0.9, 0));

    expect(wideDist - closeDist).toBeGreaterThanOrEqual(3.0);
    expect(cameraClose.position.y).toBeGreaterThanOrEqual(1.8);
    expect(cameraWide.position.y).toBeGreaterThanOrEqual(1.8);
  });
});

describe('StageCamera Spectate Follow Mode (Task 5)', () => {
  it('follows spectated target coordinates with 0.82/0.18 weighting when spectate mode is active', () => {
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam.startMatchIntro(true);

    cam.setSpectateTarget('p2', -4.5, 2.5);
    expect(cam.getSpectateTarget()).toBe('p2');

    // Local eliminated player at (5, -4), groupMid = (0, 0), spectate target at (-4.5, 2.5)
    // Expected target = 0.82 * (-4.5, 2.5) + 0.18 * (0, 0) = (-3.69, 2.05)
    const input = makeFraming({
      minX: -5.0,
      maxX: 5.0,
      minZ: -4.0,
      maxZ: 4.0,
      activeCount: 2,
      focusX: 5.0,
      focusZ: -4.0,
      hasFocus: true,
    });

    for (let i = 0; i < 80; i += 1) {
      cam.updateMatch(camera, 1 / 60, input, new THREE.Vector3());
    }

    const lookPoint = getCameraLookAtOnPlane(camera, 0.9);
    expect(lookPoint.x).toBeLessThan(-3.1);
    expect(lookPoint.z).toBeGreaterThan(1.6);
    expect(Math.hypot(lookPoint.x - -3.69, lookPoint.z - 2.05)).toBeLessThan(0.45);

    // Updating spectate coords dynamically shifts the camera to the new survivor position
    cam.setSpectateFocusCoords(4.0, -3.0);
    for (let i = 0; i < 80; i += 1) {
      cam.updateMatch(camera, 1 / 60, input, new THREE.Vector3());
    }
    const movedLookPoint = getCameraLookAtOnPlane(camera, 0.9);
    expect(movedLookPoint.x).toBeGreaterThan(2.6);
    expect(movedLookPoint.z).toBeLessThan(-1.8);
  });

  it('clearing spectate target returns camera focus to local player', () => {
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam.startMatchIntro(true);

    cam.setSpectateTarget('p2', -5.0, -3.0);
    const input = makeFraming({
      minX: -5.0,
      maxX: 5.0,
      minZ: -3.0,
      maxZ: 3.0,
      activeCount: 2,
      focusX: 5.0,
      focusZ: 3.0,
      hasFocus: true,
    });

    for (let i = 0; i < 60; i += 1) {
      cam.updateMatch(camera, 1 / 60, input, new THREE.Vector3());
    }
    expect(getCameraLookAtOnPlane(camera, 0.9).x).toBeLessThan(-3.0);

    // Clear spectate target -> returns smoothly to local player at (5, 3) => (3.6, 2.16)
    cam.setSpectateTarget(null);
    expect(cam.getSpectateTarget()).toBeNull();

    for (let i = 0; i < 80; i += 1) {
      cam.updateMatch(camera, 1 / 60, input, new THREE.Vector3());
    }
    const restoredLook = getCameraLookAtOnPlane(camera, 0.9);
    expect(restoredLook.x).toBeGreaterThan(3.0);
    expect(restoredLook.z).toBeGreaterThan(1.7);
  });
});
