import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { INITIAL_RENDER_STATE, shouldFlushRenderStateImmediately } from '../lib/useGameRenderState';
import { computeInActiveMatch, isLocalOrBotRoomCode } from '../pages/BonkimalsRoomPage';

describe('Bonkimals Room Gate & Render State', () => {
  it('keeps room in lobby when room status is lobby and render phase is WAITING', () => {
    expect(computeInActiveMatch('lobby', INITIAL_RENDER_STATE.phase)).toBe(false);
    expect(computeInActiveMatch(undefined, 'WAITING')).toBe(false);
  });

  it('enters active match when room status is in_match/results or phase leaves WAITING', () => {
    expect(computeInActiveMatch('in_match', 'WAITING')).toBe(true);
    expect(computeInActiveMatch('results', 'FINISHED')).toBe(true);
    expect(computeInActiveMatch('lobby', 'COUNTDOWN')).toBe(true);
    expect(computeInActiveMatch('lobby', 'SCRAMBLE')).toBe(true);
  });

  it('recognizes both hyphen and underscore BOT/LOCAL room codes', () => {
    expect(isLocalOrBotRoomCode('BOT-PARTY')).toBe(true);
    expect(isLocalOrBotRoomCode('BOT_PARTY')).toBe(true);
    expect(isLocalOrBotRoomCode('LOCAL-ABCD')).toBe(true);
    expect(isLocalOrBotRoomCode('LOCAL_ABCD')).toBe(true);
    expect(isLocalOrBotRoomCode('ROOM12')).toBe(false);
  });

  it('flushes immediately on discrete HUD state changes and throttles continuous stamina ticks', () => {
    expect(
      shouldFlushRenderStateImmediately(INITIAL_RENDER_STATE, {
        ...INITIAL_RENDER_STATE,
        phase: 'SCRAMBLE',
      }),
    ).toBe(true);
    expect(
      shouldFlushRenderStateImmediately(INITIAL_RENDER_STATE, {
        ...INITIAL_RENDER_STATE,
        remainingSec: 45,
      }),
    ).toBe(true);
    expect(
      shouldFlushRenderStateImmediately(INITIAL_RENDER_STATE, {
        ...INITIAL_RENDER_STATE,
        eliminated: true,
      }),
    ).toBe(true);
    expect(
      shouldFlushRenderStateImmediately(INITIAL_RENDER_STATE, {
        ...INITIAL_RENDER_STATE,
        stamina: 92,
      }),
    ).toBe(false);
  });

  it('renders cleanly with React SSR helpers', () => {
    expect(renderToStaticMarkup(React.createElement('div', null, INITIAL_RENDER_STATE.phase))).toContain('WAITING');
  });
});
