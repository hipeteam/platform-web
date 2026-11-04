import { describe, expect, it, beforeEach } from 'vitest';
import { getOrCreateGuestId, resetGuestIdentity } from './utils/guestIdentity';
import { petSound } from './utils/petSoundFx';

// In-memory localStorage mock for node environment
const storageMock: Record<string, string> = {};
const root = (typeof window !== 'undefined' ? window : globalThis) as unknown as Record<string, Storage>;

if (!('localStorage' in root) || typeof root.localStorage?.clear !== 'function') {
  const customStorage = {
    getItem: (key: string) => storageMock[key] ?? null,
    setItem: (key: string, val: string) => {
      storageMock[key] = val;
    },
    removeItem: (key: string) => {
      delete storageMock[key];
    },
    clear: () => {
      for (const k in storageMock) delete storageMock[k];
    },
  };
  Object.defineProperty(root, 'localStorage', {
    value: customStorage,
    writable: true,
    configurable: true,
  });
}

describe('Battle Pet World Guest Identity', () => {
  beforeEach(() => {
    root.localStorage.clear();
  });

  it('generates a guest ID when none exists', () => {
    const id = getOrCreateGuestId();
    expect(id).toMatch(/^guest_/);
    expect(root.localStorage.getItem('devnexus_pet_guest_id')).toBe(id);
  });

  it('persists and returns the existing guest ID', () => {
    root.localStorage.setItem('devnexus_pet_guest_id', 'guest_custom_123');
    const id = getOrCreateGuestId();
    expect(id).toBe('guest_custom_123');
  });

  it('resets guest identity correctly', () => {
    root.localStorage.setItem('devnexus_pet_guest_id', 'guest_old');
    const newId = resetGuestIdentity();
    expect(newId).toMatch(/^guest_/);
    expect(newId).not.toBe('guest_old');
  });
});

describe('Battle Pet Sound Manager', () => {
  it('toggles mute state correctly', () => {
    const initial = petSound.isMuted();
    const toggled = petSound.toggleMute();
    expect(toggled).toBe(!initial);
    expect(petSound.isMuted()).toBe(toggled);

    // Toggle back
    const reverted = petSound.toggleMute();
    expect(reverted).toBe(initial);
  });
});
