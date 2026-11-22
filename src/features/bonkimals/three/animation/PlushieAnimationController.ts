import * as THREE from 'three';
import type { Plushie3DRig, Plushie3DState } from '../plushie3DBuilder';
import {
  applyProceduralActionPose,
  blendTier1RigPoses,
  resolveClipNameForAction,
  type ProceduralRestPose,
} from '../rigPoseMath';

export type AnimationState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'jump_up'
  | 'fall'
  | 'land'
  | 'punch_l'
  | 'punch_r'
  | 'grab_l'
  | 'grab_r'
  | 'throw'
  | 'kick'
  | 'dropkick'
  | 'block'
  | 'headbutt'
  | 'skill'
  | 'skill_windup'
  | 'ultimate'
  | 'ultimate_windup'
  | 'hit_react'
  | 'hit_light'
  | 'hit_heavy'
  | 'stunned'
  | 'dizzy_stagger'
  | 'ko_fly'
  | 'win'
  | 'lose'
  | 'emote'
  | 'celebrate'
  | 'bump'
  | 'slap'
  | 'grab'
  | 'tumble'
  | 'ragdoll'
  | 'recover'
  | 'ledge_hang'
  | 'ledge_climb'
  | 'eliminated'
  | 'ghost'
  | 'roll_dodge';

export interface AnimationConfig {
  priority: number;
  loop: boolean;
  crossfade: number;
  speed: number;
}

