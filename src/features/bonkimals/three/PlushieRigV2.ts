import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PlushieDef } from '../theme';
import type { Plushie3DRig, Plushie3DState } from './plushie3DBuilder';
import { buildSculptedPlushieRig } from './corgiSculptBuilder';
import { SPECIES_VISUAL_DEFAULTS, resolveSpeciesId, type BonkimalsSpeciesId } from './plushieSculptMath';
import { getCachedPlushieGlb, loadPlushieGlb, type PlushieLodLevel } from './plushieGlbLoader';
import {
  resolveFurShellConfig,
  setFurMaterialGhostState,
  type FurShellConfig,
  type FurShellTelemetryOptions,
  type InstancedFurShellHandle,
} from './PlushieFurMaterial';
import { upgradeSkinnedMeshMaterial, type PlushieSkinType } from './PlushieRigVisuals';
import { VerletSpringSolver } from './VerletSpringSolver';
import {
  instantiateAccessoryProp,
  instantiateWeaponProp,
  resolveAccessorySocket,
  resolveWeaponAssetId,
  type ClonedPropInstance,
  type RigSocketName,
} from './WeaponAttachmentLoader';
import {
  blendTier1RigPoses,
  computeEyeLookAtAngles,
  computeFacialMorphWeights,
  computePhysicsBlendWeight,
  MORPH_TARGET_NAMES,
  resolveClipNameForAction,
} from './rigPoseMath';

export interface PlushieRigFrameParams {
  dt: number; timeSec: number; actionState: string; speed: number;
  vx?: number; vy?: number; vz?: number; yaw?: number; angularVel?: number;
  squashY?: number; dizzy?: number;
  rigPoses?: ReadonlyArray<readonly [number, number, number, number]>;
  muscleStrength?: number; reducedMotion?: boolean;
  lookTargetPos?: { x: number; y: number; z: number } | null;
  selfWorldPos?: { x: number; y: number; z: number };
  emoteIndex?: number; isGhost?: boolean; heldItem?: string | null; heldItemLeft?: string | null;
}

const HEAD_LOOK_EULER = new THREE.Euler(0, 0, 0, 'YXZ');
const HEAD_LOOK_QUAT = new THREE.Quaternion();

export class PlushieRigV2 implements Plushie3DRig {
  readonly group = new THREE.Group();
  get head(): THREE.Object3D { return this.bonesByName.head ?? this.fallbackRig?.head ?? this.group; }
  get torso(): THREE.Object3D { return this.bonesByName.pelvis ?? this.fallbackRig?.torso ?? this.group; }
  get belly(): THREE.Object3D { return this.bonesByName.fx_belly ?? this.bonesByName.spine ?? this.fallbackRig?.belly ?? this.group; }
  get snout(): THREE.Object3D | null { return this.bonesByName.head ?? this.fallbackRig?.snout ?? null; }
  get leftEar(): THREE.Object3D | null { return this.bonesByName.fx_ear_l ?? this.fallbackRig?.leftEar ?? null; }
  get rightEar(): THREE.Object3D | null { return this.bonesByName.fx_ear_r ?? this.fallbackRig?.rightEar ?? null; }
  get leftArm(): THREE.Object3D { return this.bonesByName.upper_arm_l ?? this.fallbackRig?.leftArm ?? this.group; }
  get rightArm(): THREE.Object3D { return this.bonesByName.upper_arm_r ?? this.fallbackRig?.rightArm ?? this.group; }
  get leftFoot(): THREE.Object3D { return this.bonesByName.thigh_l ?? this.fallbackRig?.leftFoot ?? this.group; }
  get rightFoot(): THREE.Object3D { return this.bonesByName.thigh_r ?? this.fallbackRig?.rightFoot ?? this.group; }
  get tail(): THREE.Object3D { return this.bonesByName.fx_tail_1 ?? this.fallbackRig?.tail ?? this.group; }
  get leftEye(): THREE.Object3D { return this.bonesByName.socket_eyes ?? this.bonesByName.head ?? this.fallbackRig?.leftEye ?? this.group; }
  get rightEye(): THREE.Object3D { return this.bonesByName.socket_eyes ?? this.bonesByName.head ?? this.fallbackRig?.rightEye ?? this.group; }
  get leftBlush(): THREE.Object3D { return this.bonesByName.fx_cheek_l ?? this.fallbackRig?.leftBlush ?? this.group; }
  get rightBlush(): THREE.Object3D { return this.bonesByName.fx_cheek_r ?? this.fallbackRig?.rightBlush ?? this.group; }
  readonly backAccessory = null;
  readonly accessoryGroup = new THREE.Group();
  readonly dizzyStars: THREE.Group | null = null;

