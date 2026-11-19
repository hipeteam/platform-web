import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { PLUSHIES } from '../theme';
import { resolveSpeciesId } from './plushieSculptMath';

export type PlushieLodLevel = 0 | 1;

const glbPromiseCache = new Map<string, Promise<GLTF>>();
const resolvedGlbCache = new Map<string, GLTF>();
let loaderInstance: GLTFLoader | null = null;

function getGlbLoader(): GLTFLoader {
  if (!loaderInstance) {
    loaderInstance = new GLTFLoader();
    loaderInstance.setMeshoptDecoder(MeshoptDecoder);
  }
  return loaderInstance;
}

function cacheKey(sid: string): string {
  return `${sid}:lod0`;
}

export function getPlushieGlbUrl(plushieId: string, _lod: PlushieLodLevel = 0): string {
  const sid = resolveSpeciesId(plushieId);
  return `/assets/bonkimals/models/${sid}.glb`;
}

export function getCachedPlushieGlb(plushieId: string, _lod: PlushieLodLevel = 0): GLTF | undefined {
  const sid = resolveSpeciesId(plushieId);
  return resolvedGlbCache.get(cacheKey(sid));
}

export function loadPlushieGlb(plushieId: string, lod: PlushieLodLevel = 0): Promise<GLTF> {
  const sid = resolveSpeciesId(plushieId);
  const key = cacheKey(sid);
  const existing = glbPromiseCache.get(key);
  if (existing) return existing;

  const url = getPlushieGlbUrl(sid, lod);
  const promise = new Promise<GLTF>((resolve, reject) => {
    getGlbLoader().load(
      url,
      (gltf) => {
        resolvedGlbCache.set(key, gltf);
        resolve(gltf);
      },
      undefined,
      (err) => {
        glbPromiseCache.delete(key);
        reject(err);
      },
    );
  });

  glbPromiseCache.set(key, promise);
  return promise;
}

export function preloadAllPlushieGlbs(): void {
  if (typeof window === 'undefined') return;
  PLUSHIES.forEach((p) => {
    void loadPlushieGlb(p.id, 0).catch(() => undefined);
  });
}
