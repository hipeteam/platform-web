import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { BeastArchetype, BeastElement, BeastRarity, BeastVariant } from '../types/beast.types';
import { BEAST_CATALOG } from './beastCatalog';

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
  fire: { main: 0xf97316, emissive: 0xef4444, light: 0xfde047 },
  water: { main: 0x38bdf8, emissive: 0x0284c7, light: 0xbae6fd },
  nature: { main: 0x22c55e, emissive: 0x16a34a, light: 0x86efac },
  wind: { main: 0x14b8a6, emissive: 0x0d9488, light: 0x99f6e4 },
  earth: { main: 0xd97706, emissive: 0xb45309, light: 0xfde68a },
  ice: { main: 0x06b6d4, emissive: 0x0891b2, light: 0xcffafe },
  lightning: { main: 0xeab308, emissive: 0xca8a04, light: 0xfef08a },
  light: { main: 0xfde047, emissive: 0xf59e0b, light: 0xffffff },
  dark: { main: 0xa855f7, emissive: 0x7e22ce, light: 0xe9d5ff },
};

// Map species / archetype to real downloaded .glb 3D models in public/assets/models/beasts/
export function resolveBeastGlbUrl(speciesId: string, archetype: BeastArchetype, stage: number = 1): string {
  if (speciesId.includes('bat')) return '/assets/models/beasts/bat.glb';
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

export async function loadEnvironmentProp3D(
  key: PropModelKey,
  targetHeight: number = 2.5,
  tintHex?: number
): Promise<THREE.Group> {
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
        if (tintHex && mesh.material) {
          const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material).clone() as THREE.MeshStandardMaterial;
          if (mat.color) {
            mat.color.lerp(new THREE.Color(tintHex), 0.28);
          }
          mesh.material = mat;
        }
      }
    });

    container.add(cloned);
  } catch {
    const geo = key === 'tree' ? new THREE.ConeGeometry(0.8, targetHeight, 6) : new THREE.DodecahedronGeometry(targetHeight * 0.45, 0);
    const mat = new THREE.MeshStandardMaterial({ color: tintHex || 0x334155, roughness: 0.7 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = targetHeight * 0.5;
    container.add(mesh);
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
  }

  const rootGroup = new THREE.Group();
  const modelRoot = new THREE.Group();
  rootGroup.add(modelRoot);

  // 1. 3D Elemental Rune Ring at Beast's Feet
  const ringGeo = new THREE.TorusGeometry(targetHeight * 0.42, 0.045, 8, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: tintColor,
    transparent: true,
    opacity: 0.72,
  });
  const auraRing = new THREE.Mesh(ringGeo, ringMat);
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.05;
  rootGroup.add(auraRing);

  // 2. 3D Orbiting Elemental Satellites & Evolution Accessories
  const satellites = new THREE.Group();
  rootGroup.add(satellites);

  // Evolution stage, not rarity alone, controls extra 3D ornaments.
  const orbCount = visualProgression.orbitingAccents;

  for (let i = 0; i < orbCount; i++) {
    const angle = (i / orbCount) * Math.PI * 2;
    const crystalGeo = new THREE.OctahedronGeometry(0.14, 0);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: elemColors.light,
      emissive: tintColor,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.8,
    });
    const crystal = new THREE.Mesh(crystalGeo, crystalMat);
    crystal.position.set(
      Math.cos(angle) * (targetHeight * 0.5),
      targetHeight * 0.55,
      Math.sin(angle) * (targetHeight * 0.5)
    );
    satellites.add(crystal);
  }

  // 3. 3D Biological Life Stages & X / Y / Z Visual Evolution Parts (Mounted to modelRoot)
  const wingsGroup = new THREE.Group();
  const haloMeshRef: { current: THREE.Mesh | null } = { current: null };

  // STAGE 0/1 OVIPAROUS CRACKED EGG SHELL CRADLE (Động vật đẻ trứng mới nở Lv.1-2)
  if (isOviparousEgg) {
    const eggGroup = new THREE.Group();
    const lowerShellGeo = new THREE.SphereGeometry(targetHeight * 0.48, 16, 12, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58);
    const shellMat = new THREE.MeshStandardMaterial({
      color: 0xfefce8,
      emissive: tintColor,
      emissiveIntensity: 0.35,
      roughness: 0.4,
      metalness: 0.2,
      side: THREE.DoubleSide,
    });
    const lowerShell = new THREE.Mesh(lowerShellGeo, shellMat);
    lowerShell.position.y = targetHeight * 0.35;
    eggGroup.add(lowerShell);

    // Jagged cracked egg rim teeth
    const toothGeo = new THREE.ConeGeometry(0.11, 0.22, 4);
    for (let t = 0; t < 8; t++) {
      const ang = (t / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(toothGeo, shellMat);
      tooth.position.set(
        Math.cos(ang) * (targetHeight * 0.44),
        targetHeight * 0.42,
        Math.sin(ang) * (targetHeight * 0.44)
      );
      eggGroup.add(tooth);
    }
    modelRoot.add(eggGroup);
  }

  // PART X (Stage 2+ or Lv.5+): Crown Horns + Elemental Shoulder Pauldrons (Giáp Vai & Sừng Chiến Đấu)
  if (visualProgression.hasStageX) {
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, targetHeight * 0.96, 0.08);
    const centerHornGeo = new THREE.ConeGeometry(0.1, 0.36, 5);
    const hornMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: tintColor,
      emissiveIntensity: 0.65,
      metalness: 0.85,
      roughness: 0.2,
    });
    const centerHorn = new THREE.Mesh(centerHornGeo, hornMat);
    crownGroup.add(centerHorn);

    const leftHorn = new THREE.Mesh(centerHornGeo, hornMat);
    leftHorn.scale.setScalar(stage >= 3 ? 0.85 : 0.65);
    leftHorn.position.set(-0.18, -0.04, 0);
    leftHorn.rotation.z = 0.35;
    crownGroup.add(leftHorn);

    const rightHorn = new THREE.Mesh(centerHornGeo, hornMat);
    rightHorn.scale.setScalar(stage >= 3 ? 0.85 : 0.65);
    rightHorn.position.set(0.18, -0.04, 0);
    rightHorn.rotation.z = -0.35;
    crownGroup.add(rightHorn);
    modelRoot.add(crownGroup);

    // Shoulder Pauldrons (Giáp Vai Nguyên Tố)
    const pauldronGeo = new THREE.DodecahedronGeometry(targetHeight * 0.12, 0);
    const pauldronMat = new THREE.MeshStandardMaterial({
      color: tintColor,
      emissive: emissiveColor,
      emissiveIntensity: 0.55,
      metalness: 0.8,
      roughness: 0.25,
    });
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(pauldronGeo, pauldronMat);
      pauldron.scale.set(1.2, 0.75, 1.0);
      pauldron.position.set(side * (targetHeight * 0.32), targetHeight * 0.62, 0.06);
      modelRoot.add(pauldron);
    }
  }

  // PART Y (Lv.8+ or Epic/Legendary/Mythic): Dorsal Crystal Spines & Multi-Tail Plumes (Gai Lưng Tinh Thể & Đuôi Linh Hồn)
  if (visualProgression.hasStageY) {
    const spineGeo = new THREE.OctahedronGeometry(0.11, 0);
    const spineMat = new THREE.MeshStandardMaterial({
      color: elemColors.light,
      emissive: tintColor,
      emissiveIntensity: 0.85,
      metalness: 0.75,
      roughness: 0.2,
    });
    for (let s = 0; s < 3; s++) {
      const spine = new THREE.Mesh(spineGeo, spineMat);
      spine.scale.set(0.7, 1.45, 0.7);
      spine.position.set(0, targetHeight * (0.72 - s * 0.14), -targetHeight * 0.22 - s * 0.04);
      spine.rotation.x = -0.45;
      modelRoot.add(spine);
    }

    // Group & Rarity Second Outer Hexagram Ring on Ground Pedestal
    const groupHexColors: Record<string, number> = {
      beast: 0x4ade80,
      ancient: 0xf97316,
      mythic: 0xfde047,
      arcane: 0x38bdf8,
      aberrant: 0xc084fc,
    };
    const outerRingGeo = new THREE.RingGeometry(targetHeight * 0.48, targetHeight * 0.53, 6);
    outerRingGeo.rotateX(-Math.PI / 2);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: groupHexColors[group] || 0xfde047,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.position.y = 0.03;
    auraRing.add(outerRing);
  }

  // PART Z (Stage 3 / Lv.15+ / Legendary / Mythic): 3D Astral Halo, Flapping Wings & Role Signature Weapon
  if (visualProgression.hasStageZ) {
    const haloGeo = new THREE.TorusGeometry(targetHeight * 0.36, 0.032, 8, 32);
    const haloMat = new THREE.MeshBasicMaterial({
      color: variant === 'corrupted' ? 0xc084fc : 0xfde047,
      transparent: true,
      opacity: 0.85,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.set(0, targetHeight * 0.68, -0.28);
    modelRoot.add(haloMesh);
    haloMeshRef.current = haloMesh;

    // 3D Energy Blade Wings
    wingsGroup.position.set(0, targetHeight * 0.62, -0.2);
    const wingBladeGeo = new THREE.ConeGeometry(0.14, targetHeight * 0.55, 4);
    const wingMat = new THREE.MeshStandardMaterial({
      color: elemColors.light,
      emissive: tintColor,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.82,
    });
    for (const sideSign of [-1, 1]) {
      const sideWing = new THREE.Group();
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(wingBladeGeo, wingMat);
        blade.rotation.z = sideSign * (-0.75 - b * 0.28);
        blade.position.set(sideSign * (0.35 + b * 0.12), 0.1 - b * 0.12, 0);
        sideWing.add(blade);
      }
      wingsGroup.add(sideWing);
    }
    modelRoot.add(wingsGroup);

    // Role Signature Floating Weapon (Gươm/Khiên/Trượng Pháp Thuật theo Vai Trò)
    const weaponMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: tintColor,
      emissiveIntensity: 0.8,
      metalness: 0.9,
      roughness: 0.15,
    });
    if (role === 'tank') {
      const shieldGeo = new THREE.CylinderGeometry(0.24, 0.2, 0.06, 6);
      shieldGeo.rotateX(Math.PI / 2);
      const shieldMesh = new THREE.Mesh(shieldGeo, weaponMat);
      shieldMesh.position.set(targetHeight * 0.42, targetHeight * 0.52, 0.28);
      modelRoot.add(shieldMesh);
    } else if (role === 'controller' || role === 'support') {
      const staffGeo = new THREE.CylinderGeometry(0.035, 0.035, targetHeight * 0.72, 8);
      const staffMesh = new THREE.Mesh(staffGeo, weaponMat);
      staffMesh.position.set(targetHeight * 0.42, targetHeight * 0.55, 0.15);
      modelRoot.add(staffMesh);
    } else {
      const bladeGeo = new THREE.ConeGeometry(0.08, targetHeight * 0.62, 4);
      const bladeMesh = new THREE.Mesh(bladeGeo, weaponMat);
      bladeMesh.position.set(targetHeight * 0.44, targetHeight * 0.58, 0.18);
      bladeMesh.rotation.x = 0.35;
      modelRoot.add(bladeMesh);
    }
  }

  // Species-Specific 3D Equipment: Twin Hydraulic Cannons for Tortoise / Leviathan
  if (archetype === 'turtle' && stage >= 2) {
    const cannonGeo = new THREE.CylinderGeometry(0.11, 0.14, targetHeight * 0.48, 12);
    const cannonMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.4,
      metalness: 0.9,
      roughness: 0.2,
    });
    const leftCannon = new THREE.Mesh(cannonGeo, cannonMat);
    leftCannon.position.set(-0.38, targetHeight * 0.72, 0.1);
    leftCannon.rotation.x = Math.PI * 0.28;
    modelRoot.add(leftCannon);

    const rightCannon = new THREE.Mesh(cannonGeo, cannonMat);
    rightCannon.position.set(0.38, targetHeight * 0.72, 0.1);
    rightCannon.rotation.x = Math.PI * 0.28;
    modelRoot.add(rightCannon);
  }

  // Species-Specific 3D Moon Orb & Starlight Ears for Moon/Celestial Rabbit
  if (archetype === 'rabbit') {
    const moonGeo = new THREE.SphereGeometry(0.18, 16, 16);
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const moonOrb = new THREE.Mesh(moonGeo, moonMat);
    moonOrb.position.set(0, targetHeight * 1.05, 0);
    modelRoot.add(moonOrb);
  }

  // Species-Specific 3D Floating Stone Fists for Stage 1 Golem
  if (archetype === 'golem' && stage === 1) {
    const fistGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const fistMat = new THREE.MeshStandardMaterial({
      color: tintColor,
      emissive: emissiveColor,
      emissiveIntensity: 0.45,
      roughness: 0.5,
    });
    const leftFist = new THREE.Mesh(fistGeo, fistMat);
    leftFist.position.set(-targetHeight * 0.45, targetHeight * 0.5, 0.2);
    satellites.add(leftFist);

    const rightFist = new THREE.Mesh(fistGeo, fistMat);
    rightFist.position.set(targetHeight * 0.45, targetHeight * 0.5, 0.2);
    satellites.add(rightFist);
  }

  const meshesForFlash: THREE.MeshStandardMaterial[] = [];
  let mixer: THREE.AnimationMixer | null = null;
  let clips: THREE.AnimationClip[] = [];
  let activeAction: THREE.AnimationAction | null = null;
  let hasSkeletalAnims = false;

  const url = resolveBeastGlbUrl(options.speciesId, archetype, stage);

  try {
    const gltf = await loadCachedGLTF(url);
    const clonedScene = SkeletonUtils.clone(gltf.scene) as THREE.Group;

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
            mat.color.lerp(tintColor, variant === 'normal' ? 0.24 : 0.48);
          }
          if ('emissive' in mat && mat.emissive) {
            mat.emissive.copy(emissiveColor);
            mat.emissiveIntensity = variant === 'normal' ? 0.16 : 0.36;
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

    // Rotate aura ring, halo, wings & satellites in 3D space
    auraRing.rotation.z = elapsed * 1.4;
    satellites.rotation.y = elapsed * 2.2;
    satellites.position.y = Math.sin(elapsed * 3) * 0.08;

    if (haloMeshRef.current) {
      haloMeshRef.current.rotation.z = -elapsed * 1.8;
    }
    if (wingsGroup.children.length === 2) {
      const flap = Math.sin(elapsed * 5.5) * 0.24;
      wingsGroup.children[0].rotation.y = flap;
      wingsGroup.children[1].rotation.y = -flap;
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
    }
    ringGeo.dispose();
    ringMat.dispose();
    for (const mat of meshesForFlash) {
      mat.dispose();
    }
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

function getSharedRenderer(): THREE.WebGLRenderer | null {
  if (sharedRenderer) return sharedRenderer;
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  try {
    const offscreenCanvas = document.createElement('canvas');
    sharedRenderer = new THREE.WebGLRenderer({
      canvas: offscreenCanvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    sharedRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    sharedRenderer.outputColorSpace = THREE.SRGBColorSpace;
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
