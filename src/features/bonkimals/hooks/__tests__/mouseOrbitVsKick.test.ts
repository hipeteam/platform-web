import { describe, expect, it, vi } from 'vitest';
import {
  CAMERA_DRAG_THRESHOLD_PX,
  createBonkimalsInputController,
  type InputControllerState,
} from '../useBonkimalsInput';
import type { BonkimalsAction } from '../useBonkimalsSocket';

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
