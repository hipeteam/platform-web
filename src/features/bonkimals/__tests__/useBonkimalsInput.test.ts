import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MatchHudOverlay, type MatchHudSnapshot } from '../components/MatchHudOverlay';
import { PartyPhysicsEngine } from '../engine/partyPhysicsEngine';
import {
  DROPKICK_JUMP_WINDOW_MS,
  MOUSE_GRAB_HOLD_MS,
  WHEEL_HEADBUTT_THROTTLE_MS,
  createBonkimalsInputController,
  isEditableEventTarget,
  type InputControllerState,
} from '../hooks/useBonkimalsInput';
import type { BonkimalsAction } from '../hooks/useBonkimalsSocket';
import { detectDeviceInputMode } from '../hooks/useDeviceInputMode';
import { rotateInputByCameraYaw } from '../hooks/useRoomMatchLoop';
import { BMInputFlags } from '../transport/roomSnapshot';

vi.mock('@/lib/language-context', () => ({
  useLanguage: () => ({
    lang: 'vi',
    setLang: () => undefined,
    toggleLang: () => undefined,
    t: (viText: string) => viText,
  }),
}));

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

function makeHudSnapshot(overrides: Partial<MatchHudSnapshot> = {}): MatchHudSnapshot {
  return {
    mode: 'plushie_knockout',
    phase: 'SCRAMBLE',
    roundNumber: 1,
    maxRounds: 6,
    safeColor: null,
    remainingSec: 45,
    chaosCard: null,
    stamina: 100,
    maxStamina: 100,
    dizzy: 0,
    koRemaining: 0,
    heldItem: null,
    grabLeft: false,
    grabRight: false,
    placements: [],
    ...overrides,
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('detectDeviceInputMode', () => {
  it('resolves desktop with mouse / fine pointer to desktop', () => {
    expect(
      detectDeviceInputMode({
        matchMedia: (q) => ({ matches: q === '(pointer: fine)' }),
        maxTouchPoints: 0,
        hasTouchStart: false,
      }),
    ).toBe('desktop');
  });

  it('resolves touchscreen laptop with fine primary pointer to desktop', () => {
    expect(
      detectDeviceInputMode({
        matchMedia: (q) => ({ matches: q === '(pointer: fine)' }),
        maxTouchPoints: 10,
        hasTouchStart: true,
      }),
    ).toBe('desktop');
  });

  it('resolves coarse-pointer mobile/tablet devices to touch', () => {
    expect(
      detectDeviceInputMode({
        matchMedia: (q) => ({ matches: q === '(pointer: coarse)' || q === '(hover: none)' }),
        maxTouchPoints: 5,
        hasTouchStart: true,
      }),
    ).toBe('touch');
  });

  it('resolves coarse-pointer emulation to touch even without touch points mocked', () => {
    expect(
      detectDeviceInputMode({
        matchMedia: (q) => ({ matches: q === '(pointer: coarse)' }),
        maxTouchPoints: 0,
        hasTouchStart: false,
      }),
    ).toBe('touch');
  });

  it('falls back cleanly when matchMedia is unavailable or in SSR/Node', () => {
    expect(detectDeviceInputMode({ maxTouchPoints: 5, hasTouchStart: true })).toBe('touch');
    expect(detectDeviceInputMode({ maxTouchPoints: 0, hasTouchStart: false })).toBe('desktop');
    expect(detectDeviceInputMode()).toBe('desktop');
  });
});

describe('useBonkimalsInput controller — Official Party Animals PC Keyboard & Combos', () => {
  it('maps WASD/Arrow keys to movement flags and rotates relative to orbit cameraYaw', () => {
    const actions: BonkimalsAction[] = [];
    const ctrl = createBonkimalsInputController({
      onTriggerAction: (a) => actions.push(a),
      onToggleEmoteWheel: vi.fn(),
      onFireEmote: vi.fn(),
    });
    const state = makeActiveState();

    ctrl.handleKeyDown({ key: 'w' }, state);
    expect(ctrl.input.dy).toBe(-1);
    expect(ctrl.getCombinedFlags() & BMInputFlags.MOVE_FORWARD).not.toBe(0);
    ctrl.handleKeyUp({ key: 'w' });
    expect(ctrl.input.dy).toBe(0);

    ctrl.handleKeyDown({ key: 'd' }, state);
    ctrl.handleKeyDown({ key: 's' }, state);
    expect(ctrl.input.dx).toBe(1);
    expect(ctrl.input.dy).toBe(1);
    expect(ctrl.getCombinedFlags() & BMInputFlags.MOVE_RIGHT).not.toBe(0);
    expect(ctrl.getCombinedFlags() & BMInputFlags.MOVE_BACKWARD).not.toBe(0);
    ctrl.handleKeyUp({ key: 'd' });
    ctrl.handleKeyUp({ key: 's' });

    const preventDefault = vi.fn();
    ctrl.handleKeyDown({ key: 'ArrowLeft', preventDefault }, state);
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(ctrl.getCombinedFlags() & BMInputFlags.MOVE_LEFT).not.toBe(0);
    ctrl.handleKeyUp({ key: 'ArrowLeft' });
    expect(ctrl.getCombinedFlags()).toBe(0);
    expect(actions).toEqual([]);

    // Camera-relative rotation check
    expect(rotateInputByCameraYaw(0, -1, 0)).toEqual({ dx: 0, dy: -1 });
    const rot90 = rotateInputByCameraYaw(0, -1, Math.PI / 2);
    expect(rot90.dx).toBeCloseTo(-1, 5);
    expect(rot90.dy).toBeCloseTo(0, 5);
  });

  it('maps Space to Jump, Mash when stunned/grabbed, and Haunt when eliminated', () => {
    const actions: BonkimalsAction[] = [];
    const ctrl = createBonkimalsInputController({
      onTriggerAction: (a) => actions.push(a),
      onToggleEmoteWheel: vi.fn(),
      onFireEmote: vi.fn(),
    });

    const preventDefault = vi.fn();
    ctrl.handleKeyDown({ key: ' ', code: 'Space', preventDefault }, makeActiveState());
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(actions[actions.length - 1]).toBe('jump');
    expect(ctrl.getCombinedFlags() & BMInputFlags.JUMP).not.toBe(0);

    ctrl.handleKeyDown({ key: ' ', code: 'Space' }, makeActiveState({ mashActive: true }));
    expect(actions[actions.length - 1]).toBe('mash');
    expect(ctrl.getCombinedFlags() & BMInputFlags.MASH).not.toBe(0);

    ctrl.handleKeyDown({ key: ' ', code: 'Space' }, makeActiveState({ eliminated: true }));
    expect(actions[actions.length - 1]).toBe('haunt');
    expect(ctrl.getCombinedFlags() & BMInputFlags.HAUNT).not.toBe(0);
  });

  it('maps F (Drop Weapon), Shift (Sprint), R (Skill), C/Control (Headbutt), and Shift+C (Commando Roll)', () => {
    const actions: BonkimalsAction[] = [];
    const ctrl = createBonkimalsInputController({
      onTriggerAction: (a) => actions.push(a),
      onToggleEmoteWheel: vi.fn(),
      onFireEmote: vi.fn(),
    });
    const state = makeActiveState();

    // F -> Drop Weapon (sets dropWeapon and pulses THROW flag)
    ctrl.handleKeyDown({ key: 'f' }, state);
    expect(ctrl.input.dropWeapon).toBe(true);
    expect(ctrl.getCombinedFlags() & BMInputFlags.THROW).not.toBe(0);

    // Verify F drops held weapon in PartyPhysicsEngine cleanly
    const engine = new PartyPhysicsEngine(
      'plushie_knockout',
      'bouncy_arena',
      [{ id: 'p1', name: 'P1', plushieId: 'bo', color: '#FF6B6B', accessory: 'none', teamId: null, isHost: true, isLocal: true }],
      'p1',
      2,
    );
    engine.startMatch();
    engine.getState().phase = 'SCRAMBLE';
    const p1 = engine.getState().players.get('p1')!;
    p1.heldItem = 'toy_hammer';
    p1.itemUsesLeft = 3;
    engine.setLocalInput({ ...ctrl.input, dropWeapon: true });
    engine.step(1 / 60);
    expect(p1.heldItem).toBe('none');
    expect(engine.getState().groundItems.some((it) => it.kind === 'toy_hammer')).toBe(true);

    // Shift -> DASH held + pure Sprint (no belly-bump spam)
    ctrl.handleKeyDown({ key: 'Shift' }, state);
    expect(ctrl.getCombinedFlags() & BMInputFlags.DASH).not.toBe(0);
    expect(ctrl.input.dash).toBe(true);
    expect(ctrl.input.bump).toBe(false);

    // Shift + C -> Commando Roll combo
    ctrl.handleKeyDown({ key: 'c', shiftKey: true }, state);
    expect(ctrl.input.commandoRoll).toBe(true);
    expect(actions[actions.length - 1]).toBe('bump');

    ctrl.handleKeyUp({ key: 'Shift' });
    expect(ctrl.getHeldFlags() & BMInputFlags.DASH).toBe(0);
    expect(ctrl.input.dash).toBe(false);

    // C without Shift -> Headbutt
    ctrl.handleKeyDown({ key: 'c' }, state);
    expect(actions[actions.length - 1]).toBe('headbutt');
    expect(ctrl.input.headbutt).toBe(true);
    ctrl.handleKeyUp({ key: 'c' });

    // R -> skill when enabled, ignored when disabled
    const prevCount = actions.length;
    ctrl.handleKeyDown({ key: 'r' }, makeActiveState({ skillsEnabled: false }));
    expect(actions.length).toBe(prevCount);
    ctrl.handleKeyDown({ key: 'r' }, makeActiveState({ skillsEnabled: true }));
    expect(actions[actions.length - 1]).toBe('skill');
    expect(ctrl.getCombinedFlags() & BMInputFlags.SKILL).not.toBe(0);
  });

  it('toggles emote wheel with V / Tab (preventDefault) / T and fires emotes 1–6 only when open', () => {
    const onToggleEmoteWheel = vi.fn();
    const onFireEmote = vi.fn();
    const ctrl = createBonkimalsInputController({
      onTriggerAction: vi.fn(),
      onToggleEmoteWheel,
      onFireEmote,
    });

    ctrl.handleKeyDown({ key: 'v' }, makeActiveState());
    ctrl.handleKeyDown({ key: 't' }, makeActiveState());
    const tabPrevent = vi.fn();
    ctrl.handleKeyDown({ key: 'Tab', code: 'Tab', preventDefault: tabPrevent }, makeActiveState());
    expect(tabPrevent).toHaveBeenCalledOnce();
    expect(onToggleEmoteWheel).toHaveBeenCalledTimes(3);

    ctrl.handleKeyDown({ key: '3' }, makeActiveState({ emoteWheelOpen: false }));
    expect(onFireEmote).not.toHaveBeenCalled();

    ctrl.handleKeyDown({ key: '4' }, makeActiveState({ emoteWheelOpen: true }));
    expect(onFireEmote).toHaveBeenCalledWith(4);
  });

  it('ignores all gameplay keybindings when focus is inside <input>, <textarea>, or contentEditable', () => {
    const onTriggerAction = vi.fn();
    const onToggleEmoteWheel = vi.fn();
    const onFireEmote = vi.fn();
    const ctrl = createBonkimalsInputController({
      onTriggerAction,
      onToggleEmoteWheel,
      onFireEmote,
    });

    const inputTarget = { tagName: 'INPUT', isContentEditable: false };
    const textareaTarget = { tagName: 'TEXTAREA', isContentEditable: false };
    const editableTarget = { tagName: 'DIV', isContentEditable: true };
    const attrEditableTarget = {
      tagName: 'DIV',
      getAttribute: (name: string) => (name === 'contenteditable' ? 'true' : null),
    };

    expect(isEditableEventTarget(inputTarget)).toBe(true);
    expect(isEditableEventTarget(textareaTarget)).toBe(true);
    expect(isEditableEventTarget(editableTarget)).toBe(true);
    expect(isEditableEventTarget(attrEditableTarget)).toBe(true);
    expect(isEditableEventTarget({ tagName: 'CANVAS', isContentEditable: false })).toBe(false);

    const preventDefault = vi.fn();
    for (const target of [inputTarget, textareaTarget, editableTarget, attrEditableTarget]) {
      ctrl.handleKeyDown({ key: 'w', target, preventDefault }, makeActiveState());
      ctrl.handleKeyDown({ key: ' ', code: 'Space', target, preventDefault }, makeActiveState());
      ctrl.handleKeyDown({ key: 'f', target, preventDefault }, makeActiveState());
      ctrl.handleKeyDown({ key: 'Tab', code: 'Tab', target, preventDefault }, makeActiveState());
      ctrl.handleKeyDown({ key: '1', target, preventDefault }, makeActiveState({ emoteWheelOpen: true }));
    }

    expect(preventDefault).not.toHaveBeenCalled();
    expect(onTriggerAction).not.toHaveBeenCalled();
    expect(onToggleEmoteWheel).not.toHaveBeenCalled();
    expect(onFireEmote).not.toHaveBeenCalled();
    expect(ctrl.input.dx).toBe(0);
    expect(ctrl.input.dy).toBe(0);
    expect(ctrl.getCombinedFlags()).toBe(0);
  });
});

describe('useBonkimalsInput controller — Official Party Animals Mouse Bindings & Combos', () => {
  it('maps LMB quick tap (< 150ms) to Punch and LMB hold (>= 150ms) to Grab + release drop', () => {
    vi.useFakeTimers();
    let clock = 1000;
    const actions: BonkimalsAction[] = [];
    const ctrl = createBonkimalsInputController({
      onTriggerAction: (a) => actions.push(a),
      onToggleEmoteWheel: vi.fn(),
      onFireEmote: vi.fn(),
      now: () => clock,
    });
    const canvas = { tagName: 'CANVAS' };
    const state = makeActiveState();

    // Quick LMB tap (80ms < 150ms) -> Punch (slap / punchLeft), no GRAB_LEFT
    ctrl.handleArenaPointerDown({ button: 0, pointerType: 'mouse', target: canvas }, state);
    clock += 80;
    vi.advanceTimersByTime(80);
    expect(ctrl.getHeldFlags() & BMInputFlags.GRAB_LEFT).toBe(0);
    ctrl.handlePointerUp({ button: 0, pointerType: 'mouse' });
    expect(actions).toEqual(['slap']);
    expect(ctrl.input.punchLeft).toBe(true);
    expect(ctrl.getCombinedFlags() & BMInputFlags.SLAP).not.toBe(0);

    // LMB hold (>= 150ms) -> engages GRAB_LEFT, release drops grab cleanly
    ctrl.handleArenaPointerDown({ button: 0, pointerType: 'mouse', target: canvas }, state);
    clock += MOUSE_GRAB_HOLD_MS + 20;
    vi.advanceTimersByTime(MOUSE_GRAB_HOLD_MS + 20);
    expect(ctrl.getHeldFlags() & BMInputFlags.GRAB_LEFT).not.toBe(0);
    expect(ctrl.input.grab).toBe(true);
    expect(ctrl.input.grabLeft).toBe(true);

    ctrl.handlePointerUp({ button: 0, pointerType: 'mouse' });
    expect(ctrl.getHeldFlags() & BMInputFlags.GRAB_LEFT).toBe(0);
    expect(ctrl.input.grab).toBe(false);
    expect(ctrl.input.grabLeft).toBe(false);
    expect(actions).toEqual(['slap']);
  });

  it('maps RMB to Kick, Hold LMB + RMB to Throw, Space + RMB to Drop Kick, and prevents contextmenu', () => {
    vi.useFakeTimers();
    let clock = 2000;
    const actions: BonkimalsAction[] = [];
    const ctrl = createBonkimalsInputController({
      onTriggerAction: (a) => actions.push(a),
      onToggleEmoteWheel: vi.fn(),
      onFireEmote: vi.fn(),
      now: () => clock,
    });
    const canvas = { tagName: 'CANVAS' };
    const state = makeActiveState();

    // Context menu prevented in active match
    const ctxPrevent = vi.fn();
    ctrl.handleArenaContextMenu({ target: canvas, preventDefault: ctxPrevent }, state);
    expect(ctxPrevent).toHaveBeenCalledOnce();

    // Standalone RMB click -> Kick
    ctrl.handleArenaPointerDown({ button: 2, pointerType: 'mouse', target: canvas }, state);
    expect(actions[actions.length - 1]).toBe('kick');
    expect(ctrl.input.kick).toBe(true);
    expect(ctrl.getCombinedFlags() & BMInputFlags.KICK).not.toBe(0);

    // Combo: Hold LMB + Click RMB -> Throw (releases grab & does not punch on LMB release)
    ctrl.handleArenaPointerDown({ button: 0, pointerType: 'mouse', target: canvas }, state);
    clock += MOUSE_GRAB_HOLD_MS + 30;
    vi.advanceTimersByTime(MOUSE_GRAB_HOLD_MS + 30);
    expect(ctrl.input.grabLeft).toBe(true);

    ctrl.handleArenaPointerDown({ button: 2, pointerType: 'mouse', target: canvas }, state);
    expect(actions[actions.length - 1]).toBe('throw');
    expect(ctrl.input.throwAction).toBe(true);
    expect(ctrl.input.grabLeft).toBe(false);
    expect(ctrl.getCombinedFlags() & BMInputFlags.THROW).not.toBe(0);

    const countAfterThrow = actions.length;
    ctrl.handlePointerUp({ button: 0, pointerType: 'mouse' });
    expect(actions.length).toBe(countAfterThrow);

    // Combo: Spacebar + Click RMB (within 350ms) -> Drop Kick
    ctrl.handleKeyDown({ key: ' ', code: 'Space' }, state);
    expect(actions[actions.length - 1]).toBe('jump');
    clock += Math.floor(DROPKICK_JUMP_WINDOW_MS * 0.5);
    ctrl.handleArenaPointerDown({ button: 2, pointerType: 'mouse', target: canvas }, state);
    expect(actions[actions.length - 1]).toBe('dropkick');
    expect(ctrl.input.dropkick).toBe(true);
    expect(ctrl.getCombinedFlags() & BMInputFlags.DROPKICK).not.toBe(0);
  });

  it('maps Hold LMB + Spacebar to Climb, MMB / Wheel to Headbutt, and Shift + MMB / Wheel to Commando Roll', () => {
    vi.useFakeTimers();
    let clock = 3000;
    const actions: BonkimalsAction[] = [];
    const ctrl = createBonkimalsInputController({
      onTriggerAction: (a) => actions.push(a),
      onToggleEmoteWheel: vi.fn(),
      onFireEmote: vi.fn(),
      now: () => clock,
    });
    const canvas = { tagName: 'CANVAS' };
    const state = makeActiveState();

    // Combo: Hold LMB + Spacebar -> Climb
    ctrl.handleArenaPointerDown({ button: 0, pointerType: 'mouse', target: canvas }, state);
    clock += 160;
    vi.advanceTimersByTime(160);
    ctrl.handleKeyDown({ key: ' ', code: 'Space' }, state);
    expect(ctrl.input.climb).toBe(true);
    expect(ctrl.input.jump).toBe(true);
    expect(ctrl.getCombinedFlags() & BMInputFlags.LEDGE_GRAB).not.toBe(0);
    ctrl.handlePointerUp({ button: 0, pointerType: 'mouse' });

    // Middle Click (button === 1) -> Headbutt (with preventDefault)
    const mmbPrevent = vi.fn();
    ctrl.handleArenaPointerDown({ button: 1, pointerType: 'mouse', target: canvas, preventDefault: mmbPrevent }, state);
    expect(mmbPrevent).toHaveBeenCalledOnce();
    expect(actions[actions.length - 1]).toBe('headbutt');
    expect(ctrl.input.headbutt).toBe(true);

    // Mouse Wheel -> Headbutt (throttled within 220ms)
    const beforeWheelCount = actions.length;
    ctrl.handleArenaWheel({ deltaY: -100, target: canvas }, state);
    expect(actions.length).toBe(beforeWheelCount + 1);
    expect(actions[actions.length - 1]).toBe('headbutt');
    // Immediate second wheel tick within throttle window is ignored
    clock += 50;
    ctrl.handleArenaWheel({ deltaY: -100, target: canvas }, state);
    expect(actions.length).toBe(beforeWheelCount + 1);

    // Shift + MMB and Shift + Wheel -> Commando Roll
    clock += WHEEL_HEADBUTT_THROTTLE_MS + 20;
    ctrl.handleArenaPointerDown({ button: 1, pointerType: 'mouse', shiftKey: true, target: canvas }, state);
    expect(ctrl.input.commandoRoll).toBe(true);
    expect(actions[actions.length - 1]).toBe('bump');

    clock += WHEEL_HEADBUTT_THROTTLE_MS + 20;
    ctrl.handleArenaWheel({ deltaY: 100, shiftKey: true, target: canvas }, state);
    expect(ctrl.input.commandoRoll).toBe(true);
    expect(actions[actions.length - 1]).toBe('bump');
  });

  it('ignores touch pointer events and interactive button clicks on arena handler', () => {
    vi.useFakeTimers();
    const actions: BonkimalsAction[] = [];
    const ctrl = createBonkimalsInputController({
      onTriggerAction: (a) => actions.push(a),
      onToggleEmoteWheel: vi.fn(),
      onFireEmote: vi.fn(),
    });
    const state = makeActiveState();

    ctrl.handleArenaPointerDown({ button: 0, pointerType: 'touch', target: { tagName: 'CANVAS' } }, state);
    ctrl.handlePointerUp({ button: 0, pointerType: 'touch' });

    ctrl.handleArenaPointerDown({ button: 0, pointerType: 'mouse', target: { tagName: 'BUTTON' } }, state);
    ctrl.handlePointerUp({ button: 0, pointerType: 'mouse' });

    expect(actions).toEqual([]);
    expect(ctrl.getHeldFlags()).toBe(0);
  });
});

describe('MatchHudOverlay desktop vs touch HUD visibility', () => {
  const baseProps = {
    vi: true,
    hud: makeHudSnapshot(),
    meId: 'p1',
    busy: null,
    skillsEnabled: true,
    reducedMotion: true,
    selectedPlushieId: 'bo',
    selectedColor: null,
    selectedAccessory: 'none' as const,
    emoteWheelOpen: false,
    recentEmote: null,
    chargeProgress: 0,
    onJoystickMove: () => undefined,
    onTriggerAction: () => undefined,
    onHoldAction: () => undefined,
    onToggleEmoteWheel: () => undefined,
    onSelectEmote: () => undefined,
    onCloseEmoteWheel: () => undefined,
    onQuickRematch: () => undefined,
    onRestart: () => undefined,
    onBackToLobby: () => undefined,
  };

  it('hides VirtualJoystick and clickable touch buttons on desktop and shows non-clickable DesktopKeyHints', () => {
    const html = renderToStaticMarkup(
      React.createElement(MatchHudOverlay, { ...baseProps, inputModeOverride: 'desktop' }),
    );
    expect(html).toContain('bonkimals-desktop-key-hints');
    expect(html).toContain('<kbd');
    expect(html).toContain('pointer-events:none');
    expect(html).not.toContain('<button');
    expect(html).not.toContain('bonkimals-touch-hud');
    expect(html).not.toContain('bonkimals-virtual-joystick');
    expect(html).not.toContain('Túm L');
    expect(html).not.toContain('Túm R');
  });

  it('renders VirtualJoystick and touch action buttons on touch devices and hides DesktopKeyHints', () => {
    const html = renderToStaticMarkup(
      React.createElement(MatchHudOverlay, { ...baseProps, inputModeOverride: 'touch' }),
    );
    expect(html).toContain('bonkimals-touch-hud');
    expect(html).toContain('bonkimals-virtual-joystick');
    expect(html).toContain('<button');
    expect(html).toContain('Nhảy');
    expect(html).toContain('Túm L');
    expect(html).toContain('Túm R');
    expect(html).not.toContain('bonkimals-desktop-key-hints');
  });
});
