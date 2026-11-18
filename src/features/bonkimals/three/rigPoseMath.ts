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

export interface FacialMorphInput {
  actionState: string;
  timeSec: number;
  squashY?: number;
  dizzy?: number;
  reducedMotion?: boolean;
}

const LEGACY_6_BONE_TARGETS: readonly Tier1BoneName[] = [
  'pelvis',
  'head',
  'upper_arm_l',
  'upper_arm_r',
  'thigh_l',
  'thigh_r',
];

const tmpWorldQuats: THREE.Quaternion[] = Array.from({ length: 12 }, () => new THREE.Quaternion());
const tmpInvParent = new THREE.Quaternion();
const tmpLocalQ = new THREE.Quaternion();
const tmpInvRoot = new THREE.Quaternion();

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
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
    actionState === 'ragdoll' ||
    actionState === 'tumbling' ||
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
  return 1.0 - muscle;
}

export function blendTier1RigPoses(
  bonesByName: Partial<Record<string, THREE.Object3D>>,
  rigPoses: ReadonlyArray<readonly [number, number, number, number]>,
  rootQuat: THREE.Quaternion,
  physicsWeight: number,
): void {
  const w = clamp01(physicsWeight);
  if (w <= 0.001 || rigPoses.length < 6) return;

  tmpInvRoot.copy(rootQuat).invert();

  if (rigPoses.length >= 12) {
    for (let i = 0; i < 12; i += 1) {
      const q = rigPoses[i];
      tmpWorldQuats[i].set(q[0], q[1], q[2], q[3]).normalize();
    }
    for (let i = 0; i < 12; i += 1) {
      const bone = bonesByName[TIER1_BONE_NAMES[i]];
      if (!bone) continue;
      const parentIdx = TIER1_PARENT_INDEX[i];
      if (parentIdx < 0) {
        tmpLocalQ.copy(tmpInvRoot).multiply(tmpWorldQuats[i]);
      } else {
        tmpInvParent.copy(tmpWorldQuats[parentIdx]).invert();
        tmpLocalQ.copy(tmpInvParent).multiply(tmpWorldQuats[i]);
      }
      if (w >= 0.995) {
        bone.quaternion.copy(tmpLocalQ);
      } else {
        bone.quaternion.slerp(tmpLocalQ, w);
      }
    }
    return;
  }

  // Legacy 6-bone compatibility [torso, head, left_arm, right_arm, left_foot, right_foot]
  const torsoWorld = tmpWorldQuats[0].set(
    rigPoses[0][0],
    rigPoses[0][1],
    rigPoses[0][2],
    rigPoses[0][3],
  ).normalize();
  const invTorso = tmpInvParent.copy(torsoWorld).invert();

  for (let i = 0; i < 6; i += 1) {
    const bone = bonesByName[LEGACY_6_BONE_TARGETS[i]];
    if (!bone) continue;
    const raw = rigPoses[i];
    const wq = tmpWorldQuats[1].set(raw[0], raw[1], raw[2], raw[3]).normalize();
    if (i === 0) {
      tmpLocalQ.copy(tmpInvRoot).multiply(wq);
    } else {
      tmpLocalQ.copy(invTorso).multiply(wq);
    }
    if (w >= 0.995) {
      bone.quaternion.copy(tmpLocalQ);
    } else {
      bone.quaternion.slerp(tmpLocalQ, w);
    }
  }
}

