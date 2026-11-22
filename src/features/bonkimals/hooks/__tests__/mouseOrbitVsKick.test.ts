import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CAMERA_DRAG_THRESHOLD_PX,
  createBonkimalsInputController,
  type InputControllerState,
} from '../useBonkimalsInput';
import type { BonkimalsAction } from '../useBonkimalsSocket';
import { buildHudFromRoomSnapshot } from '../useRoomMatchLoop';
import { BMInputFlags, type RoomSnapshot } from '../../transport/roomSnapshot';
import { DEFAULT_KEYMAP, REMAP_ACTIONS } from '../../lib/bonkimalsKeymap';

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

describe('Task 3: Active Mash HUD, Placement Metadata & Party Animals Hotkeys', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('buildHudFromRoomSnapshot populates non-null mash prompt when local player is KO/stunned and preserves placement plushie metadata', () => {
    const baseSnap: RoomSnapshot = {
      room_code: 'TEST',
      mode: 'plushie_knockout',
      map_id: 'steaming_dimsum_table',
      phase: 'scramble',
      tick: 120,
      round_number: 1,
      max_rounds: 3,
      win_target: 3,
      round_time_remaining: 75,
      players: [
        {
          id: 'p1',
          name: 'Mochi',
          plushie_type: 'mochi',
          position: [0, 1, 0],
          rotation: [0, 0, 0, 1],
          linear_velocity: [0, 0, 0],
          angular_velocity: [0, 0, 0],
          state: 'ko_front',
          stamina: 80,
          max_stamina: 100,
          score: 20,
          round_wins: 1,
          is_host: true,
          is_eliminated: false,
          ko_remaining: 2.5,
          color: '#ff99aa',
          accessory: 'crown',
        },
        {
          id: 'p2',
          name: 'Bo',
          plushie_type: 'bo',
          position: [2, 1, 0],
          rotation: [0, 0, 0, 1],
          linear_velocity: [0, 0, 0],
          angular_velocity: [0, 0, 0],
          state: 'idle',
          stamina: 100,
          max_stamina: 100,
          score: 30,
          round_wins: 2,
          is_host: false,
          is_eliminated: false,
          color: '#38bdf8',
          accessory: 'sunglasses',
        },
      ],
      hazards: [],
      ground_items: [],
      ghosts: [],
      podium: [
        {
          player_id: 'p2',
          name: 'Bo',
          plushie_type: 'bo',
          placement: 1,
          round_wins: 2,
          score: 30,
          is_host: false,
          is_eliminated: false,
        },
        {
          player_id: 'p1',
          name: 'Mochi',
          plushie_type: 'mochi',
          placement: 2,
          round_wins: 1,
          score: 20,
          is_host: true,
          is_eliminated: false,
        },
      ],
      winner_id: null,
    };

    const hudKo = buildHudFromRoomSnapshot(baseSnap, 'p1');
    expect(hudKo.mash).toEqual({
      presses: 3,
      required: 8,
      remaining: 2.5,
    });

    // Placements carry plushie_type, color, accessory for ResultsPodium
    expect(hudKo.placements[0]).toMatchObject({
      player_id: 'p2',
      plushie_type: 'bo',
      color: '#38bdf8',
      accessory: 'sunglasses',
    });
    expect(hudKo.placements[1]).toMatchObject({
      player_id: 'p1',
      plushie_type: 'mochi',
      color: '#ff99aa',
      accessory: 'crown',
    });

    // Healthy player gets mash: null
    const hudHealthy = buildHudFromRoomSnapshot(baseSnap, 'p2');
    expect(hudHealthy.mash).toBeNull();
  });

  it('when mashActive is true, pressing Space, J, W, or LMB emits mash action flag', () => {
    const actions: BonkimalsAction[] = [];
    const ctrl = createBonkimalsInputController({
      onTriggerAction: (a) => actions.push(a),
      onToggleEmoteWheel: vi.fn(),
      onFireEmote: vi.fn(),
    });
    const mashState = makeActiveState({ mashActive: true });

    ctrl.handleKeyDown({ key: ' ', code: 'Space' }, mashState);
    ctrl.handleKeyDown({ key: 'j', code: 'KeyJ' }, mashState);
    ctrl.handleKeyDown({ key: 'w', code: 'KeyW' }, mashState);
    ctrl.handleArenaPointerDown(
      { button: 0, pointerType: 'mouse', target: { tagName: 'CANVAS' } },
      mashState,
    );

    expect(actions).toEqual(['mash', 'mash', 'mash', 'mash']);
    expect(ctrl.getCombinedFlags() & BMInputFlags.MASH).not.toBe(0);
  });

  it('holding Control or B sets BMInputFlags.BLOCK, pressing Z pulses BMInputFlags.CROUCH, and pressing F pulses BMInputFlags.WAKE_UP', () => {
    vi.useFakeTimers();
    const actions: BonkimalsAction[] = [];
    const ctrl = createBonkimalsInputController({
      onTriggerAction: (a) => actions.push(a),
      onToggleEmoteWheel: vi.fn(),
      onFireEmote: vi.fn(),
    });
    const state = makeActiveState();

    // Control -> BLOCK | HEADBUTT
    ctrl.handleKeyDown({ key: 'Control', code: 'ControlLeft' }, state);
    expect(ctrl.getHeldFlags() & BMInputFlags.BLOCK).not.toBe(0);
    expect(ctrl.getHeldFlags() & BMInputFlags.HEADBUTT).not.toBe(0);
    expect(ctrl.input.block).toBe(true);
    ctrl.handleKeyUp({ key: 'Control', code: 'ControlLeft' });
    expect(ctrl.getHeldFlags() & BMInputFlags.BLOCK).toBe(0);
    expect(ctrl.input.block).toBe(false);

    // B -> BLOCK | HEADBUTT
    ctrl.handleKeyDown({ key: 'b', code: 'KeyB' }, state);
    expect(ctrl.getHeldFlags() & BMInputFlags.BLOCK).not.toBe(0);
    expect(ctrl.input.block).toBe(true);
    ctrl.handleKeyUp({ key: 'b', code: 'KeyB' });
    expect(ctrl.getHeldFlags() & BMInputFlags.BLOCK).toBe(0);
    expect(ctrl.input.block).toBe(false);

    // Z -> CROUCH pulse
    ctrl.handleKeyDown({ key: 'z', code: 'KeyZ' }, state);
    expect(ctrl.getPulseFlags() & BMInputFlags.CROUCH).not.toBe(0);

    // F -> THROW | WAKE_UP pulse
    ctrl.handleKeyDown({ key: 'f', code: 'KeyF' }, state);
    expect(ctrl.getPulseFlags() & BMInputFlags.THROW).not.toBe(0);
    expect(ctrl.getPulseFlags() & BMInputFlags.WAKE_UP).not.toBe(0);
  });

  it('BMInputFlags.ULTIMATE does not collide with BMInputFlags.CROUCH and keymap supports block, crouch, wake_up', () => {
    expect(BMInputFlags.CROUCH).toBe(1 << 23);
    expect((BMInputFlags.ULTIMATE & BMInputFlags.CROUCH) === 0).toBe(true);
    expect(BMInputFlags.ULTIMATE).not.toBe(0);

    expect(REMAP_ACTIONS).toContain('block');
    expect(REMAP_ACTIONS).toContain('crouch');
    expect(REMAP_ACTIONS).toContain('wake_up');
    expect(DEFAULT_KEYMAP.block).toBe('b');
    expect(DEFAULT_KEYMAP.crouch).toBe('z');
    expect(DEFAULT_KEYMAP.wake_up).toBe('f');
  });
});
