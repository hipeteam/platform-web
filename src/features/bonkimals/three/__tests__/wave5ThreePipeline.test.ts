import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  computeLighterSheenColor,
  createInstancedFurShellPass,
  createPlushieFurMaterial,
  resolveFurShellConfig,
} from '../PlushieFurMaterial';
import {
  blendTier1RigPoses,
  computeEyeLookAtAngles,
  computeFacialMorphWeights,
  computePhysicsBlendWeight,
  MORPH_TARGET_NAMES,
  resolveClipNameForAction,
  selectPlushieLod,
  TIER1_BONE_NAMES,
} from '../rigPoseMath';
import { VerletSpringSolver } from '../VerletSpringSolver';
import {
  ARENA_BACKDROP_PROP_ASSET_IDS,
  ACCESSORY_ASSET_IDS,
  getArenaBackdropPropGlbUrl,
  getAccessoryGlbUrl,
  getWeaponGlbUrl,
  normalizeAccessoryAssetId,
  resolveAccessorySocket,
  WEAPON_ASSET_IDS,
} from '../WeaponAttachmentLoader';
import {
  computeKnockoutScaleRatio,
  computeRisingWaterLevel,
  DEFAULT_COLOR_RUSH_GRID,
} from '../ArenaRenderer';
import { MAP_THEME_PALETTES, resolveMapThemePalette } from '../arenaThemes';
import { mapRoomSnapshotToLiveFrame } from '../../lib/snapshotToLiveFrame';
import { GUMMY_TILE_COLORS, PLUSHIES } from '../../theme';
import { createPlushieRigV2 } from '../PlushieRigV2';
import { getPlushieGlbUrl } from '../plushieGlbLoader';
import { VfxSystem } from '../VfxSystem';
import { StageCamera } from '../StageCamera';

