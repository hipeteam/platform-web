import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { PlushieAnimationController } from '../PlushieAnimationController';

// Minimal mock of Plushie3DRig sufficient for controller tests
function createMockRig(): {
  rig: {
    group: THREE.Object3D;
    torso: THREE.Object3D;
    head: THREE.Object3D | null;
    leftArm: THREE.Object3D | null;
    rightArm: THREE.Object3D | null;
    leftFoot: THREE.Object3D | null;
    rightFoot: THREE.Object3D | null;
    leftEar: THREE.Object3D | null;
    rightEar: THREE.Object3D | null;
    tail: THREE.Object3D | null;
    mixer: THREE.AnimationMixer | null;
    clips: Map<string, THREE.AnimationClip>;
    bones: Record<string, THREE.Object3D>;
    accessoryGroup: THREE.Group | null;
  };
  calls: string[];
} {
  const calls: string[] = [];
  const group = new THREE.Object3D();
  const torso = new THREE.Object3D();
  const head = new THREE.Object3D();
  const leftArm = new THREE.Object3D();
  const rightArm = new THREE.Object3D();
  const leftFoot = new THREE.Object3D();
  const rightFoot = new THREE.Object3D();
  const leftEar = new THREE.Object3D();
  const rightEar = new THREE.Object3D();
  const tail = new THREE.Object3D();
  const mixer = new THREE.AnimationMixer(group);
  const clips = new Map<string, THREE.AnimationClip>();
  clips.set('idle', new THREE.AnimationClip('idle', 1, []));
  clips.set('walk', new THREE.AnimationClip('walk', 1, []));
  clips.set('run', new THREE.AnimationClip('run', 1, []));
  clips.set('punch_l', new THREE.AnimationClip('punch_l', 1, []));
  clips.set('punch_r', new THREE.AnimationClip('punch_r', 1, []));
  clips.set('stunned_loop', new THREE.AnimationClip('stunned_loop', 1, []));
  clips.set('ko_sleep', new THREE.AnimationClip('ko_sleep', 1, []));
  clips.set('celebrate_1', new THREE.AnimationClip('celebrate_1', 1, []));

  const rig = {
    group,
    torso,
    head,
    leftArm,
    rightArm,
    leftFoot,
    rightFoot,
    leftEar,
    rightEar,
    tail,
    mixer,
    clips,
    bones: { torso, head, left_arm: leftArm, right_arm: rightArm, left_foot: leftFoot, right_foot: rightFoot },
    accessoryGroup: new THREE.Group(),
  };
  return { rig, calls };
}

describe('PlushieAnimationController', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should initialize with idle state', () => {
    const { rig } = createMockRig();
    const ctrl = new PlushieAnimationController(rig as any, 'bo');
    expect(ctrl.getCurrentState()).toBe('idle');
    expect(ctrl.getTargetState()).toBe('idle');
    expect(ctrl.isTransitioning()).toBe(false);
  });

  it('should request state transition to walk when moving', () => {
    const { rig } = createMockRig();
    const ctrl = new PlushieAnimationController(rig as any, 'bo');
    const result = ctrl.requestState('walk', false, 0.5);
    expect(result).toBe(true);
    expect(ctrl.getTargetState()).toBe('walk');
  });

  it('should not override higher priority state with lower priority', () => {
    const { rig } = createMockRig();
    const ctrl = new PlushieAnimationController(rig as any, 'bo');
    ctrl.requestState('stunned', true, 0);
    // advance transition to completion so currentState updates
    for (let i = 0; i < 10; i += 1) ctrl.update(0.2, { expression: 'stunned', speed: 0, yawRad: 0, angularVel: 0 } as any);
    const result = ctrl.requestState('idle', false, 0);
    expect(result).toBe(false);
    expect(ctrl.getCurrentState()).toBe('stunned');
  });

  it('should normalize action state to animation state', () => {
    const { rig } = createMockRig();
    const ctrl = new PlushieAnimationController(rig as any, 'bo');
    // normalizeActionToAnimationState is not exported; test via requestStateForAction
    ctrl.requestStateForAction('dash', 2.0);
    expect(ctrl.getTargetState()).toBe('run');
  });

  it('should map slap to punch_r animation', () => {
    const { rig } = createMockRig();
    const ctrl = new PlushieAnimationController(rig as any, 'bo');
    ctrl.requestStateForAction('slap', 0);
    expect(ctrl.getTargetState()).toBe('punch_r');
  });

  it('should map grab to grab_r animation', () => {
    const { rig } = createMockRig();
    const ctrl = new PlushieAnimationController(rig as any, 'bo');
    ctrl.requestStateForAction('grab', 0);
    expect(ctrl.getTargetState()).toBe('grab_r');
  });

  it('should map ko_fly/ragdoll to ko_fly animation', () => {
    const { rig } = createMockRig();
    const ctrl = new PlushieAnimationController(rig as any, 'bo');
    ctrl.requestStateForAction('ko_fly', 0);
    expect(ctrl.getTargetState()).toBe('ko_fly');
  });

  it('should map ragdoll to ragdoll animation', () => {
    const { rig } = createMockRig();
    const ctrl = new PlushieAnimationController(rig as any, 'bo');
    ctrl.requestStateForAction('ragdoll', 0);
    expect(ctrl.getTargetState()).toBe('ragdoll');
  });

  it('should update mixer dt without throwing', () => {
    const { rig } = createMockRig();
    const ctrl = new PlushieAnimationController(rig as any, 'bo');
    expect(() => ctrl.update(1 / 60, { expression: 'idle', speed: 0, yawRad: 0, angularVel: 0 } as any)).not.toThrow();
  });

  it('should apply rig poses when provided', () => {
    const { rig } = createMockRig();
    const ctrl = new PlushieAnimationController(rig as any, 'bo');
    const rigPoses: Array<[number, number, number, number]> = Array(12).fill([0, 0, 0, 1]);
    expect(() => ctrl.applyRigPoses(rigPoses, 1.0)).not.toThrow();
  });

  it('should trigger hit stop', () => {
    const { rig } = createMockRig();
    const ctrl = new PlushieAnimationController(rig as any, 'bo');
    ctrl.triggerHitStop(0.08);
    expect(() => ctrl.update(0.05, { expression: 'idle', speed: 0, yawRad: 0, angularVel: 0 } as any)).not.toThrow();
  });
});
