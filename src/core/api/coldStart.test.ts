import { beforeEach, describe, expect, it, vi } from 'vitest';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('@/services/api', () => ({
  api: { get },
}));

import {
  WARM_WINDOW_MS,
  isBackendRecentlyWarm,
  markBackendWarm,
  pingBackendHealth,
  resetColdStartStateForTests,
} from './coldStart';

describe('coldStart', () => {
  beforeEach(() => {
    get.mockReset();
    resetColdStartStateForTests();
  });

  it('pings /health, marks backend warm, and skips duplicate calls within the warm window', async () => {
    get.mockResolvedValueOnce({ data: { status: 'ok' } });

    await expect(pingBackendHealth()).resolves.toBe(true);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('/health', { timeout: 45_000 });
    expect(isBackendRecentlyWarm()).toBe(true);

    await expect(pingBackendHealth()).resolves.toBe(true);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('deduplicates concurrent in-flight health pings', async () => {
    let resolvePing!: (value: { data: { status: string } }) => void;
    get.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePing = resolve;
        }),
    );

    const first = pingBackendHealth();
    const second = pingBackendHealth();

    expect(get).toHaveBeenCalledTimes(1);
    resolvePing({ data: { status: 'ok' } });

    await expect(Promise.all([first, second])).resolves.toEqual([true, true]);
  });

  it('returns false without marking warm when /health fails, and expires warm window after TTL', async () => {
    get.mockRejectedValueOnce(new Error('Network Error'));

    await expect(pingBackendHealth()).resolves.toBe(false);
    expect(isBackendRecentlyWarm()).toBe(false);

    markBackendWarm(1_000);
    expect(isBackendRecentlyWarm(1_000 + WARM_WINDOW_MS - 1)).toBe(true);
    expect(isBackendRecentlyWarm(1_000 + WARM_WINDOW_MS)).toBe(false);
  });
});
