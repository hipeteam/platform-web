import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { BeastArchetype, BeastElement, BeastRarity, BeastVariant } from '../types/beast.types';
import { BEAST_CATALOG } from './beastCatalog';
import { beastSilhouette } from './beastSilhouette';
import { attachProceduralBeastRig } from './proceduralBeastRig';
import { staticBodyPlan, staticBodyPose, staticMotionPhase } from './staticBodyMotion';
import { attachSpeciesMarks } from './speciesMarks';
import { disposeObject3D } from './threeDisposeUtils';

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

export const ELEMENT_3D_COLORS: Record<
  BeastElement,
  { main: number; emissive: number; light: number }
> = {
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

// Map species / archetype to real downloaded .glb 3D models in public/assets/models/beasts/
export function resolveBeastGlbUrl(speciesId: string, archetype: BeastArchetype, stage: number = 1): string {
  if (speciesId === 'ember_lizard') return '/assets/models/beasts/ember-lizard.glb';
  if (speciesId === 'phoenix_solar') return '/assets/models/beasts/phoenix-solar.glb';
  if (speciesId === 'aqua_turtle' || speciesId === 'gale_tortoise') return '/assets/models/beasts/aqua-turtle.glb';
  if (speciesId === 'tempest_hydra') return '/assets/models/beasts/tempest-hydra.glb';
  if (speciesId === 'fox_spirit' || speciesId === 'nimbus_fox' || speciesId === 'gleam_fox') {
    return '/assets/models/beasts/fox-spirit.glb';
  }
  if (speciesId === 'rabbit_moon' || speciesId === 'gale_hare' || speciesId === 'lumen_hare') {
    return '/assets/models/beasts/rabbit-moon.glb';
  }
  if (speciesId === 'halo_crane' || speciesId === 'dusk_crane') return '/assets/models/beasts/halo-crane.glb';
  if (speciesId === 'peat_toad' || speciesId === 'glacier_toad') return '/assets/models/beasts/peat-toad.glb';
  if (speciesId === 'fen_crocodile') return '/assets/models/beasts/fen-crocodile.glb';
  if (speciesId === 'coral_manta' || speciesId === 'leech_ray' || speciesId === 'mangrove_ray') {
    return '/assets/models/beasts/coral-manta.glb';
  }
  if (speciesId === 'dawn_lion') return '/assets/models/beasts/dawn-lion.glb';
  if (speciesId === 'rex_primordial') return '/assets/models/beasts/rex-primordial.glb';
  if (speciesId === 'flame_raptor') return '/assets/models/beasts/raptor.glb';
  if (speciesId === 'thunder_monarch') return '/assets/models/beasts/qm-Cat.gltf';
  if (speciesId === 'marsh_leviathan') return '/assets/models/beasts/fen-crocodile.glb';
  if (speciesId === 'aurora_wyrm') return '/assets/models/beasts/aurora-wyrm.glb';
  if (speciesId === 'obsidian_lynx') return '/assets/models/beasts/white-tiger.glb';
  if (speciesId === 'polar_bear') return '/assets/models/beasts/Bull.gltf';
  if (speciesId === 'iron_owl') return '/assets/models/beasts/phoenix.glb';
  if (speciesId === 'obsidian_crab' || speciesId.includes('crab')) return '/assets/models/beasts/qm-Crab.glb';
  if (speciesId === 'cinder_hawk') return '/assets/models/beasts/demon.glb';
  if (speciesId === 'seed_sprout') return '/assets/models/beasts/seed-sprout.glb';
  if (speciesId === 'bloom_beast') return '/assets/models/beasts/bloom-beast.glb';
  if (speciesId === 'gaia_titan') return '/assets/models/beasts/qm-MushroomKing.gltf';
  if (speciesId === 'aether_fox' || speciesId.includes('fox')) return '/assets/models/beasts/Fox.gltf';
  if (speciesId === 'cloud_ram') return '/assets/models/beasts/qilin.glb';
  if (speciesId.includes('stag')) return '/assets/models/beasts/Stag.gltf';
  if (speciesId.includes('elk')) return '/assets/models/beasts/Deer.gltf';
  if (speciesId.includes('lion')) return '/assets/models/beasts/qm-Cat.gltf';
  if (speciesId === 'snow_lynx' || speciesId.includes('lynx')) return '/assets/models/beasts/qm-Cat.gltf';
  if (speciesId.includes('wolf')) return '/assets/models/beasts/Wolf.gltf';
  if (/(^|_)bat(_|$)/.test(speciesId)) return '/assets/models/beasts/bat.glb';
  if (speciesId.includes('moth')) {
    return stage >= 2
      ? '/assets/models/beasts/qm-Armabee-Evolved.gltf'
      : '/assets/models/beasts/qm-Armabee.gltf';
  }
  if (speciesId.includes('crane') || speciesId.includes('heron') || speciesId.includes('ibis')) {
    return '/assets/models/beasts/qm-Bird.glb';
  }
  if (speciesId.includes('osprey') || speciesId.includes('finch') || speciesId.includes('falcon') || speciesId.includes('hawk') || speciesId.includes('owl')) {
    return '/assets/models/beasts/qm-Birb.gltf';
  }
  if (speciesId.includes('bison') || speciesId.includes('bear') || speciesId.includes('boar')) return '/assets/models/beasts/Bull.gltf';
  if (speciesId.includes('ox')) return '/assets/models/beasts/Cow.gltf';
  if (speciesId.includes('ape')) return '/assets/models/beasts/qm-Yeti.gltf';
  if (speciesId.includes('golem')) {
    return stage >= 2
      ? '/assets/models/beasts/qm-Goleling-Evolved.gltf'
      : '/assets/models/beasts/qm-Goleling.gltf';
  }
  if (speciesId.includes('hydra')) return '/assets/models/beasts/qm-Hywirl.gltf';
  if (speciesId.includes('crocodile') || speciesId.includes('newt')) return '/assets/models/beasts/qm-Dino.gltf';
  if (speciesId.includes('naga') || speciesId.includes('tyrant') || speciesId.includes('serpent') || speciesId.includes('wyrm')) {
    return '/assets/models/beasts/dragon.glb';
  }
  if (speciesId === 'eclipse_empress') return '/assets/models/beasts/demon.glb';
  if (speciesId.includes('porcupine')) return '/assets/models/beasts/qm-SpikyBlob.gltf';
  if (speciesId.includes('toad')) return '/assets/models/beasts/qm-Frog.gltf';
  if (speciesId.includes('carp') || speciesId.includes('eel') || speciesId.includes('ray')) {
    return '/assets/models/beasts/qm-Fish.gltf';
  }
  if (speciesId.includes('leviathan')) return '/assets/models/beasts/turtle.glb';
  if (speciesId.includes('wisp')) return '/assets/models/beasts/qm-Ghost.gltf';
  if (speciesId.includes('demon')) return '/assets/models/beasts/demon.glb';
  if (speciesId.includes('skeleton')) return '/assets/models/beasts/skeleton.glb';
  if (speciesId === 'rabbit_battle') return '/assets/models/beasts/qm-Bunny.gltf';
  if (speciesId === 'aberrant_wolf') return '/assets/models/beasts/Wolf.gltf';
  if (speciesId === 'void_emperor') return '/assets/models/beasts/aberrant.glb';

  switch (archetype) {
    case 'dragon':
      return '/assets/models/beasts/dragon.glb';
    case 'slime':
      return '/assets/models/beasts/slime.glb';
    case 'raptor':
      return '/assets/models/beasts/raptor.glb';
    case 'fox':
      return '/assets/models/beasts/Fox.gltf';
    case 'wolf':
      return '/assets/models/beasts/Wolf.gltf';
    case 'titan':
      return '/assets/models/beasts/wolf.glb';
    case 'phoenix':
      return stage >= 2 ? '/assets/models/beasts/phoenix.glb' : '/assets/models/beasts/parrot.glb';
    case 'turtle':
    case 'mammoth':
      return '/assets/models/beasts/turtle.glb';
    case 'golem':
      return stage >= 2
        ? '/assets/models/beasts/qm-Goleling-Evolved.gltf'
        : '/assets/models/beasts/qm-Goleling.gltf';
    case 'aberrant':
      return stage >= 2 ? '/assets/models/beasts/aberrant.glb' : '/assets/models/beasts/demon.glb';
    case 'rabbit':
    case 'rodent':
      return '/assets/models/beasts/qm-Bunny.gltf';
    default:
      return '/assets/models/beasts/qm-Bunny.gltf';
  }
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
      }
    );
  });

  gltfCache.set(url, promise);
  return promise;
}

