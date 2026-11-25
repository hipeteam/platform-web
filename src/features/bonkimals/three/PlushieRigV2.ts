import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PlushieDef } from '../theme';
import type { Plushie3DRig, Plushie3DState } from './plushie3DBuilder';
import { buildSculptedPlushieRig, populateSculptedAccessoryGroup, recolorSculptedGeometry } from './corgiSculptBuilder';
import { SPECIES_VISUAL_DEFAULTS, projectPointOntoSpeciesSurface, resolveSpeciesId, type BonkimalsSpeciesId } from './plushieSculptMath';
import { getCachedPlushieGlb, loadPlushieGlb, type PlushieLodLevel } from './plushieGlbLoader';
import {
  resolveFurShellConfig,
  setFurMaterialGhostState,
  type FurShellConfig,
  type FurShellTelemetryOptions,
  type InstancedFurShellHandle,
} from './PlushieFurMaterial';
import { upgradePlushieMeshMaterial, type PlushieSkinType } from './PlushieRigVisuals';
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
  applyProceduralActionPose,
  blendTier1RigPoses,
  computeEyeLookAtAngles,
  computeFacialMorphWeights,
  computePhysicsBlendWeight,
  MORPH_TARGET_NAMES,
  resolveClipNameForAction,
  solveTwoBoneArmIk,
  solveTwoBoneLegIk,
  type ProceduralPoseInput,
  type ProceduralRigParts,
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
  leftGrabAnchor?: { worldTarget: [number, number, number]; targetPlayerId: string | null } | null;
  rightGrabAnchor?: { worldTarget: [number, number, number]; targetPlayerId: string | null } | null;
  floorY?: number;
}

const HEAD_LOOK_EULER = new THREE.Euler(0, 0, 0, 'YXZ');
const HEAD_LOOK_QUAT = new THREE.Quaternion();
const IK_SHOULDER_WORLD = new THREE.Vector3();
const IK_ELBOW_WORLD = new THREE.Vector3();
const IK_TARGET_WORLD = new THREE.Vector3();
const IK_POLE_WORLD = new THREE.Vector3();
const IK_POLE_OFFSET_DIR = new THREE.Vector3();
const IK_PARENT_QUAT = new THREE.Quaternion();
const IK_LOCAL_QUAT = new THREE.Quaternion();

export class PlushieRigV2 implements Plushie3DRig {
  readonly group = new THREE.Group();
  get head(): THREE.Object3D { return this.bonesByName.head ?? this.fallbackRig?.head ?? this.group; }
  get torso(): THREE.Object3D { return this.bonesByName.pelvis ?? this.activeRoot ?? this.fallbackRig?.torso ?? this.group; }
  get belly(): THREE.Object3D { return this.bonesByName.fx_belly ?? this.bonesByName.spine_02 ?? this.bonesByName.spine_01 ?? this.bonesByName.spine ?? this.fallbackRig?.belly ?? this.group; }
  get snout(): THREE.Object3D | null { return this.namedNodes.Snout ?? this.bonesByName.head ?? this.fallbackRig?.snout ?? null; }
  get leftEar(): THREE.Object3D | null { return this.bonesByName.ear_l ?? this.bonesByName.fx_ear_l ?? this.fallbackRig?.leftEar ?? null; }
  get rightEar(): THREE.Object3D | null { return this.bonesByName.ear_r ?? this.bonesByName.fx_ear_r ?? this.fallbackRig?.rightEar ?? null; }
  get leftArm(): THREE.Object3D { return this.bonesByName.upper_arm_l ?? this.fallbackRig?.leftArm ?? this.group; }
  get rightArm(): THREE.Object3D { return this.bonesByName.upper_arm_r ?? this.fallbackRig?.rightArm ?? this.group; }
  get leftFoot(): THREE.Object3D { return this.bonesByName.foot_l ?? this.bonesByName.thigh_l ?? this.fallbackRig?.leftFoot ?? this.group; }
  get rightFoot(): THREE.Object3D { return this.bonesByName.foot_r ?? this.bonesByName.thigh_r ?? this.fallbackRig?.rightFoot ?? this.group; }
  get tail(): THREE.Object3D { return this.bonesByName.tail_01 ?? this.bonesByName.fx_tail_1 ?? this.fallbackRig?.tail ?? this.group; }
  get leftEye(): THREE.Object3D { return this.bonesByName.socket_eyes ?? this.namedNodes.socket_eyes ?? this.namedNodes.LeftEye ?? this.bonesByName.head ?? this.fallbackRig?.leftEye ?? this.group; }
  get rightEye(): THREE.Object3D { return this.bonesByName.socket_eyes ?? this.namedNodes.socket_eyes ?? this.namedNodes.RightEye ?? this.bonesByName.head ?? this.fallbackRig?.rightEye ?? this.group; }
  get leftBlush(): THREE.Object3D { return this.bonesByName.fx_cheek_l ?? this.bonesByName.head ?? this.fallbackRig?.leftBlush ?? this.group; }
  get rightBlush(): THREE.Object3D { return this.bonesByName.fx_cheek_r ?? this.bonesByName.head ?? this.fallbackRig?.rightBlush ?? this.group; }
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
  private namedNodes: Partial<Record<string, THREE.Object3D>> = {};
  private outlineMeshes: THREE.Mesh[] = [];
  private xEyeGroups: THREE.Group[] = [];
  private eyeDetailNodes: THREE.Object3D[] = [];
  private ownedGeometries: THREE.BufferGeometry[] = [];
  private ownedMaterials: THREE.Material[] = [];
  private furShellHandles: InstancedFurShellHandle[] = [];
  private furShellConfig: FurShellConfig;
  private fallbackRig: Plushie3DRig | null = null;

