/**
 * Heavy-asset URL helper backed by `src/data/assets-manifest.json`.
 *
 * Resolves an asset key (relative to `public/`, e.g. `assets/models/beasts/foo.glb`)
 * to its R2 public URL with cache-busting query hash. Falls back to a local
 * `/assets/...` path in development when the asset has not yet been synced to R2.
 */

import manifestData from '../data/assets-manifest.json';

interface ManifestAsset {
  key: string;
  url: string;
  size: number;
  hash: string;
  updatedAt: string;
}

interface AssetsManifest {
  version: number;
  assets: Record<string, ManifestAsset>;
}

const manifest = (manifestData as unknown as AssetsManifest) ?? { version: 1, assets: {} };

function getAssetBaseUrl(): string {
  if (typeof import.meta.env.VITE_ASSET_BASE_URL === 'string') {
    return import.meta.env.VITE_ASSET_BASE_URL.replace(/\/$/, '');
  }
  return '';
}

/**
 * Synchronously resolve the public URL for a heavy asset.
 *
 * - If the asset is in `assets-manifest.json`, returns `${baseUrl}/${key}?v=${hash.slice(0, 8)}`
 *   so content changes bust browser/CDN cache.
 * - Otherwise falls back to `/${key}` (served from `public/`) so local dev keeps working
 *   before the first `npm run assets:sync`.
 */
export function resolveAssetUrl(relativePath: string): string {
  const key = relativePath.replace(/^\/+/, '').replace(/\\/g, '/');
  const entry = manifest.assets?.[key];
  const base = getAssetBaseUrl();

  if (entry && entry.url && base) {
    return `${base}/${entry.key}?v=${entry.hash.slice(0, 8)}`;
  }

  if (entry && entry.url) {
    return entry.url;
  }

  return `/${key}`;
}

/**
 * Async wrapper around `resolveAssetUrl` kept for backward compatibility.
 */
export async function getAssetUrl(relativePath: string): Promise<string> {
  return resolveAssetUrl(relativePath);
}