export function clearGltfCache(): void {
  gltfCache.clear();
}

export async function loadEnvironmentProp3D(
  key: PropModelKey,
  targetHeight: number = 2.5,
  tintHex?: number
): Promise<THREE.Group> {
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

/** Meshy's ember walk snaps the ankles and toes. A looping average keeps the stride and drops the pops. */
export function calmEmberWalkClip(clip: THREE.AnimationClip) {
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

function findMatchingClip(clips: THREE.AnimationClip[], state: BeastAnimState): THREE.AnimationClip | null {
  if (!clips || clips.length === 0) return null;

  const patterns: Record<BeastAnimState, RegExp[]> = {
    idle: [/idle/i, /survey/i, /breathe/i, /stand/i, /fly/i, /parrot/i],
    walk: [/walk/i, /run/i, /fly/i, /survey/i],
    attack: [/attack/i, /bite/i, /slash/i, /chop/i, /punch/i, /headbutt/i, /roar/i, /jump/i],
    hurt: [/hit/i, /hurt/i, /react/i, /duck/i],
    death: [/death/i, /dead/i, /die/i],
  };

  for (const regex of patterns[state]) {
    const match = clips.find((c) => regex.test(c.name));
    if (match) return match;
  }

  return null;
}

function poseForState(
  clips: THREE.AnimationClip[],
  state: BeastAnimState,
): { clip: THREE.AnimationClip; timeScale: number } | null {
  const direct = findMatchingClip(clips, state);
  if (direct) return { clip: direct, timeScale: 1 };
  // Meshy exports such as ember-lizard.glb ship only a Walk clip. A slowed loop
  // keeps the portrait alive; a missing idle must not leave the skinned mesh frozen.
  if (state === 'idle') {
    const walk = findMatchingClip(clips, 'walk');
    if (walk) return { clip: walk, timeScale: 0.55 };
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

export function resolveBeastVisualProgression(
  stage: number,
  level: number,
  variant: BeastVariant
): BeastVisualProgression {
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
  const role = species ? species.role : 'fighter';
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
  let hasSkeletalAnims = false;
  let clonedSceneRef: THREE.Group | null = null;

  const url = resolveBeastGlbUrl(options.speciesId, archetype, stage);

  try {
    const gltf = await loadCachedGLTF(url);
    if (options.speciesId === 'ember_lizard') {
      gltf.animations.forEach(calmEmberWalkClip);
    }
    const clonedScene = SkeletonUtils.clone(gltf.scene) as THREE.Group;
    clonedSceneRef = clonedScene;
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
            mat.color.lerp(tintColor, variant === 'normal' ? 0.05 : 0.22);
          }
          if ('emissive' in mat && mat.emissive) {
            mat.emissive.copy(emissiveColor);
            let baseEmissive = variant === 'normal' ? 0.03 : 0.16;
            if (visualProgression.hasStageX) baseEmissive += 0.02;
            if (visualProgression.hasStageZ) baseEmissive += 0.04;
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
    meshesForFlash.push(...attachSpeciesMarks(clonedScene, options.speciesId, {
      color: tintColor.getHex(),
      emissive: emissiveColor.getHex(),
    }));

    const generatedClips = options.speciesId === 'phoenix_solar'
      || options.speciesId === 'aqua_turtle'
      || options.speciesId === 'gale_tortoise'
      || options.speciesId === 'tempest_hydra'
      || options.speciesId === 'fox_spirit'
      || options.speciesId === 'nimbus_fox'
      || options.speciesId === 'gleam_fox'
      || options.speciesId === 'rabbit_moon'
      || options.speciesId === 'gale_hare'
      || options.speciesId === 'lumen_hare'
      || options.speciesId === 'halo_crane'
      || options.speciesId === 'dusk_crane'
      || options.speciesId === 'peat_toad'
      || options.speciesId === 'glacier_toad'
      || options.speciesId === 'fen_crocodile'
      || options.speciesId === 'marsh_leviathan'
      || options.speciesId === 'coral_manta'
      || options.speciesId === 'leech_ray'
      || options.speciesId === 'mangrove_ray'
      || options.speciesId === 'dawn_lion'
      || options.speciesId === 'seed_sprout'
      || options.speciesId === 'bloom_beast'
      || options.speciesId === 'rex_primordial'
      || options.speciesId === 'aurora_wyrm'
      ? []
      : attachProceduralBeastRig(clonedScene, archetype);
    if (generatedClips.length > 0) {
      hasSkeletalAnims = true;
      clips = generatedClips;
      mixer = new THREE.AnimationMixer(clonedScene);
      const idlePose = poseForState(clips, 'idle');
      if (idlePose) {
        activeAction = mixer.clipAction(idlePose.clip);
        activeAction.timeScale = idlePose.timeScale;
        activeAction.setLoop(THREE.LoopRepeat, Infinity);
        activeAction.play();
      }
    } else if (gltf.animations && gltf.animations.length > 0) {
      hasSkeletalAnims = true;
      clips = gltf.animations;
      mixer = new THREE.AnimationMixer(clonedScene);
      const idlePose = poseForState(clips, 'idle');
      if (idlePose) {
        activeAction = mixer.clipAction(idlePose.clip);
        activeAction.timeScale = idlePose.timeScale;
        activeAction.setLoop(THREE.LoopRepeat, Infinity);
        activeAction.play();
      }
    }
  } catch {
    const fallbackGeo = new THREE.IcosahedronGeometry(targetHeight * 0.4, 1);
    const fallbackMat = new THREE.MeshStandardMaterial({
      color: tintColor,
      emissive: emissiveColor,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.6,
    });
    const fallbackMesh = new THREE.Mesh(fallbackGeo, fallbackMat);
    fallbackMesh.position.y = targetHeight * 0.5;
    modelRoot.add(fallbackMesh);
    meshesForFlash.push(fallbackMat);
  }

  let currentState: BeastAnimState = 'idle';
  let stateTimer = 0;
  let attackUsesClip = false;
  const bodyPlan = staticBodyPlan(options.speciesId);
  const motionPhase = staticMotionPhase(options.speciesId);
  const reduceMotion = typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const setState = (nextState: BeastAnimState) => {
    if (currentState === nextState) return;
    currentState = nextState;
    stateTimer = 0;
    attackUsesClip = false;

    if (mixer && clips.length > 0) {
      const pose = poseForState(clips, nextState);
      if (pose) {
        if (nextState === 'attack') attackUsesClip = true;
        const nextAction = mixer.clipAction(pose.clip);
        nextAction.timeScale = pose.timeScale;
        if (nextAction !== activeAction) {
          nextAction.reset();
          if (nextState === 'attack' || nextState === 'hurt' || nextState === 'death') {
            nextAction.setLoop(THREE.LoopOnce, 1);
            nextAction.clampWhenFinished = true;
          } else {
            nextAction.setLoop(THREE.LoopRepeat, Infinity);
          }
          nextAction.play();
          if (activeAction) {
            activeAction.crossFadeTo(nextAction, 0.18, false);
          }
          activeAction = nextAction;
        }
      }
    }
  };

  const setHurtFlash = (isHurt: boolean) => {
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

    if (!hasSkeletalAnims) {
      const pose = staticBodyPose(bodyPlan, currentState, elapsed, stateTimer, reduceMotion, motionPhase);
      const follow = currentState === 'death' ? dt * 6 : dt * 8;
      if (currentState === 'attack' || currentState === 'hurt') {
        modelRoot.position.y = pose.y;
        modelRoot.position.z = pose.z;
        modelRoot.rotation.x = pose.rotX;
        modelRoot.rotation.y = pose.rotY;
        modelRoot.rotation.z = pose.rotZ;
      } else {
        modelRoot.position.y = currentState === 'death'
          ? THREE.MathUtils.lerp(modelRoot.position.y, pose.y, follow)
          : pose.y;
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
    offscreenCanvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      isSharedContextLost = true;
      if (sharedRafId !== null && typeof cancelAnimationFrame !== 'undefined') {
        cancelAnimationFrame(sharedRafId);
        sharedRafId = null;
      }
    }, false);
    offscreenCanvas.addEventListener('webglcontextrestored', () => {
      isSharedContextLost = false;
      const hasVisibleViewports = Array.from(activeViewports.values()).some((vp) => vp.isVisible);
      if (hasVisibleViewports && sharedRafId === null && typeof requestAnimationFrame !== 'undefined') {
        lastFrameTime = performance.now();
        sharedRafId = requestAnimationFrame(tickSharedLoop);
      }
    }, false);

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
    { threshold: 0.01 }
  );

  return viewportObserver;
}

export function registerBeast3DViewport(vp: RegisteredViewport): () => void {
  const observer = getViewportObserver();
  const activeViewport: ActiveViewport = { ...vp, isVisible: observer === null };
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
