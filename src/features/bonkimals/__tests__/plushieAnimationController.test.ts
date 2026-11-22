import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  getDebugAnimationOverride,
  getDebugAnimationTelemetry,
  isDebugAnimUrlEnabled,
  reportDebugAnimationTelemetry,
  setDebugAnimationOverride,
} from '../components/AnimationDebugPanel';
import { PartyPhysicsEngine } from '../engine/partyPhysicsEngine';
import { mapPhysicsStateToLiveFrame } from '../lib/snapshotToLiveFrame';
import {
  ANIMATION_CONFIGS,
  createAnimationController,
  normalizeActionToAnimationState,
} from '../three/animation/PlushieAnimationController';
import type { Plushie3DRig } from '../three/plushie3DBuilder';
import {
  applyProceduralActionPose,
  CANONICAL_ANIMATION_STATES,
  resolveClipNameForAction,
  type ProceduralRestPose,
  type ProceduralRigParts,
} from '../three/rigPoseMath';
import { VerletSpringSolver } from '../three/VerletSpringSolver';
import { VfxSystem } from '../three/VfxSystem';

function createTestRigParts(includeLimbs = true): {
  parts: ProceduralRigParts;
  restPoses: Map<THREE.Object3D, ProceduralRestPose>;
} {
  const group = new THREE.Group();
  group.position.set(2.5, 0.06, -1.2);
  group.rotation.y = 0.75;
  group.scale.setScalar(0.55);

  const torso = new THREE.Group();
  const head = new THREE.Group();
  head.position.set(0, 0.7, 0);
  torso.add(head);
  group.add(torso);

  const leftArm = includeLimbs ? new THREE.Group() : null;
  const rightArm = includeLimbs ? new THREE.Group() : null;
  const leftFoot = includeLimbs ? new THREE.Group() : null;
  const rightFoot = includeLimbs ? new THREE.Group() : null;
  const leftEar = includeLimbs ? new THREE.Group() : null;
  const rightEar = includeLimbs ? new THREE.Group() : null;
  const tail = includeLimbs ? new THREE.Group() : null;

  const restPoses = new Map<THREE.Object3D, ProceduralRestPose>();
  const all = [group, torso, head, leftArm, rightArm, leftFoot, rightFoot, leftEar, rightEar, tail];
  for (const obj of all) {
    if (!obj) continue;
    if (obj !== group && obj !== torso && obj !== head) torso.add(obj);
    restPoses.set(obj, {
      pos: obj.position.clone(),
      quat: obj.quaternion.clone(),
      scale: obj.scale.clone(),
    });
  }

  return {
    parts: {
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
    },
    restPoses,
  };
}

function capturePoseSignature(parts: ProceduralRigParts): string {
  const nodes = [
    parts.torso,
    parts.head,
    parts.leftArm,
    parts.rightArm,
    parts.leftFoot,
    parts.rightFoot,
    parts.leftEar,
    parts.rightEar,
    parts.tail,
  ];
  const vals: number[] = [];
  for (const n of nodes) {
    if (!n) continue;
    vals.push(
      n.position.x,
      n.position.y,
      n.position.z,
      n.quaternion.x,
      n.quaternion.y,
      n.quaternion.z,
      n.quaternion.w,
      n.scale.x,
      n.scale.y,
      n.scale.z,
    );
  }
  for (const v of vals) {
    expect(Number.isFinite(v)).toBe(true);
  }
  return vals.map((v) => v.toFixed(3)).join(',');
}

