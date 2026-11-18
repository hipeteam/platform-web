import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { BeastArchetype, BeastElement, BeastRarity, BeastVariant } from '../types/beast.types';
import { BEAST_CATALOG } from './beastCatalog';
import { beastSilhouette } from './beastSilhouette';
import { attachProceduralBeastRig } from './proceduralBeastRig';
import { attachQilinRig, isQilinSpecies } from './qilinRig';
import { staticBodyPlan, staticBodyPose, staticMotionPhase } from './staticBodyMotion';
import { attachSpeciesMarks } from './speciesMarks';
import { disposeObject3D } from './threeDisposeUtils';
import { resolveBeastModelUrl } from './beastModelCatalog';

export type BeastAnimState = 'idle' | 'walk' | 'attack' | 'hurt' | 'death';

export interface Beast3DInstance {
  group: THREE.Group;
  modelRoot: THREE.Group;
  mixer: THREE.AnimationMixer | null;
  auraRing: THREE.Mesh;
  satellites: THREE.Group;
  headHeight: number;
  currentState: BeastAnimState;
  setState: (state: BeastAnimState) => void;
  setHurtFlash: (isHurt: boolean) => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

export const ELEMENT_3D_COLORS: Record<BeastElement, { main: number; emissive: number; light: number }> = {
  fire: { main: 0xf43f5e, emissive: 0xe11d48, light: 0xfda4af },
  water: { main: 0x0284c7, emissive: 0x0369a1, light: 0xbae6fd },
  nature: { main: 0x16a34a, emissive: 0x15803d, light: 0x86efac },
  wind: { main: 0x14b8a6, emissive: 0x0d9488, light: 0x99f6e4 },
  earth: { main: 0xb45309, emissive: 0x9a3412, light: 0xfde68a },
  ice: { main: 0x22d3ee, emissive: 0x0891b2, light: 0xcffafe },
  lightning: { main: 0xfacc15, emissive: 0xeab308, light: 0xfef08a },
  light: { main: 0xfef9c3, emissive: 0xfde68a, light: 0xffffff },
  dark: { main: 0x6d28d9, emissive: 0x5b21b6, light: 0xe9d5ff },
};

const ABERRANT_RIFT_HEX = 0x9f1239;


export function resolveBeastGlbUrl(speciesId: string, _archetype: BeastArchetype, _stage: number = 1): string | null {
  return resolveBeastModelUrl(speciesId);
}

export type PropModelKey = 'tree' | 'rock' | 'pillar' | 'totem' | 'plant';

const PROP_URLS: Record<PropModelKey, string> = {
  tree: '/assets/models/props/tree.glb',
  rock: '/assets/models/props/rock.glb',
  pillar: '/assets/models/props/pillar.glb',
  totem: '/assets/models/props/totem.glb',
  plant: '/assets/models/props/plant.glb',
};

const gltfCache = new Map<string, Promise<GLTF>>();
let loaderInstance: GLTFLoader | null = null;

function getLoader(): GLTFLoader {
  if (!loaderInstance) {
    loaderInstance = new GLTFLoader();
    if (typeof loaderInstance.setMeshoptDecoder === 'function') {
      loaderInstance.setMeshoptDecoder(MeshoptDecoder);
    }
  }
  return loaderInstance;
}

export function loadCachedGLTF(url: string): Promise<GLTF> {
  const existing = gltfCache.get(url);
  if (existing) return existing;

  const promise = new Promise<GLTF>((resolve, reject) => {
    getLoader().load(
      url,
      (gltf) => resolve(gltf),
      undefined,
      (err) => {
        gltfCache.delete(url);
        reject(err);
      },
    );
  });

  gltfCache.set(url, promise);
  return promise;
}

export function clearGltfCache(): void {
  gltfCache.clear();
}

export async function loadEnvironmentProp3D(key: PropModelKey, targetHeight: number = 2.5, tintHex?: number): Promise<THREE.Group> {
  if (key === 'tree' || key === 'plant') {
    const { createNaturalTree } = await import('./organicScenery');
    return createNaturalTree(targetHeight, key === 'plant' ? 0.62 : 1);
  }
  const container = new THREE.Group();
  try {
    const gltf = await loadCachedGLTF(PROP_URLS[key]);
    const cloned = gltf.scene.clone(true);

    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.y, size.x, size.z, 0.001);
    const scale = targetHeight / maxDim;
    cloned.scale.setScalar(scale);

    const scaledBox = new THREE.Box3().setFromObject(cloned);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    cloned.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);

    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (!mesh.material) return;
        const src = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        const mat = src.clone() as THREE.MeshStandardMaterial;
        if (tintHex && (key === 'pillar' || key === 'totem') && mat.color) {
          mat.color.lerp(new THREE.Color(tintHex), 0.1);
        }
        mesh.material = mat;
      }
    });

    container.add(cloned);
  } catch {
    if (key !== 'rock') {
      try {
        return loadEnvironmentProp3D('rock', targetHeight);
      } catch {
        /* keep empty rather than a cone/dodecahedron placeholder */
      }
    }
  }
  return container;
}