  mixer: THREE.AnimationMixer | null = null;
  clips = new Map<string, THREE.AnimationClip>();
  bones: Plushie3DRig['bones'] = {};

  private readonly speciesId: BonkimalsSpeciesId;
  private readonly baseHex: string;
  private readonly customColor: string | null;
  private readonly plushieDef: PlushieDef;

  private activeRoot: THREE.Object3D | null = null;
  private skinnedMeshes: THREE.SkinnedMesh[] = [];
  private bonesByName: Partial<Record<string, THREE.Object3D>> = {};
  private ownedMaterials: THREE.Material[] = [];
  private furShellHandles: InstancedFurShellHandle[] = [];
  private furShellConfig: FurShellConfig;
  private fallbackRig: Plushie3DRig | null = null;

  private readonly springSolver = new VerletSpringSolver();
  private activeAction: THREE.AnimationAction | null = null;
  private currentClipName = '';
  private currentLod: PlushieLodLevel = 0;
  private requestedLod: PlushieLodLevel = 0;
  private disposed = false;

  private currentAccessory = 'none';
  private activeAccessoryProp: ClonedPropInstance | null = null;
  private cancelAccessoryLoad: (() => void) | null = null;
  private currentWeaponRight = '';
  private activeWeaponRight: ClonedPropInstance | null = null;
  private currentWeaponLeft = '';
  private activeWeaponLeft: ClonedPropInstance | null = null;

  private headLookYaw = 0;
  private headLookPitch = 0;
  private ghostState = false;
  private lastMorphWeights: number[] = [0, 0, 0, 0, 0, 0, 0];

  constructor(plushie: PlushieDef, customColor?: string | null, telemetry?: FurShellTelemetryOptions) {
    this.plushieDef = plushie;
    this.speciesId = resolveSpeciesId(plushie.id);
    this.baseHex = SPECIES_VISUAL_DEFAULTS[this.speciesId].defaultBaseHex;
    this.customColor = customColor ?? null;
    this.furShellConfig = resolveFurShellConfig(telemetry);
    this.group.name = `PlushieRigV2_${this.speciesId}`;
    this.loadAndAttachLod(0);
  }

  getActiveLod(): PlushieLodLevel { return this.currentLod; }
  getBone(name: string): THREE.Object3D | undefined { return this.bonesByName[name]; }
  getSkinnedMeshes(): readonly THREE.SkinnedMesh[] { return this.skinnedMeshes; }
  getMorphWeights(): readonly number[] { return this.lastMorphWeights; }

  setFurTelemetry(telemetry: FurShellTelemetryOptions): void {
    const nextCfg = resolveFurShellConfig(telemetry);
    if (nextCfg.enabled === this.furShellConfig.enabled && nextCfg.shellCount === this.furShellConfig.shellCount) return;
    this.furShellConfig = nextCfg;
    this.furShellHandles.forEach((h) => h.setShellCount(nextCfg.enabled ? nextCfg.shellCount : 0));
  }

  setLod(lod: PlushieLodLevel): void {
    if (!this.disposed && this.requestedLod !== lod) {
      this.requestedLod = lod;
      this.loadAndAttachLod(lod);
    }
  }

  setAccessory(accessory: string): void {
    const next = accessory || 'none';
    if (this.currentAccessory === next) return;
    this.currentAccessory = next;
    if (this.fallbackRig) { this.fallbackRig.setAccessory(next); return; }
    this.attachAccessoryToSocket(next);
  }

