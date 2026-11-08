import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Mock storage for Node environment in vitest BEFORE importing the module
const storageMock: Record<string, string> = {};
const customStorage: Storage = {
  length: 0,
  getItem: (key: string) => storageMock[key] ?? null,
  setItem: (key: string, val: string) => {
    storageMock[key] = String(val);
  },
  removeItem: (key: string) => {
    delete storageMock[key];
  },
  clear: () => {
    for (const k in storageMock) delete storageMock[k];
  },
  key: (index: number) => Object.keys(storageMock)[index] ?? null,
};

Object.defineProperty(globalThis, 'sessionStorage', {
  value: customStorage,
  writable: true,
  configurable: true,
});

import {
  getExpectedLoveLabPassword,
  checkLoveLabSession,
  unlockLoveLab,
  lockLoveLab,
} from '../../services/loveLabApi';
import { api } from '../../services/api';

describe('Love Lab Frontend Auth & ENV Validation', () => {
  beforeEach(() => {
    globalThis.sessionStorage.clear();
    vi.spyOn(api, 'get').mockResolvedValue({ data: { authenticated: false } });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('retrieves expected password from environment or defaults to 1997', () => {
    const pass = getExpectedLoveLabPassword();
    expect(pass).toBeDefined();
    expect(pass.length).toBeGreaterThan(0);
  });

  it('unlocks successfully on Frontend with correct password', async () => {
    const expected = getExpectedLoveLabPassword();
    const result = await unlockLoveLab(expected);

    expect(result.success).toBe(true);
    expect(globalThis.sessionStorage.getItem('devnexus_love_unlocked')).toBe('true');

    const isUnlocked = await checkLoveLabSession();
    expect(isUnlocked).toBe(true);
  });

  it('rejects incorrect password on Frontend', async () => {
    const result = await unlockLoveLab('wrong_password_9999');

    expect(result.success).toBe(false);
    expect(globalThis.sessionStorage.getItem('devnexus_love_unlocked')).toBeNull();

    const isUnlocked = await checkLoveLabSession();
    expect(isUnlocked).toBe(false);
  });

  it('locks session on lockLoveLab() call', async () => {
    const expected = getExpectedLoveLabPassword();
    await unlockLoveLab(expected);
    expect(await checkLoveLabSession()).toBe(true);

    await lockLoveLab();
    expect(globalThis.sessionStorage.getItem('devnexus_love_unlocked')).toBeNull();
    expect(await checkLoveLabSession()).toBe(false);
  });
});
