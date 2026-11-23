import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  blendTier1RigPoses,
  computeFacialMorphWeights,
  computePhysicsBlendWeight,
  LEGACY12_FROM_RIG28_INDEX,
  resolveClipNameForAction,
  RIG28_BONE_NAMES,
  RIG28_PARENT_INDEX,
  TIER1_BONE_NAMES,
} from '../rigPoseMath';
import {
  ALL_BM_PLAYER_STATES,
  mapBmPlayerState,
} from '../../lib/snapshotToLiveFrame';

function makeDistinctQuat(index: number): [number, number, number, number] {
  const angle = 0.08 + index * 0.09;
  const axis = new THREE.Vector3(
    Math.sin(index * 1.3 + 0.5),
    Math.cos(index * 0.7 + 0.3),
    Math.sin(index * 0.4 + 1.1),
  ).normalize();
  const q = new THREE.Quaternion().setFromAxisAngle(axis, angle);
  return [q.x, q.y, q.z, q.w];
}

describe('rigPoseMath 28-bone canonical contract and 28->12 legacy adapter', () => {
  it('maps 28-bone server poses to 28-bone skeleton by canonical index', () => {
    expect(RIG28_BONE_NAMES).toHaveLength(28);
    expect(RIG28_PARENT_INDEX).toHaveLength(28);
    expect(LEGACY12_FROM_RIG28_INDEX).toEqual([0, 1, 3, 5, 7, 8, 11, 12, 14, 15, 18, 19]);

    const bones: Record<string, THREE.Bone> = {};
    for (const name of RIG28_BONE_NAMES) {
      bones[name] = new THREE.Bone();
      bones[name].name = name;
    }

    // Use identity for pelvis..neck (indices 0..4) except distinct head (5),
    // and identity for pelvis (0) so thigh_l (14) local == world!
    const poses28: Array<[number, number, number, number]> = Array.from({ length: 28 }, (_, i) =>
      i === 5 || i === 14 ? makeDistinctQuat(i) : [0, 0, 0, 1],
    );

    blendTier1RigPoses(bones, poses28, new THREE.Quaternion(), 1.0);

    const expectedHead = new THREE.Quaternion(...poses28[5]);
    const expectedThighL = new THREE.Quaternion(...poses28[14]);

    expect(bones.head.quaternion.angleTo(expectedHead)).toBeLessThan(1e-4);
    expect(bones.thigh_l.quaternion.angleTo(expectedThighL)).toBeLessThan(1e-4);
  });

  it('maps 28-bone server poses to legacy 12-bone GLB without shifting arms into legs', () => {
    const bones: Record<string, THREE.Bone> = {};
    for (const name of TIER1_BONE_NAMES) {
      bones[name] = new THREE.Bone();
      bones[name].name = name;
    }

    const poses28: Array<[number, number, number, number]> = Array.from({ length: 28 }, () => [0, 0, 0, 1]);
    // Set distinct rotations on index 3 (spine_03), index 5 (head), index 8 (forearm_l), index 14 (thigh_l)
    const qHead = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.72);
    const qForearmL = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 1.15);
    const qThighL = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.85);

    poses28[5] = [qHead.x, qHead.y, qHead.z, qHead.w];
    poses28[8] = [qForearmL.x, qForearmL.y, qForearmL.z, qForearmL.w];
    poses28[14] = [qThighL.x, qThighL.y, qThighL.z, qThighL.w];

    blendTier1RigPoses(bones, poses28, new THREE.Quaternion(), 1.0);

    // head (index 3 in 12-bone) must receive poses28[5] (NOT poses28[3])
    expect(bones.head.quaternion.angleTo(qHead)).toBeLessThan(1e-4);
    // thigh_l (index 8 in 12-bone) must receive poses28[14] (NOT poses28[8] forearm_l!)
    expect(bones.thigh_l.quaternion.angleTo(qThighL)).toBeLessThan(1e-4);
    expect(bones.thigh_l.quaternion.angleTo(qForearmL)).toBeGreaterThan(0.5);
  });

  it('preserves backward compatibility when server sends 12-bone array', () => {
    const bones: Record<string, THREE.Bone> = {};
    for (const name of TIER1_BONE_NAMES) {
      bones[name] = new THREE.Bone();
      bones[name].name = name;
    }

    const qThighL = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.6);
    const poses12: Array<[number, number, number, number]> = Array.from({ length: 12 }, (_, idx) =>
      idx === 8 ? [qThighL.x, qThighL.y, qThighL.z, qThighL.w] : [0, 0, 0, 1],
    );

    blendTier1RigPoses(bones, poses12, new THREE.Quaternion(), 1.0);
    expect(bones.thigh_l.quaternion.angleTo(qThighL)).toBeLessThan(1e-4);
  });

  it('drives Wave-5 GLB extremity bones (feet, hands, tail, ears) from 28-bone server poses', () => {
    const bones: Record<string, THREE.Bone> = {};
    for (const name of [
      ...TIER1_BONE_NAMES,
      'fx_foot_l',
      'fx_foot_r',
      'socket_hand_l',
      'socket_hand_r',
      'fx_tail_1',
      'fx_tail_2',
      'fx_ear_l',
      'fx_ear_r',
    ]) {
      bones[name] = new THREE.Bone();
      bones[name].name = name;
    }

    const poses28: Array<[number, number, number, number]> = Array.from({ length: 28 }, () => [0, 0, 0, 1]);
    const qFootL = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.55);
    const qHandR = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.65);
    const qTail1 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.45);
    const qEarL = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.4);

    poses28[16] = [qFootL.x, qFootL.y, qFootL.z, qFootL.w]; // foot_l
    poses28[13] = [qHandR.x, qHandR.y, qHandR.z, qHandR.w]; // hand_r
    poses28[22] = [qTail1.x, qTail1.y, qTail1.z, qTail1.w]; // tail_01
    poses28[24] = [qEarL.x, qEarL.y, qEarL.z, qEarL.w];     // ear_l

    blendTier1RigPoses(bones, poses28, new THREE.Quaternion(), 1.0);

    expect(bones.fx_foot_l.quaternion.angleTo(qFootL)).toBeLessThan(1e-4);
    expect(bones.socket_hand_r.quaternion.angleTo(qHandR)).toBeLessThan(1e-4);
    expect(bones.fx_tail_1.quaternion.angleTo(qTail1)).toBeLessThan(1e-4);
    expect(bones.fx_ear_l.quaternion.angleTo(qEarL)).toBeLessThan(1e-4);
  });
});