const calmedWalkClips = new WeakSet<THREE.AnimationClip>();
const qilinWalkClips = new WeakSet<THREE.AnimationClip>();

function quaternionSamples(track: THREE.KeyframeTrack): THREE.Quaternion[] {
  const values = track.values;
  const samples: THREE.Quaternion[] = [];
  for (let i = 0; i < track.times.length; i += 1) {
    samples.push(new THREE.Quaternion(values[i * 4], values[i * 4 + 1], values[i * 4 + 2], values[i * 4 + 3]));
  }
  return samples;
}

function writeQuaternionSamples(track: THREE.KeyframeTrack, samples: THREE.Quaternion[]) {
  const values = track.values;
  samples.forEach((sample, index) => {
    sample.normalize();
    values[index * 4] = sample.x;
    values[index * 4 + 1] = sample.y;
    values[index * 4 + 2] = sample.z;
    values[index * 4 + 3] = sample.w;
  });
}

function blendTowardFirst(samples: THREE.Quaternion[], keep: number): THREE.Quaternion[] {
  const base = samples[0].clone();
  return samples.map((sample) => base.clone().slerp(sample, keep));
}

function smoothLoopingQuaternions(samples: THREE.Quaternion[], radius: number, passes: number): THREE.Quaternion[] {
  let current = samples.map((sample) => sample.clone());
  const count = current.length;
  for (let pass = 0; pass < passes; pass += 1) {
    current = current.map((_, index) => {
      const sum = new THREE.Quaternion(0, 0, 0, 0);
      const reference = current[index];
      for (let offset = -radius; offset <= radius; offset += 1) {
        const sample = current[(index + offset + count) % count].clone();
        if (reference.dot(sample) < 0) sample.set(-sample.x, -sample.y, -sample.z, -sample.w);
        sum.x += sample.x;
        sum.y += sample.y;
        sum.z += sample.z;
        sum.w += sample.w;
      }
      return sum.normalize();
    });
  }
  return current;
}

/** Meshy's quadruped exports can snap their lower legs and hooves during a walk. */
export function calmQuadrupedWalkClip(clip: THREE.AnimationClip) {
  if (calmedWalkClips.has(clip) || !/walk/i.test(clip.name)) return;
  calmedWalkClips.add(clip);
  for (const track of clip.tracks) {
    if (!track.name.endsWith('.quaternion')) continue;
    const bone = track.name.slice(0, -'.quaternion'.length).split('.').pop() || '';
    const radius = /leg2$/i.test(bone) ? 3 : /leg1$/i.test(bone) ? 2 : /frontleg0$/i.test(bone) ? 1 : 0;
    const passes = /leg2$/i.test(bone) ? 3 : radius > 0 ? 2 : 0;
    const keep = /leg2$/i.test(bone) ? 0.72 : /leg1$/i.test(bone) ? 0.8 : /frontleg0$/i.test(bone) ? 0.88 : 1;
    if (radius === 0 || track.times.length < radius * 2 + 1) continue;
    const smoothed = smoothLoopingQuaternions(quaternionSamples(track), radius, passes);
    writeQuaternionSamples(track, keep < 1 ? blendTowardFirst(smoothed, keep) : smoothed);
  }
}

/**
 * The Qilin export shares the tiger's skeleton layout, but its front lower-leg
 * keys contain abrupt rotations that make the hooves snap on every stride.
 * Smooth only those joints, preserving the authored gait and body motion.
 */
