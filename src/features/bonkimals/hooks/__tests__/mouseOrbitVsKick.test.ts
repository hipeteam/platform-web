import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CAMERA_DRAG_THRESHOLD_PX,
  createBonkimalsInputController,
  type InputControllerState,
} from '../useBonkimalsInput';
import type { BonkimalsAction } from '../useBonkimalsSocket';
import { BMInputFlags } from '../../transport/roomSnapshot';

function makeActiveState(overrides: Partial<InputControllerState> = {}): InputControllerState {
  return {
    inActiveMatch: true,
    skillsEnabled: true,
    mashActive: false,
    eliminated: false,
    emoteWheelOpen: false,
    isHolding: false,
    ...overrides,
  };
}

describe('Mouse Right-Drag Orbit vs Kick Tap separation (Phase 3 Task 8)', () => {
  it('exports CAMERA_DRAG_THRESHOLD_PX as 6', () => {
    expect(CAMERA_DRAG_THRESHOLD_PX).toBe(6);
  });

  it('quick right-click (< 6px movement) triggers kick on pointerup', () => {
    const actions: BonkimalsAction[] = [];
    const ctrl = createBonkimalsInputController({
      onTriggerAction: (a) => actions.push(a),
      onToggleEmoteWheel: vi.fn(),
      onFireEmote: vi.fn(),
    });
    const canvas = { tagName: 'CANVAS' };
    const state = makeActiveState();

    ctrl.handleArenaPointerDown(
      { button: 2, pointerType: 'mouse', clientX: 100, clientY: 100, isPointerLocked: false, target: canvas },
      state,
    );
    // Must not fire kick prematurely before knowing whether user is dragging
    expect(actions).toEqual([]);

    ctrl.handlePointerMove?.({ button: 2, pointerType: 'mouse', clientX: 102, clientY: 101 });
    ctrl.handlePointerUp({ button: 2, pointerType: 'mouse', clientX: 102, clientY: 101 });

    expect(actions).toEqual(['kick']);
  });

  it('right-drag (>= 6px movement) rotates camera without triggering kick', () => {
    const actions: BonkimalsAction[] = [];
    const ctrl = createBonkimalsInputController({
      onTriggerAction: (a) => actions.push(a),
      onToggleEmoteWheel: vi.fn(),
      onFireEmote: vi.fn(),
    });
    const canvas = { tagName: 'CANVAS' };
    const state = makeActiveState();

    ctrl.handleArenaPointerDown(
      { button: 2, pointerType: 'mouse', clientX: 100, clientY: 100, isPointerLocked: false, target: canvas },
      state,
    );
    ctrl.handlePointerMove?.({ button: 2, pointerType: 'mouse', clientX: 140, clientY: 110 });
    ctrl.handlePointerUp({ button: 2, pointerType: 'mouse', clientX: 140, clientY: 110 });

    expect(actions).toEqual([]);
  });

  it('pointer-locked right-click triggers kick immediately on pointerdown', () => {
    const actions: BonkimalsAction[] = [];
    const ctrl = createBonkimalsInputController({
      onTriggerAction: (a) => actions.push(a),
      onToggleEmoteWheel: vi.fn(),
      onFireEmote: vi.fn(),
    });
    const canvas = { tagName: 'CANVAS' };
    const state = makeActiveState();

    ctrl.handleArenaPointerDown(
      { button: 2, pointerType: 'mouse', clientX: 100, clientY: 100, isPointerLocked: true, target: canvas },
      state,
    );

    expect(actions).toEqual(['kick']);
  });
});

describe('Sustained Jump Hold Flag & Spectator Cycle Key (Task 4)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('holding Space keeps BMInputFlags.JUMP active across frames until keyup', () => {
    vi.useFakeTimers();
    const actions: BonkimalsAction[] = [];
    const ctrl = createBonkimalsInputController({
      onTriggerAction: (a) => actions.push(a),
      onToggleEmoteWheel: vi.fn(),
      onFireEmote: vi.fn(),
    });

    ctrl.handleKeyDown({ key: ' ', code: 'Space' }, makeActiveState());
    expect(actions).toEqual(['jump']);
    expect(ctrl.getCombinedFlags() & BMInputFlags.JUMP).not.toBe(0);

    // Advance well past the 110ms pulseFlag window; JUMP must remain held for variable jump height
    vi.advanceTimersByTime(250);
    expect(ctrl.getHeldFlags() & BMInputFlags.JUMP).not.toBe(0);
    expect(ctrl.getCombinedFlags() & BMInputFlags.JUMP).not.toBe(0);

    // Releasing Space clears the held JUMP flag
    ctrl.handleKeyUp({ key: ' ', code: 'Space' });
    expect(ctrl.getHeldFlags() & BMInputFlags.JUMP).toBe(0);
    expect(ctrl.getCombinedFlags() & BMInputFlags.JUMP).toBe(0);
  });

  it('pressing C while eliminated triggers onCycleSpectate instead of headbutt', () => {
    const actions: BonkimalsAction[] = [];
    const onCycleSpectate = vi.fn();
    const ctrl = createBonkimalsInputController({
      onTriggerAction: (a) => actions.push(a),
      onToggleEmoteWheel: vi.fn(),
      onFireEmote: vi.fn(),
      onCycleSpectate,
    });

    ctrl.handleKeyDown({ key: 'c', code: 'KeyC' }, makeActiveState({ eliminated: true }));
    expect(onCycleSpectate).toHaveBeenCalledTimes(1);
    expect(actions).toEqual([]);
    expect(ctrl.getHeldFlags() & BMInputFlags.HEADBUTT).toBe(0);

    // Uppercase C also cycles spectate when eliminated
    ctrl.handleKeyDown({ key: 'C', code: 'KeyC' }, makeActiveState({ eliminated: true }));
    expect(onCycleSpectate).toHaveBeenCalledTimes(2);
    expect(actions).toEqual([]);
  });
});