export const ANIMATION_CONFIGS: Record<AnimationState, AnimationConfig> = {
  idle: { priority: 0, loop: true, crossfade: 0.14, speed: 1.0 },
  walk: { priority: 1, loop: true, crossfade: 0.14, speed: 1.0 },
  run: { priority: 2, loop: true, crossfade: 0.10, speed: 1.3 },
  jump: { priority: 3, loop: false, crossfade: 0.08, speed: 1.0 },
  jump_up: { priority: 3, loop: false, crossfade: 0.08, speed: 1.1 },
  fall: { priority: 3, loop: true, crossfade: 0.10, speed: 1.0 },
  land: { priority: 4, loop: false, crossfade: 0.08, speed: 1.2 },
  grab: { priority: 5, loop: true, crossfade: 0.10, speed: 1.0 },
  grab_l: { priority: 5, loop: true, crossfade: 0.10, speed: 1.0 },
  grab_r: { priority: 5, loop: true, crossfade: 0.10, speed: 1.0 },
  block: { priority: 5, loop: true, crossfade: 0.08, speed: 1.0 },
  dizzy_stagger: { priority: 10, loop: true, crossfade: 0.08, speed: 1.0 },
  emote: { priority: 5, loop: true, crossfade: 0.14, speed: 1.0 },
  hit_heavy: { priority: 8, loop: false, crossfade: 0.08, speed: 1.2 },
  hit_light: { priority: 7, loop: false, crossfade: 0.08, speed: 1.3 },
  roll_dodge: { priority: 8, loop: false, crossfade: 0.08, speed: 1.4 },
  skill_windup: { priority: 7, loop: false, crossfade: 0.08, speed: 1.0 },
  ultimate: { priority: 8, loop: false, crossfade: 0.08, speed: 1.1 },
  ultimate_windup: { priority: 7, loop: false, crossfade: 0.08, speed: 1.0 },
  bump: { priority: 6, loop: false, crossfade: 0.08, speed: 1.4 },
  slap: { priority: 6, loop: false, crossfade: 0.08, speed: 1.4 },
  punch_l: { priority: 6, loop: false, crossfade: 0.08, speed: 1.4 },
  punch_r: { priority: 6, loop: false, crossfade: 0.08, speed: 1.4 },
  kick: { priority: 6, loop: false, crossfade: 0.08, speed: 1.3 },
  dropkick: { priority: 7, loop: false, crossfade: 0.08, speed: 1.2 },
  headbutt: { priority: 6, loop: false, crossfade: 0.08, speed: 1.3 },
  throw: { priority: 6, loop: false, crossfade: 0.08, speed: 1.4 },
  celebrate: { priority: 6, loop: true, crossfade: 0.14, speed: 1.0 },
  win: { priority: 6, loop: true, crossfade: 0.14, speed: 1.0 },
  lose: { priority: 6, loop: true, crossfade: 0.14, speed: 0.9 },
  skill: { priority: 7, loop: false, crossfade: 0.09, speed: 1.1 },
  recover: { priority: 7, loop: false, crossfade: 0.14, speed: 1.0 },
  hit_react: { priority: 8, loop: false, crossfade: 0.08, speed: 1.2 },
  ledge_hang: { priority: 9, loop: true, crossfade: 0.12, speed: 1.0 },
  ledge_climb: { priority: 9, loop: false, crossfade: 0.12, speed: 1.0 },
  stunned: { priority: 10, loop: true, crossfade: 0.14, speed: 1.0 },
  tumble: { priority: 11, loop: true, crossfade: 0.10, speed: 1.0 },
  ko_fly: { priority: 11, loop: true, crossfade: 0.08, speed: 1.1 },
  ragdoll: { priority: 12, loop: true, crossfade: 0.08, speed: 1.0 },
  eliminated: { priority: 13, loop: true, crossfade: 0.15, speed: 0.8 },
  ghost: { priority: 14, loop: true, crossfade: 0.15, speed: 0.9 },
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

export function normalizeActionToAnimationState(action: string, speed = 0): AnimationState {
  const st = (action || '').toLowerCase();
  switch (st) {
    case 'idle':
      return speed > 1.5 ? 'run' : speed > 0.15 ? 'walk' : 'idle';
    case 'walk':
    case 'walking':
      return 'walk';
    case 'run':
    case 'running':
    case 'dash':
    case 'dashing':
    case 'sprint':
    case 'panic':
      return 'run';
    case 'jump_up':
    case 'jump':
    case 'jumping':
      return 'jump_up';
    case 'fall':
    case 'jump_air':
      return 'fall';
    case 'land':
      return 'land';
    case 'punch_l':
      return 'punch_l';
    case 'punch_r':
    case 'slap':
    case 'slapping':
    case 'charged_slap':
    case 'charge_punch':
      return 'punch_r';
    case 'bump':
      return 'bump';
    case 'grab_l':
    case 'grab_left':
      return 'grab_l';
    case 'grab_r':
    case 'grab_right':
    case 'grab':
    case 'grabbing':
    case 'carry':
    case 'carrying':
    case 'carry_overhead':
      return 'grab_r';
    case 'carried':
      return 'stunned';
    case 'crouching':
      return 'idle';
    case 'throw':
    case 'throwing':
      return 'throw';
    case 'kick':
      return 'kick';
    case 'dropkick':
      return 'dropkick';
    case 'roll_dodge':
    case 'roll':
    case 'commandoRoll':
      return 'roll_dodge';
    case 'hit_light':
      return 'hit_light';
    case 'hit_heavy':
    case 'heavy_hit':
      return 'hit_heavy';
    case 'dizzy_stagger':
    case 'stagger':
      return 'dizzy_stagger';
    case 'skill_windup':
    case 'windup':
      return 'skill_windup';
    case 'ultimate_windup':
      return 'ultimate_windup';
    case 'ultimate':
      return 'ultimate';
    case 'block':
    case 'guard':
      return 'block';
    case 'headbutt':
      return 'headbutt';
    case 'skill':
      return 'skill';
    case 'hit_react':
      return 'hit_react';
    case 'stunned':
    case 'stunned_loop':
      return 'stunned';
    case 'ko_fly':
    case 'tumble':
    case 'tumbling':
      return 'ko_fly';
    case 'ragdoll':
    case 'ko_sleep':
    case 'ko_front':
    case 'ko_back':
    case 'ko_side':
      return 'ragdoll';
    case 'recover':
    case 'recovering':
      return 'recover';
    case 'ledge_hang':
    case 'ledge_hanging':
    case 'ledge_grab':
    case 'hang':
      return 'ledge_hang';
    case 'ledge_climb':
    case 'ledge_climbing':
    case 'climbing':
    case 'climb':
      return 'ledge_climb';
    case 'win':
    case 'celebrate':
    case 'victory':
      return 'win';
    case 'lose':
    case 'defeat':
      return 'lose';
    case 'emote':
      return 'emote';
    case 'eliminated':
      return 'eliminated';
    case 'ghost':
      return 'ghost';
    default:
      if (st.startsWith('emote_')) return 'emote';
      if (speed > 1.5) return 'run';
      if (speed > 0.15) return 'walk';
      return 'idle';
  }
}

export class PlushieAnimationController {
  private rig: Plushie3DRig;
  private currentState: AnimationState = 'idle';
  private targetState: AnimationState = 'idle';
  private transitionProgress = 1.0;
  private transitionDuration = 0.14;
  private reducedMotion = false;
  private accessoryName = 'none';
  private speciesId = 'bo';
  private timeAccumulator = 0;
  private stateStartTime = 0;
  private activeAction: THREE.AnimationAction | null = null;
  private activeClipName = 'idle';
  private boundMixer: THREE.AnimationMixer | null = null;
  private readonly restPoses = new Map<THREE.Object3D, ProceduralRestPose>();

  constructor(rig: Plushie3DRig, speciesId = 'bo') {
    this.rig = rig;
    this.speciesId = speciesId;
    this.captureRestPoses();
  }

  private captureRestPoses(): void {
    const parts = [
      this.rig.group,
      this.rig.torso,
      this.rig.head,
      this.rig.leftArm,
      this.rig.rightArm,
      this.rig.leftFoot,
      this.rig.rightFoot,
      this.rig.leftEar,
      this.rig.rightEar,
      this.rig.tail,
    ];
    for (const part of parts) {
      if (!part || this.restPoses.has(part)) continue;
      this.restPoses.set(part, {
        pos: part.position.clone(),
        quat: part.quaternion.clone(),
        scale: part.scale.clone(),
      });
    }
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
  }

  setAccessory(accessory: string): void {
    this.accessoryName = accessory;
  }

  setSpeciesId(speciesId: string): void {
    this.speciesId = speciesId;
  }

  private resolveClip(state: AnimationState, speed = 0, emoteIndex = 0): THREE.AnimationClip | undefined {
    const clips = this.rig.clips;
    if (!clips) return undefined;
    const { clipName } = resolveClipNameForAction(state, this.speciesId, speed, emoteIndex);
    const fallbacks: Partial<Record<AnimationState, string[]>> = {
      jump_up: ['jump_up', 'jump_air', 'jump'],
      fall: ['fall', 'jump_air', 'jump'],
      land: ['land', 'idle'],
      punch_l: ['punch_l', 'punch_r', 'slap'],
      punch_r: ['punch_r', 'slap'],
      grab_l: ['grab_l', 'grab_reach_l', 'grab'],
      grab_r: ['grab_r', 'grab_reach_r', 'grab'],
      bump: ['punch_r', 'slap', 'run'],
      throw: ['throw', 'slap', 'grab'],
      kick: ['kick', 'punch_r', 'slap'],
      dropkick: ['dropkick', 'kick', 'jump_air'],
      block: ['block', 'idle'],
      headbutt: ['headbutt', 'bump', 'slap'],
      hit_light: ['hit_light', 'hit_react', 'stunned_loop'],
      hit_heavy: ['hit_heavy', 'hit_react', 'stunned_loop'],
      dizzy_stagger: ['dizzy_stagger', 'stunned_loop', 'stunned'],
      roll_dodge: ['roll_dodge', 'dropkick', 'jump_air'],
      skill_windup: ['skill_windup', 'charge_punch', 'idle'],
      ultimate_windup: ['ultimate_windup', 'charge_punch', 'idle'],
      ultimate: ['ultimate', 'skill', 'celebrate'],
      hit_react: ['hit_react', 'stunned_loop', 'stunned'],
      ko_fly: ['ko_fly', 'ko_sleep', 'stunned'],
      tumble: ['ko_fly', 'ko_sleep', 'stunned'],
      ragdoll: ['ko_sleep', 'stunned'],
      recover: ['get_up_front', 'idle'],
      win: ['win', 'celebrate_1', 'celebrate'],
      lose: ['lose', 'idle'],
      emote: ['emote_1', 'celebrate_1', 'idle'],
      eliminated: ['ghost_float', 'stunned', 'idle'],
      ghost: ['ghost_float', 'idle'],
      run: ['sprint', 'run', 'walk'],
    };
    const candidates = [clipName, state, ...(fallbacks[state] ?? [])];
    for (const c of candidates) {
      const clip = clips.get(c);
      if (clip && clip.tracks.length > 0) return clip;
    }
    return clips.get(clipName) ?? clips.get(state);
  }

  requestState(newState: AnimationState, force = false, speed = 0, emoteIndex = 0): boolean {
    const currentConfig = ANIMATION_CONFIGS[this.currentState] ?? ANIMATION_CONFIGS.idle;
    const newConfig = ANIMATION_CONFIGS[newState] ?? ANIMATION_CONFIGS.idle;

    if (!force && newConfig.priority <= currentConfig.priority) {
      return false;
    }

    const { clipName } = resolveClipNameForAction(newState, this.speciesId, speed, emoteIndex);
    const mixerSwapped = this.rig.mixer && this.rig.mixer !== this.boundMixer;
    if (this.targetState !== newState || mixerSwapped) {
      this.targetState = newState;
      this.transitionDuration = Math.max(0.08, Math.min(0.15, newConfig.crossfade));
      this.transitionProgress = 0;
      this.stateStartTime = this.timeAccumulator;
      this.activeClipName = clipName;

      if (this.rig.mixer && this.rig.clips) {
        this.boundMixer = this.rig.mixer;
        const clip = this.resolveClip(newState, speed, emoteIndex);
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
          this.activeClipName = clip.name;
        }
      }

      return true;
    }
    return false;
  }

  private hitStopRemaining = 0;

  /** Trigger a brief Party Animals-style impact hit-stop (60-90ms freeze). */
  triggerHitStop(durationSec = 0.075): void {
    this.hitStopRemaining = Math.max(
      this.hitStopRemaining,
      Math.min(0.12, Math.max(0.04, durationSec)),
    );
  }

  update(deltaTime: number, state: Plushie3DState): void {
    const dt = Math.min(0.05, Math.max(0.001, deltaTime));
    if (this.hitStopRemaining > 0) {
      this.hitStopRemaining = Math.max(0, this.hitStopRemaining - dt);
      return;
    }
    this.timeAccumulator += dt;
    this.captureRestPoses();

    if (this.transitionProgress < 1.0) {
      this.transitionProgress = Math.min(1.0, this.transitionProgress + dt / this.transitionDuration);
      if (this.transitionProgress >= 1.0) this.currentState = this.targetState;
    }
    if (this.rig.mixer && !this.reducedMotion) {
      this.rig.mixer.update(Math.min(dt, 1 / 30));
    }
    this.updateAccessoryAnimations(dt, state);
    this.updateProceduralAnimations(state, dt);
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
      if (offsets.sunglasses) obj.position.x += Math.sin(t * 4) * offsets.sunglasses.slide * 0.01;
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

  private updateProceduralAnimations(state: Plushie3DState, dt = 1 / 60): void {
    const { expression, speed } = state;
    const action = (expression || 'idle') as string;
    const isMoving = speed > 0.15;

    if (this.reducedMotion) {
      if (action === 'stunned' || action === 'ragdoll' || action === 'tumbling' || action === 'ko_fly') {
        this.requestState('stunned', true, speed);
      } else if (action === 'celebrate' || action === 'victory' || action === 'win') {
        this.requestState('win', true, speed);
      } else if (isMoving && this.currentState === 'idle') {
        this.requestState('walk', false, speed);
      } else if (!isMoving && (this.currentState === 'walk' || this.currentState === 'run')) {
        this.requestState('idle', false, speed);
      }
    } else {
      const nextState = normalizeActionToAnimationState(action, speed);
      this.requestState(nextState, true, speed);
    }

    const hasActiveGlbClip = Boolean(this.activeAction && this.activeAction.isRunning());
    applyProceduralActionPose(
      {
        group: this.rig.group,
        torso: this.rig.torso,
        head: this.rig.head,
        leftArm: this.rig.leftArm,
        rightArm: this.rig.rightArm,
        leftFoot: this.rig.leftFoot,
        rightFoot: this.rig.rightFoot,
        leftEar: this.rig.leftEar,
        rightEar: this.rig.rightEar,
        tail: this.rig.tail,
      },
      this.restPoses,
      {
        actionState: this.targetState,
        timeSec: this.timeAccumulator,
        dt,
        stateElapsed: Math.max(0, this.timeAccumulator - this.stateStartTime),
        speed,
        yaw: state.yawRad,
        angularVel: state.angularVel,
        hasActiveGlbClip,
        reducedMotion: this.reducedMotion,
      },
    );

    // Apply facial morph targets based on expression/state
    const morphWeights: Record<string, number> = {};
    const expr = (expression || 'idle').toLowerCase();
    if (
      expr.includes('stunned') ||
      expr === 'ragdoll' ||
      expr === 'tumbling' ||
      expr === 'ko_fly' ||
      expr === 'ko_front' ||
      expr === 'ko_back' ||
      expr === 'ko_side' ||
      expr === 'carried' ||
      expr === 'dizzy_stagger'
    ) {
      morphWeights.mouth_ouch = 1.0;
      morphWeights.eyes_x = 1.0;
    } else if (expr === 'celebrate' || expr === 'victory' || expr === 'win' || expr === 'celebrate') {
      morphWeights.mouth_open = 0.8;
      morphWeights.eyes_happy = 1.0;
    } else if (expr === 'hit_light' || expr === 'hit_heavy' || expr === 'hit_react' || expr === 'stunned') {
      morphWeights.mouth_ouch = 0.8;
      morphWeights.eyes_x = 0.8;
    } else if (expr === 'happy' || expr === 'emote') {
      morphWeights.eyes_happy = 0.8;
      morphWeights.mouth_open = 0.5;
    } else if (expr === 'idle' || expr === 'walk' || expr === 'run') {
      morphWeights.blink = Math.sin(this.timeAccumulator * 0.5) > 0.95 ? 1.0 : 0.0;
    }
    if (Object.keys(morphWeights).length > 0) {
      if (typeof this.rig.setMorphWeights === 'function') {
        this.rig.setMorphWeights(morphWeights);
      }
    }
  }

  requestStateForAction(actionState: string, speed = 0, emoteIndex = 0): void {
    const mapped = normalizeActionToAnimationState(actionState, speed);
    this.requestState(mapped, true, speed, emoteIndex);
  }

  /**
   * Bind 12 Tier-1 (or legacy 6) quaternions from Rapier server directly into bone transforms.
   */
  applyRigPoses(rigPoses: Array<[number, number, number, number]>, blendWeight = 1.0): void {
    if (!this.rig || rigPoses.length < 6 || blendWeight <= 0.001) return;
    if (blendWeight >= 0.99 && this.activeAction) {
      this.activeAction.stop();
      this.activeAction = null;
    }

    if (rigPoses.length >= 12 && this.rig.bones) {
      const boneMap: Partial<Record<string, THREE.Object3D>> = { ...this.rig.bones };
      if (this.rig.group) {
        this.rig.group.traverse((obj) => {
          if (obj instanceof THREE.Bone) boneMap[obj.name] = obj;
        });
      }
      blendTier1RigPoses(boneMap, rigPoses, this.rig.group.quaternion, blendWeight);
      return;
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

    rigPoses.slice(0, 6).forEach((q, i) => {
      const bone = this.rig.bones?.[canonicalOrder[i]] ?? this.rig[legacyOrder[i]];
      if (!(bone instanceof THREE.Object3D)) return;
      worldQ.set(q[0], q[1], q[2], q[3]).normalize();
      if (i > 0 && torsoBone instanceof THREE.Object3D && bone.parent === torsoBone) {
        localQ.copy(invWorldTorsoQ).multiply(worldQ);
      } else {
        localQ.copy(invGroupQ).multiply(worldQ);
      }
      if (w >= 0.99) bone.quaternion.copy(localQ);
      else bone.quaternion.slerp(localQ, w);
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
    if (actionState === 'slapping' || actionState === 'punch_r') {
      const swing = Math.sin(timeSec * 24) * 0.9 - 0.6;
      if (rArm instanceof THREE.Object3D) {
        rArm.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(swing, 0, -0.35)));
      }
    } else if (actionState === 'punch_l') {
      const swing = Math.sin(timeSec * 24) * 0.9 - 0.6;
      if (lArm instanceof THREE.Object3D) {
        lArm.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(swing, 0, 0.35)));
      }
    } else if (actionState === 'grab_l') {
      const reachQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.05, 0, 0));
      if (lArm instanceof THREE.Object3D) lArm.quaternion.multiply(reachQ);
    } else if (actionState === 'grab_r') {
      const reachQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.05, 0, 0));
      if (rArm instanceof THREE.Object3D) rArm.quaternion.multiply(reachQ);
    } else if (actionState === 'grabbing' || actionState === 'grab') {
      const reachQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.05, 0, 0));
      if (rArm instanceof THREE.Object3D) rArm.quaternion.multiply(reachQ);
      if (lArm instanceof THREE.Object3D) lArm.quaternion.multiply(reachQ);
    }
  }

  triggerSkill(): void {
    this.requestState('skill', true);
  }

  triggerJump(): void {
    this.requestState('jump_up', true);
  }

  getCurrentState(): AnimationState {
    return this.currentState;
  }

  getTargetState(): AnimationState {
    return this.targetState;
  }

  getActiveClipName(): string {
    return this.activeClipName;
  }

  isTransitioning(): boolean {
    return this.transitionProgress < 1.0;
  }
}

export function createAnimationController(rig: Plushie3DRig, speciesId = 'bo'): PlushieAnimationController {
  return new PlushieAnimationController(rig, speciesId);
}
