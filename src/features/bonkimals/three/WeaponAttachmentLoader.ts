import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { resolveAssetUrl } from '@/lib/assets';

export type WeaponAssetId =
  | 'toy_hammer'
  | 'lollipop_bat'
  | 'plastic_shovel'
  | 'frying_pan'
  | 'racket'
  | 'sticky_plunger'
  | 'freeze_gun'
  | 'taser_gun'
  | 'plunger_crossbow'
  | 'water_blaster'
  | 'bomb'
  | 'banana'
  | 'water_balloon'
  | 'giant_candy';

export type AccessoryAssetId = 'crown' | 'bowtie' | 'headphones' | 'sprout' | 'sunglasses';
export type ArenaBackdropPropId = 'prize-wheel' | 'prizes';

export type RigSocketName =
  | 'socket_head'
  | 'socket_eyes'
  | 'socket_neck'
  | 'socket_back'
  | 'socket_hand_l'
  | 'socket_hand_r';

export const WEAPON_ASSET_IDS: readonly WeaponAssetId[] = [
  'toy_hammer',
  'lollipop_bat',
  'plastic_shovel',
  'frying_pan',
  'racket',
  'sticky_plunger',
  'freeze_gun',
  'taser_gun',
  'plunger_crossbow',
  'water_blaster',
  'bomb',
  'banana',
  'water_balloon',
  'giant_candy',
];

export const ACCESSORY_ASSET_IDS: readonly AccessoryAssetId[] = [
  'crown',
  'bowtie',
  'headphones',
  'sprout',
  'sunglasses',
];

export const ARENA_BACKDROP_PROP_ASSET_IDS: readonly ArenaBackdropPropId[] = [
  'prize-wheel',
  'prizes',
];

const WEAPON_SET = new Set<string>(WEAPON_ASSET_IDS);
const ACCESSORY_SOCKET_MAP: Record<AccessoryAssetId, RigSocketName> = {
  crown: 'socket_head',
  bowtie: 'socket_neck',
  headphones: 'socket_head',
  sprout: 'socket_head',
  sunglasses: 'socket_eyes',
};

const propPromiseCache = new Map<string, Promise<GLTF>>();
const resolvedPropCache = new Map<string, GLTF>();
let propLoader: GLTFLoader | null = null;

function getPropLoader(): GLTFLoader {
  if (!propLoader) {
    propLoader = new GLTFLoader();
    propLoader.setMeshoptDecoder(MeshoptDecoder);
  }
  return propLoader;
}

export function normalizeAccessoryAssetId(accessory: string): AccessoryAssetId | null {
  if (!accessory || accessory === 'none') return null;
  if (accessory === 'ribbon' || accessory === 'bowtie') return 'bowtie';
  if (
    accessory === 'crown' ||
    accessory === 'headphones' ||
    accessory === 'sprout' ||
    accessory === 'sunglasses'
  ) {
    return accessory;
  }
  return null;
}

export function resolveAccessorySocket(accessory: string): RigSocketName | null {
  const id = normalizeAccessoryAssetId(accessory);
  return id ? ACCESSORY_SOCKET_MAP[id] : null;
}

export function resolveWeaponAssetId(kind: string | null | undefined): WeaponAssetId | null {
  if (!kind || kind === 'none') return null;
  return WEAPON_SET.has(kind) ? (kind as WeaponAssetId) : null;
}

export function getWeaponGlbUrl(weaponId: WeaponAssetId): string {
  return resolveAssetUrl(`/assets/bonkimals/weapons/${weaponId}.glb`);
}

export function getAccessoryGlbUrl(accessoryId: AccessoryAssetId): string {
  return resolveAssetUrl(`/assets/bonkimals/accessories/${accessoryId}.glb`);
}

export function getArenaBackdropPropGlbUrl(propId: ArenaBackdropPropId): string {
  return resolveAssetUrl(`/assets/bonkimals/props/kenney-mini-arcade/${propId}.glb`);
}

function isLocalDevHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location?.hostname ?? '';
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

function loadPropGlb(cacheKey: string, r2Url: string, localUrl: string): Promise<GLTF> {
  if (import.meta.env.MODE === 'test') {
    return Promise.reject(new Error('Prop GLB network load skipped in test environment'));
  }
  const cachedPromise = propPromiseCache.get(cacheKey);
  if (cachedPromise) return cachedPromise;

  const primaryUrl = isLocalDevHost() ? localUrl : r2Url;
  const fallbackUrl = primaryUrl === localUrl ? r2Url : localUrl;
  const loadFrom = (url: string) =>
    new Promise<GLTF>((resolve, reject) => {
      getPropLoader().load(url, resolve, undefined, reject);
    });

  const promise = loadFrom(primaryUrl)
    .catch((err) => {
      if (fallbackUrl !== primaryUrl) {
        return loadFrom(fallbackUrl);
      }
      throw err;
    })
    .then((gltf) => {
      resolvedPropCache.set(cacheKey, gltf);
      return gltf;
    })
    .catch((err) => {
      propPromiseCache.delete(cacheKey);
      throw err;
    });
  propPromiseCache.set(cacheKey, promise);
  return promise;
}

export function loadWeaponGlb(weaponId: WeaponAssetId): Promise<GLTF> {
  return loadPropGlb(
    `weapon:${weaponId}`,
    getWeaponGlbUrl(weaponId),
    `/assets/bonkimals/weapons/${weaponId}.glb`,
  );
}

export function loadAccessoryGlb(accessoryId: AccessoryAssetId): Promise<GLTF> {
  return loadPropGlb(
    `acc:${accessoryId}`,
    getAccessoryGlbUrl(accessoryId),
    `/assets/bonkimals/accessories/${accessoryId}.glb`,
  );
}