export function repairQilinWalkClip(clip: THREE.AnimationClip) {
  if (qilinWalkClips.has(clip) || !/walk/i.test(clip.name)) return;
  qilinWalkClips.add(clip);
  for (const track of clip.tracks) {
    if (!track.name.endsWith('.quaternion')) continue;
    const bone = track.name.slice(0, -'.quaternion'.length).split('.').pop() || '';
    if (!/^(?:R_)?frontleg[12]$/i.test(bone) || track.times.length < 7) continue;
    const smoothed = smoothLoopingQuaternions(quaternionSamples(track), 2, 2);
    writeQuaternionSamples(track, smoothed);
  }
}

function findMatchingClip(clips: THREE.AnimationClip[], state: BeastAnimState): THREE.AnimationClip | null {
  if (!clips || clips.length === 0) return null;

  const labelFor = (name: string) => name
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .join('_');

  return clips.find((clip) => {
    const parts = clip.name.split(/[|:]/); const label = labelFor(parts[parts.length - 1] ?? clip.name);
    const has = (pattern: RegExp) => pattern.test(`_${label}_`);
    const hasIdleQualifier = has(/_(idle\d*|survey|breathe|stand|parrot_a)_/);
    const isTransient = has(/_(hit\w*|hurt\w*|react\w*|jump\w*|land|attack\w*|death\w*|dead\w*)_/);

    switch (state) {
      case 'idle':
        return (has(/_(idle\d*|survey|breathe|stand|flying_idle)_/) || /^parrot_a_?$/.test(label))
          && !isTransient;
      case 'walk':
        return has(/_(walk\w*|run\w*|gallop\w*|locomotion|fast_flying|fly_loop)_/)
          && !hasIdleQualifier;
      case 'attack':
        return has(/_(attack\w*|bite\w*|slash\w*|chop\w*|punch\w*|headbutt\w*|roar\w*|strike\w*|stomp\w*)_/);
      case 'hurt':
        return has(/_(hit\w*|hurt\w*|react\w*|duck)_/);
      case 'death':
        return has(/_(death\w*|dead\w*|die\w*)_/);
      default:
        return false;
    }
  }) ?? null;
}

// Models that only have a Walk clip but need to play a gentle idling step in Codex/Roster/Detail
const WALK_ONLY_SPECIES = new Set([
  'ember_lizard',
  'obsidian_lynx',
  'storm_lynx',
  'lunar_tiger_cub',
  'astral_white_tiger',
]);

export function poseForState(
  clips: THREE.AnimationClip[],
  state: BeastAnimState,
  speciesId?: string,
): { clip: THREE.AnimationClip; timeScale: number } | null {
  const direct = findMatchingClip(clips, state);
  if (direct) return { clip: direct, timeScale: 1 };

  // If in idle state and species is known to have only walk/walking clip, reuse walk clip at gentle slow pace
  if (state === 'idle') {
    const isWalkOnly = speciesId ? WALK_ONLY_SPECIES.has(speciesId) : false;
    if (isWalkOnly) {
      const walkClip = findMatchingClip(clips, 'walk');
      if (walkClip) return { clip: walkClip, timeScale: 0.55 };
    }
  }

  // If in walk state but model only has idle, reuse idle clip at slightly elevated pace
  if (state === 'walk') {
    const idleClip = findMatchingClip(clips, 'idle');
    if (idleClip) return { clip: idleClip, timeScale: 1.25 };
  }

  return null;
}

export interface CreateBeast3DOptions {
  speciesId: string;
  element?: BeastElement;
  stage?: 1 | 2 | 3;
  level?: number;
  rarity?: BeastRarity;
  isShiny?: boolean;
  variant?: BeastVariant;
  targetHeight?: number;
}

export interface BeastVisualProgression {
  hasStageX: boolean;
  hasStageY: boolean;
  hasStageZ: boolean;
  orbitingAccents: number;
}

export function resolveBeastVisualProgression(stage: number, level: number, variant: BeastVariant): BeastVisualProgression {
  return {
    hasStageX: stage >= 2 || level >= 5,
    hasStageY: stage >= 2 || level >= 8,
    hasStageZ: stage >= 3 || level >= 15 || variant === 'celestial',
    orbitingAccents: stage >= 3 ? 2 : 0,
  };
}

/** Body height by evolution stage and level. Stars do not change this scale. */
export function beastGrowthScale(stage: number, level: number): number {
  if (stage === 3 || level >= 16) return 1.28;
  if (stage === 2 || level >= 6) return 1.08;
  if (stage === 1 && level <= 2) return 0.72;
  return 0.92;
}