export function computeFacialMorphWeights(input: FacialMorphInput): MorphWeightsMap {
  const { actionState, timeSec, squashY = 1.0, dizzy = 0, reducedMotion = false } = input;
  const st = actionState || 'idle';

  const periodicBlink = !reducedMotion && (timeSec % 3.4) > 3.24 ? 1.0 : 0.0;
  const isKo = st === 'stunned' || st === 'ragdoll' || st === 'tumbling' || st === 'ko_sleep' || st === 'eliminated';
  const isHappy = st === 'celebrate' || st === 'victory' || st.startsWith('celebrate_') || st.startsWith('emote_');
  const isOuch = isKo || st === 'ledge_hanging' || st === 'headbutt' || st === 'dropkick';
  const isOpen =
    st === 'slapping' ||
    st === 'slap' ||
    st === 'throwing' ||
    st === 'ghost' ||
    st === 'skill' ||
    st === 'dashing' ||
    isHappy;

  const dizzyRatio = clamp01(dizzy / 100);
  const eyesX = isKo ? Math.max(0.88, dizzyRatio) : dizzyRatio > 0.65 ? (dizzyRatio - 0.65) * 2.5 : 0;
  const eyesHappy = !isKo && isHappy ? 1.0 : 0.0;
  const blink = eyesX > 0.25 || eyesHappy > 0.25 ? 0.0 : periodicBlink;

  const squash = clamp01((1.0 - squashY) * 3.4);
  const stretch = clamp01((squashY - 1.0) * 3.4);

  return {
    blink: clamp01(blink),
    eyes_x: clamp01(eyesX),
    eyes_happy: clamp01(eyesHappy),
    mouth_open: clamp01(isOpen && !isOuch ? 0.68 : 0.0),
    mouth_ouch: clamp01(isOuch ? 0.78 : 0.0),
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
  // Ignore targets strictly behind the character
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
    case 'dashing':
    case 'dash':
      return { clipName: 'sprint', loop: true };
    case 'running':
    case 'run':
      return { clipName: speed > 2.4 ? 'sprint' : 'run', loop: true };
    case 'walking':
    case 'walk':
      return { clipName: 'walk', loop: true };
    case 'jumping':
    case 'jump':
      return { clipName: 'jump_air', loop: true };
    case 'land':
      return { clipName: 'land', loop: false };
    case 'slapping':
    case 'slap':
    case 'bump':
      return { clipName: 'punch_r', loop: false };
    case 'charged_slap':
    case 'charge_punch':
      return { clipName: 'charge_punch', loop: false };
    case 'kick':
      return { clipName: 'kick', loop: false };
    case 'headbutt':
      return { clipName: 'headbutt', loop: false };
    case 'dropkick':
      return { clipName: 'dropkick', loop: false };
    case 'wake_up':
    case 'wake_up_other':
      return { clipName: 'wake_up_other', loop: false };
    case 'grab_left':
      return { clipName: 'grab_reach_l', loop: true };
    case 'grabbing':
    case 'grab':
      return { clipName: 'grab_reach_r', loop: true };
    case 'carry':
    case 'carry_overhead':
      return { clipName: 'carry_overhead', loop: true };
    case 'throwing':
    case 'throw':
      return { clipName: 'throw', loop: false };
    case 'ledge_hanging':
    case 'ledge_hang':
    case 'hang':
      return { clipName: 'hang', loop: true };
    case 'ledge_climbing':
    case 'ledge_climb':
    case 'climb':
      return { clipName: 'climb', loop: false };
    case 'stunned':
    case 'stunned_loop':
      return { clipName: 'stunned_loop', loop: true };
    case 'ragdoll':
    case 'tumbling':
    case 'ko_sleep':
      return { clipName: 'ko_sleep', loop: true };
    case 'recovering':
    case 'recover':
      return { clipName: 'get_up_front', loop: false };
    case 'ghost':
    case 'eliminated':
      return { clipName: 'ghost_float', loop: true };
    case 'celebrate':
    case 'victory':
      return { clipName: 'celebrate_1', loop: true };
    case 'skill':
      return { clipName: `skill_${speciesId}`, loop: false };
    default:
      if (speed > 2.2) return { clipName: 'sprint', loop: true };
      if (speed > 1.1) return { clipName: 'run', loop: true };
      if (speed > 0.15) return { clipName: 'walk', loop: true };
      return { clipName: 'idle', loop: true };
  }
}
