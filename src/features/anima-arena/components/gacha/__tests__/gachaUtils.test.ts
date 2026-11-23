import { describe, it, expect } from 'vitest';
import {
  SHORT_RARITY,
  RARITY_COLORS,
  computePityProgressPercent,
  canAffordPull,
  resolveRevealDurationMs,
  detectPrefersReducedMotion,
} from '../gachaUtils';

describe('gachaUtils', () => {
  it('computes pity counter progress percentage clamped within [0, 100]', () => {
    expect(computePityProgressPercent(0, 50)).toBe(0);
    expect(computePityProgressPercent(25, 50)).toBe(50);
    expect(computePityProgressPercent(50, 50)).toBe(100);
    expect(computePityProgressPercent(75, 50)).toBe(100);
    expect(computePityProgressPercent(-5, 50)).toBe(0);
    expect(computePityProgressPercent(10, 0)).toBe(0);
  });

  it('checks 1x and 10x pull affordability accurately', () => {
    expect(canAffordPull(100, 1, 100, 900)).toBe(true);
    expect(canAffordPull(99, 1, 100, 900)).toBe(false);
    expect(canAffordPull(900, 10, 100, 900)).toBe(true);
    expect(canAffordPull(899, 10, 100, 900)).toBe(false);
  });

  it('returns 0ms reveal duration when prefersReducedMotion is true', () => {
    expect(resolveRevealDurationMs(900, true)).toBe(0);
    expect(resolveRevealDurationMs(750, true)).toBe(0);
    expect(resolveRevealDurationMs(900, false)).toBe(900);
    expect(resolveRevealDurationMs(-100, false)).toBe(0);
  });

  it('exports localized SHORT_RARITY and RARITY_COLORS for all 5 tiers', () => {
    for (const tier of ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'] as const) {
      expect(SHORT_RARITY[tier]).toBeTruthy();
      expect(RARITY_COLORS[tier]).toBeDefined();
      expect(RARITY_COLORS[tier].border).toBeTruthy();
    }
  });

  it('detectPrefersReducedMotion returns false safely in non-DOM test environments', () => {
    expect(detectPrefersReducedMotion()).toBe(false);
  });
});
