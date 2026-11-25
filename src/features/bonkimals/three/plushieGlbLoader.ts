import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { resolveAssetUrl } from '@/lib/assets';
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
  return resolveAssetUrl(`/assets/bonkimals/models/${sid}.glb`);
}

export function getCachedPlushieGlb(plushieId: string, _lod: PlushieLodLevel = 0): GLTF | undefined {
  const sid = resolveSpeciesId(plushieId);
  return resolvedGlbCache.get(cacheKey(sid));
}

function isLocalDevHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location?.hostname ?? '';
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

export function loadPlushieGlb(plushieId: string, lod: PlushieLodLevel = 0): Promise<GLTF> {
  if (import.meta.env.MODE === 'test') {
    return Promise.reject(new Error('GLB network load skipped in test environment'));
  }
  const sid = resolveSpeciesId(plushieId);
  const key = cacheKey(sid);
  const existing = glbPromiseCache.get(key);
  if (existing) return existing;

  const localUrl = `/assets/bonkimals/models/${sid}.glb`;
  const r2Url = getPlushieGlbUrl(sid, lod);
  const primaryUrl = isLocalDevHost() ? localUrl : r2Url;
  const fallbackUrl = primaryUrl === localUrl ? r2Url : localUrl;

  const loadFrom = (url: string) =>
    new Promise<GLTF>((resolve, reject) => {
      getGlbLoader().load(url, resolve, undefined, reject);
    });

  const promise = loadFrom(primaryUrl)
    .catch((err) => {
      if (fallbackUrl !== primaryUrl) {
        return loadFrom(fallbackUrl);
      }
      throw err;
    })
    .then((gltf) => {
      resolvedGlbCache.set(key, gltf);
      return gltf;
    })
    .catch((err) => {
      glbPromiseCache.delete(key);
      throw err;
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
