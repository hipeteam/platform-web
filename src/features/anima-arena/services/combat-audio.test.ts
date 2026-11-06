import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CombatAudioEngine, type AudioSettings } from './combatAudio';
import type { BeastElement } from '../types/beast.types';

describe('CombatAudioEngine (Procedural Web Audio System)', () => {
  let engine: CombatAudioEngine;

  beforeEach(() => {
    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => { store.set(key, value); },
      removeItem: (key: string) => { store.delete(key); },
      clear: () => { store.clear(); },
      key: (index: number) => [...store.keys()][index] ?? null,
      get length() { return store.size; },
    };
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: mockStorage });
    engine = new CombatAudioEngine();
  });

  afterEach(() => {
    engine.stopBattleBgm();
  });

  describe('Volume and Mute Settings', () => {
    it('initializes with sensible default volume levels', () => {
      expect(engine.getMuted()).toBe(false);
      expect(engine.getSfxVolume()).toBeGreaterThanOrEqual(0.5);
      expect(engine.getBgmVolume()).toBeGreaterThanOrEqual(0.3);
      expect(engine.getBgmEnabled()).toBe(true);
    });

    it('toggles mute state correctly', () => {
      expect(engine.getMuted()).toBe(false);
      const isMutedNow = engine.toggleMute();
      expect(isMutedNow).toBe(true);
      expect(engine.getMuted()).toBe(true);

      engine.toggleMute();
      expect(engine.getMuted()).toBe(false);
    });

    it('clamps volume inputs strictly between 0.0 and 1.0', () => {
      engine.setSfxVolume(1.5);
      expect(engine.getSfxVolume()).toBe(1.0);

      engine.setSfxVolume(-0.4);
      expect(engine.getSfxVolume()).toBe(0.0);

      engine.setBgmVolume(2.0);
      expect(engine.getBgmVolume()).toBe(1.0);

      engine.setBgmVolume(-1.0);
      expect(engine.getBgmVolume()).toBe(0.0);
    });

    it('persists and restores audio preferences from localStorage', () => {
      engine.setMuted(true);
      engine.setSfxVolume(0.85);
      engine.setBgmVolume(0.45);
      engine.setBgmEnabled(false);

      // Re-instantiate engine
      const freshEngine = new CombatAudioEngine();
      expect(freshEngine.getMuted()).toBe(true);
      expect(freshEngine.getSfxVolume()).toBe(0.85);
      expect(freshEngine.getBgmVolume()).toBe(0.45);
      expect(freshEngine.getBgmEnabled()).toBe(false);
    });
  });

  describe('9 Elemental Skills & Combat Sound Effects', () => {
    const allElements: BeastElement[] = [
      'fire',
      'water',
      'ice',
      'lightning',
      'nature',
      'earth',
      'wind',
      'dark',
      'light',
    ];

    it('plays all 9 elemental skill sound effects without throwing errors', () => {
      allElements.forEach((element) => {
        expect(() => {
          engine.playElementSkill(element, 'special', false);
          engine.playElementSkill(element, 'physical', true);
        }).not.toThrow();
      });
    });

    it('plays general combat sound effects safely (impact, shield, buff, revive, victory, defeat)', () => {
      expect(() => {
        engine.playImpact(false);
        engine.playImpact(true);
        engine.playShield();
        engine.playBuff();
        engine.playRevive();
        engine.playVictory();
        engine.playDefeat();
      }).not.toThrow();
    });
  });

  describe('Procedural Battle BGM Lifecycle', () => {
    it('starts and stops battle BGM cleanly', () => {
      expect(engine.isBgmActive()).toBe(false);

      engine.startBattleBgm(false);
      // in node environment where setInterval is mocked or real
      engine.stopBattleBgm();
      expect(engine.isBgmActive()).toBe(false);
    });

    it('respects bgmEnabled toggle', () => {
      engine.setBgmEnabled(false);
      engine.startBattleBgm(false);
      expect(engine.isBgmActive()).toBe(false);

      engine.setBgmEnabled(true);
      expect(engine.getBgmEnabled()).toBe(true);
    });
  });
});
