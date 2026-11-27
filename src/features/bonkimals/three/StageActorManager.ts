import * as THREE from 'three';
import { getActiveFloorSurfaceY } from './ArenaRenderer';
import { PLUSHIES, type HCPlushieAccessory } from '../theme';
import type { HCGameMode } from '../types';
import { createPlushie3DMesh, type Plushie3DRig, type PlushieMeshStyle } from './plushie3DBuilder';
import { PlushieRigV2 } from './PlushieRigV2';
import { applyTeamOutlineToGroup } from './TeamOutlineShader';
import { resolveClipNameForAction, selectPlushieLod } from './rigPoseMath';
import type { FurShellTelemetryOptions } from './PlushieFurMaterial';
import { shortestAngleDiff, worldToScene, type LiveRenderPlayer } from './dioramaTypes';
import type { VfxSystem } from './VfxSystem';
import type { StageCamera } from './StageCamera';
import type { GroupFramingInput } from './StageCamera';
import { spatialAudio, type SpeciesVocalReaction } from '../engine/audio';
import { sound } from '../lib/sound';
import {
  getDebugAnimationOverride,
  reportDebugAnimationTelemetry,
} from '../components/AnimationDebugPanel';

/**
 * Measured steady-state resting `pelvis.y` on `floor_y = 0.0` in `bm-sim`
 * (Rapier3D 12-bone chibi active ragdoll, spec target 0.34m, measured 0.3484m).
 */
export const RESTING_PELVIS_Y = 0.348;

export function resolveFootHeightY(rawZ: number, isOnline: boolean): number {
  if (!Number.isFinite(rawZ)) return 0;
  if (isOnline) {
    const rawFootY = rawZ - RESTING_PELVIS_Y;
    return Math.abs(rawFootY) < 0.05 ? 0 : Math.max(-4.5, rawFootY);
  }
  return Math.max(-4.5, rawZ);
}

export function resolveMovementSurfaceSfx(
  mapId: string,
  x: number,
  z: number,
): 'ice_skid' | 'slime_squelch' | 'footstep_plush' {
  if (mapId === 'cotton_peaks' || mapId === 'slippery_ice_breaker') {
    return 'ice_skid';
  }
  if ((mapId === 'sweet_canyon' || mapId === 'marshmallow_maze') && Math.hypot(x, z) > 4.2) {
    return 'slime_squelch';
  }
  return 'footstep_plush';
}

export function isDizzyStarState(
  actionState: string,
  dizzy?: number,
  koRemaining?: number,
): boolean {
  if ((koRemaining ?? 0) > 0 || (dizzy ?? 0) >= 85) return true;
  return (
    actionState === 'stunned' ||
    actionState === 'ko_sleep' ||
    actionState === 'ko_front' ||
    actionState === 'ko_back' ||
    actionState === 'ko_side' ||
    actionState === 'dizzy_stagger'
  );
}

function playWeightAwareVocal(
  plushieId: string,
  reaction: SpeciesVocalReaction,
  pos: { x: number; y: number; z: number },
): void {
  const def = PLUSHIES.find((p) => p.id === plushieId);
  if (def) {
    sound.playPlushieGrunt(def, reaction, pos);
  } else {
    spatialAudio.playSpeciesVocal(plushieId, reaction, pos);
  }
}

export interface StageActor {
  rig: Plushie3DRig;
  rigV2: PlushieRigV2 | null;
  rigKey: string;
  shadow: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  x: number;
  y: number;
  z: number;
  prevZ: number;
  yaw: number;
  prevYaw: number;
  prevActionState: string;
  prevEliminated: boolean;
  prevGrabActive: boolean;
  prevStaminaLow: boolean;
  lastFootstepAt: number;
  lastExhaustedAt: number;
  labelEl: HTMLDivElement | null;
  bonkBarFillEl: HTMLDivElement | null;
  staminaBarFillEl: HTMLDivElement | null;
  koBadgeEl: HTMLDivElement | null;
}

export function createSoftShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const cvs = document.createElement('canvas');
  cvs.width = 64;
  cvs.height = 64;
  const ctx = cvs.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
    grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.22)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(cvs);
  tex.needsUpdate = true;
  return tex;
}

