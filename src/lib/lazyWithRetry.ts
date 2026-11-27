import { lazy, type LazyExoticComponent } from 'react';

const CHUNK_RELOAD_STORAGE_KEY = 'platform_chunk_reload_at';
const CHUNK_RELOAD_COOLDOWN_MS = 15_000;
const TRANSIENT_RETRY_DELAY_MS = 250;

const CHUNK_ERROR_PATTERNS = [
  /failed to fetch dynamically imported module/i,
  /importing a module script failed/i,
  /error loading dynamically imported module/i,
  /loading chunk [\w-]+ failed/i,
  /chunkloaderror/i,
  /outdated optimize dep/i,
  /unable to preload css/i,
  /expected a javascript(?:-or-wasm)? module script/i,
];

/**
 * Returns true when an error comes from a failed dynamic ES module / Vite chunk
 * load (e.g. stale deploy hash on Vercel or Vite dev 504 Outdated Optimize Dep).
 */
export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const name = error instanceof Error ? error.name : '';
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : typeof error === 'object' && 'message' in error && typeof (error as { message?: unknown }).message === 'string'
          ? (error as { message: string }).message
          : '';

  if (name === 'ChunkLoadError') return true;
  return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

/**
 * Triggers a single safe page reload to fetch the latest `index.html` and chunk
 * manifest. Guarded by a sessionStorage cooldown so it can never reload-loop.
 */
export function tryRecoverFromChunkError(
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof window !== 'undefined'
    ? window.sessionStorage
    : null,
  reload?: () => void,
  now: number = Date.now()
): boolean {
  const performReload = reload ?? (typeof window !== 'undefined' ? () => window.location.reload() : null);
  if (!performReload) return false;
  try {
    const lastReloadRaw = storage?.getItem(CHUNK_RELOAD_STORAGE_KEY);
    const lastReloadAt = lastReloadRaw ? Number(lastReloadRaw) : 0;
    if (Number.isFinite(lastReloadAt) && lastReloadAt > 0 && now - lastReloadAt < CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }
    storage?.setItem(CHUNK_RELOAD_STORAGE_KEY, String(now));
  } catch {
    // If sessionStorage is blocked (e.g. strict privacy mode), bail to avoid loops.
    return false;
  }

  performReload();
  return true;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Resilient wrapper around `React.lazy` that retries transient chunk fetch errors
 * once and seamlessly reloads once on stale deployment chunk hashes instead of
 * dumping the user onto a 500 RouteErrorPage.
 */
type LazyComponent = Parameters<typeof lazy>[0] extends () => Promise<{ default: infer C }>
  ? C
  : never;

export function lazyWithRetry<T extends LazyComponent>(
  importer: () => Promise<{ default: T }>,
  options?: {
    retryDelayMs?: number;
    recover?: () => boolean;
  }
): LazyExoticComponent<T> {
  const retryDelayMs = options?.retryDelayMs ?? TRANSIENT_RETRY_DELAY_MS;
  const recover = options?.recover ?? (() => tryRecoverFromChunkError());

  return lazy(async () => {
    try {
      return await importer();
    } catch (firstError) {
      if (!isChunkLoadError(firstError)) {
        throw firstError;
      }

      if (retryDelayMs > 0) {
        await wait(retryDelayMs);
      }

      try {
        return await importer();
      } catch (secondError) {
        if (isChunkLoadError(secondError) && recover()) {
          // Keep Suspense active while the browser navigates/reloads with fresh HTML.
          return new Promise<{ default: T }>(() => {});
        }
        throw secondError;
      }
    }
  });
}
