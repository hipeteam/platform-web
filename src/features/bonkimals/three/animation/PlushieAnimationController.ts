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
  | 'throw'
  | 'tumble'
  | 'ragdoll'
  | 'recover'
  | 'ledge_hang'
  | 'ledge_climb'
  | 'eliminated'
  | 'ghost'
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
  celebrate: { priority: 6, loop: true, crossfade: 0.15, speed: 1.0 },
  bump: { priority: 6, loop: false, crossfade: 0.08, speed: 1.5 },
  slap: { priority: 6, loop: false, crossfade: 0.08, speed: 1.5 },
  grab: { priority: 5, loop: false, crossfade: 0.1, speed: 1.0 },
  throw: { priority: 6, loop: false, crossfade: 0.08, speed: 1.4 },
  tumble: { priority: 11, loop: true, crossfade: 0.12, speed: 1.0 },
  ragdoll: { priority: 12, loop: true, crossfade: 0.08, speed: 1.0 },
  recover: { priority: 7, loop: false, crossfade: 0.15, speed: 1.0 },
  ledge_hang: { priority: 9, loop: true, crossfade: 0.12, speed: 1.0 },
  ledge_climb: { priority: 9, loop: false, crossfade: 0.12, speed: 1.0 },
  eliminated: { priority: 13, loop: true, crossfade: 0.2, speed: 0.8 },
  ghost: { priority: 14, loop: true, crossfade: 0.2, speed: 0.9 },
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
  private activeAction: THREE.AnimationAction | null = null;
  private boundMixer: THREE.AnimationMixer | null = null;

  constructor(rig: Plushie3DRig) {
    this.rig = rig;
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
  }

  setAccessory(accessory: string): void {
    this.accessoryName = accessory;
  }

  private resolveClip(state: AnimationState): THREE.AnimationClip | undefined {
    const clips = this.rig.clips;
    if (!clips) return undefined;
    const fallbacks: Partial<Record<AnimationState, string[]>> = {
      bump: ['slap', 'run'],
      throw: ['slap', 'grab'],
      tumble: ['stunned'],
      ragdoll: ['stunned'],
      recover: ['idle'],
      eliminated: ['stunned', 'idle'],
      ghost: ['idle'],
      run: ['run', 'walk'],
    };
    const candidates = [state, ...(fallbacks[state] ?? [])];
    for (const c of candidates) {
      const clip = clips.get(c);
      if (clip && clip.tracks.length > 0) return clip;
    }
    return clips.get(state);
  }

  requestState(newState: AnimationState, force = false): boolean {
    const currentConfig = animationConfigs[this.currentState];
    const newConfig = animationConfigs[newState];

    if (!force && newConfig.priority <= currentConfig.priority) {
      return false;
    }

    // Re-bind if GLB mixer swapped in asynchronously after construction
    const mixerSwapped = this.rig.mixer && this.rig.mixer !== this.boundMixer;
    if (this.targetState !== newState || mixerSwapped) {
      this.targetState = newState;
      this.transitionDuration = newConfig.crossfade;
      this.transitionProgress = 0;
      this.stateStartTime = this.timeAccumulator;

      if (this.rig.mixer && this.rig.clips) {
        this.boundMixer = this.rig.mixer;
        const clip = this.resolveClip(newState);
        if (clip) {
          const nextAction = this.rig.mixer.clipAction(clip);
          if (this.activeAction && this.activeAction !== nextAction) {
            this.activeAction.fadeOut(this.transitionDuration);
          }
          nextAction.setLoop(newConfig.loop ? THREE.LoopRepeat : THREE.LoopOnce, newConfig.loop ? Infinity : 1);
          nextAction.clampWhenFinished = !newConfig.loop;
          nextAction.timeScale = newConfig.speed;
          nextAction.reset().fadeIn(this.transitionDuration).play();
          this.activeAction = nextAction;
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
    const action = (expression || 'idle') as string;
    const isMoving = speed > 0.15;

    if (this.reducedMotion) {
      if (action === 'stunned' || action === 'ragdoll' || action === 'tumbling') {
        this.requestState('stunned', true);
      } else if (action === 'celebrate' || action === 'victory') {
        this.requestState('celebrate', true);
      } else if (isMoving && this.currentState === 'idle') {
        this.requestState('walk');
      } else if (!isMoving && (this.currentState === 'walk' || this.currentState === 'run')) {
        this.requestState('idle');
      }
      return;
    }

    switch (action) {
      case 'stunned':
        this.requestState('stunned', true);
        break;
      case 'victory':
      case 'celebrate':
        this.requestState('celebrate', true);
        break;
      case 'dashing':
      case 'running':
      case 'dash':
      case 'panic':
        this.requestState('run', true);
        break;
      case 'jumping':
        this.requestState('jump', true);
        break;
      case 'slapping':
      case 'slap':
        this.requestState('slap', true);
        break;
      case 'grabbing':
      case 'grab':
        this.requestState('grab', true);
        break;
      case 'throwing':
        this.requestState('throw', true);
        break;
      case 'tumbling':
        this.requestState('tumble', true);
        break;
      case 'ragdoll':
        this.requestState('ragdoll', true);
        break;
      case 'recovering':
        this.requestState('recover', true);
        break;
      case 'ledge_hanging':
        this.requestState('ledge_hang', true);
        break;
      case 'ledge_climbing':
        this.requestState('ledge_climb', true);
        break;
      case 'eliminated':
        this.requestState('eliminated', true);
        break;
      case 'ghost':
        this.requestState('ghost', true);
        break;
      case 'bump':
        this.requestState('bump', true);
        break;
      case 'skill':
        this.requestState('skill', true);
        break;
      case 'walking':
        this.requestState('walk', true);
        break;
      case 'idle':
      default:
        if (isMoving) {
          this.requestState(speed > 1.5 ? 'run' : 'walk', true);
        } else {
          this.requestState('idle', true);
        }
    }
  }

  requestStateForAction(actionState: string, speed = 0): void {
    // Bridge BMPlayerState/action strings into controller states while preserving locomotion fallback.
    const pseudoExpr = actionState || (speed > 0.15 ? (speed > 1.5 ? 'running' : 'walking') : 'idle');
    this.updateProceduralAnimations({ expression: pseudoExpr as Plushie3DState['expression'], speed, yawRad: 0, angularVel: 0 });
  }

  /**
   * Bind 6 quaternion từ Rapier server trực tiếp vào bone transforms.
   * Thứ tự: [torso, head, left_arm, right_arm, left_foot, right_foot]
   * Khi có rig_poses thật từ server, gọi hàm này thay vì update() procedural.
   */
  applyRigPoses(rigPoses: Array<[number, number, number, number]>, blendWeight = 1.0): void {
    if (!this.rig || rigPoses.length < 6 || blendWeight <= 0.001) return;
    if (blendWeight >= 0.99 && this.activeAction) {
      this.activeAction.stop();
      this.activeAction = null;
    }
    const canonicalOrder: Array<'torso' | 'head' | 'left_arm' | 'right_arm' | 'left_foot' | 'right_foot'> = [
      'torso', 'head', 'left_arm', 'right_arm', 'left_foot', 'right_foot',
    ];
    const legacyOrder: Array<keyof Plushie3DRig> = [
      'torso', 'head', 'leftArm', 'rightArm', 'leftFoot', 'rightFoot',
    ];
    const invGroupQ = this.rig.group.quaternion.clone().invert();
    const torsoBone = this.rig.bones?.torso ?? this.rig.torso;
    const worldTorsoQ = new THREE.Quaternion(
      rigPoses[0][0],
      rigPoses[0][1],
      rigPoses[0][2],
      rigPoses[0][3],
    ).normalize();
    const invWorldTorsoQ = worldTorsoQ.clone().invert();
    const worldQ = new THREE.Quaternion();
    const localQ = new THREE.Quaternion();
    const w = Math.max(0, Math.min(1, blendWeight));

    const isDescendantOf = (node: THREE.Object3D, ancestor: THREE.Object3D): boolean => {
      let cur = node.parent;
      while (cur) {
        if (cur === ancestor) return true;
        if (cur === this.rig.group) return false;
        cur = cur.parent;
      }
      return false;
    };

    rigPoses.slice(0, 6).forEach((q, i) => {
      const bone = this.rig.bones?.[canonicalOrder[i]] ?? this.rig[legacyOrder[i]];
      if (!(bone instanceof THREE.Object3D)) return;

      worldQ.set(q[0], q[1], q[2], q[3]).normalize();
      if (i > 0 && torsoBone instanceof THREE.Object3D && isDescendantOf(bone, torsoBone)) {
        localQ.copy(invWorldTorsoQ).multiply(worldQ);
      } else {
        localQ.copy(invGroupQ).multiply(worldQ);
      }

      if (w >= 0.99) {
        bone.quaternion.copy(localQ);
      } else {
        bone.quaternion.slerp(localQ, w);
      }
    });
  }

  /**
   * Subtle head look-at & secondary spring jiggle from acceleration/landing.
   */
  applyHeadLookAndSecondary(angularVel: number, speed: number, springPitch = 0, springRoll = 0): void {
    const headBone = this.rig.bones?.head ?? this.rig.head;
    if (!(headBone instanceof THREE.Object3D)) return;
    const lookTurn = Math.max(-0.32, Math.min(0.32, angularVel * 0.08));
    const headBob = speed > 0.2 ? Math.sin(this.timeAccumulator * 10) * 0.04 : 0;
    const extraQ = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(headBob + springPitch, lookTurn, springRoll, 'YXZ'),
    );
    headBone.quaternion.multiply(extraQ);
  }

  /**
   * Upper-body overlay so players can swing/grab while legs keep running.
   */
  applyUpperBodyActionOverlay(actionState: string, timeSec: number): void {
    const rArm = this.rig.bones?.right_arm ?? this.rig.rightArm;
    const lArm = this.rig.bones?.left_arm ?? this.rig.leftArm;
    if (actionState === 'slapping') {
      const swing = Math.sin(timeSec * 24) * 0.9 - 0.6;
      if (rArm instanceof THREE.Object3D) {
        rArm.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(swing, 0, -0.35)));
      }
    } else if (actionState === 'grabbing') {
      const reachQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.05, 0, 0));
      if (rArm instanceof THREE.Object3D) rArm.quaternion.multiply(reachQ);
      if (lArm instanceof THREE.Object3D) lArm.quaternion.multiply(reachQ);
    }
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