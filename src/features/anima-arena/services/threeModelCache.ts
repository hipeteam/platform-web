import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { BeastArchetype, BeastElement, BeastRarity, BeastVariant } from '../types/beast.types';
import { BEAST_CATALOG } from './beastCatalog';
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
  if (speciesId.includes('bat')) return '/assets/models/beasts/bat.glb';
  if (speciesId.includes('moth')) return '/assets/models/beasts/bat.glb';
  if (speciesId.includes('crane') || speciesId.includes('heron') || speciesId.includes('ibis')) {
    return '/assets/models/beasts/phoenix.glb';
  }
  if (speciesId.includes('osprey') || speciesId.includes('finch') || speciesId.includes('hawk') || speciesId.includes('owl')) {
    return '/assets/models/beasts/parrot.glb';
  }
  if (speciesId.includes('crab')) return '/assets/models/beasts/turtle.glb';
  if (speciesId.includes('bison') || speciesId.includes('ox') || speciesId.includes('bear')) {
    return '/assets/models/beasts/wolf.glb';
  }
  if (speciesId.includes('boar') || speciesId.includes('ape') || speciesId.includes('golem')) {
    return '/assets/models/beasts/golem.glb';
  }
  if (speciesId.includes('naga') || speciesId.includes('hydra') || speciesId.includes('tyrant') || speciesId.includes('serpent') || speciesId.includes('crocodile') || speciesId.includes('wyrm')) {
    return '/assets/models/beasts/dragon.glb';
  }
  if (speciesId.includes('elk') || speciesId.includes('stag') || speciesId.includes('lynx')) {
    return '/assets/models/beasts/fox.glb';
  }
  if (speciesId.includes('empress')) {
    return '/assets/models/beasts/aberrant.glb';
  }
  if (speciesId.includes('porcupine')) return '/assets/models/beasts/goblin.glb';
  if (speciesId.includes('carp') || speciesId.includes('toad') || speciesId.includes('leviathan') || speciesId.includes('ray')) {
    return '/assets/models/beasts/turtle.glb';
  }
  if (speciesId.includes('demon')) return '/assets/models/beasts/demon.glb';
  if (speciesId.includes('skeleton')) return '/assets/models/beasts/skeleton.glb';
  if (speciesId === 'rabbit_battle') return '/assets/models/beasts/goblin.glb';
  if (speciesId === 'golem_rune') return stage >= 2 ? '/assets/models/beasts/golem_rigged.glb' : '/assets/models/beasts/golem.glb';
  if (speciesId === 'aberrant_wolf') return '/assets/models/beasts/wolf.glb';
  if (speciesId === 'void_emperor') return '/assets/models/beasts/aberrant.glb';

  switch (archetype) {
    case 'dragon':
      return '/assets/models/beasts/dragon.glb';
    case 'slime':
      return '/assets/models/beasts/slime.glb';
    case 'raptor':
      return '/assets/models/beasts/raptor.glb';
    case 'fox':
      return '/assets/models/beasts/fox.glb';
    case 'wolf':
    case 'titan':
      return '/assets/models/beasts/wolf.glb';
    case 'phoenix':
      return stage >= 2 ? '/assets/models/beasts/phoenix.glb' : '/assets/models/beasts/parrot.glb';
    case 'turtle':
    case 'mammoth':
      return '/assets/models/beasts/turtle.glb';
    case 'golem':
      return stage >= 2 ? '/assets/models/beasts/golem_rigged.glb' : '/assets/models/beasts/golem.glb';
    case 'aberrant':
      return stage >= 2 ? '/assets/models/beasts/aberrant.glb' : '/assets/models/beasts/demon.glb';
    case 'rabbit':
    case 'rodent':
    default:
      return '/assets/models/beasts/rabbit.glb';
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

function findMatchingClip(clips: THREE.AnimationClip[], state: BeastAnimState): THREE.AnimationClip | null {
  if (!clips || clips.length === 0) return null;

  const patterns: Record<BeastAnimState, RegExp[]> = {
    idle: [/idle/i, /survey/i, /breathe/i, /stand/i, /fly/i, /parrot/i],
    walk: [/walk/i, /run/i, /fly/i, /survey/i],
    attack: [/attack/i, /slash/i, /chop/i, /punch/i, /headbutt/i, /roar/i, /jump/i],
    hurt: [/hit/i, /hurt/i, /react/i, /duck/i],
    death: [/death/i, /dead/i, /die/i],
  };

  for (const regex of patterns[state]) {
    const match = clips.find((c) => regex.test(c.name));
    if (match) return match;
  }

  return clips[0];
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

// Oviparous (egg-laying) archetypes hatch from a glowing 3D elemental egg at Lv.1-2
const OVIPAROUS_ARCHETYPES: Set<BeastArchetype> = new Set([
  'dragon',
  'raptor',
  'turtle',
  'phoenix',
]);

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

  // Biological Growth Curve (Egg/Hatchling 0.72x -> Juvenile 0.98x -> Adult 1.16x -> Titan 1.32x)
  const isHatchlingStage = stage === 1 && level <= 2;
  const isOviparousEgg = isHatchlingStage && OVIPAROUS_ARCHETYPES.has(archetype);
  const growthScale =
    stage === 3 || level >= 16
      ? 1.28
      : stage === 2 || level >= 6
      ? 1.08
      : isHatchlingStage
      ? 0.72
      : 0.92;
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
    const clonedScene = SkeletonUtils.clone(gltf.scene) as THREE.Group;
    clonedSceneRef = clonedScene;

    // Normalize bounding box
    clonedScene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clonedScene);
    const size = new THREE.Vector3();
    box.getSize(size);

    const maxDim = Math.max(size.y, size.x, size.z, 0.001);
    const normScale = targetHeight / maxDim;
    clonedScene.scale.setScalar(normScale);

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
          if (mat.color) {
            mat.color.lerp(tintColor, variant === 'normal' ? 0.22 : 0.45);
          }
          if ('emissive' in mat && mat.emissive) {
            mat.emissive.copy(emissiveColor);
            let baseEmissive = variant === 'normal' ? 0.16 : 0.38;
            if (visualProgression.hasStageX) baseEmissive += 0.12;
            if (visualProgression.hasStageZ) baseEmissive += 0.20;
            mat.emissiveIntensity = baseEmissive;
          }
          mesh.material = mat;
          meshesForFlash.push(mat);
        }
      }
    });

    modelRoot.add(clonedScene);

    if (gltf.animations && gltf.animations.length > 0) {
      hasSkeletalAnims = true;
      clips = gltf.animations;
      mixer = new THREE.AnimationMixer(clonedScene);
      const idleClip = findMatchingClip(clips, 'idle');
      if (idleClip) {
        activeAction = mixer.clipAction(idleClip);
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

  const setState = (nextState: BeastAnimState) => {
    if (currentState === nextState) return;
    currentState = nextState;
    stateTimer = 0;

    if (mixer && clips.length > 0) {
      const clip = findMatchingClip(clips, nextState);
      if (clip) {
        const nextAction = mixer.clipAction(clip);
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

    if (currentState === 'death') {
      modelRoot.rotation.z = THREE.MathUtils.lerp(modelRoot.rotation.z, Math.PI * 0.45, dt * 6);
      modelRoot.position.y = THREE.MathUtils.lerp(modelRoot.position.y, -0.2, dt * 6);
    } else if (currentState === 'attack') {
      const jumpArc = Math.sin(Math.min(1, stateTimer * 3.5) * Math.PI);
      modelRoot.position.y = jumpArc * 0.48;
      if (!hasSkeletalAnims) {
        // 3D front-flip attack for static models
        modelRoot.rotation.x = Math.min(1, stateTimer * 3.5) * Math.PI * 2;
      } else {
        modelRoot.rotation.z = 0;
      }
    } else if (currentState === 'hurt') {
      modelRoot.position.y = Math.sin(stateTimer * 25) * 0.08;
      modelRoot.rotation.z = Math.sin(stateTimer * 30) * 0.12;
    } else {
      modelRoot.rotation.x = THREE.MathUtils.lerp(modelRoot.rotation.x, 0, dt * 8);
      modelRoot.rotation.z = THREE.MathUtils.lerp(modelRoot.rotation.z, 0, dt * 8);
      if (!hasSkeletalAnims) {
        const speed = currentState === 'walk' ? 7.5 : 3.4;
        const amp = currentState === 'walk' ? 0.24 : 0.09;
        modelRoot.position.y = Math.abs(Math.sin(elapsed * speed)) * amp;
        const squash = 1 + Math.sin(elapsed * speed) * 0.05;
        modelRoot.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
      } else {
        modelRoot.position.y = THREE.MathUtils.lerp(modelRoot.position.y, 0, dt * 8);
      }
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
