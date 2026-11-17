import * as THREE from 'three';
import type { Plushie3DRig, Plushie3DState } from '../plushie3DBuilder';

export type AnimationState = 
  | 'idle' 
  | 'walk' 
  | 'run' 
  | 'jump' 
  | 'stunned' 
  | 'celebrate' 
  | 'bump' 
  | 'slap' 
  | 'grab'
  | 'skill';

export interface AnimationConfig {
  priority: number;
  loop: boolean;
  crossfade: number;
  speed: number;
}

const animationConfigs: Record<AnimationState, AnimationConfig> = {
  idle: { priority: 0, loop: true, crossfade: 0.15, speed: 1.0 },
  walk: { priority: 1, loop: true, crossfade: 0.15, speed: 1.0 },
  run: { priority: 2, loop: true, crossfade: 0.1, speed: 1.3 },
  jump: { priority: 3, loop: false, crossfade: 0.1, speed: 1.0 },
  stunned: { priority: 10, loop: true, crossfade: 0.2, speed: 1.0 },
  celebrate: { priority: 5, loop: false, crossfade: 0.15, speed: 1.0 },
  bump: { priority: 6, loop: false, crossfade: 0.08, speed: 1.5 },
  slap: { priority: 6, loop: false, crossfade: 0.08, speed: 1.5 },
  grab: { priority: 4, loop: false, crossfade: 0.1, speed: 1.0 },
  skill: { priority: 7, loop: false, crossfade: 0.1, speed: 1.0 },
};

export interface AccessoryAnimationOffset {
  crown?: { bounce: number; sway: number };
  sunglasses?: { slide: number };
  headphones?: { sway: number; rotate: number };
  sprout?: { grow: number; bob: number };
  ribbon?: { flutter: number };
  [key: string]: { bounce?: number; sway?: number; slide?: number; rotate?: number; grow?: number; bob?: number; flutter?: number } | undefined;
}

const accessoryOffsets: Record<string, AccessoryAnimationOffset> = {
  crown: { crown: { bounce: 0.15, sway: 0.08 } },
  sunglasses: { sunglasses: { slide: 0.05 } },
  headphones: { headphones: { sway: 0.12, rotate: 0.05 } },
  sprout: { sprout: { grow: 0.2, bob: 0.08 } },
  ribbon: { ribbon: { flutter: 0.18 } },
  none: {},
};

export class PlushieAnimationController {
  private rig: Plushie3DRig;
  private currentState: AnimationState = 'idle';
  private targetState: AnimationState = 'idle';
  private transitionProgress = 1.0;
  private transitionDuration = 0.15;
  private reducedMotion = false;
  private accessoryName = 'none';
  private timeAccumulator = 0;
  private stateStartTime = 0;

  constructor(rig: Plushie3DRig) {
    this.rig = rig;
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
  }

  setAccessory(accessory: string): void {
    this.accessoryName = accessory;
  }

  requestState(newState: AnimationState, force = false): boolean {
    const currentConfig = animationConfigs[this.currentState];
    const newConfig = animationConfigs[newState];

    if (!force && newConfig.priority <= currentConfig.priority) {
      return false;
    }

    if (this.currentState !== newState) {
      this.targetState = newState;
      this.transitionDuration = newConfig.crossfade;
      this.transitionProgress = 0;
      this.stateStartTime = this.timeAccumulator;
      
      if (this.rig.mixer && this.rig.clips) {
        const clip = this.rig.clips.get(newState);
        if (clip) {
          const action = this.rig.mixer.clipAction(clip);
          action.setLoop(newConfig.loop ? THREE.LoopRepeat : THREE.LoopOnce, newConfig.loop ? Infinity : 1);
          action.clampWhenFinished = !newConfig.loop;
          action.timeScale = newConfig.speed;
          action.reset().fadeIn(this.transitionDuration).play();
        }
      }
      
      return true;
    }
    return false;
  }

  update(deltaTime: number, state: Plushie3DState): void {
    this.timeAccumulator += deltaTime;

    if (this.transitionProgress < 1.0) {
      this.transitionProgress = Math.min(1.0, this.transitionProgress + deltaTime / this.transitionDuration);
      
      if (this.transitionProgress >= 1.0) {
        this.currentState = this.targetState;
      }
    }

    if (this.rig.mixer && !this.reducedMotion) {
      this.rig.mixer.update(Math.min(deltaTime, 1 / 30));
    }

    this.updateAccessoryAnimations(deltaTime, state);
    this.updateProceduralAnimations(state);
  }

