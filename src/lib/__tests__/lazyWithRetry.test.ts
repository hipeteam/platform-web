import { describe, expect, it, vi } from 'vitest';
import {
  isChunkLoadError,
  lazyWithRetry,
  tryRecoverFromChunkError,
} from '../lazyWithRetry';

function createMemoryStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

describe('lazyWithRetry', () => {
  it('detects dynamic import and chunk load errors across browsers and Vite', () => {
    expect(
      isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://app/assets/x.js'))
    ).toBe(true);
    expect(isChunkLoadError(new Error('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new Error('504 (Outdated Optimize Dep)'))).toBe(true);
    expect(isChunkLoadError(new Error('Unable to preload CSS for /assets/foo.css'))).toBe(true);
    expect(
      isChunkLoadError(new TypeError('Expected a JavaScript-or-Wasm module script but the server responded with a MIME type of "text/html".'))
    ).toBe(true);

    expect(isChunkLoadError(new TypeError("Cannot read properties of undefined (reading 'id')"))).toBe(false);
    expect(isChunkLoadError(new Error('Network request failed'))).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
  });

  it('guards reload recovery with a cooldown to prevent reload loops', () => {
    const storage = createMemoryStorage();
    const reload = vi.fn();

    expect(tryRecoverFromChunkError(storage, reload, 10_000)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);

    // Within 15s cooldown: must NOT reload again
    expect(tryRecoverFromChunkError(storage, reload, 15_000)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);

    // After cooldown expires: allowed again
    expect(tryRecoverFromChunkError(storage, reload, 30_000)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('retries once when a transient chunk error occurs and resolves on second attempt', async () => {
    const Dummy = () => null;
    const importer = vi
      .fn<() => Promise<{ default: typeof Dummy }>>()
      .mockRejectedValueOnce(new TypeError('Failed to fetch dynamically imported module'))
      .mockResolvedValueOnce({ default: Dummy });

    const LazyComp = lazyWithRetry(importer, { retryDelayMs: 0, recover: () => false });
    const payload = (LazyComp as unknown as { _payload: { _result: () => Promise<{ default: typeof Dummy }> } })._payload;
    const mod = await payload._result();

    expect(mod.default).toBe(Dummy);
    expect(importer).toHaveBeenCalledTimes(2);
  });

  it('does not retry or reload for regular runtime errors', async () => {
    const recover = vi.fn(() => true);
    const importer = vi.fn().mockRejectedValue(new Error('Unexpected state invariant'));

    const LazyComp = lazyWithRetry(importer, { retryDelayMs: 0, recover });
    const payload = (LazyComp as unknown as { _payload: { _result: () => Promise<unknown> } })._payload;

    await expect(payload._result()).rejects.toThrow('Unexpected state invariant');
    expect(importer).toHaveBeenCalledTimes(1);
    expect(recover).not.toHaveBeenCalled();
  });
});