  private readonly springSolver = new VerletSpringSolver();
  private readonly restPoses = new Map<THREE.Object3D, { pos: THREE.Vector3; quat: THREE.Quaternion; scale: THREE.Vector3 }>();
  private activeAction: THREE.AnimationAction | null = null;
  private currentClipName = '';
  private lastActionState = 'idle';
  private stateElapsed = 0;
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

  /** Set morph target weights by name. */
  setMorphWeights(weights: Record<string, number>): void {
    for (const sm of this.skinnedMeshes) {
      const dict = sm.morphTargetDictionary;
      const inf = sm.morphTargetInfluences;
      if (!dict || !inf) continue;
      for (const [name, value] of Object.entries(weights)) {
        const idx = dict[name];
        if (idx !== undefined) inf[idx] = value;
      }
    }
  }

  setFurTelemetry(telemetry: FurShellTelemetryOptions): void {
    const nextCfg = resolveFurShellConfig(telemetry);
    if (nextCfg.enabled === this.furShellConfig.enabled && nextCfg.shellCount === this.furShellConfig.shellCount) return;
    this.furShellConfig = nextCfg;
    this.furShellHandles.forEach((h) => h.setShellCount(nextCfg.enabled ? nextCfg.shellCount : 0));
  }

  setLod(lod: PlushieLodLevel): void {
    if (this.disposed || this.requestedLod === lod) return;
    this.requestedLod = lod;
    if (this.activeRoot) {
      // Phase D: keep consistent 9189916 GLB mesh across LOD0 and LOD1
      this.currentLod = lod;
      return;
    }
    this.loadAndAttachLod(lod);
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
    const dt = Math.min(0.05, Math.max(0.001, params.dt));
    const actionState = params.actionState || 'idle';
    if (actionState !== this.lastActionState) {
      this.lastActionState = actionState;
      this.stateElapsed = 0;
    } else {
      this.stateElapsed += dt;
    }
    if (this.fallbackRig) {
      this.fallbackRig.update(params.timeSec, {
        expression: actionState as Plushie3DState['expression'],
        speed: params.speed, yawRad: params.yaw ?? 0, angularVel: params.angularVel ?? 0,
      });
      return;
    }
    const reduced = params.reducedMotion === true;

    if (params.heldItem !== undefined || params.heldItemLeft !== undefined) {
      this.setHeldItem(params.heldItem, params.heldItemLeft);
    }
    const { clipName, loop } = resolveClipNameForAction(actionState, this.speciesId, params.speed, params.emoteIndex ?? 0);
    this.playAnimation(clipName, loop, 0.12);

    if (this.mixer && !reduced) this.mixer.update(Math.min(dt, 1 / 30));

    const hasPhysicsRig = Boolean(
      params.rigPoses && params.rigPoses.length >= 6 && Object.keys(this.bonesByName).length > 0,
    );

    if (!hasPhysicsRig) {
      const hasActiveGlbClip = Boolean(this.activeAction && this.clips.size > 0);
      const parts: ProceduralRigParts = {
        group: this.group,
        torso: this.bonesByName.pelvis ?? this.activeRoot,
        head: this.bonesByName.head ?? null,
        leftArm: this.bonesByName.upper_arm_l ?? null,
        rightArm: this.bonesByName.upper_arm_r ?? null,
        leftFoot: this.bonesByName.thigh_l ?? null,
        rightFoot: this.bonesByName.thigh_r ?? null,
        leftEar: this.bonesByName.ear_l ?? this.bonesByName.fx_ear_l ?? null,
        rightEar: this.bonesByName.ear_r ?? this.bonesByName.fx_ear_r ?? null,
        tail: this.bonesByName.tail_01 ?? this.bonesByName.fx_tail_1 ?? null,
      };
      const poseInput: ProceduralPoseInput = {
        actionState,
        timeSec: params.timeSec,
        dt,
        stateElapsed: this.stateElapsed,
        speed: params.speed,
        vx: params.vx,
        vz: params.vz,
        vy: params.vy,
        yaw: params.yaw,
        angularVel: params.angularVel,
        squashY: params.squashY,
        dizzy: params.dizzy,
        hasActiveGlbClip,
        reducedMotion: reduced,
        emoteIndex: params.emoteIndex,
      };
      applyProceduralActionPose(parts, this.restPoses, poseInput);
    } else if (params.rigPoses) {
      const weight = computePhysicsBlendWeight(actionState, params.muscleStrength ?? 1.0);
      if (weight > 0.001) blendTier1RigPoses(this.bonesByName, params.rigPoses, this.group.quaternion, weight);
    }
    this.applyHeadLookAt(dt, actionState, params);
    this.applyArmGrabIk(params);
    this.applyFootGroundIk(params, actionState);
    this.springSolver.stepAndApply(this.bonesByName, dt, params.vx ?? 0, params.vz ?? 0, params.vy ?? 0, params.yaw ?? 0, reduced);

    const morphWeights = computeFacialMorphWeights({
      actionState, timeSec: params.timeSec, squashY: params.squashY ?? 1.0, dizzy: params.dizzy ?? 0, reducedMotion: reduced,
    });
    this.applyMorphWeights(morphWeights);
    this.applyStaticEyeExpressions(morphWeights);

    const isGhost = params.isGhost === true || actionState === 'ghost';
    if (isGhost !== this.ghostState) {
      this.ghostState = isGhost;
      this.ownedMaterials.forEach((m) => setFurMaterialGhostState(m, isGhost));
      this.outlineMeshes.forEach((om) => { om.visible = !isGhost; });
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

  private applyArmGrabIk(params: PlushieRigFrameParams): void {
    if (!params.leftGrabAnchor && !params.rightGrabAnchor) return;

    this.applySingleArmGrabIk(params.leftGrabAnchor, 'upper_arm_l', 'forearm_l', -1);
    this.applySingleArmGrabIk(params.rightGrabAnchor, 'upper_arm_r', 'forearm_r', 1);
  }

  private applySingleArmGrabIk(
    anchor: { worldTarget: [number, number, number] } | null | undefined,
    upperName: 'upper_arm_l' | 'upper_arm_r',
    forearmName: 'forearm_l' | 'forearm_r',
    sideSign: number,
  ): void {
    if (!anchor) return;
    const upper = this.bonesByName[upperName];
    const forearm = this.bonesByName[forearmName];
    if (!upper || !forearm) return;

    // Refresh world matrices after procedural/physics pose updates earlier in this frame.
    upper.updateWorldMatrix(true, true);
    upper.getWorldPosition(IK_SHOULDER_WORLD);
    forearm.getWorldPosition(IK_ELBOW_WORLD);

    const upperLen = Math.max(0.18, IK_SHOULDER_WORLD.distanceTo(IK_ELBOW_WORLD));
    const lowerLen = upperLen * 0.92;
    IK_TARGET_WORLD.set(
      anchor.worldTarget[0],
      anchor.worldTarget[1],
      anchor.worldTarget[2],
    );
    IK_POLE_WORLD.copy(IK_SHOULDER_WORLD).addScaledVector(
      IK_POLE_OFFSET_DIR.set(sideSign * 0.25, -0.35, 0.1),
      1,
    );
    const solved = solveTwoBoneArmIk(
      IK_SHOULDER_WORLD,
      upperLen,
      lowerLen,
      IK_TARGET_WORLD,
      IK_POLE_WORLD,
    );

    if (upper.parent) {
      upper.parent.getWorldQuaternion(IK_PARENT_QUAT);
    } else {
      IK_PARENT_QUAT.identity();
    }
    IK_LOCAL_QUAT.copy(IK_PARENT_QUAT).invert().multiply(solved.upperQuat);
    upper.quaternion.slerp(IK_LOCAL_QUAT, 0.75);

    IK_LOCAL_QUAT.copy(solved.upperQuat).invert().multiply(solved.forearmQuat);
    forearm.quaternion.slerp(IK_LOCAL_QUAT, 0.75);
  }

  private applyFootGroundIk(params: PlushieRigFrameParams, actionState: string): void {
    if (
      params.isGhost ||
      typeof params.floorY !== 'number' ||
      actionState === 'jumping' ||
      actionState === 'jump_up' ||
      actionState === 'fall' ||
      actionState === 'dropkick' ||
      actionState === 'ragdoll' ||
      actionState === 'tumbling' ||
      actionState === 'ko_fly' ||
      actionState === 'ko_sleep' ||
      actionState === 'stunned' ||
      actionState === 'ledge_hanging'
    ) {
      return;
    }

    const yaw = params.yaw ?? 0;
    const speed = params.speed ?? 0;
    const cadence = params.timeSec * (speed > 2.2 ? 13.5 : 9.0);
    const leftLift = speed > 0.25 ? Math.max(0, Math.sin(cadence)) * 0.08 : 0;
    const rightLift = speed > 0.25 ? Math.max(0, -Math.sin(cadence)) * 0.08 : 0;

    this.applySingleLegGroundIk('thigh_l', 'shin_l', params.floorY, leftLift, yaw);
    this.applySingleLegGroundIk('thigh_r', 'shin_r', params.floorY, rightLift, yaw);
  }

  private applySingleLegGroundIk(
    thighName: 'thigh_l' | 'thigh_r',
    shinName: 'shin_l' | 'shin_r',
    floorY: number,
    strideLift: number,
    yaw: number,
  ): void {
    const thigh = this.bonesByName[thighName];
    const shin = this.bonesByName[shinName];
    if (!thigh || !shin) return;

    thigh.updateWorldMatrix(true, true);
    thigh.getWorldPosition(IK_SHOULDER_WORLD);
    shin.getWorldPosition(IK_ELBOW_WORLD);

    const thighLen = Math.max(0.16, IK_SHOULDER_WORLD.distanceTo(IK_ELBOW_WORLD));
    const shinLen = thighLen * 1.05;
    const desiredAnkleY = floorY + 0.09 + strideLift;

    // Only engage ground IK when the hip is within natural standing reach of the floor
    if (IK_SHOULDER_WORLD.y - desiredAnkleY > (thighLen + shinLen) * 1.05) {
      return;
    }

    IK_TARGET_WORLD.set(IK_ELBOW_WORLD.x, desiredAnkleY, IK_ELBOW_WORLD.z);
    IK_POLE_OFFSET_DIR.set(Math.sin(yaw), 0, Math.cos(yaw));
    const solved = solveTwoBoneLegIk(
      IK_SHOULDER_WORLD,
      thighLen,
      shinLen,
      IK_TARGET_WORLD,
      IK_POLE_OFFSET_DIR,
    );

    if (thigh.parent) {
      thigh.parent.getWorldQuaternion(IK_PARENT_QUAT);
    } else {
      IK_PARENT_QUAT.identity();
    }
    IK_LOCAL_QUAT.copy(IK_PARENT_QUAT).invert().multiply(solved.thighQuat);
    thigh.quaternion.slerp(IK_LOCAL_QUAT, 0.55);

    IK_LOCAL_QUAT.copy(solved.thighQuat).invert().multiply(solved.shinQuat);
    shin.quaternion.slerp(IK_LOCAL_QUAT, 0.55);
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
          this.captureRestPoses();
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
    this.namedNodes = {};
    this.bones = {};
    this.skinnedMeshes = [];
    this.outlineMeshes = [];
    this.xEyeGroups = [];
    this.eyeDetailNodes = [];
    this.restPoses.clear();
    this.accessoryGroup.clear();
    this.accessoryGroup.removeFromParent();
    this.furShellHandles.forEach((h) => { h.mesh.removeFromParent(); h.dispose(); });
    this.furShellHandles = [];
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedGeometries = [];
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
    const bodyMeshes: THREE.Mesh[] = [];
    cloned.traverse((obj) => {
      if (obj.name) {
        this.namedNodes[obj.name] = obj;
        if (obj.name.startsWith('socket_')) {
          this.bonesByName[obj.name] = obj;
        }
      }
      if (obj instanceof THREE.Bone) {
        this.bonesByName[obj.name] = obj;
      } else if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.frustumCulled = false;
        if (obj instanceof THREE.SkinnedMesh) {
          this.skinnedMeshes.push(obj);
        } else if (obj.name === 'Body' && this.customColor) {
          const clonedGeo = obj.geometry.clone();
          recolorSculptedGeometry(clonedGeo, this.speciesId, this.customColor);
          obj.geometry = clonedGeo;
          this.ownedGeometries.push(clonedGeo);
        }
        upgradePlushieMeshMaterial(obj, this.baseHex, this.customColor, this.furShellConfig, res, (this.plushieDef.skinType ?? 'fur') as PlushieSkinType);
        if (obj.name === 'Body' && !(obj instanceof THREE.SkinnedMesh)) {
          bodyMeshes.push(obj);
        }
      }
    });

    // Add subtle dark inverted-hull outline on static 9189916 Body mesh for silhouette readability
    for (const bodyMesh of bodyMeshes) {
      const outlineMat = new THREE.MeshBasicMaterial({ color: 0x261812, side: THREE.BackSide });
      this.ownedMaterials.push(outlineMat);
      const outlineMesh = new THREE.Mesh(bodyMesh.geometry, outlineMat);
      outlineMesh.scale.setScalar(1.024);
      outlineMesh.castShadow = false;
      outlineMesh.receiveShadow = false;
      outlineMesh.visible = !this.ghostState;
      bodyMesh.add(outlineMesh);
      this.outlineMeshes.push(outlineMesh);
    }

    const hasFacialMorphs = this.skinnedMeshes.some(
      (sm) => sm.morphTargetDictionary && Object.keys(sm.morphTargetDictionary).length > 0,
    );
    if (!hasFacialMorphs) {
      this.attachStaticFacialDetails(cloned);
    }
    if (this.skinnedMeshes.length === 0) {
      cloned.add(this.accessoryGroup);
    }

    // Cross-alias canonical 28-bone extremities and legacy Tier-2 spring/socket names
    // so VerletSpringSolver, weapon/accessory sockets, and callers work on both 28-bone & legacy GLBs.
    if (this.bonesByName.ear_l && !this.bonesByName.fx_ear_l) this.bonesByName.fx_ear_l = this.bonesByName.ear_l;
    if (this.bonesByName.ear_r && !this.bonesByName.fx_ear_r) this.bonesByName.fx_ear_r = this.bonesByName.ear_r;
    if (this.bonesByName.tail_01 && !this.bonesByName.fx_tail_1) this.bonesByName.fx_tail_1 = this.bonesByName.tail_01;
    if (this.bonesByName.tail_02 && !this.bonesByName.fx_tail_2) this.bonesByName.fx_tail_2 = this.bonesByName.tail_02;
    if (this.bonesByName.foot_l && !this.bonesByName.fx_foot_l) this.bonesByName.fx_foot_l = this.bonesByName.foot_l;
    if (this.bonesByName.foot_r && !this.bonesByName.fx_foot_r) this.bonesByName.fx_foot_r = this.bonesByName.foot_r;
    if (this.bonesByName.hand_l && !this.bonesByName.socket_hand_l) this.bonesByName.socket_hand_l = this.bonesByName.hand_l;
    if (this.bonesByName.hand_r && !this.bonesByName.socket_hand_r) this.bonesByName.socket_hand_r = this.bonesByName.hand_r;
    if (this.bonesByName.spine_02 && !this.bonesByName.fx_belly) this.bonesByName.fx_belly = this.bonesByName.spine_02;

    this.bones = {
      torso: this.bonesByName.pelvis ?? cloned, head: this.bonesByName.head,
      left_arm: this.bonesByName.upper_arm_l, right_arm: this.bonesByName.upper_arm_r,
      left_foot: this.bonesByName.thigh_l, right_foot: this.bonesByName.thigh_r,
      ear_left: this.bonesByName.ear_l ?? this.bonesByName.fx_ear_l,
      ear_right: this.bonesByName.ear_r ?? this.bonesByName.fx_ear_r,
      tail: this.bonesByName.tail_01 ?? this.bonesByName.fx_tail_1,
    };

    this.captureRestPoses();

    this.mixer = new THREE.AnimationMixer(cloned);
    (gltf.animations ?? []).forEach((c) => { if (c?.name) this.clips.set(c.name, c); });
    this.attachAccessoryToSocket(this.currentAccessory);
    if (this.currentWeaponRight) this.attachWeaponToSocket(this.currentWeaponRight, 'socket_hand_r', 'right');
    if (this.currentWeaponLeft) this.attachWeaponToSocket(this.currentWeaponLeft, 'socket_hand_l', 'left');
    this.playAnimation('idle', true, 0.05);
  }

  private captureRestPoses(): void {
    this.restPoses.clear();
    const candidates: Array<THREE.Object3D | null | undefined> = [
      this.bonesByName.pelvis ?? this.activeRoot,
      this.bonesByName.head,
      this.bonesByName.upper_arm_l,
      this.bonesByName.upper_arm_r,
      this.bonesByName.thigh_l,
      this.bonesByName.thigh_r,
      this.bonesByName.ear_l ?? this.bonesByName.fx_ear_l,
      this.bonesByName.ear_r ?? this.bonesByName.fx_ear_r,
      this.bonesByName.tail_01 ?? this.bonesByName.fx_tail_1,
      this.namedNodes.LeftEye,
      this.namedNodes.RightEye,
    ];
    for (const obj of candidates) {
      if (!obj || this.restPoses.has(obj)) continue;
      this.restPoses.set(obj, {
        pos: obj.position.clone(),
        quat: obj.quaternion.clone(),
        scale: obj.scale.clone(),
      });
    }
  }

  private attachStaticFacialDetails(root: THREE.Object3D): void {
    const isOriginalSdf =
      this.speciesId === 'bo' ||
      this.speciesId === 'miu' ||
      this.speciesId === 'mochi' ||
      this.speciesId === 'bep' ||
      this.speciesId === 'com' ||
      this.speciesId === 'bong' ||
      this.speciesId === 'hatde' ||
      this.speciesId === 'bu';
    if (!isOriginalSdf) return;

    // Offset matches LEG_EXTEND (+0.14m) applied when lengthening the 8 original SDF plushies in Blender 5.3
    const legLiftY = this.skinnedMeshes.length > 0 ? 0.14 : 0;

    const smileMat = new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.55, metalness: 0.0, envMapIntensity: 0.0 });
    this.ownedMaterials.push(smileMat);

