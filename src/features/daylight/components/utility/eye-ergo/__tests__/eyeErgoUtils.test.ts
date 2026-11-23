import { describe, it, expect } from 'vitest';
import {
  STRETCHES,
  formatCountdown,
  computeProgressPercent,
  nextBreathTransition,
  playGentleBell,
} from '../eyeErgoUtils';

describe('eyeErgoUtils', () => {
  it('formats countdown seconds as MM:SS and clamps negative values to 00:00', () => {
    expect(formatCountdown(0)).toBe('00:00');
    expect(formatCountdown(20)).toBe('00:20');
    expect(formatCountdown(75)).toBe('01:15');
    expect(formatCountdown(-5)).toBe('00:00');
  });

  it('computes progress percentage clamped strictly within [0, 100]', () => {
    expect(computeProgressPercent(20, 20)).toBe(0);
    expect(computeProgressPercent(10, 20)).toBe(50);
    expect(computeProgressPercent(0, 20)).toBe(100);
    expect(computeProgressPercent(-10, 20)).toBe(100);
    expect(computeProgressPercent(30, 20)).toBe(0);
    expect(computeProgressPercent(5, 0)).toBe(0);
  });

  it('transitions 4-7-8 breathing phases cleanly: inhale -> hold -> exhale -> inhale', () => {
    const afterInhale = nextBreathTransition('inhale');
    expect(afterInhale).toEqual({
      phase: 'hold',
      seconds: 7,
      cycleCompleted: false,
      bellFrequency: 432,
    });

    const afterHold = nextBreathTransition('hold');
    expect(afterHold).toEqual({
      phase: 'exhale',
      seconds: 8,
      cycleCompleted: false,
      bellFrequency: 396,
    });

    const afterExhale = nextBreathTransition('exhale');
    expect(afterExhale).toEqual({
      phase: 'inhale',
      seconds: 4,
      cycleCompleted: true,
      bellFrequency: 528,
    });
  });

  it('exports non-empty localized STRETCHES catalog', () => {
    expect(STRETCHES.length).toBeGreaterThanOrEqual(5);
    for (const item of STRETCHES) {
      expect(item.titleVi.length).toBeGreaterThan(0);
      expect(item.titleEn.length).toBeGreaterThan(0);
      expect(item.descVi.length).toBeGreaterThan(0);
      expect(item.descEn.length).toBeGreaterThan(0);
    }
  });

  it('playGentleBell returns a safe no-throw cleanup function in non-audio environments', () => {
    const cleanup = playGentleBell(528);
    expect(typeof cleanup).toBe('function');
    expect(() => cleanup()).not.toThrow();
  });
});