  private updateAccessoryAnimations(_deltaTime: number, _state: Plushie3DState): void {
    if (!this.rig.accessoryGroup || this.accessoryName === 'none') return;

    const offsets = accessoryOffsets[this.accessoryName];
    if (!offsets) return;

    const t = this.timeAccumulator;

    this.rig.accessoryGroup.traverse((obj: THREE.Object3D) => {
      if (!(obj instanceof THREE.Mesh)) return;

      if (offsets.crown) {
        obj.position.y += Math.sin(t * 3) * offsets.crown.bounce * 0.02;
        obj.rotation.z += Math.sin(t * 2) * offsets.crown.sway * 0.01;
      }
      if (offsets.sunglasses) {
        obj.position.x += Math.sin(t * 4) * offsets.sunglasses.slide * 0.01;
      }
      if (offsets.headphones) {
        obj.rotation.z += Math.sin(t * 2.5) * offsets.headphones.sway * 0.02;
        obj.rotation.y += Math.sin(t * 1.5) * offsets.headphones.rotate * 0.01;
      }
      if (offsets.sprout) {
        const grow = Math.min(1, (t - this.stateStartTime) * 2) * offsets.sprout.grow;
        obj.scale.y = 0.5 + grow * 0.5;
        obj.position.y += Math.sin(t * 2) * offsets.sprout.bob * 0.01;
      }
      if (offsets.ribbon) {
        obj.rotation.z += Math.sin(t * 5) * offsets.ribbon.flutter * 0.03;
        obj.rotation.x += Math.cos(t * 3) * offsets.ribbon.flutter * 0.02;
      }
    });
  }

  private updateProceduralAnimations(state: Plushie3DState): void {
    const { expression, speed } = state;
    const isMoving = speed > 0.15;

    if (this.reducedMotion) {
      if (expression === 'stunned' && this.currentState !== 'stunned') {
        this.requestState('stunned', true);
      } else if (expression === 'victory' && this.currentState !== 'celebrate') {
        this.requestState('celebrate', true);
      } else if (isMoving && this.currentState === 'idle') {
        this.requestState('walk');
      } else if (!isMoving && (this.currentState === 'walk' || this.currentState === 'run')) {
        this.requestState('idle');
      }
      return;
    }

    switch (expression) {
      case 'stunned':
        this.requestState('stunned', true);
        break;
      case 'victory':
        this.requestState('celebrate', true);
        break;
      case 'dash':
        this.requestState('run', true);
        break;
      case 'slap':
        this.requestState('slap', true);
        break;
      case 'bump':
        this.requestState('bump', true);
        break;
      case 'panic':
        this.requestState('run', true);
        break;
      default:
        if (isMoving) {
          if (speed > 1.5) {
            this.requestState('run');
          } else {
            this.requestState('walk');
          }
        } else {
          this.requestState('idle');
        }
    }
  }

  /**
   * Bind 6 quaternion từ Rapier server trực tiếp vào bone transforms.
   * Thứ tự: [torso, head, left_arm, right_arm, left_foot, right_foot]
   * Khi có rig_poses thật từ server, gọi hàm này thay vì update() procedural.
   */
  applyRigPoses(rigPoses: Array<[number, number, number, number]>): void {
    if (!this.rig || rigPoses.length < 6) return;
    const boneOrder: Array<keyof Plushie3DRig> = [
      'torso', 'head', 'leftArm', 'rightArm', 'leftFoot', 'rightFoot',
    ];
    rigPoses.slice(0, 6).forEach((q, i) => {
      const boneName = boneOrder[i];
      const bone = this.rig[boneName];
      if (bone instanceof THREE.Object3D) {
        bone.quaternion.set(q[0], q[1], q[2], q[3]);
      }
    });
  }

  triggerSkill(): void {
    this.requestState('skill', true);
  }

  triggerJump(): void {
    this.requestState('jump', true);
  }

  getCurrentState(): AnimationState {
    return this.currentState;
  }

  isTransitioning(): boolean {
    return this.transitionProgress < 1.0;
  }
}

export function createAnimationController(rig: Plushie3DRig): PlushieAnimationController {
  return new PlushieAnimationController(rig);
}