import * as THREE from 'three';

export const TIER1_BONE_NAMES = [
  'pelvis',
  'spine',
  'chest',
  'head',
  'upper_arm_l',
  'forearm_l',
  'upper_arm_r',
  'forearm_r',
  'thigh_l',
  'shin_l',
  'thigh_r',
  'shin_r',
] as const;

export type Tier1BoneName = (typeof TIER1_BONE_NAMES)[number];

/** Parent index in TIER1_BONE_NAMES (-1 = character root group). */
export const TIER1_PARENT_INDEX: readonly number[] = [-1, 0, 1, 2, 2, 4, 2, 6, 0, 8, 0, 10];

/** Canonical 28-bone rig matching `bm_protocol::RIG_BONE_NAMES` (indices 0..27). */
export const RIG28_BONE_NAMES = [
  'pelvis',      // 0
  'spine_01',    // 1
  'spine_02',    // 2
  'spine_03',    // 3
  'neck',        // 4
  'head',        // 5
  'clavicle_l',  // 6
  'upper_arm_l', // 7
  'forearm_l',   // 8
  'hand_l',      // 9
  'clavicle_r',  // 10
  'upper_arm_r', // 11
  'forearm_r',   // 12
  'hand_r',      // 13
  'thigh_l',     // 14
  'shin_l',      // 15
  'foot_l',      // 16
  'toe_l',       // 17
  'thigh_r',     // 18
  'shin_r',      // 19
  'foot_r',      // 20
  'toe_r',       // 21
  'tail_01',     // 22
  'tail_02',     // 23
  'ear_l',       // 24
  'ear_r',       // 25
  'reserved_26', // 26
  'reserved_27', // 27
] as const;

export type Rig28BoneName = (typeof RIG28_BONE_NAMES)[number];

/** Parent index in RIG28_BONE_NAMES (-1 = character root group). */
export const RIG28_PARENT_INDEX: readonly number[] = [
  -1, // 0: pelvis
  0,  // 1: spine_01
  1,  // 2: spine_02
  2,  // 3: spine_03
  3,  // 4: neck
  4,  // 5: head
  3,  // 6: clavicle_l
  6,  // 7: upper_arm_l
  7,  // 8: forearm_l
  8,  // 9: hand_l
  3,  // 10: clavicle_r
  10, // 11: upper_arm_r
  11, // 12: forearm_r
  12, // 13: hand_r
  0,  // 14: thigh_l
  14, // 15: shin_l
  15, // 16: foot_l
  16, // 17: toe_l
  0,  // 18: thigh_r
  18, // 19: shin_r
  19, // 20: foot_r
  20, // 21: toe_r
  0,  // 22: tail_01
  22, // 23: tail_02
  5,  // 24: ear_l
  5,  // 25: ear_r
  9,  // 26: reserved_26
  13, // 27: reserved_27
];

/** Maps each TIER1_BONE_NAMES[0..11] slot to its canonical index in RIG28_BONE_NAMES[0..27]. */
export const LEGACY12_FROM_RIG28_INDEX: readonly number[] = [
  0, 1, 3, 5, 7, 8, 11, 12, 14, 15, 18, 19,
];

export const MORPH_TARGET_NAMES = [
  'blink',
  'eyes_x',
  'eyes_happy',
  'mouth_open',
  'mouth_ouch',
  'squash',
  'stretch',
] as const;

export type MorphTargetName = (typeof MORPH_TARGET_NAMES)[number];

export type MorphWeightsMap = Record<MorphTargetName, number>;

export const CANONICAL_ANIMATION_STATES = [
  'idle',
  'walk',
  'run',
  'jump_up',
  'fall',
  'land',
  'punch_l',
  'punch_r',
  'grab_l',
  'grab_r',
  'throw',
  'kick',
  'dropkick',
  'block',
  'headbutt',
  'skill',
  'hit_react',
  'stunned',
  'ko_fly',
  'win',
  'lose',
  'emote',
] as const;

export type CanonicalAnimationState = (typeof CANONICAL_ANIMATION_STATES)[number];

export interface FacialMorphInput {
  actionState: string;
  timeSec: number;
  squashY?: number;
  dizzy?: number;
  reducedMotion?: boolean;
}

export interface ProceduralRigParts {
  group: THREE.Object3D;
  torso?: THREE.Object3D | null;
  head?: THREE.Object3D | null;
  leftArm?: THREE.Object3D | null;
  rightArm?: THREE.Object3D | null;
  leftFoot?: THREE.Object3D | null;
  rightFoot?: THREE.Object3D | null;
  leftEar?: THREE.Object3D | null;
  rightEar?: THREE.Object3D | null;
  tail?: THREE.Object3D | null;
}

export interface ProceduralRestPose {
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  scale: THREE.Vector3;
}

export interface ProceduralPoseInput {
  actionState: string;
  timeSec: number;
  dt: number;
  stateElapsed: number;
  speed: number;
  vx?: number;
  vz?: number;
  vy?: number;
  yaw?: number;
  angularVel?: number;
  squashY?: number;
  dizzy?: number;
  hasActiveGlbClip?: boolean;
  reducedMotion?: boolean;
  emoteIndex?: number;
}

const LEGACY_6_BONE_TARGETS: readonly Tier1BoneName[] = [
  'pelvis',
  'head',
  'upper_arm_l',
  'upper_arm_r',
  'thigh_l',
  'thigh_r',
];

const tmpWorldQuats: THREE.Quaternion[] = Array.from({ length: 28 }, () => new THREE.Quaternion());
const tmpInvParent = new THREE.Quaternion();
const tmpLocalQ = new THREE.Quaternion();
const tmpInvRoot = new THREE.Quaternion();
const tmpParentWorldQ = new THREE.Quaternion();
const tmpComputedPool: THREE.Quaternion[] = Array.from({ length: 32 }, () => new THREE.Quaternion());
const tmpComputedWorld = new Map<THREE.Object3D, THREE.Quaternion>();

const tmpPoseEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const tmpPoseQuat = new THREE.Quaternion();
const DEFAULT_REST_POS = new THREE.Vector3(0, 0, 0);
const DEFAULT_REST_QUAT = new THREE.Quaternion();
const DEFAULT_REST_SCALE = new THREE.Vector3(1, 1, 1);

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function safeNum(v: number | undefined, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

export function selectPlushieLod(
  distanceToCamera: number,
  activeActorCount: number,
  isMobile = false,
): 0 | 1 {
  if (activeActorCount >= 8) return 1;
  if (isMobile && distanceToCamera > 9.5) return 1;
  if (distanceToCamera > 13.5) return 1;
  return 0;
}

export function computePhysicsBlendWeight(actionState: string, muscleStrength = 1.0): number {
  const muscle = clamp01(Number.isFinite(muscleStrength) ? muscleStrength : 1.0);
  if (
    actionState === 'ko_front' ||
    actionState === 'ko_back' ||
    actionState === 'ko_side' ||
    actionState === 'carried'
  ) {
    return 1.0;
  }
  if (actionState === 'carrying') {
    return clamp01(0.75 * muscle);
  }
  if (
    actionState === 'ragdoll' ||
    actionState === 'tumbling' ||
    actionState === 'ko_fly' ||
    actionState === 'ledge_hanging' ||
    actionState === 'ledge_climbing' ||
    actionState === 'ko_sleep'
  ) {
    return 1.0 - Math.min(muscle, 0.04);
  }
  if (actionState === 'stunned') {
    return 1.0 - Math.min(muscle, 0.20);
  }
  if (actionState === 'recovering') {
    return 1.0 - Math.min(muscle, 0.45);
  }
  // Party Animals active-ragdoll feel: always blend server 12-bone physics into limbs/torso
  // even when muscleStrength is 1.0 so punches, grabs, runs, and bumps carry real weight.
  if (
    actionState === 'idle' ||
    actionState === 'idle_bored' ||
    actionState === 'win' ||
    actionState === 'lose' ||
    actionState === 'celebrate' ||
    actionState === 'emote'
  ) {
    return Math.max(0.22, 1.0 - muscle);
  }
  return Math.max(0.55, 1.0 - muscle);
}

function nextComputedSlot(poolIdx: number): THREE.Quaternion {
  while (tmpComputedPool.length <= poolIdx) {
    tmpComputedPool.push(new THREE.Quaternion());
  }
  return tmpComputedPool[poolIdx];
}

function applyBoneWithBindPose(
  bone: THREE.Object3D,
  simWorldQ: THREE.Quaternion,
  fallbackParentSimWorldQ: THREE.Quaternion,
  rootQuat: THREE.Quaternion,
  w: number,
  poolIdx: number,
  restWorldQuats?: ReadonlyMap<THREE.Object3D, THREE.Quaternion>,
): number {
  const boneRest = restWorldQuats?.get(bone);
  const targetWorld = nextComputedSlot(poolIdx).copy(simWorldQ);
  if (boneRest) {
    targetWorld.multiply(boneRest);
  }
  tmpComputedWorld.set(bone, targetWorld);

  const actualParent = bone.parent;
  const computedParent = actualParent ? tmpComputedWorld.get(actualParent) : undefined;
  if (computedParent) {
    tmpParentWorldQ.copy(computedParent);
  } else if (actualParent && restWorldQuats?.has(actualParent)) {
    tmpParentWorldQ.copy(rootQuat).multiply(restWorldQuats.get(actualParent)!);
  } else {
    tmpParentWorldQ.copy(fallbackParentSimWorldQ);
  }

  tmpInvParent.copy(tmpParentWorldQ).invert();
  tmpLocalQ.copy(tmpInvParent).multiply(targetWorld);
  if (w >= 0.995) {
    bone.quaternion.copy(tmpLocalQ);
  } else {
    bone.quaternion.slerp(tmpLocalQ, w);
  }
  return poolIdx + 1;
}

export function blendTier1RigPoses(
  bonesByName: Partial<Record<string, THREE.Object3D>>,
  rigPoses: ReadonlyArray<readonly [number, number, number, number]>,
  rootQuat: THREE.Quaternion,
  physicsWeight: number,
  restWorldQuats?: ReadonlyMap<THREE.Object3D, THREE.Quaternion>,
): void {
  const w = clamp01(physicsWeight);
  if (w <= 0.001 || rigPoses.length < 6) return;

  tmpComputedWorld.clear();
  tmpInvRoot.copy(rootQuat).invert();
  let poolIdx = 0;

  if (rigPoses.length >= 28) {
    const isRig28 = Boolean(bonesByName.spine_01);
    for (let i = 0; i < 28; i += 1) {
      const q = rigPoses[i];
      tmpWorldQuats[i].set(q[0], q[1], q[2], q[3]).normalize();
    }
    if (isRig28) {
      for (let i = 0; i < 28; i += 1) {
        const bone = bonesByName[RIG28_BONE_NAMES[i]];
        if (!bone) continue;
        const parentIdx = RIG28_PARENT_INDEX[i];
        const fallbackParent = parentIdx < 0 ? rootQuat : tmpWorldQuats[parentIdx];
        poolIdx = applyBoneWithBindPose(
          bone,
          tmpWorldQuats[i],
          fallbackParent,
          rootQuat,
          w,
          poolIdx,
          restWorldQuats,
        );
      }
      return;
    }

    for (let i = 0; i < 12; i += 1) {
      const bone = bonesByName[TIER1_BONE_NAMES[i]];
      if (!bone) continue;
      const rig28Idx = LEGACY12_FROM_RIG28_INDEX[i];
      const parentTier1Idx = TIER1_PARENT_INDEX[i];
      const fallbackParent =
        parentTier1Idx < 0 ? rootQuat : tmpWorldQuats[LEGACY12_FROM_RIG28_INDEX[parentTier1Idx]];
      poolIdx = applyBoneWithBindPose(
        bone,
        tmpWorldQuats[rig28Idx],
        fallbackParent,
        rootQuat,
        w,
        poolIdx,
        restWorldQuats,
      );
    }
    const EXTREMITY_RIG28_LINKS: ReadonlyArray<readonly [string, number, number]> = [
      ['socket_hand_l', 9, 8],
      ['socket_hand_r', 13, 12],
      ['fx_foot_l', 16, 15],
      ['fx_foot_r', 20, 19],
      ['fx_tail_1', 22, 0],
      ['fx_tail_2', 23, 22],
      ['fx_ear_l', 24, 5],
      ['fx_ear_r', 25, 5],
    ];
    for (const [boneName, rig28Idx, parentRig28Idx] of EXTREMITY_RIG28_LINKS) {
      const bone = bonesByName[boneName];
      if (!bone) continue;
      poolIdx = applyBoneWithBindPose(
        bone,
        tmpWorldQuats[rig28Idx],
        tmpWorldQuats[parentRig28Idx],
        rootQuat,
        w,
        poolIdx,
        restWorldQuats,
      );
    }
    return;
  }

  if (rigPoses.length >= 12) {
    const isRig28 = Boolean(bonesByName.spine_01);
    for (let i = 0; i < 12; i += 1) {
      const q = rigPoses[i];
      tmpWorldQuats[i].set(q[0], q[1], q[2], q[3]).normalize();
    }
    for (let i = 0; i < 12; i += 1) {
      const targetName = isRig28
        ? RIG28_BONE_NAMES[LEGACY12_FROM_RIG28_INDEX[i]]
        : TIER1_BONE_NAMES[i];
      const bone = bonesByName[targetName];
      if (!bone) continue;
      const parentIdx = TIER1_PARENT_INDEX[i];
      const fallbackParent = parentIdx < 0 ? rootQuat : tmpWorldQuats[parentIdx];
      poolIdx = applyBoneWithBindPose(
        bone,
        tmpWorldQuats[i],
        fallbackParent,
        rootQuat,
        w,
        poolIdx,
        restWorldQuats,
      );
    }
    return;
  }

  // Legacy 6-bone compatibility [torso, head, left_arm, right_arm, left_foot, right_foot]
  const torsoWorld = tmpWorldQuats[0]
    .set(rigPoses[0][0], rigPoses[0][1], rigPoses[0][2], rigPoses[0][3])
    .normalize();

  for (let i = 0; i < 6; i += 1) {
    const bone = bonesByName[LEGACY_6_BONE_TARGETS[i]];
    if (!bone) continue;
    const raw = rigPoses[i];
    const wq = tmpWorldQuats[1].set(raw[0], raw[1], raw[2], raw[3]).normalize();
    const fallbackParent = i === 0 ? rootQuat : torsoWorld;
    poolIdx = applyBoneWithBindPose(
      bone,
      wq,
      fallbackParent,
      rootQuat,
      w,
      poolIdx,
      restWorldQuats,
    );
  }
}

export function computeFacialMorphWeights(input: FacialMorphInput): MorphWeightsMap {
  const { actionState, timeSec, squashY = 1.0, dizzy = 0, reducedMotion = false } = input;
  const st = actionState || 'idle';

  const periodicBlink = !reducedMotion && (timeSec % 3.4) > 3.24 ? 1.0 : 0.0;
  const isKoDirectional =
    st === 'ko_front' ||
    st === 'ko_back' ||
    st === 'ko_side' ||
    st === 'carried' ||
    st === 'dizzy_stagger';
  const isKo =
    isKoDirectional ||
    st === 'stunned' ||
    st === 'ragdoll' ||
    st === 'tumbling' ||
    st === 'ko_sleep' ||
    st === 'ko_fly' ||
    st === 'eliminated';
  const isHappy =
    st === 'win' ||
    st === 'celebrate' ||
    st === 'victory' ||
    st === 'emote' ||
    st.startsWith('celebrate_') ||
    st.startsWith('emote_');
  const isOuch =
    isKo ||
    st === 'hit_react' ||
    st === 'lose' ||
    st === 'ledge_hanging' ||
    st === 'headbutt' ||
    st === 'dropkick' ||
    st === 'block';
  const isOpen =
    st === 'slapping' ||
    st === 'slap' ||
    st === 'punch_l' ||
    st === 'punch_r' ||
    st === 'kick' ||
    st === 'throwing' ||
    st === 'throw' ||
    st === 'ghost' ||
    st === 'skill' ||
    st === 'dashing' ||
    st === 'jump_up' ||
    isHappy;

  const dizzyRatio = clamp01(dizzy / 100);
  const eyesX = isKoDirectional
    ? 1.0
    : isKo
      ? Math.max(0.88, dizzyRatio)
      : st === 'hit_react'
        ? 0.72
        : dizzyRatio > 0.65
          ? (dizzyRatio - 0.65) * 2.5
          : 0;
  const eyesHappy = !isKo && isHappy ? 1.0 : 0.0;
  const blink = eyesX > 0.25 || eyesHappy > 0.25 ? 0.0 : periodicBlink;

  const squash = clamp01((1.0 - squashY) * 3.4);
  const stretch = clamp01((squashY - 1.0) * 3.4);

  return {
    blink: clamp01(blink),
    eyes_x: clamp01(eyesX),
    eyes_happy: clamp01(eyesHappy),
    mouth_open: clamp01(isOpen && !isOuch ? 0.68 : 0.0),
    mouth_ouch: clamp01(isKoDirectional ? 0.85 : isOuch ? 0.78 : 0.0),
    squash,
    stretch,
  };
}

export function computeEyeLookAtAngles(
  selfPos: { x: number; y: number; z: number },
  selfYaw: number,
  targetPos: { x: number; y: number; z: number } | null | undefined,
  maxDistance = 5.5,
): { yaw: number; pitch: number } {
  if (!targetPos) return { yaw: 0, pitch: 0 };
  const dx = targetPos.x - selfPos.x;
  const dy = targetPos.y - selfPos.y;
  const dz = targetPos.z - selfPos.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 0.05 || dist > maxDistance) return { yaw: 0, pitch: 0 };

  const targetYaw = Math.atan2(dx, dz);
  let relYaw = ((targetYaw - selfYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (relYaw < -Math.PI) relYaw += Math.PI * 2;
  if (Math.abs(relYaw) > Math.PI * 0.68) return { yaw: 0, pitch: 0 };

  const horizDist = Math.max(0.1, Math.hypot(dx, dz));
  const rawPitch = -Math.atan2(dy, horizDist);

  return {
    yaw: Math.max(-0.36, Math.min(0.36, relYaw * 0.55)),
    pitch: Math.max(-0.22, Math.min(0.22, rawPitch * 0.5)),
  };
}

export function resolveClipNameForAction(
  actionState: string,
  speciesId: string,
  speed: number,
  emoteIndex = 0,
): { clipName: string; loop: boolean } {
  if (emoteIndex >= 1 && emoteIndex <= 6) {
    return { clipName: `emote_${emoteIndex}`, loop: emoteIndex === 2 || emoteIndex === 3 };
  }
  switch (actionState) {
    case 'emote':
      return { clipName: 'emote_1', loop: true };
    case 'dashing':
    case 'dash':
      return { clipName: 'sprint', loop: true };
    case 'running':
    case 'run':
      return { clipName: speed > 2.4 ? 'sprint' : 'run', loop: true };
    case 'walking':
    case 'walk':
      return { clipName: 'walk', loop: true };
    case 'jump_up':
    case 'jumping':
    case 'jump':
      return { clipName: 'jump_up', loop: false };
    case 'fall':
    case 'jump_air':
      return { clipName: 'fall', loop: true };
    case 'land':
      return { clipName: 'land', loop: false };
    case 'punch_l':
      return { clipName: 'punch_l', loop: false };
    case 'punch_r':
    case 'slapping':
    case 'slap':
    case 'bump':
      return { clipName: 'punch_r', loop: false };
    case 'charged_slap':
    case 'charge_punch':
      return { clipName: 'charge_punch', loop: false };
    case 'kick':
      return { clipName: 'kick', loop: false };
    case 'block':
    case 'guard':
      return { clipName: 'block', loop: true };
    case 'headbutt':
      return { clipName: 'headbutt', loop: false };
    case 'dropkick':
      return { clipName: 'dropkick', loop: false };
    case 'wake_up':
    case 'wake_up_other':
      return { clipName: 'wake_up_other', loop: false };
    case 'grab_l':
    case 'grab_left':
      return { clipName: 'grab_l', loop: true };
    case 'grab_r':
    case 'grab_right':
    case 'grabbing':
    case 'grab':
      return { clipName: 'grab_r', loop: true };
    case 'carry':
    case 'carrying':
    case 'carry_overhead':
      return { clipName: 'carry_overhead', loop: true };
    case 'carried':
      return { clipName: 'stunned_loop', loop: true };
    case 'crouching':
      return { clipName: 'idle_bored', loop: true };
    case 'throwing':
    case 'throw':
      return { clipName: 'throw', loop: false };
    case 'ledge_hanging':
    case 'ledge_hang':
    case 'ledge_grab':
    case 'hang':
      return { clipName: 'hang', loop: true };
    case 'ledge_climbing':
    case 'ledge_climb':
    case 'climbing':
    case 'climb':
      return { clipName: 'climb', loop: false };
    case 'hit_react':
      return { clipName: 'hit_react', loop: false };
    case 'stunned':
    case 'stunned_loop':
      return { clipName: 'stunned_loop', loop: true };
    case 'ko_fly':
      return { clipName: 'ko_fly', loop: true };
    case 'ragdoll':
    case 'tumbling':
    case 'ko_sleep':
    case 'ko_front':
    case 'ko_back':
    case 'ko_side':
      return { clipName: 'ko_sleep', loop: true };
    case 'recovering':
    case 'recover':
      return { clipName: 'get_up_front', loop: false };
    case 'get_up_back':
      return { clipName: 'get_up_back', loop: false };
    case 'ghost':
    case 'eliminated':
      return { clipName: 'ghost_float', loop: true };
    case 'win':
    case 'celebrate':
    case 'victory':
      return { clipName: 'win', loop: true };
    case 'lose':
    case 'defeat':
      return { clipName: 'lose', loop: true };
    case 'skill':
      return { clipName: `skill_${speciesId}`, loop: false };
    case 'skill_windup':
      return { clipName: `skill_${speciesId}`, loop: false };
    case 'ultimate_windup':
      return { clipName: `skill_${speciesId}`, loop: false };
    case 'ultimate':
      return { clipName: `skill_${speciesId}`, loop: false };
    case 'hit_light':
      return { clipName: 'hit_react', loop: false };
    case 'hit_heavy':
      return { clipName: 'hit_react', loop: false };
    case 'dizzy_stagger':
      return { clipName: 'stunned_loop', loop: true };
    case 'roll_dodge':
      return { clipName: 'dropkick', loop: false };
    default:
      if (speed > 2.2) return { clipName: 'sprint', loop: true };
      if (speed > 1.1) return { clipName: 'run', loop: true };
      if (speed > 0.15) return { clipName: 'walk', loop: true };
      return { clipName: 'idle', loop: true };
  }
}

function normalizeProceduralState(raw: string, speed: number): string {
  const st = (raw || '').toLowerCase();
  if (!st || st === 'idle') {
    if (speed > 1.6) return 'run';
    if (speed > 0.15) return 'walk';
    return 'idle';
  }
  switch (st) {
    case 'walking':
      return 'walk';
    case 'running':
    case 'dashing':
    case 'dash':
      return 'run';
    case 'jumping':
    case 'jump':
      return 'jump_up';
    case 'jump_air':
      return 'fall';
    case 'slapping':
    case 'slap':
    case 'bump':
    case 'charged_slap':
    case 'charge_punch':
      return 'punch_r';
    case 'grab_left':
      return 'grab_l';
    case 'grab_right':
    case 'grabbing':
    case 'grab':
    case 'carry':
    case 'carry_overhead':
      return 'grab_r';
    case 'throwing':
      return 'throw';
    case 'guard':
      return 'block';
    case 'celebrate':
    case 'victory':
      return 'win';
    case 'defeat':
      return 'lose';
    case 'tumbling':
      return 'ko_fly';
    case 'stunned_loop':
      return 'stunned';
    case 'ko_sleep':
      return 'ragdoll';
    case 'eliminated':
      return 'ghost';
    default:
      return st;
  }
}

function getRest(
  obj: THREE.Object3D,
  restPoses: Map<THREE.Object3D, ProceduralRestPose>,
): ProceduralRestPose {
  return restPoses.get(obj) ?? {
    pos: DEFAULT_REST_POS,
    quat: DEFAULT_REST_QUAT,
    scale: DEFAULT_REST_SCALE,
  };
}

const tmpSmoothQuat = new THREE.Quaternion();
const tmpSmoothPos = new THREE.Vector3();
const tmpSmoothScale = new THREE.Vector3();

function applyPartPose(
  part: THREE.Object3D | null | undefined,
  restPoses: Map<THREE.Object3D, ProceduralRestPose>,
  dx: number,
  dy: number,
  dz: number,
  rx: number,
  ry: number,
  rz: number,
  sx: number,
  sy: number,
  sz: number,
  preserveRootPositionAndYaw = false,
  smoothAlpha = 1.0,
): void {
  if (!part) return;
  const rest = getRest(part, restPoses);
  const fdx = safeNum(dx);
  const fdy = safeNum(dy);
  const fdz = safeNum(dz);
  const frx = safeNum(rx);
  const fry = safeNum(ry);
  const frz = safeNum(rz);
  const fsx = Math.max(0.25, Math.min(2.5, safeNum(sx, 1)));
  const fsy = Math.max(0.25, Math.min(2.5, safeNum(sy, 1)));
  const fsz = Math.max(0.25, Math.min(2.5, safeNum(sz, 1)));

  if (!preserveRootPositionAndYaw) {
    tmpSmoothPos.set(rest.pos.x + fdx, rest.pos.y + fdy, rest.pos.z + fdz);
    tmpPoseEuler.set(frx, fry, frz, 'YXZ');
    tmpPoseQuat.setFromEuler(tmpPoseEuler);
    tmpSmoothQuat.copy(rest.quat).multiply(tmpPoseQuat);
    tmpSmoothScale.set(rest.scale.x * fsx, rest.scale.y * fsy, rest.scale.z * fsz);
    part.position.copy(tmpSmoothPos);
    part.scale.copy(tmpSmoothScale);
    if (smoothAlpha >= 0.999) {
      part.quaternion.copy(tmpSmoothQuat);
    } else {
      part.quaternion.slerp(tmpSmoothQuat, smoothAlpha);
    }
  } else {
    // External owners (StageActorManager / BonkimalsStage / Plushie360Preview3D) own group.position,
    // group.rotation.y, and group.scale — only apply pitch/roll tilt if torso falls back to group.
    part.rotation.x += (frx - part.rotation.x) * smoothAlpha;
    part.rotation.z += (frz - part.rotation.z) * smoothAlpha;
  }
}

/**
 * Shared procedural pose generator for Party-Animals-style plushie motion.
 * Works cleanly on both static `9189916` sculpted GLBs (group + torso + head)
 * and articulated rigs (with optional arms, feet, ears, tail).
 */
export function applyProceduralActionPose(
  parts: ProceduralRigParts,
  restPoses: Map<THREE.Object3D, ProceduralRestPose>,
  input: ProceduralPoseInput,
): void {
  const t = safeNum(input.timeSec);
  const elapsed = Math.max(0, safeNum(input.stateElapsed));
  const speed = Math.max(0, safeNum(input.speed));
  const extSquashY = Math.max(0.55, Math.min(1.5, safeNum(input.squashY, 1)));
  const reduced = input.reducedMotion === true;
  const hasClip = input.hasActiveGlbClip === true;
  // Party Animals Layered Physics: Core leans, bobblehead, and squash/stretch retain high physical weight on top of skeletal clips
  const ampTorsoLean = hasClip ? 0.85 : 1.0;
  const ampTorsoPos = hasClip ? 0.65 : 1.0;
  const ampHead = hasClip ? 0.90 : 1.0;
  const ampLimbs = hasClip ? 0.55 : 1.0;
  const ampSquash = hasClip ? 0.85 : 1.0;

  const bodyNode = parts.torso ?? parts.group;
  const bodyIsGroup = bodyNode === parts.group;
  const headNode = parts.head && parts.head !== bodyNode ? parts.head : null;

  if (reduced) {
    applyPartPose(bodyNode, restPoses, 0, 0, 0, 0, 0, 0, 1, extSquashY, 1, bodyIsGroup);
    applyPartPose(headNode, restPoses, 0, 0, 0, 0, 0, 0, 1, 1, 1);
    applyPartPose(parts.leftArm, restPoses, 0, 0, 0, 0, 0, 0, 1, 1, 1);
    applyPartPose(parts.rightArm, restPoses, 0, 0, 0, 0, 0, 0, 1, 1, 1);
    applyPartPose(parts.leftFoot, restPoses, 0, 0, 0, 0, 0, 0, 1, 1, 1);
    applyPartPose(parts.rightFoot, restPoses, 0, 0, 0, 0, 0, 0, 1, 1, 1);
    applyPartPose(parts.leftEar, restPoses, 0, 0, 0, 0, 0, 0, 1, 1, 1);
    applyPartPose(parts.rightEar, restPoses, 0, 0, 0, 0, 0, 0, 1, 1, 1);
    applyPartPose(parts.tail, restPoses, 0, 0, 0, 0, 0, 0, 1, 1, 1);
    return;
  }

  const st = normalizeProceduralState(input.actionState, speed);
  const angularV = safeNum(input.angularVel);
  // Party Animals Centrifugal Roll & Inertia Tilt
  const turnTilt = Math.max(-0.35, Math.min(0.35, -angularV * 0.075));
  // Head lag counter-roll (bobblehead spring response)
  const headWobbleZ = -turnTilt * 0.72;

  // Torso offsets
  let bdx = 0;
  let bdy = 0;
  let bdz = 0;
  let brx = 0;
  let bry = 0;
  let brz = turnTilt * 0.85;
  let bsx = 1;
  let bsy = 1;
  let bsz = 1;

  // Head offsets
  let hrx = 0;
  let hry = 0;
  let hrz = headWobbleZ;

  // Limb offsets
  let larx = 0;
  let lary = 0;
  let larz = 0;
  let rarx = 0;
  let rary = 0;
  let rarz = 0;
  let lfrx = 0;
  let rfrx = 0;

  // Ear & tail offsets
  let earRx = 0;
  let earRz = 0;
  let tailRy = 0;
  let tailRx = 0;

  switch (st) {
    case 'idle': {
      const breath = Math.sin(t * 2.5);
      bdy = breath * 0.022;
      bsy = 1 + breath * 0.032;
      bsx = 1 - breath * 0.016;
      bsz = 1 - breath * 0.016;
      hrx = breath * 0.04;
      hrz = Math.sin(t * 1.3) * 0.05;
      larz = 0.08 + breath * 0.04;
      rarz = -0.08 - breath * 0.04;
      earRx = breath * 0.05;
      tailRy = Math.sin(t * 4.0) * 0.22;
      break;
    }

    case 'walk': {
      const cyc = t * 8.5;
      const swing = Math.sin(cyc);
      const bounce = Math.abs(Math.cos(cyc));
      bdy = bounce * 0.09;
      bdx = -swing * 0.045;
      brx = 0.12;
      bry = swing * 0.12;
      brz += swing * 0.20;
      bsy = 1 + (bounce - 0.5) * 0.10;
      bsx = 1 - (bounce - 0.5) * 0.05;
      bsz = bsx;
      hrx = -0.06;
      hrz += -swing * 0.16;
      larx = swing * 0.55;
      larz = 0.22;
      rarx = -swing * 0.55;
      rarz = -0.22;
      lfrx = -swing * 0.58;
      rfrx = swing * 0.58;
      earRx = -0.08 + bounce * 0.08;
      tailRy = swing * 0.42;
      break;
    }

    case 'run': {
      const cyc = t * 14.0;
      const swing = Math.sin(cyc);
      const bounce = Math.abs(Math.cos(cyc));
      const speedLean = Math.min(0.35, speed * 0.085);
      bdy = bounce * 0.15;
      bdx = -swing * 0.065;
      brx = 0.24 + speedLean;
      bry = swing * 0.18;
      brz += swing * 0.28;
      bsy = 1 + (bounce - 0.45) * 0.16;
      bsx = 1 - (bounce - 0.45) * 0.08;
      bsz = bsx;
      hrx = -0.14 - speedLean * 0.45;
      hrz += -swing * 0.22;
      larx = swing * 1.05;
      larz = 0.36 + Math.abs(swing) * 0.12;
      rarx = -swing * 1.05;
      rarz = -0.36 - Math.abs(swing) * 0.12;
      lfrx = -swing * 1.05;
      rfrx = swing * 1.05;
      earRx = -0.28 + bounce * 0.14;
      tailRy = swing * 0.62;
      tailRx = -0.22;
      break;
    }

    case 'jump_up': {
      bdy = 0.11;
      brx = -0.22;
      bsy = 1.24;
      bsx = 0.88;
      bsz = 0.88;
      hrx = -0.18;
      larx = -1.25;
      larz = 0.34;
      rarx = -1.25;
      rarz = -0.34;
      lfrx = 0.52;
      rfrx = 0.52;
      earRx = -0.32;
      tailRx = -0.35;
      break;
    }

    case 'fall': {
      const flail = Math.sin(t * 20);
      bdy = 0.05;
      brx = 0.18;
      brz += flail * 0.09;
      bsy = 1.12;
      bsx = 0.94;
      bsz = 0.94;
      hrx = 0.16;
      larx = -1.42 + flail * 0.42;
      larz = 0.52;
      rarx = -1.42 - flail * 0.42;
      rarz = -0.52;
      lfrx = flail * 0.48;
      rfrx = -flail * 0.48;
      earRx = 0.36;
      tailRx = 0.3;
      break;
    }

    case 'land': {
      const k = Math.max(0, 1 - elapsed * 4.5);
      const squash = 0.28 * (0.45 + 0.55 * k);
      bdy = -0.10 * (0.45 + 0.55 * k);
      brx = 0.16;
      bsy = 1 - squash;
      bsx = 1 + squash * 0.72;
      bsz = 1 + squash * 0.72;
      hrx = 0.14;
      larx = -0.32;
      larz = 0.58;
      rarx = -0.32;
      rarz = -0.58;
      lfrx = 0.36;
      rfrx = 0.36;
      earRx = 0.24;
      break;
    }

    case 'punch_l': {
      const snap = Math.sin(Math.min(1, elapsed / 0.18) * Math.PI * 0.85 + 0.35);
      bdz = 0.16 * snap;
      bdy = 0.04 * snap;
      brx = 0.22 * snap;
      bry = 0.62 * snap;
      brz += -0.14 * snap;
      bsx = 1.06;
      bsy = 0.94;
      bsz = 1.08;
      hry = -0.28 * snap;
      larx = -1.68 * snap;
      lary = 0.44 * snap;
      larz = -0.22;
      rarx = 0.48 * snap;
      rarz = -0.25;
      lfrx = -0.32 * snap;
      rfrx = 0.38 * snap;
      tailRy = -0.45 * snap;
      break;
    }

    case 'punch_r': {
      const snap = Math.sin(Math.min(1, elapsed / 0.18) * Math.PI * 0.85 + 0.35);
      bdz = 0.16 * snap;
      bdy = 0.04 * snap;
      brx = 0.22 * snap;
      bry = -0.62 * snap;
      brz += 0.14 * snap;
      bsx = 1.06;
      bsy = 0.94;
      bsz = 1.08;
      hry = 0.28 * snap;
      rarx = -1.68 * snap;
      rary = -0.44 * snap;
      rarz = 0.22;
      larx = 0.48 * snap;
      larz = 0.25;
      lfrx = 0.38 * snap;
      rfrx = -0.32 * snap;
      tailRy = 0.45 * snap;
      break;
    }

    case 'grab_l': {
      const walkSwing = speed > 0.15 ? Math.sin(t * 10) : 0;
      bdy = Math.abs(walkSwing) * 0.05;
      bdz = 0.08;
      brx = 0.24;
      bry = 0.22;
      brz += walkSwing * 0.09;
      larx = -1.38;
      larz = -0.16;
      rarx = -0.38 + walkSwing * 0.25;
      lfrx = -walkSwing * 0.65;
      rfrx = walkSwing * 0.65;
      tailRy = walkSwing * 0.3;
      break;
    }

    case 'grab_r': {
      const walkSwing = speed > 0.15 ? Math.sin(t * 10) : 0;
      bdy = Math.abs(walkSwing) * 0.05;
      bdz = 0.08;
      brx = 0.24;
      bry = -0.22;
      brz += walkSwing * 0.09;
      rarx = -1.38;
      rarz = 0.16;
      larx = -0.58 - walkSwing * 0.2;
      lfrx = -walkSwing * 0.65;
      rfrx = walkSwing * 0.65;
      tailRy = -walkSwing * 0.3;
      break;
    }

    case 'throw': {
      const heave = Math.sin(Math.min(1, elapsed / 0.22) * Math.PI * 0.7 + 0.4);
      bdy = 0.08 * heave;
      bdz = 0.18 * heave;
      brx = 0.46 * heave;
      bsy = 1.12;
      bsx = 0.94;
      bsz = 1.06;
      hrx = 0.20 * heave;
      larx = -1.92 * heave;
      rarx = -1.92 * heave;
      larz = 0.18;
      rarz = -0.18;
      lfrx = -0.35;
      rfrx = 0.42;
      break;
    }

    case 'kick': {
      const snap = Math.sin(Math.min(1, elapsed / 0.2) * Math.PI * 0.8 + 0.3);
      bdy = 0.06 * snap;
      brx = -0.28 * snap;
      bry = -0.26 * snap;
      brz += 0.18 * snap;
      larx = -0.25;
      larz = 0.72;
      rarx = -0.25;
      rarz = -0.72;
      rfrx = -1.48 * snap;
      lfrx = 0.24;
      break;
    }

    case 'dropkick': {
      bdy = 0.20;
      bdz = 0.22;
      brx = -0.96;
      bsy = 1.16;
      bsx = 0.90;
      bsz = 0.92;
      hrx = 0.35;
      larx = 0.78;
      larz = 0.48;
      rarx = 0.78;
      rarz = -0.48;
      lfrx = -1.36;
      rfrx = -1.36;
      earRx = -0.42;
      break;
    }

    case 'block': {
      bdy = -0.075;
      brx = 0.16;
      bsy = 0.82;
      bsx = 1.14;
      bsz = 1.12;
      hrx = 0.32;
      larx = -1.08;
      larz = -0.52;
      rarx = -1.08;
      rarz = 0.52;
      lfrx = 0.28;
      rfrx = 0.28;
      earRx = -0.36;
      break;
    }

    case 'headbutt': {
      const lunge = Math.sin(Math.min(1, elapsed / 0.2) * Math.PI * 0.8 + 0.35);
      bdz = 0.22 * lunge;
      bdy = -0.03;
      brx = 0.58 * lunge;
      bsy = 0.88;
      bsx = 1.06;
      bsz = 1.18;
      hrx = 0.48 * lunge;
      larx = 0.88 * lunge;
      larz = 0.35;
      rarx = 0.88 * lunge;
      rarz = -0.35;
      break;
    }

    case 'skill': {
      const spin = (elapsed > 0 ? elapsed : t) * 14.0 + 0.8;
      const pulse = Math.sin(t * 18) * 0.08;
      bdy = 0.14 + Math.abs(Math.sin(t * 10)) * 0.06;
      bry = spin;
      brx = 0.14;
      bsy = 1.15 + pulse;
      bsx = 0.95 - pulse * 0.5;
      bsz = 0.95 - pulse * 0.5;
      larx = -0.62;
      larz = 1.15;
      rarx = -0.62;
      rarz = -1.15;
      lfrx = 0.42;
      rfrx = -0.42;
      tailRy = Math.sin(t * 20) * 0.65;
      break;
    }

    case 'hit_react': {
      const recoil = Math.sin(Math.min(1, elapsed / 0.2) * Math.PI * 0.8 + 0.35);
      bdz = -0.16 * recoil;
      bdy = 0.04;
      brx = -0.46 * recoil;
      brz += 0.24 * recoil;
      bsy = 0.84;
      bsx = 1.15;
      bsz = 0.92;
      hrx = -0.42 * recoil;
      hrz = 0.28 * recoil;
      larx = -0.75;
      larz = 0.85;
      rarx = -0.75;
      rarz = -0.85;
      earRx = 0.38;
      break;
    }

    case 'stunned': {
      const wobble = Math.sin(t * 5.2);
      const sway = Math.cos(t * 4.4);
      bdy = -0.04;
      brx = sway * 0.18;
      brz += wobble * 0.26;
      bsy = 0.92;
      bsx = 1.05;
      bsz = 1.05;
      hrx = 0.28 + sway * 0.12;
      hrz = wobble * 0.38;
      larx = 0.24;
      larz = 0.28;
      rarx = 0.24;
      rarz = -0.28;
      earRx = -0.46;
      earRz = wobble * 0.2;
      break;
    }

    case 'ko_fly': {
      const spin = t * 9.0 + 0.9;
      bdy = 0.18;
      brx = spin;
      brz += t * 6.5 + 0.7;
      bsy = 0.92;
      bsx = 1.06;
      bsz = 1.06;
      hrx = -0.35;
      larx = -1.15;
      larz = 0.98;
      rarx = -1.15;
      rarz = -0.98;
      lfrx = 0.72;
      rfrx = -0.72;
      break;
    }

    case 'ragdoll': {
      bdy = -0.18;
      brz += Math.PI * 0.44;
      brx = 0.22;
      bsy = 0.86;
      bsx = 1.10;
      bsz = 1.06;
      hrz = 0.34;
      larx = 0.3;
      larz = 0.65;
      rarx = -0.2;
      rarz = -0.45;
      lfrx = 0.4;
      rfrx = -0.25;
      break;
    }

    case 'win': {
      const hop = Math.abs(Math.sin(t * 7.5 + 0.5));
      const pump = Math.sin(t * 15);
      bdy = hop * 0.24;
      brz += Math.sin(t * 7.5) * 0.14;
      bsy = 1 + hop * 0.14;
      bsx = 1 - hop * 0.06;
      bsz = bsx;
      hrx = -0.16;
      larx = -2.2 + pump * 0.25;
      larz = 0.36;
      rarx = -2.2 - pump * 0.25;
      rarz = -0.36;
      lfrx = hop * 0.4;
      rfrx = -hop * 0.4;
      earRx = 0.22;
      tailRy = Math.sin(t * 18) * 0.62;
      break;
    }

    case 'lose': {
      const sigh = Math.sin(t * 2.2);
      bdy = -0.09 + sigh * 0.015;
      brx = 0.34;
      bsy = 0.86;
      bsx = 1.08;
      bsz = 1.06;
      hrx = 0.42;
      hry = Math.sin(t * 2.4) * 0.18;
      larx = 0.22;
      larz = 0.12;
      rarx = 0.22;
      rarz = -0.12;
      earRx = -0.56;
      break;
    }

    case 'emote': {
      const em = input.emoteIndex ?? 1;
      if (em === 2) {
        // Dance
        const beat = Math.sin(t * 9.0);
        bdy = Math.abs(beat) * 0.14;
        bry = Math.sin(t * 4.5) * 0.45;
        brz += beat * 0.22;
        larx = -1.2 + beat * 0.6;
        rarx = -1.2 - beat * 0.6;
        lfrx = beat * 0.45;
        rfrx = -beat * 0.45;
        tailRy = beat * 0.55;
      } else if (em === 3) {
        // Cheer
        const hop = Math.abs(Math.sin(t * 8.0 + 0.4));
        bdy = hop * 0.20;
        larx = -2.15;
        rarx = -2.15;
        larz = 0.32;
        rarz = -0.32;
      } else if (em === 4) {
        // Laugh
        const chuckle = Math.sin(t * 16.0);
        brx = -0.18 + chuckle * 0.14;
        bsy = 0.94 + chuckle * 0.08;
        bsx = 1.05;
        larx = -0.85;
        rarx = -0.85;
      } else if (em === 5) {
        // Bonk nod
        const nod = Math.abs(Math.sin(t * 10.0 + 0.4));
        brx = nod * 0.44;
        hrx = nod * 0.35;
      } else if (em === 6) {
        // Flex
        bsx = 1.18;
        bsy = 1.08;
        bsz = 1.12;
        larx = -0.95;
        larz = 0.82;
        rarx = -0.95;
        rarz = -0.82;
      } else {
        // Wave (default / 1)
        const wave = Math.sin(t * 13.0);
        bdy = 0.04 + Math.abs(Math.sin(t * 5.0)) * 0.04;
        brz += Math.sin(t * 5.0) * 0.14;
        rarx = -2.15;
        rarz = -0.35 + wave * 0.42;
        larz = 0.2;
        tailRy = wave * 0.35;
      }
      break;
    }

    case 'ghost': {
      const hover = Math.sin(t * 3.2);
      bdy = 0.22 + hover * 0.12;
      brx = 0.12 + hover * 0.06;
      brz += Math.cos(t * 2.4) * 0.10;
      larx = -0.92;
      rarx = -0.92;
      break;
    }

    default: {
      const breath = Math.sin(t * 2.5);
      bdy = breath * 0.02;
      bsy = 1 + breath * 0.03;
      break;
    }
  }

  // Combine external physics squashY smoothly into body scale
  const finalSy = bsy * extSquashY;
  const invSq = 1 / Math.sqrt(Math.max(0.5, extSquashY));
  const finalSx = bsx * invSq;
  const finalSz = bsz * invSq;

  // 60fps exponential slerp smoothing: silky on locomotion, extra-snappy on combat strikes
  const act = input.actionState;
  const isSnappyCombat =
    act === 'punch_l' ||
    act === 'punch_r' ||
    act === 'kick' ||
    act === 'dropkick' ||
    act === 'headbutt' ||
    act === 'throw';
  const smoothAlpha = reduced
    ? 1.0
    : isSnappyCombat
      ? 0.75
      : 1 - Math.exp(-20 * Math.min(0.05, Math.max(0.001, safeNum(input.dt, 1 / 60))));

  // Prevent procedural vertical bounce from dipping feet below the Y = 0.0 floor plane.
  const groundedSafeBdy =
    act === 'ko_fly' || act === 'ko_sleep' || act === 'stunned' || act === 'ragdoll'
      ? bdy
      : Math.max(0, bdy);

  applyPartPose(
    bodyNode,
    restPoses,
    bdx * ampTorsoPos,
    groundedSafeBdy * ampTorsoPos,
    bdz * ampTorsoPos,
    brx * ampTorsoLean,
    bry * ampTorsoLean,
    brz * ampTorsoLean,
    1 + (finalSx - 1) * ampSquash,
    1 + (finalSy - 1) * ampSquash,
    1 + (finalSz - 1) * ampSquash,
    bodyIsGroup,
    smoothAlpha,
  );

  applyPartPose(headNode, restPoses, 0, 0, 0, hrx * ampHead, hry * ampHead, hrz * ampHead, 1, 1, 1, false, smoothAlpha);
  applyPartPose(parts.leftArm, restPoses, 0, 0, 0, larx * ampLimbs, lary * ampLimbs, larz * ampLimbs, 1, 1, 1, false, smoothAlpha);
  applyPartPose(parts.rightArm, restPoses, 0, 0, 0, rarx * ampLimbs, rary * ampLimbs, rarz * ampLimbs, 1, 1, 1, false, smoothAlpha);
  applyPartPose(parts.leftFoot, restPoses, 0, 0, 0, lfrx * ampLimbs, 0, 0, 1, 1, 1, false, smoothAlpha);
  applyPartPose(parts.rightFoot, restPoses, 0, 0, 0, rfrx * ampLimbs, 0, 0, 1, 1, 1, false, smoothAlpha);
  applyPartPose(parts.leftEar, restPoses, 0, 0, 0, earRx * ampLimbs, 0, earRz * ampLimbs, 1, 1, 1, false, smoothAlpha);
  applyPartPose(parts.rightEar, restPoses, 0, 0, 0, earRx * ampLimbs, 0, -earRz * ampLimbs, 1, 1, 1, false, smoothAlpha);
  applyPartPose(parts.tail, restPoses, 0, 0, 0, tailRx * ampLimbs, tailRy * ampLimbs, 0, 1, 1, 1, false, smoothAlpha);
}

export interface TwoBoneArmIkResult {
  upperQuat: THREE.Quaternion;
  forearmQuat: THREE.Quaternion;
  elbowPos: THREE.Vector3;
  wristPos: THREE.Vector3;
}

const IK_DOWN_AXIS = new THREE.Vector3(0, -1, 0);

/**
 * Analytical law-of-cosines Two-Bone Arm Grab IK solver.
 * Solves world-space orientations for upper arm and forearm (assuming rest bone axis `-Y`)
 * so the wrist reaches `targetWorld` within `[|L1 - L2|, L1 + L2]` with the elbow bent toward `poleWorld`.
 */
export function solveTwoBoneArmIk(
  shoulderWorld: THREE.Vector3,
  upperLen: number,
  lowerLen: number,
  targetWorld: THREE.Vector3,
  poleWorld: THREE.Vector3,
): TwoBoneArmIkResult {
  const l1 = Math.max(0.01, upperLen);
  const l2 = Math.max(0.01, lowerLen);
  const toTarget = targetWorld.clone().sub(shoulderWorld);
  const rawDist = toTarget.length();

  if (!Number.isFinite(rawDist) || rawDist < 1e-4) {
    return {
      upperQuat: new THREE.Quaternion(),
      forearmQuat: new THREE.Quaternion(),
      elbowPos: shoulderWorld.clone().add(new THREE.Vector3(0, -l1, 0)),
      wristPos: shoulderWorld.clone().add(new THREE.Vector3(0, -(l1 + l2), 0)),
    };
  }

  const minReach = Math.abs(l1 - l2) + 1e-3;
  const maxReach = l1 + l2 - 1e-4;
  const d = Math.max(minReach, Math.min(maxReach, rawDist));
  const dir = toTarget.divideScalar(rawDist);

  // Law of cosines for shoulder angle alpha between dir and upper arm
  const cosAlpha = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
  const alpha = Math.acos(cosAlpha);

  // Project pole direction orthogonal to shoulder->target axis to choose elbow bend plane
  const toPole = poleWorld.clone().sub(shoulderWorld);
  const bendAxis = toPole.sub(dir.clone().multiplyScalar(toPole.dot(dir)));
  if (bendAxis.lengthSq() < 1e-6) {
    bendAxis.set(0, -1, 0);
    bendAxis.sub(dir.clone().multiplyScalar(bendAxis.dot(dir)));
    if (bendAxis.lengthSq() < 1e-6) {
      bendAxis.set(1, 0, 0);
    }
  }
  bendAxis.normalize();

  const upperDir = dir
    .clone()
    .multiplyScalar(Math.cos(alpha))
    .add(bendAxis.multiplyScalar(Math.sin(alpha)))
    .normalize();

  const elbowPos = shoulderWorld.clone().add(upperDir.clone().multiplyScalar(l1));
  const clampedTarget = shoulderWorld.clone().add(dir.clone().multiplyScalar(d));
  const lowerDir = clampedTarget.clone().sub(elbowPos).normalize();
  const wristPos = elbowPos.clone().add(lowerDir.clone().multiplyScalar(l2));

  const upperQuat = new THREE.Quaternion().setFromUnitVectors(IK_DOWN_AXIS, upperDir).normalize();
  const forearmQuat = new THREE.Quaternion().setFromUnitVectors(IK_DOWN_AXIS, lowerDir).normalize();

  return { upperQuat, forearmQuat, elbowPos, wristPos };
}

export interface TwoBoneLegIkResult {
  thighQuat: THREE.Quaternion;
  shinQuat: THREE.Quaternion;
  kneePos: THREE.Vector3;
  anklePos: THREE.Vector3;
}

/**
 * Analytical Two-Bone Leg/Foot Ground IK solver.
 * Solves world-space thigh and shin rotations so the ankle lands on `ankleTargetWorld`
 * with the knee bending forward along `forwardDirWorld`.
 */
export function solveTwoBoneLegIk(
  hipWorld: THREE.Vector3,
  thighLen: number,
  shinLen: number,
  ankleTargetWorld: THREE.Vector3,
  forwardDirWorld: THREE.Vector3,
): TwoBoneLegIkResult {
  const poleWorld = hipWorld
    .clone()
    .add(forwardDirWorld.clone().normalize().multiplyScalar(0.45))
    .add(new THREE.Vector3(0, -0.15, 0));
  const solved = solveTwoBoneArmIk(hipWorld, thighLen, shinLen, ankleTargetWorld, poleWorld);
  return {
    thighQuat: solved.upperQuat,
    shinQuat: solved.forearmQuat,
    kneePos: solved.elbowPos,
    anklePos: solved.wristPos,
  };
}
