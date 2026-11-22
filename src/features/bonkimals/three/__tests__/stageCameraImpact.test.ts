import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { StageCamera } from '../StageCamera';

describe('StageCamera impact / screen shake (Task 2.1: Hit Pause & Micro Camera Shake)', () => {
  it('triggerFovPunch applies a FOV delta that decays back to base', () => {
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam.startMatchIntro(true);

    cam.triggerFovPunch(8.0, 0.4, false);
    expect(camera.fov).toBe(38);

    // Simulate one frame during the punch
    cam.updateMatch(
      camera,
      1 / 60,
      {
        minX: -1,
        maxX: 1,
        minZ: -1,
        maxZ: 1,
        activeCount: 2,
        focusX: 0,
        focusZ: 0,
        hasFocus: true,
      },
      new THREE.Vector3(),
    );

    expect(camera.fov).not.toBe(38);

    // After punch duration elapses, FOV returns to base
    for (let i = 0; i < 300; i += 1) {
      cam.updateMatch(
        camera,
        1 / 60,
        {
          minX: -1,
          maxX: 1,
          minZ: -1,
          maxZ: 1,
          activeCount: 2,
          focusX: 0,
          focusZ: 0,
          hasFocus: true,
        },
        new THREE.Vector3(),
      );
    }
    expect(Math.abs(camera.fov - 38)).toBeLessThan(0.1);
  });

  it('screen shake offset is applied to camera position during updateMatch', () => {
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam.startMatchIntro(true);

    const input = {
      minX: -1,
      maxX: 1,
      minZ: -1,
      maxZ: 1,
      activeCount: 2,
      focusX: 0,
      focusZ: 0,
      hasFocus: true,
    };

    // Establish base position without shake
    cam.updateMatch(camera, 1 / 60, input, new THREE.Vector3());

    // Second camera with shake
    const cam2 = new StageCamera();
    const camera2 = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam2.startMatchIntro(true);
    cam2.updateMatch(camera2, 1 / 60, input, new THREE.Vector3());
    const shake = new THREE.Vector3(0.5, 0.2, -0.3);
    cam2.updateMatch(camera2, 1 / 60, input, shake);

    // Same starting conditions + shake should produce different position
    expect(camera2.position.x).not.toBeCloseTo(camera.position.x, 4);
    expect(camera2.position.z).not.toBeCloseTo(camera.position.z, 4);
  });

  it('higher damage intensity produces larger FOV punch delta', () => {
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam.startMatchIntro(true);

    // Light hit: intensity ~0.3 → deltaDeg small
    cam.triggerFovPunch(4.0, 0.2, false);
    cam.updateMatch(camera, 1 / 60, { minX: 0, maxX: 0, minZ: 0, maxZ: 0, activeCount: 1, focusX: 0, focusZ: 0, hasFocus: true }, new THREE.Vector3());
    const lightFov = camera.fov;

    // Heavy hit: intensity ~0.8 → deltaDeg larger
    cam.triggerFovPunch(9.0, 0.2, false);
    cam.updateMatch(camera, 1 / 60, { minX: 0, maxX: 0, minZ: 0, maxZ: 0, activeCount: 1, focusX: 0, focusZ: 0, hasFocus: true }, new THREE.Vector3());
    const heavyFov = camera.fov;

    expect(Math.abs(heavyFov - 38)).toBeGreaterThan(Math.abs(lightFov - 38));
  });

  it('reducedMotion suppresses FOV punch', () => {
    const cam = new StageCamera();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    cam.startMatchIntro(true);

    cam.triggerFovPunch(8.0, 0.4, true); // reducedMotion = true
    cam.updateMatch(camera, 1 / 60, { minX: 0, maxX: 0, minZ: 0, maxZ: 0, activeCount: 1, focusX: 0, focusZ: 0, hasFocus: true }, new THREE.Vector3());
    expect(camera.fov).toBe(38);
  });
});
