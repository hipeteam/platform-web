import * as THREE from 'three';
import { PLUSHIES, type HCPlushieAccessory } from '../theme';
import { createPlushie3DMesh, type Plushie3DRig, type PlushieMeshStyle } from './plushie3DBuilder';
import { PlushieRigV2 } from './PlushieRigV2';
import { selectPlushieLod } from './rigPoseMath';
import type { FurShellTelemetryOptions } from './PlushieFurMaterial';
import { shortestAngleDiff, worldToScene, type LiveRenderPlayer } from './dioramaTypes';
import type { VfxSystem } from './VfxSystem';
import type { StageCamera } from './StageCamera';
import type { GroupFramingInput } from './StageCamera';
import { spatialAudio } from '../engine/audio';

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
  labelEl: HTMLDivElement | null;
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

    const def = PLUSHIES.find((p) => p.id === pId) ?? PLUSHIES[0];
    const rigV2 = style === '3d-glb' ? new PlushieRigV2(def, pColor, telemetry) : null;
    const rig: Plushie3DRig = rigV2 ?? createPlushie3DMesh(def, pColor, style);
    rig.setAccessory(pAcc);
    rig.group.scale.setScalar(0.55);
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
    shadow.position.y = 0.07;
    this.scene.add(shadow);

    let labelEl: HTMLDivElement | null = null;
    if (showLabel && overlayEl) {
      labelEl = document.createElement('div');
      labelEl.style.cssText = `position:absolute;left:0;top:0;pointer-events:none;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800;white-space:nowrap;color:${isMe ? '#0b1220' : '#f8fafc'};background:${isMe ? '#ffd43b' : 'rgba(15,23,42,0.78)'};border:${isMe ? '1.5px solid #fff' : '1px solid rgba(255,255,255,0.18)'};transform:translate3d(-9999px,-9999px,0)`;
      labelEl.textContent = name;
      overlayEl.appendChild(labelEl);
    }

    const actor: StageActor = {
      rig,
      rigV2,
      rigKey: key,
      shadow,
      x: 6,
      y: 4,
      z: 0,
      prevZ: 0,
      yaw: 0,
      prevYaw: 0,
      prevActionState: 'idle',
      prevEliminated: false,
      labelEl,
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
      if (isNew) {
        actor.x = p.x;
        actor.y = p.y;
        actor.z = p.z;
        actor.prevZ = p.z;
        actor.yaw = p.yaw;
      }

      const speed = Math.hypot(p.vx, p.vy);
      const drift = Math.hypot(p.x - actor.x, p.y - actor.y);
      const alpha = isOnline ? (drift > 1.5 || !p.isMe || drift <= 0.08 ? 1.0 : 1 - Math.exp(-16 * dt)) : 1 - Math.exp(-18 * dt);
      actor.prevZ = actor.z;
      actor.x += (p.x - actor.x) * alpha;
      actor.y += (p.y - actor.y) * alpha;
      actor.z += (p.z - actor.z) * alpha;

      const yawTarget = speed > 0.35 ? p.yaw : actor.yaw;
      actor.prevYaw = actor.yaw;
      actor.yaw += shortestAngleDiff(actor.yaw, yawTarget) * Math.min(1, dt * 16);

      const pos = worldToScene(actor.x, actor.y);
      const heightOffset = Math.max(-3, actor.z * 0.65);
      actor.rig.group.position.set(pos.sx, 0.06 + heightOffset, pos.sz);
      actor.rig.group.rotation.y = actor.yaw;

      if (actor.prevZ > 0.14 && actor.z <= 0.05) {
        vfx.spawnFluffBurst(pos.sx, 0.06, pos.sz, 4);
        vfx.spawnImpactRing(pos.sx, pos.sz, 0xfff8f0, 0.06);
        vfx.spawnSlideDust(pos.sx, pos.sz, 4);
      } else if (speed > 4.8 || (speed > 2.0 && Math.abs(shortestAngleDiff(actor.prevYaw, actor.yaw)) > 0.35)) {
        if (Math.random() < 0.32) {
          vfx.spawnSlideDust(pos.sx, pos.sz, 2);
        }
      }

      const rawState = p.actionState || 'idle';
      const actionState =
        (p.koRemaining ?? 0) > 0
          ? 'ko_sleep'
          : rawState === 'grabbing' && p.grabLeft && !p.grabRight
            ? 'grab_left'
            : rawState;
      this.handleActionEffects(actor, p, actionState, pos.sx, heightOffset, pos.sz, timeSec, vfx);

      if (!actor.prevEliminated && p.eliminated) {
        stageCam.triggerKoPulse(pos.sx, pos.sz, reduced);
        spatialAudio.playImpactSfx('ko_ding', { x: pos.sx, y: heightOffset, z: pos.sz });
        spatialAudio.playSpeciesVocal(p.plushieId, 'ko', { x: pos.sx, y: heightOffset, z: pos.sz });
      }
      actor.prevEliminated = Boolean(p.eliminated);

      const nearestTarget = this.findNearestTarget(players, p.id, pos.sx, pos.sz);
      const ghostLike = actionState === 'ghost' || p.eliminated === true;
      if (actor.rigV2) {
        const distCam = camera.position.distanceTo(actor.rig.group.position);
        actor.rigV2.setLod(selectPlushieLod(distCam, players.length, telemetry.isMobile));
        actor.rigV2.updateFrame({
          dt: simDt,
          timeSec,
          actionState,
          speed,
          vx: p.vx,
          vz: p.vy,
          yaw: actor.yaw,
          angularVel: (actor.yaw - actor.prevYaw) / Math.max(dt, 0.001),
          squashY: p.squashY,
          dizzy: p.dizzy,
          rigPoses: p.rigPoses ?? p.rig_poses,
          muscleStrength: p.muscleStrength ?? 1.0,
          reducedMotion: reduced,
          lookTargetPos: nearestTarget,
          selfWorldPos: { x: pos.sx, y: 0.8 + heightOffset, z: pos.sz },
          isGhost: ghostLike,
          heldItem: p.heldItemName ?? p.heldItem,
        });
      } else {
        actor.rig.update(timeSec, { expression: actionState as never, speed: Math.min(2.2, speed * 0.6), yawRad: actor.yaw, angularVel: 0 });
      }

      const shadowScale = Math.max(0.35, 1 - Math.max(0, actor.z) * 0.25);
      actor.shadow.position.set(pos.sx, 0.065, pos.sz);
      actor.shadow.scale.setScalar(shadowScale);
      actor.shadow.material.color.setHex(ghostLike ? 0x38bdf8 : 0x0f172a);
      actor.shadow.material.opacity = ghostLike ? 0.52 : Math.max(0.14, 0.44 - Math.max(0, actor.z) * 0.12);
      actor.shadow.visible = actor.z > -0.5;

      vfx.syncDizzyStars(p.id, pos.sx, heightOffset, pos.sz, actionState === 'stunned' || actionState === 'ko_sleep' || (p.dizzy ?? 0) >= 85, timeSec);

      if (!ghostLike) {
        minX = Math.min(minX, pos.sx);
        maxX = Math.max(maxX, pos.sx);
        minZ = Math.min(minZ, pos.sz);
        maxZ = Math.max(maxZ, pos.sz);
        activeCount += 1;
      }
      if (p.isMe) {
        focusX = pos.sx * 0.25;
        focusZ = pos.sz * 0.25;
        hasFocus = true;
      }

      if (actor.labelEl) {
        this.projVec.set(pos.sx, 1.38 + heightOffset, pos.sz).project(camera);
        const hw = container.clientWidth / 2;
        const hh = container.clientHeight / 2;
        actor.labelEl.style.transform = `translate3d(${Math.round(this.projVec.x * hw + hw)}px,${Math.round(-this.projVec.y * hh + hh)}px,0) translate(-50%,-100%)`;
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
  ): void {
    if (actor.prevActionState === actionState) return;
    if (actionState === 'ragdoll' || actionState === 'stunned' || actionState === 'tumbling') {
      vfx.spawnImpactRing(sx, sz, actionState === 'stunned' ? 0xffd43b : 0xff6b6b);
      vfx.spawnFluffBurst(sx, 0.08, sz, 5);
      if (p.heldItem === 'taser_gun') vfx.spawnTaserArc(sx, heightOffset, sz, 2);
      if (p.heldItem === 'freeze_gun') vfx.spawnIceBurst(sx, heightOffset, sz, 6);
      vfx.addTrauma(p.isMe ? 0.55 : 0.25);
      if (p.isMe) vfx.triggerHitStop(0.036);
      if (timeSec - this.lastImpactSfxAt > 0.14) {
        this.lastImpactSfxAt = timeSec;
        spatialAudio.playImpactSfx(p.heldItem === 'toy_hammer' ? 'toy_hammer' : 'plush_thud', { x: sx, y: heightOffset, z: sz });
        spatialAudio.playSpeciesVocal(p.plushieId, 'hurt', { x: sx, y: heightOffset, z: sz });
      }
    } else if (actionState === 'slapping' && p.isMe && timeSec - this.lastImpactSfxAt > 0.14) {
      this.lastImpactSfxAt = timeSec;
      const sfxName = p.heldItem === 'frying_pan' ? 'frying_pan_clang' : p.heldItem === 'toy_hammer' ? 'toy_hammer' : 'heavy_slap';
      spatialAudio.playImpactSfx(sfxName, { x: sx, y: heightOffset, z: sz });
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
        best = { x: oPos.sx, y: 0.8 + other.z * 0.65, z: oPos.sz };
      }
    }
    return best;
  }
}
