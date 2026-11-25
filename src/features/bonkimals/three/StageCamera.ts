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
const BASE_ORBIT_RADIUS = 9.2;
const MIN_CAMERA_HEIGHT = 1.8;
const MAX_FOCUS_OFFSET = 4.5;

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
  private fovPunchRemaining = 0;
  private fovPunchDuration = 0.28;
  private fovPunchDelta = 0;
  private baseFov = 38;
  private spectateTargetId: string | null = null;
  private spectateFocusX: number | null = null;
  private spectateFocusZ: number | null = null;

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

  smoothRecenterYaw(targetYaw: number, dt: number): void {
    if (!Number.isFinite(targetYaw) || !Number.isFinite(dt) || dt <= 0) return;
    const safeDt = Math.min(0.1, dt);
    const curYaw = Number.isFinite(this.orbitYaw) ? this.orbitYaw : 0;
    const diff = ((((targetYaw - curYaw + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
    const alpha = 1 - Math.exp(-2.8 * safeDt);
    const nextYaw = curYaw + diff * alpha;
    this.orbitYaw = ((((nextYaw + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
  }

  triggerKoPulse(sx: number, sz: number, reducedMotion: boolean): void {
    if (reducedMotion || !Number.isFinite(sx) || !Number.isFinite(sz)) return;
    this.koPulseRemaining = 0.55;
    this.koTargetX = sx;
    this.koTargetZ = sz;
    this.triggerFovPunch(5.5, 0.42, reducedMotion);
  }

  triggerFovPunch(deltaDeg: number, durationSec = 0.28, reducedMotion = false): void {
    if (reducedMotion || !Number.isFinite(deltaDeg) || !Number.isFinite(durationSec) || durationSec <= 0) {
      return;
    }
    this.fovPunchDelta = Math.max(-8, Math.min(10, deltaDeg));
    this.fovPunchDuration = Math.max(0.08, Math.min(1.0, durationSec));
    this.fovPunchRemaining = this.fovPunchDuration;
  }

  /** Set the spectate camera target and optional focus coordinates. Pass null to disable spectate mode. */
  setSpectateTarget(playerId: string | null, focusX?: number, focusZ?: number): void {
    this.spectateTargetId = playerId;
    if (playerId === null) {
      this.spectateFocusX = null;
      this.spectateFocusZ = null;
      return;
    }
    if (
      typeof focusX === 'number' &&
      Number.isFinite(focusX) &&
      typeof focusZ === 'number' &&
      Number.isFinite(focusZ)
    ) {
      this.spectateFocusX = focusX;
      this.spectateFocusZ = focusZ;
    }
  }

  getSpectateTarget(): string | null {
    return this.spectateTargetId;
  }

  setSpectateFocusCoords(x: number, z: number): void {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    this.spectateFocusX = x;
    this.spectateFocusZ = z;
  }

  /** Backward-compatible alias for setSpectateTarget. */
  spectateTarget(playerId: string | null): void {
    this.setSpectateTarget(playerId);
  }

  getSpectateTargetId(): string | null {
    return this.spectateTargetId;
  }

  getKoTimeScale(): number {
    if (this.koPulseRemaining <= 0) return 1.0;
    const t = this.koPulseRemaining / 0.55;
    return t > 0.35 ? 0.35 : 0.35 + (1 - t / 0.35) * 0.65;
  }

  updateLobby(camera: THREE.PerspectiveCamera): void {
    const aspect = Number.isFinite(camera.aspect) && camera.aspect > 0 ? camera.aspect : 1;
    const zoomScale = this.computeAspectZoom(aspect);
    // Warm Party Lineup framing centered cleanly on Y = 0.55 above the Y = 0.0 circular stage
    camera.position.set(0, 3.4 * zoomScale, 7.8 * zoomScale);
    camera.lookAt(0, 0.65, 0);
  }

  updateTitle(camera: THREE.PerspectiveCamera, timeSec: number, reducedMotion: boolean): void {
    const aspect = Number.isFinite(camera.aspect) && camera.aspect > 0 ? camera.aspect : 1;
    const zoomScale = this.computeAspectZoom(aspect);
    // 3D Locker Turntable close-up hero framing on the single plushie standing at (0, 0, 0)
    const gentleSway = reducedMotion || !Number.isFinite(timeSec) ? 0 : Math.sin(timeSec * 0.45) * 0.28;
    camera.position.set(gentleSway, 1.55 * zoomScale, 3.85 * zoomScale);
    camera.lookAt(0, 0.72, 0);
  }

  updatePodium(camera: THREE.PerspectiveCamera, timeSec: number, reducedMotion: boolean): void {
    const aspect = Number.isFinite(camera.aspect) && camera.aspect > 0 ? camera.aspect : 1;
    const zoomScale = this.computeAspectZoom(aspect);
    // Heroic championship podium shot framing 1st/2nd/3rd blocks cleanly in center
    const orbitX = reducedMotion || !Number.isFinite(timeSec) ? 0 : Math.sin(timeSec * 0.35) * 0.65;
    camera.position.set(orbitX, 2.35 * zoomScale, 6.2 * zoomScale);
    camera.lookAt(0, 1.05, 0);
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
    if (this.fovPunchRemaining > 0) {
      this.fovPunchRemaining = Math.max(0, this.fovPunchRemaining - safeDt);
      const t = this.fovPunchRemaining / Math.max(0.08, this.fovPunchDuration);
      const nextFov = this.baseFov + this.fovPunchDelta * Math.sin(t * Math.PI);
      if (Math.abs(camera.fov - nextFov) > 0.05) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
    } else if (Math.abs(camera.fov - this.baseFov) > 0.05) {
      camera.fov += (this.baseFov - camera.fov) * (1 - Math.exp(-8 * safeDt));
      camera.updateProjectionMatrix();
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

    // Dramatic close-in framing during 1v1 duels (Party Animals finals feel)
    // and smooth wide pull-back for 8-player brawls (~7.4m to ~13.2m)
    const minZoom = framing.activeCount <= 2 && spread < 4.0 ? 0.78 : 0.84;
    let targetZoom = Math.max(minZoom, Math.min(1.44, 0.68 + spread * 0.065));
    const groupMidX = hasFiniteBounds ? (framing.minX + framing.maxX) * 0.5 : 0;
    const groupMidZ = hasFiniteBounds ? (framing.minZ + framing.maxZ) * 0.5 : 0;
    let targetX = groupMidX;
    let targetZCenter = groupMidZ;
    const hasSpectateFocus =
      this.spectateTargetId !== null &&
      this.spectateFocusX !== null &&
      this.spectateFocusZ !== null &&
      Number.isFinite(this.spectateFocusX) &&
      Number.isFinite(this.spectateFocusZ);

    if (hasSpectateFocus) {
      const sx = this.spectateFocusX!;
      const sz = this.spectateFocusZ!;
      if (hasFiniteBounds) {
        const weightedX = sx * 0.82 + groupMidX * 0.18;
        const weightedZ = sz * 0.82 + groupMidZ * 0.18;
        const offX = weightedX - sx;
        const offZ = weightedZ - sz;
        const offDist = Math.hypot(offX, offZ);
        if (offDist > MAX_FOCUS_OFFSET) {
          const clampScale = MAX_FOCUS_OFFSET / offDist;
          targetX = sx + offX * clampScale;
          targetZCenter = sz + offZ * clampScale;
        } else {
          targetX = weightedX;
          targetZCenter = weightedZ;
        }
      } else {
        targetX = sx;
        targetZCenter = sz;
      }
    } else if (framing.hasFocus && Number.isFinite(framing.focusX) && Number.isFinite(framing.focusZ)) {
      if (hasFiniteBounds) {
        const weightedX = framing.focusX * 0.72 + groupMidX * 0.28;
        const weightedZ = framing.focusZ * 0.72 + groupMidZ * 0.28;
        const offX = weightedX - framing.focusX;
        const offZ = weightedZ - framing.focusZ;
        const offDist = Math.hypot(offX, offZ);
        if (offDist > MAX_FOCUS_OFFSET) {
          const clampScale = MAX_FOCUS_OFFSET / offDist;
          targetX = framing.focusX + offX * clampScale;
          targetZCenter = framing.focusZ + offZ * clampScale;
        } else {
          targetX = weightedX;
          targetZCenter = weightedZ;
        }
      } else {
        targetX = framing.focusX;
        targetZCenter = framing.focusZ;
      }
    }

    if (this.koPulseRemaining > 0) {
      const pulseWeight = Math.sin((this.koPulseRemaining / 0.55) * Math.PI);
      targetZoom *= 1.0 - 0.18 * pulseWeight;
      targetX = targetX * (1 - pulseWeight * 0.55) + this.koTargetX * (pulseWeight * 0.55);
      targetZCenter = targetZCenter * (1 - pulseWeight * 0.55) + this.koTargetZ * (pulseWeight * 0.55);
    }

    // Keep the 5.6m circular arena comfortably centered in frame (especially on 320px portrait)
    targetX = Math.max(-1.1, Math.min(1.1, targetX * 0.2));
    targetZCenter = Math.max(-0.9, Math.min(0.9, targetZCenter * 0.2));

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
      camera.lookAt(targetX * ease, 0.55 * ease, targetZCenter * ease);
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

    this.camLookAtX += (targetX - this.camLookAtX) * lookAlpha;
    this.camLookAtZ += (targetZCenter - this.camLookAtZ) * lookAlpha;
    camera.lookAt(this.camLookAtX, 0.55, this.camLookAtZ);

    // Party Animals Dynamic Dutch Bank Roll & Rotational Screen Shake
    const bankRoll = Math.max(-0.045, Math.min(0.045, (desiredCamX - camera.position.x) * -0.016));
    camera.rotation.z = bankRoll + (Number.isFinite(shakeOffset.x) ? shakeOffset.x * 0.08 : 0);
  }

  private computeAspectZoom(aspect: number): number {
    return aspect < 0.85 ? 1.62 : aspect < 1.15 ? 1.18 : 1.0;
  }
}