function createMockPlushie3DRig(): Plushie3DRig {
  const { parts } = createTestRigParts(true);
  const clipNames = [
    'idle', 'walk', 'run', 'sprint', 'jump_up', 'fall', 'land',
    'punch_l', 'punch_r', 'grab_l', 'grab_r', 'throw', 'kick', 'dropkick',
    'block', 'headbutt', 'skill_bo', 'hit_react', 'stunned_loop', 'ko_fly',
    'ko_sleep', 'win', 'lose', 'emote_1', 'ghost_float',
  ];
  const clips = new Map<string, THREE.AnimationClip>();
  for (const name of clipNames) {
    const track = new THREE.VectorKeyframeTrack('.position', [0, 0.5], [0, 0, 0, 0, 0.1, 0]);
    clips.set(name, new THREE.AnimationClip(name, 0.5, [track]));
  }
  const mixer = new THREE.AnimationMixer(parts.group);
  return {
    group: parts.group as THREE.Group,
    head: parts.head!,
    torso: parts.torso!,
    belly: parts.torso!,
    snout: null,
    leftEar: parts.leftEar!,
    rightEar: parts.rightEar!,
    leftArm: parts.leftArm!,
    rightArm: parts.rightArm!,
    leftFoot: parts.leftFoot!,
    rightFoot: parts.rightFoot!,
    tail: parts.tail!,
    leftEye: parts.head!,
    rightEye: parts.head!,
    leftBlush: parts.head!,
    rightBlush: parts.head!,
    backAccessory: null,
    accessoryGroup: new THREE.Group(),
    dizzyStars: null,
    mixer,
    clips,
    bones: {},
    setAccessory: () => undefined,
    playAnimation: () => undefined,
    stopAnimation: () => undefined,
    update: () => undefined,
    dispose: () => undefined,
    setMorphWeights: () => undefined,
    getMorphWeights: () => [],
  };
}