export async function createBeast3DInstance(options: CreateBeast3DOptions): Promise<Beast3DInstance> {
  const species = BEAST_CATALOG[options.speciesId];
  const archetype: BeastArchetype = species ? species.archetype : 'dragon';
  const group = species ? species.group : 'beast';
  const element: BeastElement = options.element || (species ? species.element : 'fire');
  const level = options.level || 1;
  const stage = options.stage || (level >= 16 ? 3 : level >= 6 ? 2 : species ? species.stage : 1);
  const variant: BeastVariant = options.variant || (options.isShiny ? 'shiny' : 'normal');
  const visualProgression = resolveBeastVisualProgression(stage, level, variant);
  const growthScale = beastGrowthScale(stage, level);
  const targetHeight = (options.targetHeight || 2.1) * growthScale;

  const elemColors = ELEMENT_3D_COLORS[element] || ELEMENT_3D_COLORS.fire;
  let tintColor = new THREE.Color(elemColors.main);
  let emissiveColor = new THREE.Color(elemColors.emissive);

  if (variant === 'shiny') {
    tintColor = new THREE.Color(0xfacc15);
    emissiveColor = new THREE.Color(0xf59e0b);
  } else if (variant === 'corrupted') {
    tintColor = new THREE.Color(0x9333ea);
    emissiveColor = new THREE.Color(0x6b21a8);
  } else if (variant === 'celestial') {
    tintColor = new THREE.Color(0x38bdf8);
    emissiveColor = new THREE.Color(0x818cf8);
  } else if (group === 'aberrant') {
    tintColor.lerp(new THREE.Color(ABERRANT_RIFT_HEX), 0.32);
    emissiveColor.lerp(new THREE.Color(ABERRANT_RIFT_HEX), 0.4);
  }

  if (options.speciesId === 'dawn_lion' && variant === 'normal') {
    tintColor.setHex(0xf4c15e);
    emissiveColor.setHex(0xffd778);
  }
  if (options.speciesId === 'aurora_wyrm' && variant === 'normal') {
    tintColor.setHex(0x42d6c5);
    emissiveColor.setHex(0x9b6dff);
  }

  const rootGroup = new THREE.Group();
  const modelRoot = new THREE.Group();
  rootGroup.add(modelRoot);

  // 1. Clean Flat Elemental Rune Aura on Ground (Flush with battle pedestal, NO floating hoops)
  const ringGeo = new THREE.RingGeometry(targetHeight * 0.36, targetHeight * 0.44, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: tintColor,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const auraRing = new THREE.Mesh(ringGeo, ringMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.02;
  rootGroup.add(auraRing);

  let riftRing: THREE.Mesh | null = null;
  if (group === 'aberrant') {
    const riftGeo = new THREE.RingGeometry(targetHeight * 0.22, targetHeight * 0.3, 6);
    const riftMat = new THREE.MeshBasicMaterial({
      color: ABERRANT_RIFT_HEX,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    riftRing = new THREE.Mesh(riftGeo, riftMat);
    riftRing.rotation.x = -Math.PI / 2;
    riftRing.position.y = 0.04;
    rootGroup.add(riftRing);
  }

  // 2. Clean Satellites Group (Kept empty of detached floating geometry to avoid clutter)
  const satellites = new THREE.Group();
  rootGroup.add(satellites);

  // NOTE: All detached floating cones, fake bone wings (xương), floating halos (vòng),
  // and floating detached horns/crowns (vương miện) in mid-air have been removed.
  // Evolutionary progress and rarity are expressed cleanly through biological scale
  // and rich elemental body luminescence (emissive depth) on the creature's own anatomy.

  const meshesForFlash: THREE.MeshStandardMaterial[] = [];
  let mixer: THREE.AnimationMixer | null = null;
  let clips: THREE.AnimationClip[] = [];
  let activeAction: THREE.AnimationAction | null = null;
  let currentState: BeastAnimState = 'idle';
  let hurtFlashActive = false;
  let stateTimer = 0;
  let attackUsesClip = false;
  const reduceMotion = typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let clonedSceneRef: THREE.Group | null = null;

  const activateStateClip = (state: BeastAnimState): boolean => {
    if (!mixer) return false;
    if (reduceMotion && (state === 'idle' || state === 'walk')) {
      mixer.stopAllAction();
      activeAction = null;
      return false;
    }
    const pose = poseForState(clips, state, options.speciesId);
    if (!pose) {
      mixer.stopAllAction();
      activeAction = null;
      return false;
    }

    const nextAction = mixer.clipAction(pose.clip);
    nextAction.reset();
    nextAction.timeScale = pose.timeScale;
    const isOneShot = state === 'attack' || state === 'hurt' || state === 'death';
    nextAction.setLoop(isOneShot ? THREE.LoopOnce : THREE.LoopRepeat, isOneShot ? 1 : Infinity);
    nextAction.clampWhenFinished = isOneShot;
    nextAction.play();
    if (activeAction && nextAction !== activeAction) activeAction.crossFadeTo(nextAction, 0.18, false);
    activeAction = nextAction;
    return true;
  };

  const url = resolveBeastGlbUrl(options.speciesId, archetype, stage);

  if (url) {
  try {
    const gltf = await loadCachedGLTF(url);
    if (options.speciesId === 'ember_lizard') {
        gltf.animations.forEach(calmQuadrupedWalkClip);
    }
    const clonedScene = SkeletonUtils.clone(gltf.scene) as THREE.Group;
    clonedSceneRef = clonedScene;
      let qilinClips: THREE.AnimationClip[] = [];
      if (isQilinSpecies(options.speciesId)) {
        qilinClips = attachQilinRig(clonedScene);
      }
      // Meshy fox-spirit.glb was exported lying on its side: the body length is
      // along local -Z instead of local +Y. Stand it up before measuring/fitting.
      if (options.speciesId === 'fox_spirit' || options.speciesId === 'nimbus_fox' || options.speciesId === 'gleam_fox') {
        clonedScene.rotation.x = Math.PI / 2;
      }
    // Normalize bounding box
    clonedScene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clonedScene);
    const size = new THREE.Vector3();
    box.getSize(size);

    const maxDim = Math.max(size.y, size.x, size.z, 0.001);
    const normScale = targetHeight / maxDim;
    const silhouette = beastSilhouette(options.speciesId);
    clonedScene.scale.set(normScale * silhouette.x, normScale * silhouette.y, normScale * silhouette.z);

    clonedScene.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(clonedScene);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);

    clonedScene.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);

    // Clone materials & apply elemental tint + shadow flags
    clonedScene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const origMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        if (origMat) {
          const mat = origMat.clone() as THREE.MeshStandardMaterial;
          mat.flatShading = false;
          if (mat.color) {
            if (element === 'dark') {
              mat.color.multiplyScalar(0.28).lerp(tintColor, 0.75);
              mat.roughness = 0.85;
            } else if (element === 'light') {
              mat.color.lerp(new THREE.Color(0xffffff), 0.5).lerp(tintColor, 0.4);
            } else if (element === 'ice') {
              mat.color.lerp(new THREE.Color(0xf0fdfa), 0.35).lerp(tintColor, 0.55);
            } else if (element === 'fire') {
              mat.color.lerp(tintColor, 0.55);
            } else {
              const tintStrength = variant === 'normal' ? 0.38 : 0.6;
              mat.color.lerp(tintColor, tintStrength);
            }
          }
          if ('emissive' in mat && mat.emissive) {
            mat.emissive.copy(emissiveColor);
            let baseEmissive = variant === 'normal' ? 0.18 : 0.28;
            if (element === 'dark') baseEmissive = 0.22;
            if (element === 'light') baseEmissive = 0.25;
            if (element === 'fire') baseEmissive = 0.25;
            if (group === 'aberrant') {
              mat.emissive.lerp(new THREE.Color(ABERRANT_RIFT_HEX), 0.48);
              baseEmissive += 0.08;
            }
            if (visualProgression.hasStageX) baseEmissive += 0.03;
            if (visualProgression.hasStageZ) baseEmissive += 0.05;
            mat.emissiveIntensity = baseEmissive;
          }
          if (!mat.roughnessMap && typeof mat.roughness === 'number' && mat.roughness < 0.55) {
            mat.roughness = 0.78;
          }
          if (typeof mat.metalness === 'number') {
            mat.metalness = Math.min(mat.metalness, 0.06);
          }
          mesh.material = mat;
          meshesForFlash.push(mat);
        }
      }
    });

    modelRoot.add(clonedScene);
      meshesForFlash.push(
        ...attachSpeciesMarks(clonedScene, options.speciesId, {
      color: tintColor.getHex(),
      emissive: emissiveColor.getHex(),
        }),
      );

      // If GLTF has authored animations (including morph-target clips like parrot.glb, or skeleton clips),
      // we prioritize them over procedural rigs. Only generate procedural rigs when gltf.animations is empty.
      // Exception: Kỳ Lân (cloud_ram/cloud_fawn/celestial_qilin_lord) has severe exporter defects in its authored
      // skeleton joints and weights (broken 4 limbs); it uses its dedicated procedural quadruped rig and clips.
      const isQilin = isQilinSpecies(options.speciesId);
      const hasAuthoredAnims = !isQilin && gltf.animations && gltf.animations.length > 0;
      const generatedClips = isQilin
        ? qilinClips
        : hasAuthoredAnims
        ? []
        : (
          options.speciesId === 'tempest_hydra' ||
          options.speciesId === 'fox_spirit' ||
          options.speciesId === 'nimbus_fox' ||
          options.speciesId === 'gleam_fox' ||
          options.speciesId === 'rabbit_moon' ||
          options.speciesId === 'gale_hare' ||
          options.speciesId === 'lumen_hare' ||
          options.speciesId === 'peat_toad' ||
          options.speciesId === 'peat_tadpole' ||
          options.speciesId === 'mire_colossus_toad' ||
          options.speciesId === 'fen_crocodile' ||
          options.speciesId === 'marsh_leviathan' ||
          options.speciesId === 'coral_manta' ||
          options.speciesId === 'leech_ray' ||
          options.speciesId === 'mangrove_ray' ||
          options.speciesId === 'static_finch' ||
          options.speciesId === 'seed_sprout' ||
          options.speciesId === 'bloom_beast' ||
          options.speciesId === 'aurora_wyrm'
        ? []
        : attachProceduralBeastRig(
            clonedScene,
            options.speciesId === 'quill_porcupine' ? 'raptor' : archetype,
            options.speciesId === 'rex_primordial' ||
            options.speciesId === 'rex_hatchling' ||
            options.speciesId === 'tyrant_rex_emperor' ||
            options.speciesId === 'caldera_tyrant',
          ));
      clips = isQilin ? generatedClips : hasAuthoredAnims ? gltf.animations : generatedClips;
    if (clips.length > 0) {
      mixer = new THREE.AnimationMixer(clonedScene);
      activateStateClip('idle');
    }
  } catch {
    // Preserve the actual mesh if optional species marks or animation setup fails.
    // Only hide the viewport when loading failed before any model was attached.
    if (modelRoot.children.length === 0) {
      rootGroup.visible = false;
    }
  }
  } else {
    rootGroup.visible = false;
  }

  const bodyPlan = staticBodyPlan(options.speciesId);
  const motionPhase = staticMotionPhase(options.speciesId);

  const setState = (nextState: BeastAnimState) => {
    if (currentState === nextState) return;
    currentState = nextState;
    stateTimer = 0;
    attackUsesClip = false;

    const hasStateClip = activateStateClip(nextState)
      || (nextState === 'walk' && activateStateClip('idle'));
    attackUsesClip = nextState === 'attack' && hasStateClip;
  };

  const setHurtFlash = (isHurt: boolean) => {
    if (hurtFlashActive === isHurt) return;
    hurtFlashActive = isHurt;
    for (const mat of meshesForFlash) {
      if ('emissive' in mat && mat.emissive) {
        if (isHurt) {
          mat.emissive.setHex(0xff1111);
          mat.emissiveIntensity = 1.4;
        } else {
          mat.emissive.copy(emissiveColor);
          mat.emissiveIntensity = variant === 'normal' ? 0.16 : 0.36;
        }
      }
    }
  };

  const update = (dt: number, elapsed: number) => {
    stateTimer += dt;
    if (mixer) {
      mixer.update(dt);
    }

    // Subtle breathing pulse for ground aura ring
    auraRing.rotation.z = elapsed * 0.8;
    auraRing.scale.setScalar(1.0 + Math.sin(elapsed * 1.8) * 0.04);
    if (riftRing) {
      riftRing.rotation.z = -elapsed * 1.6;
      riftRing.scale.setScalar(1.0 + Math.sin(elapsed * 3.2) * 0.08);
    }

    if (!activeAction) {
      const pose = staticBodyPose(bodyPlan, currentState, elapsed, stateTimer, reduceMotion, motionPhase);
      const follow = currentState === 'death' ? dt * 6 : dt * 8;
      if (currentState === 'attack' || currentState === 'hurt') {
        modelRoot.position.y = pose.y;
        modelRoot.position.z = pose.z;
        modelRoot.rotation.x = pose.rotX;
        modelRoot.rotation.y = pose.rotY;
        modelRoot.rotation.z = pose.rotZ;
      } else {
        modelRoot.position.y = currentState === 'death' ? THREE.MathUtils.lerp(modelRoot.position.y, pose.y, follow) : pose.y;
        modelRoot.position.z = THREE.MathUtils.lerp(modelRoot.position.z, pose.z, follow);
        modelRoot.rotation.x = THREE.MathUtils.lerp(modelRoot.rotation.x, pose.rotX, follow);
        modelRoot.rotation.y = THREE.MathUtils.lerp(modelRoot.rotation.y, pose.rotY, follow);
        modelRoot.rotation.z = THREE.MathUtils.lerp(modelRoot.rotation.z, pose.rotZ, follow);
      }
      modelRoot.scale.set(1, 1, 1);
    } else if (currentState === 'death') {
      modelRoot.rotation.z = THREE.MathUtils.lerp(modelRoot.rotation.z, Math.PI * 0.45, dt * 6);
      modelRoot.position.y = THREE.MathUtils.lerp(modelRoot.position.y, -0.2, dt * 6);
    } else if (currentState === 'attack') {
      const strike = Math.sin(Math.min(1, stateTimer * 3.2) * Math.PI);
      if (attackUsesClip) {
        modelRoot.position.y = THREE.MathUtils.lerp(modelRoot.position.y, 0, dt * 8);
        modelRoot.position.z = THREE.MathUtils.lerp(modelRoot.position.z, 0, dt * 8);
        modelRoot.rotation.x = THREE.MathUtils.lerp(modelRoot.rotation.x, 0, dt * 8);
      } else {
        modelRoot.position.z = strike * 0.62;
        modelRoot.position.y = strike * 0.16;
        modelRoot.rotation.x = strike * 0.42;
      }
    } else if (currentState === 'hurt') {
      modelRoot.position.y = Math.sin(stateTimer * 25) * 0.08;
      modelRoot.rotation.z = Math.sin(stateTimer * 30) * 0.12;
    } else {
      modelRoot.rotation.x = THREE.MathUtils.lerp(modelRoot.rotation.x, 0, dt * 8);
      modelRoot.rotation.z = THREE.MathUtils.lerp(modelRoot.rotation.z, 0, dt * 8);
      modelRoot.position.z = THREE.MathUtils.lerp(modelRoot.position.z, 0, dt * 8);
      modelRoot.position.y = THREE.MathUtils.lerp(modelRoot.position.y, 0, dt * 8);
    }
  };

  const dispose = () => {
    if (mixer) {
      mixer.stopAllAction();
      if (clonedSceneRef) {
        mixer.uncacheRoot(clonedSceneRef);
      }
    }
    ringGeo.dispose();
    ringMat.dispose();
    for (const mat of meshesForFlash) {
      mat.dispose();
    }
    meshesForFlash.length = 0;
    disposeObject3D(rootGroup);
  };

  return {
    group: rootGroup,
    modelRoot,
    mixer,
    auraRing,
    satellites,
    headHeight: targetHeight + 0.35,
    get currentState() {
      return currentState;
    },
    setState,
    setHurtFlash,
    update,
    dispose,
  };
}