  setHeldItem(rightItem: string | null | undefined, leftItem?: string | null | undefined): void {
    const rKind = resolveWeaponAssetId(rightItem) ?? '';
    if (rKind !== this.currentWeaponRight) {
      this.currentWeaponRight = rKind;
      this.detachWeaponSlot('right');
      if (rKind) this.attachWeaponToSocket(rKind, 'socket_hand_r', 'right');
    }
    const lKind = resolveWeaponAssetId(leftItem) ?? '';
    if (lKind !== this.currentWeaponLeft) {
      this.currentWeaponLeft = lKind;
      this.detachWeaponSlot('left');
      if (lKind) this.attachWeaponToSocket(lKind, 'socket_hand_l', 'left');
    }
  }

  playAnimation(name: string, loop = true, crossfade = 0.14): void {
    if (this.fallbackRig) { this.fallbackRig.playAnimation(name, loop, crossfade); return; }
    if (!this.mixer || this.currentClipName === name) return;
    const clip = this.clips.get(name) ?? this.clips.get('idle');
    if (!clip) return;
    const nextAction = this.mixer.clipAction(clip);
    if (this.activeAction && this.activeAction !== nextAction) this.activeAction.fadeOut(crossfade);
    nextAction.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    nextAction.clampWhenFinished = !loop;
    nextAction.reset().fadeIn(crossfade).play();
    this.activeAction = nextAction;
    this.currentClipName = clip.name;
  }

  stopAnimation(name: string, crossfade = 0.14): void {
    if (this.fallbackRig) { this.fallbackRig.stopAnimation(name, crossfade); return; }
    const clip = this.clips.get(name);
    if (!clip || !this.mixer) return;
    this.mixer.clipAction(clip).fadeOut(crossfade);
    if (this.currentClipName === name) { this.currentClipName = ''; this.activeAction = null; }
  }

  update(timeSec: number, state: Plushie3DState): void {
    this.updateFrame({
      dt: 1 / 60, timeSec, actionState: state.expression, speed: state.speed, yaw: state.yawRad, angularVel: state.angularVel,
    });
  }

  updateFrame(params: PlushieRigFrameParams): void {
    if (this.disposed) return;
    if (this.fallbackRig) {
      this.fallbackRig.update(params.timeSec, {
        expression: (params.actionState || 'idle') as Plushie3DState['expression'],
        speed: params.speed, yawRad: params.yaw ?? 0, angularVel: params.angularVel ?? 0,
      });
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, params.dt));
    const actionState = params.actionState || 'idle';
    const reduced = params.reducedMotion === true;

    if (params.heldItem !== undefined || params.heldItemLeft !== undefined) {
      this.setHeldItem(params.heldItem, params.heldItemLeft);
    }
    const { clipName, loop } = resolveClipNameForAction(actionState, this.speciesId, params.speed, params.emoteIndex ?? 0);
    this.playAnimation(clipName, loop, 0.14);

    if (this.mixer && !reduced) this.mixer.update(Math.min(dt, 1 / 30));

    if (params.rigPoses && params.rigPoses.length >= 6) {
      const weight = computePhysicsBlendWeight(actionState, params.muscleStrength ?? 1.0);
      if (weight > 0.001) blendTier1RigPoses(this.bonesByName, params.rigPoses, this.group.quaternion, weight);
    }
    this.applyHeadLookAt(dt, actionState, params);
    this.springSolver.stepAndApply(this.bonesByName, dt, params.vx ?? 0, params.vz ?? 0, params.vy ?? 0, params.yaw ?? 0, reduced);

    this.applyMorphWeights(computeFacialMorphWeights({
      actionState, timeSec: params.timeSec, squashY: params.squashY ?? 1.0, dizzy: params.dizzy ?? 0, reducedMotion: reduced,
    }));

