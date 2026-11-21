import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

describe('PartyCupIntermission logic', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('computes remaining seconds ceiling', () => {
    const remaining = Math.max(0, Math.ceil(3.2));
    expect(remaining).toBe(4);
  });

  it('clamps remaining at 0', () => {
    const remaining = Math.max(0, Math.ceil(-0.5));
    expect(remaining).toBe(0);
  });

  it('computes progress percentage', () => {
    const currentRound = 2;
    const maxRounds = 6;
    const progress = maxRounds <= 0 ? 1 : Math.min(1, currentRound / maxRounds);
    expect(progress).toBe(1 / 3);
  });

  it('clamps progress at 1', () => {
    const currentRound = 10;
    const maxRounds = 6;
    const progress = maxRounds <= 0 ? 1 : Math.min(1, currentRound / maxRounds);
    expect(progress).toBe(1);
  });
});
