import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { sound, SOUND_MUTE_EVENT } from '../sound';

const MUTED_KEY = 'hc-muted';

const localStorageStore: Record<string, string> = {};
const mockLocalStorage = {
  getItem: (k: string) => (k in localStorageStore ? localStorageStore[k] : null),
  setItem: (k: string, v: string) => { localStorageStore[k] = v; },
  removeItem: (k: string) => { delete localStorageStore[k]; },
};

describe('sound facade', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('localStorage', mockLocalStorage);
    try { localStorage.removeItem(MUTED_KEY); } catch { /* ignore in test env */ }
    sound.setMuted(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    try { localStorage.removeItem(MUTED_KEY); } catch { /* ignore in test env */ }
  });

  it('should initialize with muted state false', () => {
    expect(sound.muted).toBe(false);
  });

  it('setMuted should persist to localStorage', () => {
    sound.setMuted(true);
    expect(sound.muted).toBe(true);
    expect(localStorage.getItem(MUTED_KEY)).toBe('1');

    sound.setMuted(false);
    expect(sound.muted).toBe(false);
    expect(localStorage.getItem(MUTED_KEY)).toBe('0');
  });

  it('toggle should flip muted state', () => {
    sound.toggle();
    expect(sound.muted).toBe(true);
    expect(localStorage.getItem(MUTED_KEY)).toBe('1');

    sound.toggle();
    expect(sound.muted).toBe(false);
    expect(localStorage.getItem(MUTED_KEY)).toBe('0');
  });

  it('play bump should not throw when no audio context', () => {
    expect(() => sound.play('bump')).not.toThrow();
  });

  it('play unknown sfx should not throw', () => {
    expect(() => sound.play('go')).not.toThrow();
  });

  it('should not crash on play when muted', () => {
    sound.setMuted(true);
    expect(() => sound.play('bump')).not.toThrow();
  });

  it('SOUND_MUTE_EVENT constant should be defined', () => {
    expect(SOUND_MUTE_EVENT).toBe('hc-sound-muted');
  });
});