    const isGhost = params.isGhost === true || actionState === 'ghost';
    if (isGhost !== this.ghostState) {
      this.ghostState = isGhost;
      this.ownedMaterials.forEach((m) => setFurMaterialGhostState(m, isGhost));
    }
    for (const handle of this.furShellHandles) {
      handle.setVisible(!isGhost && !reduced && this.furShellConfig.enabled);
      handle.update(params.timeSec);
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.detachAccessory();
    this.detachWeaponSlot('right');
    this.detachWeaponSlot('left');
    this.clearCurrentScene();
    if (this.fallbackRig) { this.fallbackRig.dispose(); this.fallbackRig = null; }
  }

  private loadAndAttachLod(lod: PlushieLodLevel): void {
    const cached = getCachedPlushieGlb(this.speciesId, lod);
    if (cached) { this.attachGltf(cached, lod); return; }
    if (typeof window === 'undefined') return;
    void loadPlushieGlb(this.speciesId, lod)
      .then((gltf) => { if (!this.disposed && this.requestedLod === lod) this.attachGltf(gltf, lod); })
      .catch(() => {
        if (!this.disposed && !this.activeRoot && !this.fallbackRig) {
          this.fallbackRig = buildSculptedPlushieRig(this.plushieDef, this.customColor);
          this.fallbackRig.setAccessory(this.currentAccessory);
          this.group.add(this.fallbackRig.group);
        }
      });
  }

  private clearCurrentScene(): void {
    if (this.mixer && this.activeRoot) { this.mixer.stopAllAction(); this.mixer.uncacheRoot(this.activeRoot); }
    this.mixer = null;
    this.activeAction = null;
    this.currentClipName = '';
    this.clips.clear();
    this.bonesByName = {};
    this.bones = {};
    this.skinnedMeshes = [];
    this.furShellHandles.forEach((h) => { h.mesh.removeFromParent(); h.dispose(); });
    this.furShellHandles = [];
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedMaterials = [];
    if (this.activeRoot) { this.group.remove(this.activeRoot); this.activeRoot = null; }
  }

  private attachGltf(gltf: GLTF, lod: PlushieLodLevel): void {
    if (this.disposed) return;
    this.detachAccessory();
    this.detachWeaponSlot('right');
    this.detachWeaponSlot('left');
    this.clearCurrentScene();
    if (this.fallbackRig) { this.group.remove(this.fallbackRig.group); this.fallbackRig.dispose(); this.fallbackRig = null; }

    const cloned = SkeletonUtils.clone(gltf.scene);
    this.activeRoot = cloned;
    this.currentLod = lod;
    this.group.add(cloned);

    const res = { ownedMaterials: this.ownedMaterials, furShellHandles: this.furShellHandles };
    cloned.traverse((obj) => {
      if (obj instanceof THREE.Bone) {
        this.bonesByName[obj.name] = obj;
      } else if (obj instanceof THREE.SkinnedMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.frustumCulled = false;
        this.skinnedMeshes.push(obj);
        upgradeSkinnedMeshMaterial(obj, this.baseHex, this.customColor, this.furShellConfig, res, (this.plushieDef.skinType ?? 'fur') as PlushieSkinType);
      }
    });

    this.bones = {
      torso: this.bonesByName.pelvis, head: this.bonesByName.head,
      left_arm: this.bonesByName.upper_arm_l, right_arm: this.bonesByName.upper_arm_r,
      left_foot: this.bonesByName.thigh_l, right_foot: this.bonesByName.thigh_r,
      ear_left: this.bonesByName.fx_ear_l, ear_right: this.bonesByName.fx_ear_r, tail: this.bonesByName.fx_tail_1,
    };

    this.mixer = new THREE.AnimationMixer(cloned);
    (gltf.animations ?? []).forEach((c) => { if (c?.name) this.clips.set(c.name, c); });
    this.attachAccessoryToSocket(this.currentAccessory);
    if (this.currentWeaponRight) this.attachWeaponToSocket(this.currentWeaponRight, 'socket_hand_r', 'right');
    if (this.currentWeaponLeft) this.attachWeaponToSocket(this.currentWeaponLeft, 'socket_hand_l', 'left');
    this.playAnimation('idle', true, 0.05);
  }