describe('PlushieAnimationController & clip resolution (Phase C)', () => {
  it('resolves every canonical action state and legacy alias to its expected clip with 0.08–0.15s crossfade', () => {
    const expectedClips: Record<string, string> = {
      idle: 'idle',
      walk: 'walk',
      run: 'run',
      jump_up: 'jump_up',
      fall: 'fall',
      land: 'land',
      punch_l: 'punch_l',
      punch_r: 'punch_r',
      grab_l: 'grab_l',
      grab_r: 'grab_r',
      throw: 'throw',
      kick: 'kick',
      dropkick: 'dropkick',
      block: 'block',
      headbutt: 'headbutt',
      skill: 'skill_bo',
      hit_react: 'hit_react',
      stunned: 'stunned_loop',
      ko_fly: 'ko_fly',
      win: 'win',
      lose: 'lose',
      emote: 'emote_1',
      // Legacy aliases
      slapping: 'punch_r',
      grabbing: 'grab_r',
      jumping: 'jump_up',
      ragdoll: 'ko_sleep',
      celebrate: 'win',
      ghost: 'ghost_float',
    };

    const rig = createMockPlushie3DRig();
    const ctrl = createAnimationController(rig, 'bo');

    for (const [state, clipName] of Object.entries(expectedClips)) {
      const resolved = resolveClipNameForAction(state, 'bo', state === 'run' ? 2.0 : 0);
      expect(resolved.clipName).toBe(clipName);

      ctrl.requestStateForAction(state, state === 'run' ? 2.0 : 0);
      expect(ctrl.getActiveClipName()).toBe(clipName);
    }

    for (const cfg of Object.values(ANIMATION_CONFIGS)) {
      expect(cfg.crossfade).toBeGreaterThanOrEqual(0.08);
      expect(cfg.crossfade).toBeLessThanOrEqual(0.15);
    }

    expect(CANONICAL_ANIMATION_STATES.length).toBeGreaterThanOrEqual(22);
    expect(normalizeActionToAnimationState('slapping')).toBe('punch_r');
    expect(normalizeActionToAnimationState('grab_left')).toBe('grab_l');
    expect(normalizeActionToAnimationState('tumbling')).toBe('ko_fly');
  });

  it('produces distinct, finite procedural transforms for all 17+ states without mutating external group transform', () => {
    const statesToVerify = [
      'idle',
      'run',
      'jump_up',
      'land',
      'punch_l',
      'punch_r',
      'grab_l',
      'grab_r',
      'throw',
      'dropkick',
      'block',
      'skill',
      'hit_react',
      'stunned',
      'ko_fly',
      'win',
      'emote',
    ] as const;

    const { parts, restPoses } = createTestRigParts(true);
    const signatures = new Map<string, string>();

    for (const state of statesToVerify) {
      applyProceduralActionPose(parts, restPoses, {
        actionState: state,
        timeSec: 0.72,
        dt: 1 / 60,
        stateElapsed: 0.12,
        speed: state === 'run' ? 3.2 : 0,
        squashY: 1,
        hasActiveGlbClip: false,
        reducedMotion: false,
        emoteIndex: state === 'emote' ? 2 : 0,
      });

      // External group transform owned by StageActorManager must NEVER be overwritten
      expect(parts.group.position.x).toBeCloseTo(2.5, 5);
      expect(parts.group.position.y).toBeCloseTo(0.06, 5);
      expect(parts.group.position.z).toBeCloseTo(-1.2, 5);
      expect(parts.group.rotation.y).toBeCloseTo(0.75, 5);
      expect(parts.group.scale.x).toBeCloseTo(0.55, 5);

      const sig = capturePoseSignature(parts);
      signatures.set(state, sig);
    }

    // Every state must yield a distinct pose signature
    expect(new Set(signatures.values()).size).toBe(statesToVerify.length);

    // Spot-check directional asymmetry & squash/stretch semantics
    applyProceduralActionPose(parts, restPoses, {
      actionState: 'punch_l',
      timeSec: 0.5,
      dt: 1 / 60,
      stateElapsed: 0.1,
      speed: 0,
    });
    const punchLTorsoY = parts.torso!.quaternion.y;
    applyProceduralActionPose(parts, restPoses, {
      actionState: 'punch_r',
      timeSec: 0.5,
      dt: 1 / 60,
      stateElapsed: 0.1,
      speed: 0,
    });
    const punchRTorsoY = parts.torso!.quaternion.y;
    expect(punchLTorsoY * punchRTorsoY).toBeLessThan(0);

    applyProceduralActionPose(parts, restPoses, {
      actionState: 'jump_up',
      timeSec: 0.5,
      dt: 1 / 60,
      stateElapsed: 0.1,
      speed: 0,
    });
    expect(parts.torso!.scale.y).toBeGreaterThan(1.1);

    applyProceduralActionPose(parts, restPoses, {
      actionState: 'land',
      timeSec: 0.5,
      dt: 1 / 60,
      stateElapsed: 0.05,
      speed: 0,
    });
    expect(parts.torso!.scale.y).toBeLessThan(0.9);
  });

  it('drives unmistakable torso/head motion on static 9189916 GLB rigs with null limb bones', () => {
    const { parts, restPoses } = createTestRigParts(false);
    const states = ['idle', 'run', 'jump_up', 'land', 'punch_l', 'punch_r', 'dropkick', 'block', 'skill', 'ko_fly', 'win', 'emote'];
    const sigs = new Set<string>();
    for (const st of states) {
      applyProceduralActionPose(parts, restPoses, {
        actionState: st,
        timeSec: 0.65,
        dt: 1 / 60,
        stateElapsed: 0.11,
        speed: st === 'run' ? 3.0 : 0,
        hasActiveGlbClip: false,
      });
      sigs.add(capturePoseSignature(parts));
    }
    expect(sigs.size).toBe(states.length);
  });

  it('drives VerletSpringSolver with both fx_* and fallback ear_left/ear_right/tail bone names', () => {
    const earLeft = new THREE.Bone();
    const earRight = new THREE.Bone();
    const tail = new THREE.Bone();
    const solver = new VerletSpringSolver();

    solver.stepAndApply({ ear_left: earLeft, ear_right: earRight, tail }, 1 / 60, 0, 0, 0, 0, false);
    solver.stepAndApply({ ear_left: earLeft, ear_right: earRight, tail }, 1 / 60, 8, -4, 3, 0.4, false);

    const earOff = solver.getBoneOffset('ear_left');
    const tailOff = solver.getBoneOffset('tail');
    expect(Math.abs(earOff.rx) + Math.abs(earOff.rz)).toBeGreaterThan(0);
    expect(Math.abs(tailOff.rx) + Math.abs(tailOff.ry)).toBeGreaterThan(0);
    expect(Math.abs(earOff.rx)).toBeLessThanOrEqual(0.46);
    expect(Math.abs(tailOff.ry)).toBeLessThanOrEqual(0.52);

    // Gracefully ignores empty bone maps (static 9189916 GLBs)
    expect(() => solver.stepAndApply({}, 1 / 60, 5, 5, 0, 0, false)).not.toThrow();
  });

  it('spawns bonk stars and dropkick trails in VfxSystem and disposes cleanly', () => {
    const scene = new THREE.Scene();
    const vfx = new VfxSystem(scene);
    vfx.spawnBonkStars(1, 0.2, 2, 6);
    vfx.spawnDropkickTrail(1, 0.2, 2, 0.5, 0xffd43b, 2);
    vfx.triggerHitStop(0.06);
    vfx.update(0.05);
    vfx.dispose();
    expect(scene.children).toHaveLength(0);
  });

  it('propagates desktop actions from PartyPhysicsEngine into mapPhysicsStateToLiveFrame', () => {
    const engine = new PartyPhysicsEngine(
      'plushie_knockout',
      'steaming_dimsum_table',
      [
        { id: 'me', name: 'Me', plushieId: 'bo', color: '#FF6B6B', accessory: 'none', teamId: null, isHost: true, isLocal: true },
        { id: 'bot1', name: 'Bot', plushieId: 'miu', color: '#4DABF7', accessory: 'none', teamId: null, isHost: false, isLocal: false },
      ],
      'me',
      3,
    );
    engine.startMatch();
    engine.getState().phase = 'SCRAMBLE';
    engine.getState().phaseEndsAt = Number.MAX_SAFE_INTEGER;

    const baseInput = {
      dx: 0, dy: 0, bump: false, slap: false, grab: false, skill: false, emote: 0, mash: false, haunt: false,
    };

    // LMB tap -> punch_l
    engine.setLocalInput({ ...baseInput, punchLeft: true, slap: true });
    engine.step(1 / 60);
    expect(mapPhysicsStateToLiveFrame(engine.getState(), 'me').players[0].actionState).toBe('punch_l');

    // Clear timer & RMB tap -> punch_r
    engine.getState().players.get('me')!.hitstopRemaining = 0;
    engine.getState().players.get('me')!.actionState = 'idle';
    engine.getState().players.get('me')!.stamina = 100;
    engine.setLocalInput({ ...baseInput, punchRight: true, slap: true });
    engine.step(1 / 60);
    expect(mapPhysicsStateToLiveFrame(engine.getState(), 'me').players[0].actionState).toBe('punch_r');

    // Space -> jump_up
    engine.getState().players.get('me')!.hitstopRemaining = 0;
    engine.getState().players.get('me')!.actionState = 'idle';
    engine.setLocalInput({ ...baseInput, jump: true });
    engine.step(1 / 60);
    expect(mapPhysicsStateToLiveFrame(engine.getState(), 'me').players[0].actionState).toBe('jump_up');

    // F -> dropkick
    engine.getState().players.get('me')!.z = 0;
    engine.getState().players.get('me')!.vz = 0;
    engine.getState().players.get('me')!.actionState = 'idle';
    engine.setLocalInput({ ...baseInput, dropkick: true });
    engine.step(1 / 60);
    expect(mapPhysicsStateToLiveFrame(engine.getState(), 'me').players[0].actionState).toBe('dropkick');

    // R -> skill (enters 0.4s telegraph wind-up before the move fires)
    engine.getState().players.get('me')!.actionState = 'idle';
    engine.getState().players.get('me')!.z = 0;
    engine.getState().players.get('me')!.vz = 0;
    engine.setLocalInput({ ...baseInput, skill: true });
    engine.step(1 / 60);
    expect(mapPhysicsStateToLiveFrame(engine.getState(), 'me').players[0].actionState).toBe('skill_windup');

    // Emote 2 -> emote_2
    engine.getState().players.get('me')!.actionState = 'idle';
    engine.getState().players.get('me')!.z = 0;
    engine.getState().players.get('me')!.vz = 0;
    engine.setLocalInput({ ...baseInput, emote: 2 });
    engine.step(1 / 60);
    expect(mapPhysicsStateToLiveFrame(engine.getState(), 'me').players[0].actionState).toBe('emote_2');
  });

  it('guards AnimationDebugPanel activation behind ?debugAnim=1 and tracks override/telemetry', () => {
    expect(isDebugAnimUrlEnabled('')).toBe(false);
    expect(isDebugAnimUrlEnabled('?foo=1')).toBe(false);
    expect(isDebugAnimUrlEnabled('?debugAnim=1')).toBe(true);
    expect(isDebugAnimUrlEnabled('?room=BOT-PARTY&debugAnim=1')).toBe(true);

    setDebugAnimationOverride('dropkick');
    expect(getDebugAnimationOverride()).toBe('dropkick');
    reportDebugAnimationTelemetry({ actionState: 'dropkick', clipName: 'dropkick', speciesId: 'bo', speed: 2.5 });
    expect(getDebugAnimationTelemetry().clipName).toBe('dropkick');
    setDebugAnimationOverride(null);
    expect(getDebugAnimationOverride()).toBeNull();
  });
});