describe('Wave 5 Three.js rendering & rig pipeline', () => {
  it('disables glary fur shells by default and adapts when forceEnable is set', () => {
    const defaultCfg = resolveFurShellConfig({ reducedMotion: false, isMobile: false, hardwareConcurrency: 8, maxTextureSize: 8192, avgFps: 60 });
    expect(defaultCfg.enabled).toBe(false);
    expect(defaultCfg.shellCount).toBe(0);
    expect(defaultCfg.tier).toBe('disabled');

    const desktop = resolveFurShellConfig({ forceEnable: true, reducedMotion: false, isMobile: false, hardwareConcurrency: 8, maxTextureSize: 8192, avgFps: 60 });
    expect(desktop.enabled).toBe(true);
    expect(desktop.shellCount).toBe(5);
    expect(desktop.tier).toBe('desktop');

    const mobile = resolveFurShellConfig({ forceEnable: true, reducedMotion: false, isMobile: true, hardwareConcurrency: 4, maxTextureSize: 4096, avgFps: 58 });
    expect(mobile.enabled).toBe(true);
    expect(mobile.shellCount).toBe(3);
    expect(mobile.tier).toBe('mobile');

    const highPlayerCount = resolveFurShellConfig({ forceEnable: true, reducedMotion: false, isMobile: false, actorCount: 10 });
    expect(highPlayerCount.shellCount).toBe(3);

    const reduced = resolveFurShellConfig({ forceEnable: true, reducedMotion: true, isMobile: false });
    expect(reduced.enabled).toBe(false);
    expect(reduced.shellCount).toBe(0);

    const lowCpu = resolveFurShellConfig({ forceEnable: true, hardwareConcurrency: 2 });
    const lowFps = resolveFurShellConfig({ forceEnable: true, avgFps: 40 });
    const lowGpu = resolveFurShellConfig({ forceEnable: true, isLowTierGpu: true });
    expect(lowCpu.enabled).toBe(false);
    expect(lowFps.enabled).toBe(false);
    expect(lowGpu.enabled).toBe(false);
  });

  it('builds PlushieFurMaterial as non-glare matte MeshStandardMaterial (roughness>=0.9, metalness=0, zero emissive/IBL)', () => {
    const baseHex = '#E59A4C';
    const mat = createPlushieFurMaterial({ baseHex });
    expect(mat).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(mat.roughness).toBeGreaterThanOrEqual(0.9);
    expect(mat.metalness).toBe(0.0);
    expect(mat.envMapIntensity).toBe(0.0);
    expect(mat.emissiveIntensity).toBe(0.0);

    const baseCol = new THREE.Color(baseHex);
    const sheenCol = computeLighterSheenColor(baseHex);
    const baseLum = baseCol.r * 0.299 + baseCol.g * 0.587 + baseCol.b * 0.114;
    const sheenLum = sheenCol.r * 0.299 + sheenCol.g * 0.587 + sheenCol.b * 0.114;
    expect(sheenLum).toBeGreaterThan(baseLum);

    // Keep consistent 9189916 GLB across LOD0 and LOD1 (no Wave-4 _lod1 pop-in)
    expect(getPlushieGlbUrl('bo', 0)).toBe('/assets/bonkimals/models/bo.glb');
    expect(getPlushieGlbUrl('bo', 1)).toBe('/assets/bonkimals/models/bo.glb');

    // Build minimal skinned mesh to verify instanced fur shell binding and disposal when explicitly enabled
    const geo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    const vCount = geo.attributes.position.count;
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(vCount * 4), 4));
    const weights = new Float32Array(vCount * 4);
    for (let i = 0; i < vCount; i += 1) weights[i * 4] = 1;
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
    geo.morphAttributes.position = [new THREE.Float32BufferAttribute(new Float32Array(vCount * 3), 3)];

    const bone = new THREE.Bone();
    const skeleton = new THREE.Skeleton([bone]);
    const baseMesh = new THREE.SkinnedMesh(geo, mat);
    baseMesh.add(bone);
    baseMesh.bind(skeleton);
    baseMesh.morphTargetDictionary = { blink: 0 };
    baseMesh.morphTargetInfluences = [0.25];

    const shellCfg = resolveFurShellConfig({ forceEnable: true, isMobile: false });
    const handle = createInstancedFurShellPass(baseMesh, shellCfg, { baseHex });
    expect(handle).not.toBeNull();
    expect(handle!.geometry.instanceCount).toBe(5);
    expect(handle!.mesh.skeleton).toBe(skeleton);
    expect(handle!.mesh.morphTargetInfluences).toBe(baseMesh.morphTargetInfluences);

    handle!.setShellCount(3);
    expect(handle!.geometry.instanceCount).toBe(3);

    handle!.dispose();
    mat.dispose();
    geo.dispose();
  });

  it('blends 12 Tier-1 rig_poses into parent-relative local quaternions and supports legacy 6-bone poses', () => {
    const bones: Record<string, THREE.Bone> = {};
    TIER1_BONE_NAMES.forEach((name) => {
      bones[name] = new THREE.Bone();
      bones[name].name = name;
    });

    // Pelvis rotated +90deg Y, spine rotated +90deg Y in world => spine local should be identity!
    const q90Y = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    const q180Y = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
    const poses12: Array<[number, number, number, number]> = Array.from({ length: 12 }, (_, idx) => {
      if (idx === 0) return [q90Y.x, q90Y.y, q90Y.z, q90Y.w];
      if (idx === 1) return [q90Y.x, q90Y.y, q90Y.z, q90Y.w];
      if (idx === 2) return [q180Y.x, q180Y.y, q180Y.z, q180Y.w]; // chest +90deg relative to spine
      return [0, 0, 0, 1];
    });

    blendTier1RigPoses(bones, poses12, new THREE.Quaternion(), 1.0);
    expect(Math.abs(bones.pelvis.quaternion.angleTo(q90Y))).toBeLessThan(1e-4);
    expect(Math.abs(bones.spine.quaternion.angleTo(new THREE.Quaternion()))).toBeLessThan(1e-4);
    expect(Math.abs(bones.chest.quaternion.angleTo(q90Y))).toBeLessThan(1e-4);

    // Active-ragdoll blend floor: always retains server physics weight in idle & combat
    expect(computePhysicsBlendWeight('idle', 1.0)).toBeCloseTo(0.22, 4);
    expect(computePhysicsBlendWeight('idle', 0.4)).toBeCloseTo(0.6, 4);
    expect(computePhysicsBlendWeight('punch_l', 1.0)).toBeCloseTo(0.55, 4);
    expect(computePhysicsBlendWeight('run', 1.0)).toBeCloseTo(0.55, 4);
    expect(computePhysicsBlendWeight('ragdoll', 1.0)).toBeGreaterThanOrEqual(0.96);

    // Legacy 6-bone fallback
    const legacy6: Array<[number, number, number, number]> = [
      [0, 0, 0, 1],
      [q90Y.x, q90Y.y, q90Y.z, q90Y.w],
      [0, 0, 0, 1],
      [0, 0, 0, 1],
      [0, 0, 0, 1],
      [0, 0, 0, 1],
    ];
    blendTier1RigPoses(bones, legacy6, new THREE.Quaternion(), 1.0);
    expect(Math.abs(bones.head.quaternion.angleTo(q90Y))).toBeLessThan(1e-4);
  });

  it('clamps all 7 facial morph targets, computes look-at, Verlet springs, LODs, and socket maps', () => {
    const koMorphs = computeFacialMorphWeights({ actionState: 'stunned', timeSec: 1.0, squashY: 0.4, dizzy: 100 });
    expect(MORPH_TARGET_NAMES).toHaveLength(7);
    for (const k of MORPH_TARGET_NAMES) {
      expect(koMorphs[k]).toBeGreaterThanOrEqual(0);
      expect(koMorphs[k]).toBeLessThanOrEqual(1);
    }
    expect(koMorphs.eyes_x).toBeGreaterThan(0.8);
    expect(koMorphs.mouth_ouch).toBeGreaterThan(0.7);
    expect(koMorphs.squash).toBe(1.0);

    const happyMorphs = computeFacialMorphWeights({ actionState: 'celebrate', timeSec: 1.0, squashY: 1.6 });
    expect(happyMorphs.eyes_happy).toBe(1.0);
    expect(happyMorphs.stretch).toBe(1.0);
    expect(happyMorphs.blink).toBe(0);

    // Eye look-at clamps angles & ignores behind targets
    const lookRight = computeEyeLookAtAngles({ x: 0, y: 0.8, z: 0 }, 0, { x: 2, y: 0.8, z: 2 });
    expect(lookRight.yaw).toBeGreaterThan(0);
    expect(Math.abs(lookRight.yaw)).toBeLessThanOrEqual(0.36);
    const lookBehind = computeEyeLookAtAngles({ x: 0, y: 0.8, z: 0 }, 0, { x: 0, y: 0.8, z: -3 });
    expect(lookBehind.yaw).toBe(0);

    // Verlet spring bones respond to acceleration and reset on reducedMotion
    const earL = new THREE.Bone();
    const tail1 = new THREE.Bone();
    const solver = new VerletSpringSolver();
    solver.stepAndApply({ fx_ear_l: earL, fx_tail_1: tail1 }, 1 / 60, 0, 0, 0, 0, false);
    solver.stepAndApply({ fx_ear_l: earL, fx_tail_1: tail1 }, 1 / 60, 6, 4, 2, 0, false);
    const offset = solver.getBoneOffset('fx_ear_l');
    expect(Math.abs(offset.rx) + Math.abs(offset.rz)).toBeGreaterThan(0);
    solver.stepAndApply({ fx_ear_l: earL, fx_tail_1: tail1 }, 1 / 60, 0, 0, 0, 0, true);
    expect(solver.getBoneOffset('fx_ear_l')).toEqual({ rx: 0, ry: 0, rz: 0 });

    // LOD switching & clip resolution
    expect(selectPlushieLod(5, 4, false)).toBe(0);
    expect(selectPlushieLod(16, 4, false)).toBe(1);
    expect(selectPlushieLod(5, 8, false)).toBe(1);
    expect(resolveClipNameForAction('skill', 'hatde', 0)).toEqual({ clipName: 'skill_hatde', loop: false });

    // 14 weapons, 5 accessories, and 2 backdrop props
    expect(WEAPON_ASSET_IDS).toHaveLength(14);
    expect(ACCESSORY_ASSET_IDS).toHaveLength(5);
    expect(ARENA_BACKDROP_PROP_ASSET_IDS).toEqual(['prize-wheel', 'prizes']);
    expect(getArenaBackdropPropGlbUrl('prize-wheel')).toBe('/assets/bonkimals/props/kenney-mini-arcade/prize-wheel.glb');
    expect(getArenaBackdropPropGlbUrl('prizes')).toBe('/assets/bonkimals/props/kenney-mini-arcade/prizes.glb');
    expect(getWeaponGlbUrl('toy_hammer')).toBe('/assets/bonkimals/weapons/toy_hammer.glb');
    expect(getAccessoryGlbUrl('bowtie')).toBe('/assets/bonkimals/accessories/bowtie.glb');
    expect(normalizeAccessoryAssetId('ribbon')).toBe('bowtie');
    expect(resolveAccessorySocket('ribbon')).toBe('socket_neck');
    expect(resolveAccessorySocket('sunglasses')).toBe('socket_eyes');
    expect(resolveAccessorySocket('crown')).toBe('socket_head');
  });

  it('validates ArenaRenderer grid/zone/water helpers, 12 map themes, and mapPhysicsStateToLiveFrame', () => {
    expect(DEFAULT_COLOR_RUSH_GRID).toHaveLength(8);
    expect(DEFAULT_COLOR_RUSH_GRID[0]).toHaveLength(12);
    for (const row of DEFAULT_COLOR_RUSH_GRID) {
      for (const cell of row) {
        expect(cell in GUMMY_TILE_COLORS).toBe(true);
      }
    }

    expect(computeKnockoutScaleRatio({ minX: 0, maxX: 12 })).toBeCloseTo(1.0);
    expect(computeKnockoutScaleRatio({ minX: 3, maxX: 9 })).toBeCloseTo(0.5);
    const fullWater = computeRisingWaterLevel('floating_ducky_tub', { minX: 0, maxX: 12 }, 0, true);
    const shrunkWater = computeRisingWaterLevel('floating_ducky_tub', { minX: 3, maxX: 9 }, 0, true);
    expect(shrunkWater).toBeGreaterThan(fullWater);

    expect(Object.keys(MAP_THEME_PALETTES).length).toBeGreaterThanOrEqual(12);
    expect(resolveMapThemePalette('floating_ducky_tub').waterVisible).toBe(true);

    const frame = mapRoomSnapshotToLiveFrame(
      {
        room_code: 'WAVE5',
        tick: 1,
        phase: 'scramble',
        mode: 'color_rush',
        map_id: 'gummy_spring_box',
        round_number: 1,
        max_rounds: 3,
        win_target: 3,
        round_time_remaining: 60,
        podium: [],
        winner_id: null,
        players: [
          {
            id: 'p1',
            name: 'P1',
            plushie_type: 'bo',
            color: '#FF6B6B',
            accessory: 'crown',
            team_id: 0,
            is_host: true,
            is_eliminated: false,
            position: [0, 1, 0],
            rotation: [0, 0, 0, 1],
            linear_velocity: [0, 0, 0],
            angular_velocity: [0, 0, 0],
            state: 'idle',
            stamina: 100,
            max_stamina: 100,
            score: 0,
            round_wins: 0,
          },
          {
            id: 'p2',
            name: 'P2',
            plushie_type: 'miu',
            color: '#4DABF7',
            accessory: 'ribbon',
            team_id: 1,
            is_host: false,
            is_eliminated: false,
            position: [2, 1, 0],
            rotation: [0, 0, 0, 1],
            linear_velocity: [0, 0, 0],
            angular_velocity: [0, 0, 0],
            state: 'idle',
            stamina: 100,
            max_stamina: 100,
            score: 0,
            round_wins: 0,
          },
        ],
        ground_items: [],
        hazards: [],
        ghosts: [],
      },
      'p1',
    );
    expect(frame.players).toHaveLength(2);
    expect(frame.players[0].isMe).toBe(true);
    expect(frame.players[0].teamId).toBe('red');
    expect(frame.players[1].accessory).toBe('ribbon');
  });

  it('exercises VfxSystem pools, hit-stop callback, trauma shake, and StageCamera KO pulse cleanly', () => {
    const scene = new THREE.Scene();
    const vfx = new VfxSystem(scene);
    let hitStopDuration = 0;
    vfx.setHitStopCallback((d) => { hitStopDuration = d; });

    vfx.triggerHitStop(0.04);
    expect(hitStopDuration).toBe(0.04);
    expect(vfx.consumeHitStop(0.016)).toBeCloseTo(0.14);

    vfx.addTrauma(0.8);
    expect(vfx.getTrauma()).toBeCloseTo(0.8);
    const shake = new THREE.Vector3();
    vfx.getShakeOffset(shake);
    expect(shake.length()).toBeGreaterThanOrEqual(0);

    vfx.spawnFluffBurst(0, 0, 0, 4);
    vfx.spawnImpactRing(1, 1, 0xffd43b);
    vfx.spawnIceBurst(0, 0, 0, 3);
    vfx.spawnTaserArc(0, 0, 0, 2);
    vfx.spawnConfettiBurst(0, 2, 0, 12);
    vfx.syncDizzyStars('p1', 0, 0, 0, true, 1.0);
    vfx.update(0.1);
    expect(vfx.getTrauma()).toBeLessThan(0.8);

    const cam = new StageCamera();
    cam.startMatchIntro(false);
    expect(cam.getKoTimeScale()).toBe(1.0);
    cam.triggerKoPulse(1, 2, false);
    expect(cam.getKoTimeScale()).toBeCloseTo(0.35);

    vfx.dispose();
    expect(scene.children).toHaveLength(0);
  });

  it('exposes real rig object nodes on PlushieRigV2 without a shared global stub mesh', () => {
    const rigA = createPlushieRigV2(PLUSHIES[0]);
    const rigB = createPlushieRigV2(PLUSHIES[1]);

    expect(rigA.head).toBe(rigA.group);
    expect(rigA.torso).toBe(rigA.group);
    expect(rigA.leftArm).toBe(rigA.group);
    expect(rigA.rightArm).toBe(rigA.group);
    expect(rigA.head).not.toBe(rigB.head);
    expect(rigA.torso).not.toBe(rigB.torso);

    rigA.dispose();
    rigB.dispose();
  });
});