export function instantiateArenaBackdropProp(
  propId: ArenaBackdropPropId,
  onReady: (instance: ClonedPropInstance) => void,
  onError: (error: unknown) => void,
): () => void {
  let cancelled = false;
  const cacheKey = `arena:${propId}`;
  const cached = resolvedPropCache.get(cacheKey);
  if (cached) {
    onReady(cloneGlbPropScene(cached, true));
    return () => {
      cancelled = true;
    };
  }

  void loadPropGlb(
    cacheKey,
    getArenaBackdropPropGlbUrl(propId),
    `/assets/bonkimals/props/kenney-mini-arcade/${propId}.glb`,
  )
    .then((gltf) => {
      if (!cancelled) {
        onReady(cloneGlbPropScene(gltf, true));
      }
    })
    .catch((error: unknown) => {
      if (!cancelled) onError(error);
    });

  return () => {
    cancelled = true;
  };
}

export function getCachedWeaponGlb(weaponId: WeaponAssetId): GLTF | undefined {
  return resolvedPropCache.get(`weapon:${weaponId}`);
}

export function getCachedAccessoryGlb(accessoryId: AccessoryAssetId): GLTF | undefined {
  return resolvedPropCache.get(`acc:${accessoryId}`);
}

export interface ClonedPropInstance {
  group: THREE.Group;
  dispose: () => void;
}

function cloneGlbPropScene(gltf: GLTF, castShadow: boolean): ClonedPropInstance {
  const cloned = gltf.scene.clone(true);
  const ownedMaterials: THREE.Material[] = [];

  cloned.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = castShadow;
      obj.receiveShadow = true;
      if (Array.isArray(obj.material)) {
        const clonedArr = obj.material.map((m) => m.clone());
        ownedMaterials.push(...clonedArr);
        obj.material = clonedArr;
      } else if (obj.material) {
        const clonedMat = obj.material.clone();
        ownedMaterials.push(clonedMat);
        obj.material = clonedMat;
      }
    }
  });

  const group = new THREE.Group();
  group.add(cloned);
  return {
    group,
    dispose: () => {
      ownedMaterials.forEach((m) => m.dispose());
    },
  };
}

function buildFallbackWeaponProp(kind: string): ClonedPropInstance {
  const group = new THREE.Group();
  const colorMap: Record<string, number> = {
    toy_hammer: 0xff5252,
    lollipop_bat: 0xff6b9c,
    plastic_shovel: 0x22b8cf,
    frying_pan: 0x334155,
    racket: 0xff8787,
    sticky_plunger: 0xfa5252,
    freeze_gun: 0x74c0fc,
    taser_gun: 0xffd43b,
    plunger_crossbow: 0x38bdf8,
    water_blaster: 0xff6b35,
    bomb: 0x2b303a,
    banana: 0xffd43b,
    water_balloon: 0x38bdf8,
    giant_candy: 0xff6b9c,
    small_candy: 0xf472b6,
    plunger_bolt: 0x38bdf8,
  };
  const geo =
    kind === 'bomb' || kind === 'water_balloon' || kind === 'giant_candy' || kind === 'small_candy'
      ? new THREE.SphereGeometry(
          kind === 'giant_candy' ? 0.28 : kind === 'small_candy' ? 0.14 : 0.19,
          14,
          10,
        )
      : new THREE.CylinderGeometry(0.06, 0.06, 0.42, 10);
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorMap[kind] ?? 0xfbbf24,
    roughness: 0.35,
    clearcoat: 0.4,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.position.y = kind === 'bomb' || kind === 'water_balloon' ? 0.19 : 0.21;
  group.add(mesh);

  return {
    group,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

export function instantiateWeaponProp(
  kind: string,
  onAsyncUpgrade?: (upgraded: ClonedPropInstance) => void,
): ClonedPropInstance {
  const weaponId = resolveWeaponAssetId(kind);
  if (!weaponId) {
    return buildFallbackWeaponProp(kind);
  }
  const cached = getCachedWeaponGlb(weaponId);
  if (cached) {
    return cloneGlbPropScene(cached, true);
  }

  const fallback = buildFallbackWeaponProp(weaponId);
  if (typeof window !== 'undefined' && onAsyncUpgrade) {
    void loadWeaponGlb(weaponId)
      .then((gltf) => {
        onAsyncUpgrade(cloneGlbPropScene(gltf, true));
      })
      .catch(() => undefined);
  }
  return fallback;
}

export function instantiateAccessoryProp(
  accessory: string,
  onReady: (instance: ClonedPropInstance) => void,
): () => void {
  const accId = normalizeAccessoryAssetId(accessory);
  if (!accId) return () => undefined;

  let cancelled = false;
  const cached = getCachedAccessoryGlb(accId);
  if (cached) {
    onReady(cloneGlbPropScene(cached, true));
    return () => {
      cancelled = true;
    };
  }

  if (typeof window !== 'undefined') {
    void loadAccessoryGlb(accId)
      .then((gltf) => {
        if (!cancelled) {
          onReady(cloneGlbPropScene(gltf, true));
        }
      })
      .catch(() => undefined);
  }
  return () => {
    cancelled = true;
  };
}

export function preloadAllWeaponsAndAccessories(): void {
  if (typeof window === 'undefined') return;
  WEAPON_ASSET_IDS.forEach((w) => {
    void loadWeaponGlb(w).catch(() => undefined);
  });
  ACCESSORY_ASSET_IDS.forEach((a) => {
    void loadAccessoryGlb(a).catch(() => undefined);
  });
}
