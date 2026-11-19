import * as THREE from 'three';

export interface GroupFramingInput {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  activeCount: number;
  focusX: number;
  focusZ: number;
  hasFocus: boolean;
}

const DEFAULT_ORBIT_PITCH = 0.58;
const MIN_ORBIT_PITCH = 0.24;
const MAX_ORBIT_PITCH = 1.05;
const BASE_ORBIT_RADIUS = 10.4;
const MIN_CAMERA_HEIGHT = 1.8;

export class StageCamera {
  private camLookAtX = 0;
  private camLookAtZ = 0;
  private dynamicZoom = 1.0;
  private introProgress = 1.0;
  private koPulseRemaining = 0;
  private koTargetX = 0;
  private koTargetZ = 0;
  private orbitYaw = 0;
  private orbitPitch = DEFAULT_ORBIT_PITCH;

  startMatchIntro(reducedMotion: boolean): void {
    this.introProgress = reducedMotion ? 1.0 : 0.0;
    this.dynamicZoom = 1.0;
    this.camLookAtX = 0;
    this.camLookAtZ = 0;
    this.resetOrbit();
  }

  resetOrbit(): void {
    this.orbitYaw = 0;
    this.orbitPitch = DEFAULT_ORBIT_PITCH;
  }

  getOrbitYaw(): number {
    return Number.isFinite(this.orbitYaw) ? this.orbitYaw : 0;
  }

  getOrbitPitch(): number {
    return Number.isFinite(this.orbitPitch) ? this.orbitPitch : DEFAULT_ORBIT_PITCH;
  }

