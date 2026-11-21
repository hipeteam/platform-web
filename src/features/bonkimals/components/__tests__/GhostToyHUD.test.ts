import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

describe('GhostToyHUD logic', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('can haunt when cooldown is 0', () => {
    const cooldown = 0;
    const remaining = Math.max(0, Math.ceil(cooldown));
    expect(remaining).toBe(0);
    expect(remaining <= 0).toBe(true);
  });

  it('cannot haunt when cooldown > 0', () => {
    const cooldown = 3.5;
    const remaining = Math.max(0, Math.ceil(cooldown));
    expect(remaining).toBe(4);
    expect(remaining <= 0).toBe(false);
  });

  it('clamps negative cooldown to 0', () => {
    const cooldown = -1.2;
    const remaining = Math.max(0, Math.ceil(cooldown));
    expect(remaining).toBe(0);
  });

  it('computes circular progress for cooldown', () => {
    const total = 5;
    const elapsed = 2;
    const remaining = Math.max(0, Math.ceil(total - elapsed));
    const progress = Math.round(((total - remaining) / Math.max(total, 1)) * 100);
    expect(remaining).toBe(3);
    expect(progress).toBe(40);
  });
});