  private applyHeadLookAt(dt: number, actionState: string, params: PlushieRigFrameParams): void {
    const headBone = this.bonesByName.head;
    if (!headBone) return;
    const isOut = actionState === 'ragdoll' || actionState === 'tumbling' || actionState === 'stunned' || actionState === 'ko_sleep';
    const target = isOut ? { yaw: 0, pitch: 0 } : computeEyeLookAtAngles(
      params.selfWorldPos ?? { x: this.group.position.x, y: this.group.position.y + 0.8, z: this.group.position.z },
      params.yaw ?? this.group.rotation.y,
      params.lookTargetPos,
    );
    const alpha = 1 - Math.exp(-9 * dt);
    this.headLookYaw += (target.yaw - this.headLookYaw) * alpha;
    this.headLookPitch += (target.pitch - this.headLookPitch) * alpha;
    if (Math.abs(this.headLookYaw) > 0.002 || Math.abs(this.headLookPitch) > 0.002) {
      HEAD_LOOK_EULER.set(this.headLookPitch, this.headLookYaw, 0, 'YXZ');
      HEAD_LOOK_QUAT.setFromEuler(HEAD_LOOK_EULER);
      headBone.quaternion.multiply(HEAD_LOOK_QUAT);
    }
  }

  private applyMorphWeights(weights: Record<string, number>): void {
    MORPH_TARGET_NAMES.forEach((name, idx) => { this.lastMorphWeights[idx] = weights[name] ?? 0; });
    for (const sm of this.skinnedMeshes) {
      const dict = sm.morphTargetDictionary;
      const inf = sm.morphTargetInfluences;
      if (!dict || !inf) continue;
      for (const name of MORPH_TARGET_NAMES) {
        const idx = dict[name];
        if (idx !== undefined) inf[idx] = Math.max(0, Math.min(1, Math.max(inf[idx] * 0.45, weights[name] ?? 0)));
      }
    }
  }

  private detachAccessory(): void {
    this.cancelAccessoryLoad?.();
    this.cancelAccessoryLoad = null;
    if (this.activeAccessoryProp) { this.activeAccessoryProp.group.removeFromParent(); this.activeAccessoryProp.dispose(); this.activeAccessoryProp = null; }
  }

  private attachAccessoryToSocket(accessory: string): void {
    this.detachAccessory();
    const socketName: RigSocketName | null = resolveAccessorySocket(accessory);
    if (!socketName || !this.bonesByName[socketName]) return;
    this.cancelAccessoryLoad = instantiateAccessoryProp(accessory, (instance) => {
      const sock = this.bonesByName[socketName];
      if (this.disposed || this.currentAccessory !== accessory || !sock) { instance.dispose(); return; }
      this.activeAccessoryProp = instance;
      sock.add(instance.group);
    });
  }

  private detachWeaponSlot(slot: 'left' | 'right'): void {
    const prop = slot === 'right' ? this.activeWeaponRight : this.activeWeaponLeft;
    if (prop) {
      prop.group.removeFromParent();
      prop.dispose();
      if (slot === 'right') this.activeWeaponRight = null;
      else this.activeWeaponLeft = null;
    }
  }

  private attachWeaponToSocket(kind: string, socketName: RigSocketName, slot: 'left' | 'right'): void {
    const socket = this.bonesByName[socketName] ?? this.group;
    const initial = instantiateWeaponProp(kind, (upgraded) => {
      const cur = slot === 'right' ? this.currentWeaponRight : this.currentWeaponLeft;
      if (this.disposed || cur !== kind) { upgraded.dispose(); return; }
      this.detachWeaponSlot(slot);
      (this.bonesByName[socketName] ?? this.group).add(upgraded.group);
      if (slot === 'right') this.activeWeaponRight = upgraded;
      else this.activeWeaponLeft = upgraded;
    });
    if (slot === 'right') this.activeWeaponRight = initial;
    else this.activeWeaponLeft = initial;
    socket.add(initial.group);
  }
}

export function createPlushieRigV2(plushie: PlushieDef, customColor?: string | null, telemetry?: FurShellTelemetryOptions): PlushieRigV2 {
  return new PlushieRigV2(plushie, customColor, telemetry);
}