export class StageActorManager {
  readonly actors = new Map<string, StageActor>();
  private readonly scene: THREE.Scene;
  private readonly shadowGeo: THREE.BufferGeometry;
  private readonly shadowTex: THREE.CanvasTexture | null;
  private readonly projVec = new THREE.Vector3();
  private lastImpactSfxAt = 0;

  constructor(scene: THREE.Scene, shadowGeo: THREE.BufferGeometry, shadowTex: THREE.CanvasTexture | null) {
    this.scene = scene;
    this.shadowGeo = shadowGeo;
    this.shadowTex = shadowTex;
  }

  getOrCreateActor(
    id: string,
    pId: string,
    pColor: string | null,
    pAcc: HCPlushieAccessory | 'bowtie',
    name: string,
    isMe: boolean,
    showLabel: boolean,
    style: PlushieMeshStyle,
    overlayEl: HTMLDivElement | null,
    telemetry: FurShellTelemetryOptions,
  ): StageActor {
    const key = `${pId}:${pColor ?? 'default'}:${pAcc}:${style}`;
    const existing = this.actors.get(id);
    if (existing && existing.rigKey === key) return existing;
    if (existing) this.removeActor(id);

    const SPECIES_VISUAL_SCALE: Record<string, number> = {
      bu: 1.04, bo: 0.94, miu: 0.90, mochi: 0.90, bep: 0.92, com: 0.86, bong: 0.95, hatde: 0.93,
    };
    const def = PLUSHIES.find((p) => p.id === pId) ?? PLUSHIES[0];
    const rigV2 = style === '3d-glb' ? new PlushieRigV2(def, pColor, telemetry) : null;
    const rig: Plushie3DRig = rigV2 ?? createPlushie3DMesh(def, pColor, style);
    rig.setAccessory(pAcc);
    rig.group.scale.setScalar(SPECIES_VISUAL_SCALE[pId] ?? 0.92);
    this.scene.add(rig.group);

    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      color: 0x0f172a,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const shadow = new THREE.Mesh(this.shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.07; // Will be overridden by syncMatchPlayers or lobby render with correct floorY
    this.scene.add(shadow);

    let labelEl: HTMLDivElement | null = null;
    let bonkBarFillEl: HTMLDivElement | null = null;
    let staminaBarFillEl: HTMLDivElement | null = null;
    if (showLabel && overlayEl) {
      labelEl = document.createElement('div');
      labelEl.setAttribute('data-testid', 'bonkimals-overhead-label');
      labelEl.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:2px;transform:translate3d(-9999px,-9999px,0)';

      const nameTag = document.createElement('div');
      nameTag.style.cssText = `padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800;white-space:nowrap;color:${isMe ? '#0b1220' : '#f8fafc'};background:${isMe ? '#ffd43b' : 'rgba(15,23,42,0.78)'};border:${isMe ? '1.5px solid #fff' : '1px solid rgba(255,255,255,0.18)'}`;
      nameTag.textContent = name;
      labelEl.appendChild(nameTag);

      // Compact bonk-dizzy overhead gauge (Party Animals style: NO green HP bar; only shown when dizzy > 0)
      const barWrap = document.createElement('div');
      barWrap.setAttribute('data-testid', 'bonkimals-overhead-bar');
      barWrap.style.cssText = 'display:none;width:48px;height:6px;border-radius:999px;background:rgba(15,23,42,0.72);border:1px solid rgba(255,255,255,0.28);overflow:hidden;position:relative';

      bonkBarFillEl = document.createElement('div');
      bonkBarFillEl.style.cssText = 'position:absolute;inset:0;height:100%;width:0%;background:#f59e0b;transition:width 80ms linear';
      barWrap.appendChild(bonkBarFillEl);

      labelEl.appendChild(barWrap);

      const koBadgeEl = document.createElement('div');
      koBadgeEl.setAttribute('data-testid', 'bonkimals-overhead-ko-badge');
      koBadgeEl.style.cssText =
        'display:none;margin-top:2px;padding:1px 6px;border-radius:999px;background:rgba(239,68,68,0.92);color:#fff;font-size:10px;font-weight:900;letter-spacing:0.02em;white-space:nowrap';
      labelEl.appendChild(koBadgeEl);
      overlayEl.appendChild(labelEl);

      const actor: StageActor = {
        rig,
        rigV2,
        rigKey: key,
        shadow,
        x: 0,
        y: 0,
        z: 0,
        prevZ: 0,
        yaw: 0,
        prevYaw: 0,
        prevActionState: 'idle',
        prevEliminated: false,
        prevGrabActive: false,
        prevStaminaLow: false,
        lastFootstepAt: -10,
        lastExhaustedAt: -10,
        labelEl,
        bonkBarFillEl,
        staminaBarFillEl,
        koBadgeEl,
      };
      this.actors.set(id, actor);
      return actor;
    }

    const actor: StageActor = {
      rig,
      rigV2,
      rigKey: key,
      shadow,
      x: 0,
      y: 0,
      z: 0,
      prevZ: 0,
      yaw: 0,
      prevYaw: 0,
      prevActionState: 'idle',
      prevEliminated: false,
      prevGrabActive: false,
      prevStaminaLow: false,
      lastFootstepAt: -10,
      lastExhaustedAt: -10,
      labelEl,
      bonkBarFillEl,
      staminaBarFillEl,
      koBadgeEl: null,
    };
    this.actors.set(id, actor);
    return actor;
  }

  removeActor(id: string): void {
    const a = this.actors.get(id);
    if (!a) return;
    this.scene.remove(a.rig.group, a.shadow);
    a.shadow.material.dispose();
    a.rig.dispose();
    a.labelEl?.remove();
    this.actors.delete(id);
  }

  clearAll(): void {
    Array.from(this.actors.keys()).forEach((id) => this.removeActor(id));
  }

  updateTelemetry(telemetry: FurShellTelemetryOptions): void {
    this.actors.forEach((a) => a.rigV2?.setFurTelemetry({ ...telemetry, actorCount: this.actors.size }));
  }

  syncMatchPlayers(
    players: LiveRenderPlayer[],
    isOnline: boolean,
    activeStyle: PlushieMeshStyle,
    dt: number,
    simDt: number,
    timeSec: number,
    reduced: boolean,
    camera: THREE.PerspectiveCamera,
    container: HTMLElement,
    overlayEl: HTMLDivElement | null,
    telemetry: FurShellTelemetryOptions,
    vfx: VfxSystem,
    stageCam: StageCamera,
    gameMode: HCGameMode = 'plushie_knockout',
    mapId = 'steaming_dimsum_table',
  ): GroupFramingInput {
    const seen = new Set<string>();
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    let activeCount = 0;
    let focusX = 0;
    let focusZ = 0;
    let hasFocus = false;

    for (const p of players) {
      seen.add(p.id);
      const isNew = !this.actors.has(p.id);
      const actor = this.getOrCreateActor(
        p.id, p.plushieId, p.color, p.accessory, p.name, p.isMe, true, activeStyle, overlayEl, telemetry,
      );
      applyTeamOutlineToGroup(actor.rig.group, p.teamIndex ?? null);
      const px = Number.isFinite(p.x) ? p.x : 0;
      const py = Number.isFinite(p.y) ? p.y : 0;
      const pz = Number.isFinite(p.z) ? p.z : 0;
      const pvx = Number.isFinite(p.vx) ? p.vx : 0;
      const pvy = Number.isFinite(p.vy) ? p.vy : 0;
      const pyaw = Number.isFinite(p.yaw) ? p.yaw : 0;

      if (isNew) {
        actor.x = px;
        actor.y = py;
        actor.z = pz;
        actor.prevZ = pz;
        actor.yaw = pyaw;
      }

      const speed = Math.hypot(pvx, pvy);
      const drift = Math.hypot(px - actor.x, py - actor.y);
      // Avoid laggy double-filtering on local/predicted player; smooth remote jitter cleanly.
      const alpha = isOnline
        ? p.isMe
          ? drift > 1.2 || drift <= 0.04
            ? 1.0
            : 1 - Math.exp(-26 * dt)
          : drift > 1.5
            ? 1.0
            : 1 - Math.exp(-20 * dt)
        : 1 - Math.exp(-20 * dt);
      actor.prevZ = actor.z;
      actor.x += (px - actor.x) * alpha;
      actor.y += (py - actor.y) * alpha;
      actor.z += (pz - actor.z) * alpha;

      // Consistent +Z forward yaw (pvx = vx, pvy = vz); only update when moving to eliminate idle jitter
      const yawTarget = speed > 0.22 ? Math.atan2(pvx, pvy) : actor.yaw;
      actor.prevYaw = actor.yaw;
      actor.yaw += shortestAngleDiff(actor.yaw, yawTarget) * Math.min(1, dt * 16);

      const floorY = getActiveFloorSurfaceY(gameMode);
      const pos = worldToScene(actor.x, actor.y);
      const footY = resolveFootHeightY(actor.z, isOnline);
      const prevFootY = resolveFootHeightY(actor.prevZ, isOnline);
      const heightOffset = footY;
      actor.rig.group.position.set(pos.sx, floorY + heightOffset, pos.sz);
      actor.rig.group.rotation.set(0, actor.yaw, 0);

      // Party Animals Grab Spring Sway & Bobbing when being carried
      if (p.carriedPlayerId && p.carriedPlayerId !== p.id) {
        const carrierActor = this.actors.get(p.carriedPlayerId);
        if (carrierActor) {
          const swayBack = Math.min(0.22, speed * 0.04);
          actor.rig.group.position.x -= Math.sin(carrierActor.yaw) * swayBack;
          actor.rig.group.position.z -= Math.cos(carrierActor.yaw) * swayBack;
          const bob = Math.sin(timeSec * 16.0) * 0.035 * (speed > 0.3 ? 1 : 0.2);
          actor.rig.group.position.y += bob;
          actor.rig.group.rotation.z += (carrierActor.yaw - carrierActor.prevYaw) * 0.35;
        }
      }

      if (prevFootY > 0.14 && footY <= 0.05) {
        vfx.spawnFluffBurst(pos.sx, floorY, pos.sz, 4);
        vfx.spawnImpactRing(pos.sx, pos.sz, 0xfff8f0, floorY);
        vfx.spawnSlideDust(pos.sx, pos.sz, 4, floorY);
        if (timeSec - this.lastImpactSfxAt > 0.12) {
          this.lastImpactSfxAt = timeSec;
          spatialAudio.playImpactSfx('plush_thud', { x: pos.sx, y: floorY, z: pos.sz });
        }
      } else if (
        footY <= 0.08 &&
        footY >= -0.08 &&
        (speed > 1.9 || (speed > 1.2 && Math.abs(shortestAngleDiff(actor.prevYaw, actor.yaw)) > 0.3))
      ) {
        if (Math.random() < (speed > 3.2 ? 0.36 : 0.16)) {
          vfx.spawnSlideDust(pos.sx, pos.sz, 2, floorY);
        }
      }

      const rawState = p.actionState || 'idle';
      let emoteIndex = 0;
      let normalizedRaw = rawState;
      if (rawState.startsWith('emote_')) {
        const parsed = Number(rawState.slice('emote_'.length));
        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 6) {
          emoteIndex = parsed;
        }
        normalizedRaw = 'emote';
      }

      const debugOverride = import.meta.env.DEV && p.isMe ? getDebugAnimationOverride() : null;
      const actionState =
        debugOverride ??
        ((p.koRemaining ?? 0) > 0
          ? 'ko_sleep'
          : normalizedRaw === 'grabbing' && p.grabLeft && !p.grabRight
            ? 'grab_l'
            : normalizedRaw === 'grabbing' && p.grabRight && !p.grabLeft
              ? 'grab_r'
              : normalizedRaw);

      if (actionState === 'dropkick' || actionState === 'dash' || actionState === 'dashing') {
        if (Math.random() < 0.55) {
          vfx.spawnDropkickTrail(pos.sx, heightOffset, pos.sz, actor.yaw, actionState === 'dropkick' ? 0xffd43b : 0x7dd3fc, 2);
        }
      }

      const rigPoses = p.rigPoses ?? p.rig_poses;
      const hasPhysicsRig = Boolean(rigPoses && rigPoses.length >= 12);

      if (!hasPhysicsRig) {
        // Party Animals Visual Chassis Dynamics on Root 3D Group (waddle, bank roll, pitch, tumbling)
        const angularVel = (actor.yaw - actor.prevYaw) / Math.max(dt, 0.001);
        const cornerRoll = Math.max(-0.28, Math.min(0.28, -angularVel * 0.045));
        const isCarried = Boolean(p.carriedPlayerId && p.carriedPlayerId !== p.id);
        const isGrounded = actor.z < 0.12 && !isCarried;
        const isLocomoting = speed > 0.25 && isGrounded;
        const waddleCadence = timeSec * (speed > 2.5 ? 14.0 : 9.5);
        const waddleRoll = isLocomoting ? Math.sin(waddleCadence) * Math.min(0.12, speed * 0.038) : 0;
        const waddleBounce = isLocomoting ? Math.abs(Math.sin(waddleCadence)) * Math.min(0.06, speed * 0.018) : 0;
        const fwdPitch = !isCarried ? Math.min(0.22, speed * 0.052) : 0;
        const squashDeficit = Math.max(0, 1.0 - (p.squashY ?? 1.0));
        const brakePitch = squashDeficit * 0.45;

        actor.rig.group.position.y += waddleBounce;
        actor.rig.group.rotation.z += cornerRoll + waddleRoll;
        actor.rig.group.rotation.x = fwdPitch - brakePitch;

        if (actionState === 'ko_fly') {
          actor.rig.group.rotation.x += timeSec * 14.0;
          actor.rig.group.rotation.z += timeSec * 7.0;
        } else if (actionState === 'stunned' || actionState === 'ko_sleep') {
          actor.rig.group.rotation.z += Math.sin(timeSec * 4.5) * 0.16;
          actor.rig.group.rotation.x += Math.cos(timeSec * 3.8) * 0.12;
        }
      }

      this.handleActionEffects(actor, p, actionState, pos.sx, heightOffset, pos.sz, timeSec, vfx, floorY);

      if (import.meta.env.DEV && p.isMe) {
        const { clipName } = resolveClipNameForAction(actionState, p.plushieId, speed, emoteIndex);
        reportDebugAnimationTelemetry({
          actionState,
          clipName,
          speciesId: p.plushieId,
          speed,
        });
      }

      if (!actor.prevEliminated && p.eliminated) {
        stageCam.triggerKoPulse(pos.sx, pos.sz, reduced);
        spatialAudio.playImpactSfx('ko_ding', { x: pos.sx, y: heightOffset, z: pos.sz });
        playWeightAwareVocal(p.plushieId, 'ko', { x: pos.sx, y: heightOffset, z: pos.sz });
      }
      actor.prevEliminated = Boolean(p.eliminated);

      const nearestTarget = this.findNearestTarget(players, p.id, pos.sx, pos.sz);
      const ghostLike = actionState === 'ghost' || p.eliminated === true;
      const spatialActorPos = { x: pos.sx, y: heightOffset, z: pos.sz };

      // Continuous surface footsteps / ice skid / slime squelch with per-actor cooldown
      if (!ghostLike && speed > 1.8 && footY < 0.25 && footY > -0.15 && timeSec - actor.lastFootstepAt >= 0.28) {
        actor.lastFootstepAt = timeSec;
        spatialAudio.playImpactSfx(resolveMovementSurfaceSfx(mapId, pos.sx, pos.sz), spatialActorPos);
      }

      // Cloth rustle Foley when grabbing starts
      const grabActive = Boolean(p.grabLeft || p.grabRight);
      if (!ghostLike && grabActive && !actor.prevGrabActive) {
        spatialAudio.playImpactSfx('cloth_rustle', spatialActorPos);
      }
      actor.prevGrabActive = grabActive;

      // Exhausted panting Foley when stamina dips below 20
      const staminaLow = !ghostLike && typeof p.stamina === 'number' && p.stamina < 20;
      if (staminaLow && !actor.prevStaminaLow && timeSec - actor.lastExhaustedAt >= 2.2) {
        actor.lastExhaustedAt = timeSec;
        spatialAudio.playImpactSfx('exhausted_pant', spatialActorPos);
      }
      actor.prevStaminaLow = staminaLow;
      const verticalVel = (actor.z - actor.prevZ) / Math.max(dt, 0.001);
      if (actor.rigV2) {
        const distCam = camera.position.distanceTo(actor.rig.group.position);
        actor.rigV2.setLod(selectPlushieLod(distCam, players.length, telemetry.isMobile));
        actor.rigV2.updateFrame({
          dt: simDt,
          timeSec,
          actionState,
          speed,
          vx: pvx,
          vy: verticalVel,
          vz: pvy,
          yaw: actor.yaw,
          angularVel: (actor.yaw - actor.prevYaw) / Math.max(dt, 0.001),
          squashY: p.squashY,
          dizzy: p.dizzy,
          emoteIndex,
          rigPoses: p.rigPoses ?? p.rig_poses,
          muscleStrength: p.muscleStrength ?? 1.0,
          reducedMotion: reduced,
          lookTargetPos: nearestTarget,
          selfWorldPos: { x: pos.sx, y: 0.8 + heightOffset, z: pos.sz },
          isGhost: ghostLike,
          heldItem: p.heldItemName ?? p.heldItem,
          leftGrabAnchor: p.leftGrabAnchor ?? null,
          rightGrabAnchor: p.rightGrabAnchor ?? null,
          floorY,
        });
      } else {
        actor.rig.update(timeSec, { expression: actionState as never, speed: Math.min(2.2, speed * 0.6), yawRad: actor.yaw, angularVel: 0 });
      }

      const shadowScale = Math.max(0.35, 1 - Math.max(0, footY) * 0.25);
      actor.shadow.position.set(pos.sx, floorY + 0.005, pos.sz);
      actor.shadow.scale.setScalar(shadowScale);
      actor.shadow.material.color.setHex(ghostLike ? 0x38bdf8 : 0x0f172a);
      actor.shadow.material.opacity = ghostLike ? 0.52 : Math.max(0.14, 0.44 - Math.max(0, footY) * 0.12);
      actor.shadow.visible = footY > -0.25 && Math.hypot(pos.sx, pos.sz) <= 5.8;

      vfx.syncDizzyStars(
        p.id,
        pos.sx,
        heightOffset,
        pos.sz,
        isDizzyStarState(actionState, p.dizzy, p.koRemaining),
        timeSec,
      );

      if (!ghostLike) {
        minX = Math.min(minX, pos.sx);
        maxX = Math.max(maxX, pos.sx);
        minZ = Math.min(minZ, pos.sz);
        maxZ = Math.max(maxZ, pos.sz);
        activeCount += 1;
      }
      if (p.isMe) {
        focusX = pos.sx;
        focusZ = pos.sz;
        hasFocus = true;
      }
      if (stageCam.getSpectateTarget() === p.id && !ghostLike) {
        stageCam.setSpectateFocusCoords(pos.sx, pos.sz);
      }

      if (actor.labelEl) {
        this.projVec.set(pos.sx, 1.42 + heightOffset, pos.sz).project(camera);
        const hw = container.clientWidth / 2;
        const hh = container.clientHeight / 2;
        actor.labelEl.style.transform = `translate3d(${Math.round(this.projVec.x * hw + hw)}px,${Math.round(-this.projVec.y * hh + hh)}px,0) translate(-50%,-100%)`;
        actor.labelEl.style.opacity = ghostLike ? '0.58' : '1';
        if (actor.bonkBarFillEl) {
          const dizzyPct = Math.max(0, Math.min(100, Math.round(p.dizzy ?? 0)));
          const barWrap = actor.bonkBarFillEl.parentElement;
          if (barWrap) {
            barWrap.style.display = !ghostLike && dizzyPct > 0 ? 'block' : 'none';
          }
          actor.bonkBarFillEl.style.width = `${ghostLike ? 0 : dizzyPct}%`;
          actor.bonkBarFillEl.style.background = dizzyPct >= 75 ? '#ef4444' : '#f59e0b';
        }
        if (actor.koBadgeEl) {
          const koRem = typeof p.koRemaining === 'number' && Number.isFinite(p.koRemaining) ? p.koRemaining : 0;
          if (!ghostLike && koRem > 0.05) {
            actor.koBadgeEl.style.display = 'inline-block';
            actor.koBadgeEl.textContent = `💤 ${koRem.toFixed(1)}s`;
          } else {
            actor.koBadgeEl.style.display = 'none';
          }
        }
      }
    }

    Array.from(this.actors.keys()).forEach((id) => {
      if (!seen.has(id)) this.removeActor(id);
    });
    vfx.pruneDizzyStars(seen);

    return { minX, maxX, minZ, maxZ, activeCount, focusX, focusZ, hasFocus };
  }