describe('Task 2: Full 23 BMPlayerState sync, directional clips, physics blend & facial morphs', () => {
  const EXPECTED_STATES = [
    'idle',
    'running',
    'jumping',
    'dashing',
    'slapping',
    'grabbing',
    'throwing',
    'tumbling',
    'ragdoll',
    'recovering',
    'stunned',
    'ledge_hanging',
    'ledge_climbing',
    'eliminated',
    'ghost',
    'crouching',
    'climbing',
    'carrying',
    'carried',
    'ko_front',
    'ko_back',
    'ko_side',
    'dizzy_stagger',
    'celebrate',
  ] as const;

  it('mapBmPlayerState preserves all 23 server states plus celebrate without falling back to idle', () => {
    for (const st of EXPECTED_STATES) {
      expect(ALL_BM_PLAYER_STATES).toContain(st);
      expect(mapBmPlayerState(st)).toBe(st);
    }
    expect(mapBmPlayerState('unknown_state')).toBe('idle');
    expect(mapBmPlayerState(undefined)).toBe('idle');
  });

  it('resolveClipNameForAction maps directional KO, get-up, carry, crouch, climb, hang, and stagger clips', () => {
    expect(resolveClipNameForAction('ko_front', 'bo', 0)).toEqual({ clipName: 'ko_sleep', loop: true });
    expect(resolveClipNameForAction('ko_back', 'bo', 0)).toEqual({ clipName: 'ko_sleep', loop: true });
    expect(resolveClipNameForAction('ko_side', 'bo', 0)).toEqual({ clipName: 'ko_sleep', loop: true });
    expect(resolveClipNameForAction('recovering', 'bo', 0)).toEqual({ clipName: 'get_up_front', loop: false });
    expect(resolveClipNameForAction('get_up_back', 'bo', 0)).toEqual({ clipName: 'get_up_back', loop: false });
    expect(resolveClipNameForAction('carrying', 'bo', 0)).toEqual({ clipName: 'carry_overhead', loop: true });
    expect(resolveClipNameForAction('carried', 'bo', 0)).toEqual({ clipName: 'stunned_loop', loop: true });
    expect(resolveClipNameForAction('crouching', 'bo', 0)).toEqual({ clipName: 'idle_bored', loop: true });
    expect(resolveClipNameForAction('climbing', 'bo', 0)).toEqual({ clipName: 'climb', loop: false });
    expect(resolveClipNameForAction('ledge_climbing', 'bo', 0)).toEqual({ clipName: 'climb', loop: false });
    expect(resolveClipNameForAction('ledge_hanging', 'bo', 0)).toEqual({ clipName: 'hang', loop: true });
    expect(resolveClipNameForAction('dizzy_stagger', 'bo', 0)).toEqual({ clipName: 'stunned_loop', loop: true });
  });

  it('computePhysicsBlendWeight returns 1.0 for ko_front/ko_back/ko_side/carried and 0.75*ms for carrying', () => {
    expect(computePhysicsBlendWeight('ko_front', 1.0)).toBe(1.0);
    expect(computePhysicsBlendWeight('ko_back', 0.8)).toBe(1.0);
    expect(computePhysicsBlendWeight('ko_side', 0.5)).toBe(1.0);
    expect(computePhysicsBlendWeight('carried', 1.0)).toBe(1.0);
    expect(computePhysicsBlendWeight('carrying', 1.0)).toBeCloseTo(0.75, 5);
    expect(computePhysicsBlendWeight('carrying', 0.5)).toBeCloseTo(0.375, 5);
  });

  it('computeFacialMorphWeights sets eyes_x=1.0 and mouth_ouch=0.85 for ko/carried/dizzy_stagger states', () => {
    for (const st of ['ko_front', 'ko_back', 'ko_side', 'carried', 'dizzy_stagger']) {
      const weights = computeFacialMorphWeights({ actionState: st, timeSec: 1.0 });
      expect(weights.eyes_x).toBe(1.0);
      expect(weights.mouth_ouch).toBe(0.85);
    }
  });
});
