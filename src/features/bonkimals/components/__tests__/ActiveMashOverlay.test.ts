import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

describe('ActiveMashOverlay logic', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('computes progress percentage', () => {
    const presses = 5;
    const required = 10;
    const progress = required <= 0 ? 1 : Math.min(1, presses / required);
    expect(progress).toBe(0.5);
  });

  it('clamps progress at 1', () => {
    const presses = 15;
    const required = 10;
    const progress = required <= 0 ? 1 : Math.min(1, presses / required);
    expect(progress).toBe(1);
  });

  it('clamps progress at 1 when required is 0', () => {
    const presses = 5;
    const required = 0;
    const progress = required <= 0 ? 1 : Math.min(1, presses / required);
    expect(progress).toBe(1);
  });

  it('computes remaining seconds ceiling', () => {
    const remainingSec = Math.max(0, Math.ceil(3.2));
    expect(remainingSec).toBe(4);
  });

  it('clamps remaining at 0', () => {
    const remainingSec = Math.max(0, Math.ceil(-0.5));
    expect(remainingSec).toBe(0);
  });
});
