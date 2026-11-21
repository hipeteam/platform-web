import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { INITIAL_RENDER_STATE, type GameRenderState } from '../useGameRenderState';

/**
 * Pure logic test — exercises the state update semantics without React hook context.
 * We replicate the reducer logic from useGameRenderState to verify behavior.
 */
function applyRenderStateUpdate(
  prev: GameRenderState,
  next: Partial<GameRenderState> | ((prev: GameRenderState) => GameRenderState),
): GameRenderState {
  return typeof next === 'function' ? (next as (p: GameRenderState) => GameRenderState)(prev) : { ...prev, ...next };
}

describe('useGameRenderState logic', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should initialize with default render state', () => {
    expect(INITIAL_RENDER_STATE.phase).toBe('WAITING');
    expect(INITIAL_RENDER_STATE.mode).toBe('color_rush');
    expect(INITIAL_RENDER_STATE.maxRounds).toBe(6);
  });

  it('should update render state via partial merge', () => {
    const next = applyRenderStateUpdate(INITIAL_RENDER_STATE, { phase: 'SCRAMBLE', roundNumber: 2 });
    expect(next.phase).toBe('SCRAMBLE');
    expect(next.roundNumber).toBe(2);
    expect(next.mode).toBe('color_rush');
    expect(next.maxRounds).toBe(6);
  });

  it('should support functional updater', () => {
    const next = applyRenderStateUpdate(INITIAL_RENDER_STATE, (p) => ({ ...p, roundNumber: p.roundNumber + 1 }));
    expect(next.roundNumber).toBe(2);
  });

  it('should reset render state to initial', () => {
    const updated = applyRenderStateUpdate(INITIAL_RENDER_STATE, { phase: 'FINISHED', roundNumber: 6 });
    expect(updated).not.toEqual(INITIAL_RENDER_STATE);
    const reset = applyRenderStateUpdate(updated, INITIAL_RENDER_STATE);
    expect(reset).toEqual(INITIAL_RENDER_STATE);
  });
});
