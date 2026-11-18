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

export class StageCamera {
  private camLookAtX = 0;
  private camLookAtZ = 0;
  private dynamicZoom = 1.0;
  private introProgress = 1.0;
  private koPulseRemaining = 0;
  private koTargetX = 0;
  private koTargetZ = 0;

  startMatchIntro(reducedMotion: boolean): void {
    this.introProgress = reducedMotion ? 1.0 : 0.0;
  }

  triggerKoPulse(sx: number, sz: number, reducedMotion: boolean): void {
    if (reducedMotion) return;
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
    const zoomScale = this.computeAspectZoom(camera.aspect || 1);
    camera.position.set(0, 1.28 * zoomScale, 4.95 * zoomScale);
    camera.lookAt(0, 0.78, 0);
  }

  updateTitle(camera: THREE.PerspectiveCamera, timeSec: number, reducedMotion: boolean): void {
    const zoomScale = this.computeAspectZoom(camera.aspect || 1);
    const orbitX = reducedMotion ? 0 : Math.sin(timeSec * 0.22) * 1.1;
    camera.position.set(orbitX, 8.8 * zoomScale, 10.6 * zoomScale);
    camera.lookAt(0, 0, 0.4);
  }

  updateMatch(
    camera: THREE.PerspectiveCamera,
    dt: number,
    framing: GroupFramingInput,
    shakeOffset: THREE.Vector3,
  ): void {
    const zoomScale = this.computeAspectZoom(camera.aspect || 1);

    if (this.introProgress < 1.0) {
      this.introProgress = Math.min(1.0, this.introProgress + dt * 0.72);
    }
    if (this.koPulseRemaining > 0) {
      this.koPulseRemaining = Math.max(0, this.koPulseRemaining - dt);
    }

    const spread =
      framing.activeCount > 1
        ? Math.hypot(framing.maxX - framing.minX, framing.maxZ - framing.minZ)
        : 4.5;
    let targetZoom = Math.max(0.86, Math.min(1.28, 0.82 + spread * 0.048));
    let targetX = framing.hasFocus ? framing.focusX : (framing.minX + framing.maxX) * 0.15;
    let targetZCenter = framing.hasFocus ? framing.focusZ : (framing.minZ + framing.maxZ) * 0.15;

    if (this.koPulseRemaining > 0) {
      const pulseWeight = Math.sin((this.koPulseRemaining / 0.55) * Math.PI);
      targetZoom *= 1.0 - 0.18 * pulseWeight;
      targetX = targetX * (1 - pulseWeight * 0.55) + this.koTargetX * (pulseWeight * 0.55);
      targetZCenter = targetZCenter * (1 - pulseWeight * 0.55) + this.koTargetZ * (pulseWeight * 0.55);
    }

    const zoomAlpha = 1 - Math.exp(-3.8 * dt);
    const posAlpha = 1 - Math.exp(-6.5 * dt);
    const lookAlpha = 1 - Math.exp(-8.5 * dt);

    this.dynamicZoom += (targetZoom - this.dynamicZoom) * zoomAlpha;
    const desiredCamY = 9.6 * zoomScale * this.dynamicZoom;
    const desiredCamZ = targetZCenter + 9.8 * zoomScale * this.dynamicZoom;

    if (this.introProgress < 1.0) {
      const ease = 1 - Math.pow(1 - this.introProgress, 3);
      const sweepAngle = (1 - ease) * 0.85;
      const sweepDist = 14.5 * (1 - ease) + desiredCamZ * ease;
      camera.position.set(
        Math.sin(sweepAngle) * sweepDist * 0.55 + targetX * ease,
        (13.5 * (1 - ease) + desiredCamY * ease),
        Math.cos(sweepAngle) * sweepDist,
      );
      camera.lookAt(targetX * 0.4 * ease, 0, targetZCenter * 0.35 * ease);
      return;
    }

    camera.position.x += (targetX - camera.position.x) * posAlpha + shakeOffset.x;
    camera.position.y += (desiredCamY - camera.position.y) * posAlpha + shakeOffset.y;
    camera.position.z += (desiredCamZ - camera.position.z) * posAlpha + shakeOffset.z;

    this.camLookAtX += (targetX * 0.4 - this.camLookAtX) * lookAlpha;
    this.camLookAtZ += (targetZCenter * 0.35 - this.camLookAtZ) * lookAlpha;
    camera.lookAt(this.camLookAtX, 0, this.camLookAtZ);
  }

  private computeAspectZoom(aspect: number): number {
    return aspect < 0.85 ? 1.45 : aspect < 1.15 ? 1.18 : 1.0;
  }
}