  applyOrbitDelta(dx: number, dy: number, sensitivity = 1.0): void {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    const sens = Number.isFinite(sensitivity) ? Math.max(0.2, Math.min(3.0, sensitivity)) : 1.0;
    const yawStep = 0.0042 * sens;
    const pitchStep = 0.0034 * sens;
    const rawYaw = (Number.isFinite(this.orbitYaw) ? this.orbitYaw : 0) - dx * yawStep;
    this.orbitYaw = ((((rawYaw + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
    const rawPitch = (Number.isFinite(this.orbitPitch) ? this.orbitPitch : DEFAULT_ORBIT_PITCH) + dy * pitchStep;
    this.orbitPitch = Math.max(MIN_ORBIT_PITCH, Math.min(MAX_ORBIT_PITCH, rawPitch));
  }

  triggerKoPulse(sx: number, sz: number, reducedMotion: boolean): void {
    if (reducedMotion || !Number.isFinite(sx) || !Number.isFinite(sz)) return;
    this.koPulseRemaining = 0.55;
    this.koTargetX = sx;
    this.koTargetZ = sz;
  }

  getKoTimeScale(): number {
    if (this.koPulseRemaining <= 0) return 1.0;
    const t = this.koPulseRemaining / 0.55;
    return t > 0.35 ? 0.35 : 0.35 + (1 - t / 0.35) * 0.65;
  }

  updateLobby(camera: THREE.PerspectiveCamera): void {
    const aspect = Number.isFinite(camera.aspect) && camera.aspect > 0 ? camera.aspect : 1;
    const zoomScale = this.computeAspectZoom(aspect);
    // Wide elevated overview so players see the full 3D arena + their plushie when picking maps
    camera.position.set(0, 4.2 * zoomScale, 8.6 * zoomScale);
    camera.lookAt(0, 0.55, 0);
  }

  updateTitle(camera: THREE.PerspectiveCamera, timeSec: number, reducedMotion: boolean): void {
    const aspect = Number.isFinite(camera.aspect) && camera.aspect > 0 ? camera.aspect : 1;
    const zoomScale = this.computeAspectZoom(aspect);
    const orbitX = reducedMotion || !Number.isFinite(timeSec) ? 0 : Math.sin(timeSec * 0.22) * 1.1;
    camera.position.set(orbitX, 8.8 * zoomScale, 10.6 * zoomScale);
    camera.lookAt(0, 0, 0.4);
  }

  updateMatch(
    camera: THREE.PerspectiveCamera,
    dt: number,
    framing: GroupFramingInput,
    shakeOffset: THREE.Vector3,
  ): void {
    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(0.1, dt) : 0.016;
    const aspect = Number.isFinite(camera.aspect) && camera.aspect > 0 ? camera.aspect : 1;
    const zoomScale = this.computeAspectZoom(aspect);

    if (this.introProgress < 1.0) {
      this.introProgress = Math.min(1.0, this.introProgress + safeDt * 0.72);
    }
    if (this.koPulseRemaining > 0) {
      this.koPulseRemaining = Math.max(0, this.koPulseRemaining - safeDt);
    }

    const hasFiniteBounds =
      framing.activeCount > 0 &&
      Number.isFinite(framing.minX) &&
      Number.isFinite(framing.maxX) &&
      Number.isFinite(framing.minZ) &&
      Number.isFinite(framing.maxZ);

    const rawSpread =
      framing.activeCount > 1 && hasFiniteBounds
        ? Math.hypot(framing.maxX - framing.minX, framing.maxZ - framing.minZ)
        : 4.5;
    const spread = Number.isFinite(rawSpread) ? rawSpread : 4.5;

    let targetZoom = Math.max(0.76, Math.min(1.38, 0.72 + spread * 0.062));
    const groupMidX = hasFiniteBounds ? (framing.minX + framing.maxX) * 0.5 : 0;
    const groupMidZ = hasFiniteBounds ? (framing.minZ + framing.maxZ) * 0.5 : 0;
    let targetX =
      framing.hasFocus && Number.isFinite(framing.focusX)
        ? hasFiniteBounds
          ? framing.focusX * 0.62 + groupMidX * 0.38
          : framing.focusX
        : groupMidX;
    let targetZCenter =
      framing.hasFocus && Number.isFinite(framing.focusZ)
        ? hasFiniteBounds
          ? framing.focusZ * 0.62 + groupMidZ * 0.38
          : framing.focusZ
        : groupMidZ;

    if (this.koPulseRemaining > 0) {
      const pulseWeight = Math.sin((this.koPulseRemaining / 0.55) * Math.PI);
      targetZoom *= 1.0 - 0.18 * pulseWeight;
      targetX = targetX * (1 - pulseWeight * 0.55) + this.koTargetX * (pulseWeight * 0.55);
      targetZCenter = targetZCenter * (1 - pulseWeight * 0.55) + this.koTargetZ * (pulseWeight * 0.55);
    }

    if (!Number.isFinite(this.dynamicZoom)) this.dynamicZoom = 1.0;
    if (!Number.isFinite(this.camLookAtX)) this.camLookAtX = 0;
    if (!Number.isFinite(this.camLookAtZ)) this.camLookAtZ = 0;
    if (!Number.isFinite(this.orbitYaw)) this.orbitYaw = 0;
    if (!Number.isFinite(this.orbitPitch)) this.orbitPitch = DEFAULT_ORBIT_PITCH;
    this.orbitPitch = Math.max(MIN_ORBIT_PITCH, Math.min(MAX_ORBIT_PITCH, this.orbitPitch));

    const zoomAlpha = 1 - Math.exp(-3.8 * safeDt);
    const posAlpha = 1 - Math.exp(-6.5 * safeDt);
    const lookAlpha = 1 - Math.exp(-8.5 * safeDt);

    this.dynamicZoom += (targetZoom - this.dynamicZoom) * zoomAlpha;
    const orbitRadius = BASE_ORBIT_RADIUS * zoomScale * this.dynamicZoom;
    const horizDist = Math.cos(this.orbitPitch) * orbitRadius;
    const desiredCamX = targetX + Math.sin(this.orbitYaw) * horizDist;
    const desiredCamY = Math.max(MIN_CAMERA_HEIGHT, Math.sin(this.orbitPitch) * orbitRadius);
    const desiredCamZ = targetZCenter + Math.cos(this.orbitYaw) * horizDist;

    if (this.introProgress < 1.0) {
      const ease = 1 - Math.pow(1 - this.introProgress, 3);
      const sweepAngle = this.orbitYaw + (1 - ease) * 0.85;
      const sweepDist = 14.5 * (1 - ease) + horizDist * ease;
      camera.position.set(
        Math.sin(sweepAngle) * sweepDist * 0.55 + targetX * ease,
        Math.max(MIN_CAMERA_HEIGHT, 13.5 * (1 - ease) + desiredCamY * ease),
        Math.cos(sweepAngle) * sweepDist + targetZCenter * ease,
      );
      camera.lookAt(targetX * 0.4 * ease, 0, targetZCenter * 0.35 * ease);
      return;
    }

    const sx = Number.isFinite(shakeOffset.x) ? shakeOffset.x : 0;
    const sy = Number.isFinite(shakeOffset.y) ? shakeOffset.y : 0;
    const sz = Number.isFinite(shakeOffset.z) ? shakeOffset.z : 0;

    if (
      !Number.isFinite(camera.position.x) ||
      !Number.isFinite(camera.position.y) ||
      !Number.isFinite(camera.position.z)
    ) {
      camera.position.set(desiredCamX + sx, Math.max(MIN_CAMERA_HEIGHT, desiredCamY + sy), desiredCamZ + sz);
    } else {
      camera.position.x += (desiredCamX - camera.position.x) * posAlpha + sx;
      camera.position.y = Math.max(
        MIN_CAMERA_HEIGHT,
        camera.position.y + (desiredCamY - camera.position.y) * posAlpha + sy,
      );
      camera.position.z += (desiredCamZ - camera.position.z) * posAlpha + sz;
    }

    this.camLookAtX += (targetX * 0.4 - this.camLookAtX) * lookAlpha;
    this.camLookAtZ += (targetZCenter * 0.35 - this.camLookAtZ) * lookAlpha;
    camera.lookAt(this.camLookAtX, 0, this.camLookAtZ);
  }

  private computeAspectZoom(aspect: number): number {
    return aspect < 0.85 ? 1.45 : aspect < 1.15 ? 1.18 : 1.0;
  }
}