    if (this.speciesId === 'com') {
      const frogPoints: THREE.Vector3[] = [];
      for (let i = 0; i <= 12; i += 1) {
        const f = i / 12;
        const fx = -0.15 + f * 0.30;
        const fy = 0.86 - Math.sin(f * Math.PI) * 0.045;
        const p = projectPointOntoSpeciesSurface(this.speciesId, fx, fy, 0.43, 0.006);
        frogPoints.push(new THREE.Vector3(p[0], p[1] + legLiftY, p[2]));
      }
      const frogGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(frogPoints), 20, 0.010, 8, false);
      this.ownedGeometries.push(frogGeo);
      root.add(new THREE.Mesh(frogGeo, smileMat));
    } else if (this.speciesId !== 'bep') {
      const mouthY = this.speciesId === 'hatde' ? 0.90 : 0.883;
      const mouthZ = this.speciesId === 'hatde' ? 0.52 : 0.50;
      ([-1, 1] as const).forEach((side) => {
        const p0 = projectPointOntoSpeciesSurface(this.speciesId, 0, mouthY, mouthZ, 0.005);
        const p1 = projectPointOntoSpeciesSurface(this.speciesId, side * 0.025, mouthY - 0.015, mouthZ, 0.005);
        const p2 = projectPointOntoSpeciesSurface(this.speciesId, side * 0.050, mouthY + 0.002, mouthZ - 0.01, 0.005);
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(p0[0], p0[1] + legLiftY, p0[2]),
          new THREE.Vector3(p1[0], p1[1] + legLiftY, p1[2]),
          new THREE.Vector3(p2[0], p2[1] + legLiftY, p2[2]),
        ]);
        const tubeGeo = new THREE.TubeGeometry(curve, 12, 0.007, 8, false);
        this.ownedGeometries.push(tubeGeo);
        root.add(new THREE.Mesh(tubeGeo, smileMat));
      });
    }

    if (this.speciesId === 'mochi') {
      const toothMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, envMapIntensity: 0.0 });
      const toothGeo = new THREE.BoxGeometry(0.036, 0.034, 0.016);
      this.ownedMaterials.push(toothMat);
      this.ownedGeometries.push(toothGeo);
      const tp = projectPointOntoSpeciesSurface(this.speciesId, 0, 0.855, 0.49, 0.004);
      const tooth = new THREE.Mesh(toothGeo, toothMat);
      tooth.position.set(tp[0], tp[1] + legLiftY, tp[2]);
      root.add(tooth);
    } else if (this.speciesId === 'bu') {
      const fangMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, envMapIntensity: 0.0 });
      const fangGeo = new THREE.ConeGeometry(0.024, 0.055, 10);
      fangGeo.rotateX(Math.PI);
      this.ownedMaterials.push(fangMat);
      this.ownedGeometries.push(fangGeo);
      ([-1, 1] as const).forEach((side) => {
        const fp = projectPointOntoSpeciesSurface(this.speciesId, side * 0.07, 0.865, 0.49, 0.010);
        const fang = new THREE.Mesh(fangGeo, fangMat);
        fang.position.set(...fp);
        root.add(fang);
      });
    }

    // Add X-eye cross overlays for hit/stun expressions on static 9189916 GLB eyes
    const xMat = new THREE.MeshBasicMaterial({ color: 0x1e0e08 });
    const barGeo = new THREE.BoxGeometry(0.09, 0.02, 0.016);
    this.ownedMaterials.push(xMat);
    this.ownedGeometries.push(barGeo);
    [this.namedNodes.LeftEye, this.namedNodes.RightEye].forEach((eye) => {
      if (!eye) return;
      eye.children.forEach((ch) => this.eyeDetailNodes.push(ch));
      const xGrp = new THREE.Group();
      xGrp.position.set(0, 0, 0.042);
      xGrp.visible = false;
      const b1 = new THREE.Mesh(barGeo, xMat);
      b1.rotation.z = Math.PI / 4;
      const b2 = new THREE.Mesh(barGeo, xMat);
      b2.rotation.z = -Math.PI / 4;
      xGrp.add(b1, b2);
      eye.add(xGrp);
      this.xEyeGroups.push(xGrp);
    });
  }

  private applyStaticEyeExpressions(weights: Record<string, number>): void {
    if (this.skinnedMeshes.length > 0) return;
    const isX = (weights.eyes_x ?? 0) > 0.5;
    const isHappyOrBlink = !isX && ((weights.eyes_happy ?? 0) > 0.5 || (weights.blink ?? 0) > 0.5);
    for (const xGrp of this.xEyeGroups) {
      xGrp.visible = isX;
    }
    for (const detail of this.eyeDetailNodes) {
      detail.visible = !isX;
    }
    const targetScaleY = isX ? 0.55 : isHappyOrBlink ? 0.14 : 1.0;
    [this.namedNodes.LeftEye, this.namedNodes.RightEye].forEach((eye) => {
      if (!eye) return;
      const rest = this.restPoses.get(eye);
      const baseY = rest ? rest.scale.y : 1.0;
      eye.scale.y = baseY * targetScaleY;
    });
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
    this.accessoryGroup.clear();
    if (this.activeAccessoryProp) { this.activeAccessoryProp.group.removeFromParent(); this.activeAccessoryProp.dispose(); this.activeAccessoryProp = null; }
  }

  private attachAccessoryToSocket(accessory: string): void {
    this.detachAccessory();
    if (!accessory || accessory === 'none') return;
    const socketName: RigSocketName | null = resolveAccessorySocket(accessory);
    if (socketName && this.bonesByName[socketName]) {
      this.cancelAccessoryLoad = instantiateAccessoryProp(accessory, (instance) => {
        const sock = this.bonesByName[socketName];
        if (this.disposed || this.currentAccessory !== accessory || !sock) { instance.dispose(); return; }
        this.activeAccessoryProp = instance;
        sock.add(instance.group);
      });
      return;
    }
    if (this.activeRoot && this.skinnedMeshes.length === 0) {
      const spec = SPECIES_VISUAL_DEFAULTS[this.speciesId];
      const activeHex = this.customColor ?? this.baseHex;
      populateSculptedAccessoryGroup(
        this.accessoryGroup,
        accessory,
        this.speciesId,
        spec,
        activeHex,
        this.ownedGeometries,
        this.ownedMaterials,
      );
    }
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