// ============================================================================
// SHARED OFFSCREEN WEBGL MULTIPLEXER FOR INDIVIDUAL BEAST PREVIEWS
// ============================================================================
interface RegisteredViewport {
  id: string;
  canvas: HTMLCanvasElement;
  ctx2d: CanvasRenderingContext2D;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  onTick: (dt: number, elapsed: number) => void;
}

type ActiveViewport = RegisteredViewport & { isVisible: boolean };

const activeViewports = new Map<string, ActiveViewport>();
const viewportIdByCanvas = new WeakMap<HTMLCanvasElement, string>();
let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedRafId: number | null = null;
let lastFrameTime = performance.now();
let viewportObserver: IntersectionObserver | null = null;
let isSharedContextLost = false;

function getSharedRenderer(): THREE.WebGLRenderer | null {
  if (sharedRenderer && !isSharedContextLost) return sharedRenderer;
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  try {
    const offscreenCanvas = document.createElement('canvas');
    offscreenCanvas.addEventListener(
      'webglcontextlost',
      (e) => {
      e.preventDefault();
      isSharedContextLost = true;
      if (sharedRafId !== null && typeof cancelAnimationFrame !== 'undefined') {
        cancelAnimationFrame(sharedRafId);
        sharedRafId = null;
      }
      },
      false,
    );
    offscreenCanvas.addEventListener(
      'webglcontextrestored',
      () => {
      isSharedContextLost = false;
      const hasVisibleViewports = Array.from(activeViewports.values()).some((vp) => vp.isVisible);
      if (hasVisibleViewports && sharedRafId === null && typeof requestAnimationFrame !== 'undefined') {
        lastFrameTime = performance.now();
        sharedRafId = requestAnimationFrame(tickSharedLoop);
      }
      },
      false,
    );

    sharedRenderer = new THREE.WebGLRenderer({
      canvas: offscreenCanvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    sharedRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    sharedRenderer.outputColorSpace = THREE.SRGBColorSpace;
    sharedRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    sharedRenderer.toneMappingExposure = 1.05;
    isSharedContextLost = false;
    return sharedRenderer;
  } catch {
    return null;
  }
}

function tickSharedLoop(now: number) {
  sharedRafId = null;
  const visibleViewports = Array.from(activeViewports.values()).filter((viewport) => viewport.isVisible);
  if (visibleViewports.length === 0) {
    sharedRafId = null;
    return;
  }

  const dt = Math.min(0.1, (now - lastFrameTime) / 1000);
  const elapsed = now / 1000;
  lastFrameTime = now;

  const renderer = getSharedRenderer();
  if (renderer) {
    visibleViewports.forEach((vp) => {
      const w = vp.canvas.width;
      const h = vp.canvas.height;
      if (w <= 0 || h <= 0) return;

      vp.onTick(dt, elapsed);

      if (renderer.domElement.width !== w || renderer.domElement.height !== h) {
        renderer.setSize(w, h, false);
      }
      renderer.clear();
      renderer.render(vp.scene, vp.camera);

      vp.ctx2d.clearRect(0, 0, w, h);
      vp.ctx2d.drawImage(renderer.domElement, 0, 0, w, h);
    });
  }

  if (visibleViewports.length > 0) {
    sharedRafId = requestAnimationFrame(tickSharedLoop);
  }
}

function getViewportObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null;
  if (viewportObserver) return viewportObserver;

  viewportObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const canvas = entry.target as HTMLCanvasElement;
        const viewportId = viewportIdByCanvas.get(canvas);
        const viewport = viewportId ? activeViewports.get(viewportId) : undefined;
        if (viewport) viewport.isVisible = entry.isIntersecting && entry.intersectionRatio > 0;
      });

      const hasVisibleViewports = Array.from(activeViewports.values()).some((viewport) => viewport.isVisible);
      if (hasVisibleViewports && sharedRafId === null) {
        lastFrameTime = performance.now();
        sharedRafId = requestAnimationFrame(tickSharedLoop);
      } else if (!hasVisibleViewports && sharedRafId !== null) {
        cancelAnimationFrame(sharedRafId);
        sharedRafId = null;
      }
    },
    { threshold: 0.01 },
  );

  return viewportObserver;
}

export function registerBeast3DViewport(vp: RegisteredViewport): () => void {
  const observer = getViewportObserver();
  const activeViewport: ActiveViewport = {
    ...vp,
    isVisible: observer === null,
  };
  activeViewports.set(vp.id, activeViewport);

  if (observer) {
    viewportIdByCanvas.set(vp.canvas, vp.id);
    observer.observe(vp.canvas);
  } else if (sharedRafId === null && typeof requestAnimationFrame !== 'undefined') {
    lastFrameTime = performance.now();
    sharedRafId = requestAnimationFrame(tickSharedLoop);
  }

  return () => {
    observer?.unobserve(vp.canvas);
    activeViewports.delete(vp.id);
    viewportIdByCanvas.delete(vp.canvas);
    const hasVisibleViewports = Array.from(activeViewports.values()).some((viewport) => viewport.isVisible);
    if (!hasVisibleViewports && sharedRafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(sharedRafId);
      sharedRafId = null;
    }
  };
}