  private handleActionEffects(
    actor: StageActor,
    p: LiveRenderPlayer,
    actionState: string,
    sx: number,
    heightOffset: number,
    sz: number,
    timeSec: number,
    vfx: VfxSystem,
    floorY: number,
  ): void {
    if (actor.prevActionState === actionState) return;
    const spatialPos = { x: sx, y: heightOffset, z: sz };
    const canPlaySfx = timeSec - this.lastImpactSfxAt > 0.12;

    if (
      actionState === 'ragdoll' ||
      actionState === 'stunned' ||
      actionState === 'tumbling' ||
      actionState === 'ko_fly' ||
      actionState === 'ko_sleep' ||
      actionState === 'ko_front' ||
      actionState === 'ko_back' ||
      actionState === 'ko_side' ||
      actionState === 'dizzy_stagger' ||
      actionState === 'hit_react'
    ) {
      const heavy =
        actionState === 'ko_fly' ||
        actionState === 'ko_sleep' ||
        actionState === 'ko_front' ||
        actionState === 'ko_back' ||
        actionState === 'ko_side' ||
        actionState === 'ragdoll' ||
        actionState === 'tumbling';
      vfx.spawnImpactRing(sx, sz, actionState === 'stunned' ? 0xffd43b : 0xff6b6b);
      vfx.spawnBonkStars(sx, heightOffset, sz, heavy ? 8 : 5);
      vfx.spawnFluffBurst(sx, 0.08, sz, heavy ? 6 : 4);
      if (heavy && p.isMe) vfx.spawnBonkText(sx, heightOffset, sz);
      if (p.heldItem === 'taser_gun') vfx.spawnTaserArc(sx, heightOffset, sz, 2);
      if (p.heldItem === 'freeze_gun') vfx.spawnIceBurst(sx, heightOffset, sz, 6);
      vfx.addTrauma(p.isMe ? (heavy ? 0.55 : 0.34) : 0.22);
      if (p.isMe || heavy) vfx.triggerHitStop(heavy ? 0.06 : 0.04);
      if (canPlaySfx) {
        this.lastImpactSfxAt = timeSec;
        spatialAudio.playImpactSfx(
          heavy ? 'ko_ding' : p.heldItem === 'toy_hammer' ? 'toy_hammer' : 'plush_thud',
          spatialPos,
        );
        playWeightAwareVocal(p.plushieId, heavy ? 'ko' : 'hurt', spatialPos);
      }
    } else if (
      actionState === 'slapping' ||
      actionState === 'slap' ||
      actionState === 'punch_l' ||
      actionState === 'punch_r' ||
      actionState === 'kick'
    ) {
      vfx.spawnImpactRing(sx, sz, 0xffd43b, 0.14);
      vfx.spawnBonkStars(sx, heightOffset, sz, 4);
      if (p.isMe) vfx.addTrauma(0.14);
      if (canPlaySfx) {
        this.lastImpactSfxAt = timeSec;
        const sfxName = p.heldItem === 'frying_pan' ? 'frying_pan_clang' : p.heldItem === 'toy_hammer' ? 'toy_hammer' : 'heavy_slap';
        spatialAudio.playImpactSfx(sfxName, spatialPos);
        playWeightAwareVocal(p.plushieId, 'effort', spatialPos);
      }
    } else if (actionState === 'dropkick') {
      vfx.spawnImpactRing(sx, sz, 0xff922b, 0.16);
      vfx.spawnDropkickTrail(sx, heightOffset, sz, actor.yaw, 0xffd43b, 3);
      vfx.spawnBonkStars(sx, heightOffset, sz, 5);
      if (p.isMe) vfx.addTrauma(0.24);
      if (canPlaySfx) {
        this.lastImpactSfxAt = timeSec;
        spatialAudio.playImpactSfx('heavy_slap', spatialPos);
        playWeightAwareVocal(p.plushieId, 'effort', spatialPos);
      }
    } else if (actionState === 'headbutt') {
      vfx.spawnImpactRing(sx, sz, 0xff8fab, 0.14);
      vfx.spawnBonkStars(sx, heightOffset, sz, 5);
      if (p.isMe) vfx.addTrauma(0.22);
      if (canPlaySfx) {
        this.lastImpactSfxAt = timeSec;
        spatialAudio.playImpactSfx('plush_thud', spatialPos);
        playWeightAwareVocal(p.plushieId, 'effort', spatialPos);
      }
    } else if (
      actionState === 'grab_l' ||
      actionState === 'grab_r' ||
      actionState === 'grab_left' ||
      actionState === 'grabbing' ||
      actionState === 'grab'
    ) {
      if (canPlaySfx) {
        this.lastImpactSfxAt = timeSec;
        spatialAudio.playImpactSfx('grab_latch', spatialPos);
      }
    } else if (actionState === 'throw' || actionState === 'throwing') {
      vfx.spawnFluffBurst(sx, heightOffset + 0.2, sz, 4);
      if (canPlaySfx) {
        this.lastImpactSfxAt = timeSec;
        spatialAudio.playImpactSfx('plush_thud', spatialPos);
        playWeightAwareVocal(p.plushieId, 'effort', spatialPos);
      }
    } else if (actionState === 'jump_up' || actionState === 'jumping') {
      vfx.spawnSlideDust(sx, sz, 3, floorY);
      if (canPlaySfx) {
        this.lastImpactSfxAt = timeSec;
        spatialAudio.playImpactSfx('bubble_pop', spatialPos);
      }
    } else if (actionState === 'skill') {
      vfx.spawnImpactRing(sx, sz, 0x38bdf8, 0.16);
      vfx.spawnBonkStars(sx, heightOffset, sz, 6);
      if (p.isMe) {
        vfx.addTrauma(0.28);
        vfx.triggerHitStop(0.06);
      }
      if (canPlaySfx) {
        this.lastImpactSfxAt = timeSec;
        playWeightAwareVocal(p.plushieId, 'skill', spatialPos);
      }
    } else if (actionState === 'emote' || actionState === 'win' || actionState === 'celebrate') {
      if (canPlaySfx) {
        this.lastImpactSfxAt = timeSec;
        playWeightAwareVocal(p.plushieId, 'happy', spatialPos);
        if (actionState === 'win' || actionState === 'celebrate') {
          spatialAudio.playImpactSfx('crowd_cheer', spatialPos);
        }
      }
    }
    actor.prevActionState = actionState;
  }

  private findNearestTarget(
    players: LiveRenderPlayer[],
    selfId: string,
    sx: number,
    sz: number,
  ): { x: number; y: number; z: number } | null {
    let best: { x: number; y: number; z: number } | null = null;
    let bestDistSq = 30;
    for (const other of players) {
      if (other.id === selfId || other.eliminated) continue;
      const oPos = worldToScene(other.x, other.y);
      const dSq = (oPos.sx - sx) ** 2 + (oPos.sz - sz) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = { x: oPos.sx, y: 0.8 + other.z, z: oPos.sz };
      }
    }
    return best;
  }
}
