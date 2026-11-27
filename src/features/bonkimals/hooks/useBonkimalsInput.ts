import React from 'react';
import { spawnHitSparks } from '../components/ParticleSystem';
import { sound } from '../lib/sound';
import { type KeyMap } from '../lib/bonkimalsKeymap';
import { BMInputFlags } from '../transport/roomSnapshot';
import { ACTION_FLAGS, moveFlags, type BonkimalsAction } from './useBonkimalsSocket';

export interface GamepadButtonLike {
  pressed: boolean;
  value?: number;
}

export interface GamepadVibrationActuatorLike {
  playEffect?: (
    type: 'dual-rumble',
    params: {
      startDelay: number;
      duration: number;
      weakMagnitude: number;
      strongMagnitude: number;
    },
  ) => Promise<string> | void;
  resetVibrationEffect?: () => void;
}

export interface GamepadLike {
  axes: readonly number[];
  buttons: readonly GamepadButtonLike[];
  vibrationActuator?: GamepadVibrationActuatorLike | null;
}

export interface GamepadPollResult {
  dx: number;
  dy: number;
  flags: number;
  punchPressed: boolean;
  emoteIndex: number | null;
}

export interface LocalEngineInput {
  dx: number;
  dy: number;
  bump: boolean;
  slap: boolean;
  grab: boolean;
  skill: boolean;
  ultimate: boolean;
  emote: number;
  mash: boolean;
  haunt: boolean;
  jump?: boolean;
  punchLeft?: boolean;
  punchRight?: boolean;
  grabLeft?: boolean;
  grabRight?: boolean;
  dropkick?: boolean;
  kick?: boolean;
  throwAction?: boolean;
  block?: boolean;
  headbutt?: boolean;
  dash?: boolean;
  dropWeapon?: boolean;
  climb?: boolean;
  commandoRoll?: boolean;
}

const STICK_DEADZONE = 0.18;export const CHARGED_PUNCH_HOLD_MS = 600;
/** Hold threshold for Official Party Animals LMB tap (Punch) vs hold (Grab). */
export const MOUSE_GRAB_HOLD_MS = 150;
/** Window after Spacebar jump where clicking RMB triggers a flying Drop Kick combo. */
export const DROPKICK_JUMP_WINDOW_MS = 350;
/** Throttle interval for Mouse Wheel Headbutt / Commando Roll. */
export const WHEEL_HEADBUTT_THROTTLE_MS = 220;
/** Drag distance threshold separating RMB tap (Kick/Throw) from Right-Drag camera orbit. */
export const CAMERA_DRAG_THRESHOLD_PX = 6;

const RUMBLE_PRESETS: Record<
  'hit' | 'ko' | 'explosion' | 'grab' | 'throw' | 'slap' | 'charged_punch',
  { duration: number; weakMagnitude: number; strongMagnitude: number }
> = {
  hit: { duration: 90, weakMagnitude: 0.35, strongMagnitude: 0.2 },
  ko: { duration: 240, weakMagnitude: 0.65, strongMagnitude: 0.85 },
  explosion: { duration: 320, weakMagnitude: 0.85, strongMagnitude: 1.0 },
  grab: { duration: 120, weakMagnitude: 0.5, strongMagnitude: 0.3 },
  throw: { duration: 150, weakMagnitude: 0.6, strongMagnitude: 0.4 },
  slap: { duration: 100, weakMagnitude: 0.4, strongMagnitude: 0.25 },
  charged_punch: { duration: 200, weakMagnitude: 0.7, strongMagnitude: 0.5 },
};

function isBtn(pad: GamepadLike, idx: number): boolean {
  const b = pad.buttons[idx];
  return Boolean(b && (b.pressed || (typeof b.value === 'number' && b.value > 0.5)));
}

/** Returns true when an event target is an editable text field or contentEditable node. */
export function isEditableEventTarget(target: unknown): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as {
    tagName?: unknown;
    isContentEditable?: unknown;
    getAttribute?: (name: string) => string | null;
    closest?: (selector: string) => unknown;
  };

  if (typeof el.tagName === 'string') {
    const tag = el.tagName.toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  }

  if (el.isContentEditable === true) return true;

  if (typeof el.getAttribute === 'function') {
    const ce = el.getAttribute('contenteditable');
    if (ce !== null && ce.toLowerCase() !== 'false') return true;
  }

  if (typeof el.closest === 'function') {
    try {
      if (el.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) {
        return true;
      }
    } catch {
      // Ignore malformed selector errors in non-DOM test doubles
    }
  }

  return false;
}

/** Returns true when a pointer target is an interactive UI control (button/link/dialog). */
export function isInteractiveUiTarget(target: unknown): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as {
    tagName?: unknown;
    closest?: (selector: string) => unknown;
  };
  if (typeof el.tagName === 'string') {
    const tag = el.tagName.toUpperCase();
    if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      return true;
    }
  }
  if (typeof el.closest === 'function') {
    try {
      if (el.closest('button, a, [role="button"], [role="dialog"]')) {
        return true;
      }
    } catch {
      // Ignore non-DOM test doubles
    }
  }
  return false;
}

export interface KeyboardEventLike {
  key: string;
  code?: string;
  repeat?: boolean;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  target?: unknown;
  preventDefault?: () => void;
}

export interface PointerEventLike {
  button: number;
  pointerType?: string;
  shiftKey?: boolean;
  clientX?: number;
  clientY?: number;
  isPointerLocked?: boolean;
  target?: unknown;
  preventDefault?: () => void;
}

export interface WheelEventLike {
  deltaY?: number;
  shiftKey?: boolean;
  target?: unknown;
  preventDefault?: () => void;
}

export interface ContextMenuEventLike {
  target?: unknown;
  preventDefault?: () => void;
}

export interface InputControllerState {
  inActiveMatch: boolean;
  skillsEnabled: boolean;
  mashActive: boolean;
  eliminated: boolean;
  emoteWheelOpen: boolean;
  isHolding?: boolean;
}

export interface InputControllerOptions {
  onTriggerAction: (action: BonkimalsAction) => void;
  onToggleEmoteWheel: () => void;
  onFireEmote: (index: number) => void;
  onChargeProgress?: (progress: number) => void;
  onCycleSpectate?: () => void;
  now?: () => number;
  scheduleTimeout?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  cancelTimeout?: (id: ReturnType<typeof setTimeout>) => void;
  keymap?: KeyMap;
}

interface MouseHoldEntry {
  downAt: number;
  grabEngaged: boolean;
  consumedByCombo: boolean;
  timerId: ReturnType<typeof setTimeout> | null;
}

export interface BonkimalsInputController {
  input: LocalEngineInput;
  pulseFlag: (flag: number, durationMs?: number) => void;
  setHoldAction: (flag: number, pressed: boolean) => void;
  setJoystickMove: (dx: number, dy: number) => void;
  handleKeyDown: (e: KeyboardEventLike, state: InputControllerState) => void;
  handleKeyUp: (e: KeyboardEventLike) => void;
  handleArenaPointerDown: (e: PointerEventLike, state: InputControllerState) => void;
  handlePointerMove?: (e: PointerEventLike) => void;
  handlePointerUp: (e: PointerEventLike) => void;
  handleArenaWheel: (e: WheelEventLike, state: InputControllerState) => void;
  handleArenaContextMenu: (e: ContextMenuEventLike, state: InputControllerState) => void;
  reset: () => void;
  getChargeProgress: () => number;
  getHeldFlags: () => number;
  getPulseFlags: () => number;
  getCombinedFlags: (extraFlags?: number) => number;
}

/**
 * Pure input state machine for Official Party Animals PC Controls + Combos
 * and mobile touch controls. Shared directly by `useBonkimalsInput` and unit tests.
 */
export function createBonkimalsInputController(
  opts: InputControllerOptions,
): BonkimalsInputController {
  const now = opts.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
  const scheduleTimeout = opts.scheduleTimeout ?? ((fn, ms) => setTimeout(fn, ms));
  const cancelTimeout = opts.cancelTimeout ?? ((id) => clearTimeout(id));

  const input: LocalEngineInput = {
    dx: 0,
    dy: 0,
    bump: false,
    slap: false,
    grab: false,
    skill: false,
    ultimate: false,
    emote: 0,
    mash: false,
    haunt: false,
    jump: false,
    punchLeft: false,
    punchRight: false,
    grabLeft: false,
    grabRight: false,
    dropkick: false,
    kick: false,
    throwAction: false,
    block: false,
    headbutt: false,
    dash: false,
    dropWeapon: false,
    climb: false,
    commandoRoll: false,
  };

  const keys = new Set<string>();
  const joystick = { dx: 0, dy: 0 };
  const mouseButtons = new Map<0 | 2, MouseHoldEntry>();
  const localBoolTimers = new Map<keyof LocalEngineInput, ReturnType<typeof setTimeout>>();
  let heldFlags = 0;
  let pulseFlags = 0;
  let punchStartMs: number | null = null;
  let lastPunchHand: 'left' | 'right' = 'left';
  let lastJumpAtMs: number | null = null;
  let lastWheelAtMs: number | null = null;
  let rmbPending: {
    startX: number;
    startY: number;
    maxDist: number;
    stateSnapshot: InputControllerState;
  } | null = null;

  const pulseLocalBool = (key: keyof LocalEngineInput, durationMs = 150) => {
    if (typeof input[key] !== 'boolean') return;
    const prevTimer = localBoolTimers.get(key);
    if (prevTimer !== undefined) {
      cancelTimeout(prevTimer);
    }
    (input[key] as boolean) = true;
    const nextTimer = scheduleTimeout(() => {
      localBoolTimers.delete(key);
      (input[key] as boolean) = false;
    }, durationMs);
    localBoolTimers.set(key, nextTimer);
  };

  const syncKeyboardMove = () => {
    const kx =
      (keys.has('ArrowRight') || keys.has('d') || keys.has('D') ? 1 : 0) -
      (keys.has('ArrowLeft') || keys.has('a') || keys.has('A') ? 1 : 0);
    const ky =
      (keys.has('ArrowDown') || keys.has('s') || keys.has('S') ? 1 : 0) -
      (keys.has('ArrowUp') || keys.has('w') || keys.has('W') ? 1 : 0);
    input.dx = kx !== 0 ? kx : joystick.dx;
    input.dy = ky !== 0 ? ky : joystick.dy;
  };

  const pulseFlag = (flag: number, durationMs = 110) => {
    if (flag === BMInputFlags.NONE) return;
    pulseFlags |= flag;
    scheduleTimeout(() => {
      pulseFlags &= ~flag;
    }, durationMs);
  };

  // Keymap reverse dispatch
  const km = opts.keymap ?? {};
  const keyToAction = new Map<string, string>();
  for (const [action, key] of Object.entries(km)) {
    if (key) {
      const normalized = key.trim().toUpperCase();
      keyToAction.set(normalized, action);
    }
  }

  const resolveRemapAction = (key: string): string | null => {
    const k = key.trim().toUpperCase();
    return keyToAction.get(k) ?? null;
  };

  const fireRemapAction = (action: string) => {
    const actionMap: Record<string, () => void> = {
      jump: () => emitAction('jump'),
      dash: () => {
        heldFlags |= BMInputFlags.DASH;
        input.dash = true;
      },
      punch: () => setHoldAction(BMInputFlags.SLAP, true),
      grab_left: () => setHoldAction(BMInputFlags.GRAB_LEFT, true),
      grab_right: () => setHoldAction(BMInputFlags.GRAB_RIGHT, true),
      drop_weapon: () => {
        pulseLocalBool('dropWeapon', 180);
        pulseFlag(BMInputFlags.THROW, 120);
        sound.play('dropWeapon');
      },
      skill: () => emitAction('skill'),
      ultimate: () => emitAction('ultimate'),
      headbutt: () => {
        heldFlags |= BMInputFlags.BLOCK | BMInputFlags.HEADBUTT;
        input.block = true;
        emitAction('headbutt');
      },
      block: () => {
        heldFlags |= BMInputFlags.BLOCK;
        input.block = true;
      },
      crouch: () => {
        pulseFlag(BMInputFlags.CROUCH, 140);
      },
      wake_up: () => {
        pulseFlag(BMInputFlags.WAKE_UP, 140);
      },
      kick: () => {
        emitAction(isShiftHeld() ? 'dropkick' : 'kick');
      },
      haunt: () => emitAction('haunt'),
      emote: () => opts.onToggleEmoteWheel(),
    };
    const fn = actionMap[action];
    if (fn) fn();
  };

  const emitAction = (action: BonkimalsAction, hand?: 'left' | 'right') => {
    const flag = ACTION_FLAGS[action] ?? BMInputFlags.NONE;
    pulseFlag(flag);
    if (action === 'slap' || action === 'charged_slap') {
      const resolvedHand = hand ?? lastPunchHand;
      lastPunchHand = resolvedHand === 'left' ? 'right' : 'left';
      pulseLocalBool(resolvedHand === 'left' ? 'punchLeft' : 'punchRight', 160);
      pulseLocalBool('slap', 160);
    } else if (action === 'jump') {
      pulseLocalBool('jump', 140);
    } else if (action === 'dropkick') {
      pulseLocalBool('dropkick', 180);
    } else if (action === 'kick') {
      pulseLocalBool('kick', 160);
    } else if (action === 'throw') {
      pulseLocalBool('throwAction', 160);
    } else if (action === 'headbutt') {
      pulseLocalBool('headbutt', 160);
    } else if (action === 'skill') {
      pulseLocalBool('skill', 200);
    } else if (action === 'ultimate') {
      pulseLocalBool('ultimate', 200);
    } else if (action === 'mash') {
      pulseLocalBool('mash', 140);
    } else if (action === 'haunt') {
      pulseLocalBool('haunt', 140);
    } else if (action === 'bump') {
      pulseLocalBool('bump', 140);
    }
    opts.onTriggerAction(action);
  };

  const setHoldAction = (flag: number, pressed: boolean) => {
    if (pressed) {
      heldFlags |= flag;
      if (flag === BMInputFlags.GRAB_LEFT) {
        input.grabLeft = true;
        input.grab = true;
      } else if (flag === BMInputFlags.GRAB_RIGHT) {
        input.grabRight = true;
        input.grab = true;
      }
      if (flag === BMInputFlags.SLAP && punchStartMs === null) {
        punchStartMs = now();
      }
    } else {
      heldFlags &= ~flag;
      if (flag === BMInputFlags.GRAB_LEFT) input.grabLeft = false;
      if (flag === BMInputFlags.GRAB_RIGHT) input.grabRight = false;
      if ((heldFlags & (BMInputFlags.GRAB_LEFT | BMInputFlags.GRAB_RIGHT)) === 0) {
        input.grab = false;
      }
      if (flag === BMInputFlags.SLAP && punchStartMs !== null) {
        const heldMs = now() - punchStartMs;
        punchStartMs = null;
        opts.onChargeProgress?.(0);
        emitAction(heldMs >= CHARGED_PUNCH_HOLD_MS ? 'charged_slap' : 'slap');
      }
    }
  };

  const isShiftHeld = (eventShift?: boolean): boolean =>
    Boolean(eventShift || keys.has('Shift') || (heldFlags & BMInputFlags.DASH) !== 0);

  const isLmbHeldOrGrabbing = (state?: InputControllerState): boolean => {
    const lmbEntry = mouseButtons.get(0);
    return Boolean(
      lmbEntry ||
      (heldFlags & (BMInputFlags.GRAB_LEFT | BMInputFlags.GRAB_RIGHT)) !== 0 ||
      state?.isHolding,
    );
  };

  const triggerCommandoRoll = () => {
    pulseLocalBool('commandoRoll', 260);
    pulseFlag(BMInputFlags.DASH | BMInputFlags.ROLL, 260);
    emitAction('bump');
  };

  const setJoystickMove = (dx: number, dy: number) => {
    joystick.dx = dx;
    joystick.dy = dy;
    syncKeyboardMove();
  };

  const handleKeyDown = (e: KeyboardEventLike, state: InputControllerState) => {
    if (isEditableEventTarget(e.target)) return;

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault?.();
    }

    if (state.inActiveMatch && !e.repeat) {
      const keyLower = e.key.toLowerCase();

      if (
        state.mashActive &&
        !state.eliminated &&
        (e.code === 'Space' ||
          e.key === ' ' ||
          ['j', 'k', 'q', 'e', 'w', 'a', 's', 'd'].includes(keyLower) ||
          ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key))
      ) {
        e.preventDefault?.();
        emitAction('mash');
        return;
      }

      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault?.();
        if (state.eliminated) {
          emitAction('haunt');
          return;
        }
        if (state.mashActive) {
          emitAction('mash');
          return;
        }

        // Sustain JUMP flag while Space is held to enable Variable Jump Height in bm-sim,
        // and pulse briefly so sub-frame taps still register on the next RAF tick.
        heldFlags |= BMInputFlags.JUMP;
        pulseFlag(BMInputFlags.JUMP, 60);

        // Combo: Climb (Hold LMB + Spacebar)
        const lmbEntry = mouseButtons.get(0);
        if (lmbEntry || (heldFlags & BMInputFlags.GRAB_LEFT) !== 0) {
          if (lmbEntry && !lmbEntry.grabEngaged) {
            if (lmbEntry.timerId !== null) {
              cancelTimeout(lmbEntry.timerId);
              lmbEntry.timerId = null;
            }
            lmbEntry.grabEngaged = true;
            setHoldAction(BMInputFlags.GRAB_LEFT, true);
          }
          pulseLocalBool('climb', 240);
          pulseFlag(BMInputFlags.LEDGE_GRAB, 240);
          lastJumpAtMs = now();
          emitAction('jump');
          return;
        }

        lastJumpAtMs = now();
        emitAction('jump');
        return;
      }

      if (e.key === 'Tab' || e.code === 'Tab') {
        e.preventDefault?.();
        opts.onToggleEmoteWheel();
        return;
      }

      if (e.key === 'Control') {
        if (isShiftHeld(e.shiftKey)) {
          triggerCommandoRoll();
        } else {
          heldFlags |= BMInputFlags.BLOCK | BMInputFlags.HEADBUTT;
          input.block = true;
          emitAction('headbutt');
        }
        return;
      }

      if (e.key === 'Shift') {
        heldFlags |= BMInputFlags.DASH;
        input.dash = true;
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (state.emoteWheelOpen && ['1', '2', '3', '4', '5', '6'].includes(e.key)) {
          opts.onFireEmote(Number(e.key));
          return;
        }
        if (keyLower === 'v' || keyLower === 't') {
          opts.onToggleEmoteWheel();
          return;
        }
        if (keyLower === 'q') {
          setHoldAction(BMInputFlags.GRAB_LEFT, true);
          return;
        }
        if (keyLower === 'e') {
          setHoldAction(BMInputFlags.GRAB_RIGHT, true);
          return;
        }
        if (keyLower === 'f') {
          // Official Party Animals PC binding: F = Drop Weapon / Wake-Up Ally
          pulseLocalBool('dropWeapon', 180);
          pulseFlag(BMInputFlags.THROW | BMInputFlags.WAKE_UP, 140);
          sound.play('dropWeapon');
          return;
        }
        if (keyLower === 'b') {
          if (isShiftHeld(e.shiftKey)) {
            triggerCommandoRoll();
          } else {
            heldFlags |= BMInputFlags.BLOCK | BMInputFlags.HEADBUTT;
            input.block = true;
            emitAction('headbutt');
          }
          return;
        }
        if (keyLower === 'z') {
          pulseFlag(BMInputFlags.CROUCH, 140);
          return;
        }
        if (keyLower === 'r') {
          if (state.skillsEnabled) {
            emitAction('skill');
          }
          return;
        }
        if (keyLower === 'f2') {
          if (state.skillsEnabled) {
            emitAction('ultimate');
          }
          return;
        }
        if (keyLower === 'c') {
          if (state.eliminated) {
            opts.onCycleSpectate?.();
            return;
          }
          if (isShiftHeld(e.shiftKey)) {
            triggerCommandoRoll();
          } else {
            heldFlags |= BMInputFlags.BLOCK | BMInputFlags.HEADBUTT;
            input.block = true;
            emitAction('headbutt');
          }
          return;
        }
        if (keyLower === 'h' && state.eliminated) {
          emitAction('haunt');
          return;
        }
        if (keyLower === 'j') {
          setHoldAction(BMInputFlags.SLAP, true);
          return;
        }
        if (keyLower === 'k') {
          emitAction(isShiftHeld(e.shiftKey) ? 'dropkick' : 'kick');
          return;
        }
      }

      const remapAction = resolveRemapAction(e.key);
      if (remapAction) {
        fireRemapAction(remapAction);
        return;
      }
    }

    if (!e.metaKey && !e.altKey) {
      keys.add(e.key);
      syncKeyboardMove();
    }
  };

  const handleKeyUp = (e: KeyboardEventLike) => {
    keys.delete(e.key);
    keys.delete(e.key.toLowerCase());
    keys.delete(e.key.toUpperCase());

    const keyLower = e.key.toLowerCase();
    if (e.code === 'Space' || e.key === ' ') {
      heldFlags &= ~BMInputFlags.JUMP;
    }
    if (keyLower === 'j') setHoldAction(BMInputFlags.SLAP, false);
    if (keyLower === 'q') setHoldAction(BMInputFlags.GRAB_LEFT, false);
    if (keyLower === 'e') setHoldAction(BMInputFlags.GRAB_RIGHT, false);
    if (keyLower === 'c' || keyLower === 'b' || e.key === 'Control') {
      heldFlags &= ~(BMInputFlags.BLOCK | BMInputFlags.HEADBUTT);
      input.block = false;
    }
    if (e.key === 'Shift') {
      heldFlags &= ~BMInputFlags.DASH;
      input.dash = false;
    }
    syncKeyboardMove();
  };

  const handleArenaPointerDown = (e: PointerEventLike, state: InputControllerState) => {
    if (!state.inActiveMatch) return;
    if (e.pointerType === 'touch') return;
    if (isEditableEventTarget(e.target) || isInteractiveUiTarget(e.target)) return;

    // Middle Click (button === 1): Headbutt or Shift + MMB Commando Roll
    if (e.button === 1) {
      e.preventDefault?.();
      if (isShiftHeld(e.shiftKey)) {
        triggerCommandoRoll();
      } else {
        emitAction('headbutt');
      }
      return;
    }

    // Right Click (button === 2):
    // 1) Hold LMB + Click RMB -> Throw
    // 2) Spacebar + Click RMB (within 350ms window) -> Drop Kick
    // 3) Otherwise -> Kick
    // When NOT pointer-locked (and coordinates are present), defer until pointerup
    // so dragging >= CAMERA_DRAG_THRESHOLD_PX orbits the camera without triggering kick.
    if (e.button === 2) {
      const pointerLocked =
        e.isPointerLocked ?? (typeof document !== 'undefined' && Boolean(document.pointerLockElement));
      const hasCoords =
        typeof e.clientX === 'number' &&
        Number.isFinite(e.clientX) &&
        typeof e.clientY === 'number' &&
        Number.isFinite(e.clientY);

      if (!pointerLocked && hasCoords) {
        rmbPending = {
          startX: e.clientX!,
          startY: e.clientY!,
          maxDist: 0,
          stateSnapshot: { ...state },
        };
        return;
      }

      executeRightClickAction(state);
      return;
    }

    // Left Click (button === 0): Mash when KO/stunned; otherwise Quick tap (<150ms) = Punch, Hold (>=150ms) = Grab
    if (e.button === 0) {
      if (state.mashActive && !state.eliminated) {
        emitAction('mash');
        return;
      }
      const existing = mouseButtons.get(0);
      if (existing?.timerId !== null && existing?.timerId !== undefined) {
        cancelTimeout(existing.timerId);
      }

      const entry: MouseHoldEntry = {
        downAt: now(),
        grabEngaged: false,
        consumedByCombo: false,
        timerId: null,
      };

      entry.timerId = scheduleTimeout(() => {
        const current = mouseButtons.get(0);
        if (current !== entry) return;
        entry.timerId = null;
        entry.grabEngaged = true;
        setHoldAction(BMInputFlags.GRAB_LEFT, true);
      }, MOUSE_GRAB_HOLD_MS);

      mouseButtons.set(0, entry);
    }
  };

  const executeRightClickAction = (state: InputControllerState) => {
    if (isLmbHeldOrGrabbing(state)) {
      const lmbEntry = mouseButtons.get(0);
      if (lmbEntry) {
        lmbEntry.consumedByCombo = true;
        if (lmbEntry.timerId !== null) {
          cancelTimeout(lmbEntry.timerId);
          lmbEntry.timerId = null;
        }
      }
      setHoldAction(BMInputFlags.GRAB_LEFT, false);
      setHoldAction(BMInputFlags.GRAB_RIGHT, false);
      emitAction('throw');
      return;
    }

    const currentMs = now();
    if (lastJumpAtMs !== null && currentMs - lastJumpAtMs <= DROPKICK_JUMP_WINDOW_MS) {
      lastJumpAtMs = null;
      emitAction('dropkick');
      return;
    }

    emitAction('kick');
  };

  const handlePointerMove = (e: PointerEventLike) => {
    if (!rmbPending) return;
    if (typeof e.clientX !== 'number' || typeof e.clientY !== 'number') return;
    const dist = Math.hypot(e.clientX - rmbPending.startX, e.clientY - rmbPending.startY);
    if (dist > rmbPending.maxDist) {
      rmbPending.maxDist = dist;
    }
  };

  const handlePointerUp = (e: PointerEventLike) => {
    if (e.button === 2) {
      if (!rmbPending) return;
      const pending = rmbPending;
      rmbPending = null;
      if (typeof e.clientX === 'number' && typeof e.clientY === 'number') {
        const endDist = Math.hypot(e.clientX - pending.startX, e.clientY - pending.startY);
        if (endDist > pending.maxDist) {
          pending.maxDist = endDist;
        }
      }
      if (pending.maxDist < CAMERA_DRAG_THRESHOLD_PX) {
        executeRightClickAction(pending.stateSnapshot);
      }
      return;
    }
    if (e.button !== 0) return;
    const entry = mouseButtons.get(0);
    if (!entry) return;

    mouseButtons.delete(0);
    if (entry.timerId !== null) {
      cancelTimeout(entry.timerId);
      entry.timerId = null;
    }

    if (entry.consumedByCombo) {
      setHoldAction(BMInputFlags.GRAB_LEFT, false);
      return;
    }

    const heldMs = now() - entry.downAt;
    if (entry.grabEngaged || heldMs >= MOUSE_GRAB_HOLD_MS) {
      // Releasing LMB grab simply drops the grab
      setHoldAction(BMInputFlags.GRAB_LEFT, false);
    } else {
      // Quick LMB tap (<150ms) -> Left Punch
      emitAction('slap', 'left');
    }
  };

  const handleArenaWheel = (e: WheelEventLike, state: InputControllerState) => {
    if (!state.inActiveMatch) return;
    if (isEditableEventTarget(e.target) || isInteractiveUiTarget(e.target)) return;

    const currentMs = now();
    if (lastWheelAtMs !== null && currentMs - lastWheelAtMs < WHEEL_HEADBUTT_THROTTLE_MS) {
      return;
    }
    lastWheelAtMs = currentMs;

    if (isShiftHeld(e.shiftKey)) {
      triggerCommandoRoll();
    } else {
      emitAction('headbutt');
    }
  };

  const handleArenaContextMenu = (e: ContextMenuEventLike, state: InputControllerState) => {
    if (!state.inActiveMatch) return;
    if (isEditableEventTarget(e.target)) return;
    e.preventDefault?.();
  };

  const reset = () => {
    keys.clear();
    for (const entry of mouseButtons.values()) {
      if (entry.timerId !== null) {
        cancelTimeout(entry.timerId);
      }
    }
    mouseButtons.clear();
    for (const timerId of localBoolTimers.values()) {
      cancelTimeout(timerId);
    }
    localBoolTimers.clear();
    heldFlags = 0;
    punchStartMs = null;
    lastJumpAtMs = null;
    lastWheelAtMs = null;
    rmbPending = null;
    input.bump = false;
    input.dash = false;
    input.grab = false;
    input.grabLeft = false;
    input.grabRight = false;
    input.block = false;
    input.dropWeapon = false;
    input.climb = false;
    input.commandoRoll = false;
    input.ultimate = false;
    opts.onChargeProgress?.(0);
    syncKeyboardMove();
  };

  const getChargeProgress = () => {
    if (punchStartMs === null) return 0;
    return Math.min(1, Math.max(0, (now() - punchStartMs) / CHARGED_PUNCH_HOLD_MS));
  };

  return {
    input,
    pulseFlag,
    setHoldAction,
    setJoystickMove,
    handleKeyDown,
    handleKeyUp,
    handleArenaPointerDown,
    handlePointerMove,
    handlePointerUp,
    handleArenaWheel,
    handleArenaContextMenu,
    reset,
    getChargeProgress,
    getHeldFlags: () => heldFlags,
    getPulseFlags: () => pulseFlags,
    getCombinedFlags: (extraFlags = 0) =>
      moveFlags(input.dx, input.dy, heldFlags | pulseFlags | extraFlags),
  };
}

/** Pure HTML5 Gamepad state decoder (stick, face buttons, shoulders, triggers, D-pad). */
export function readGamepadInput(
  pad: GamepadLike | null | undefined,
  opts: { isEliminated?: boolean; isMash?: boolean; skillsEnabled?: boolean; deadzone?: number } = {},
): GamepadPollResult {
  if (!pad) return { dx: 0, dy: 0, flags: 0, punchPressed: false, emoteIndex: null };
  const rawX = pad.axes[0] ?? 0;
  const rawY = pad.axes[1] ?? 0;
  const deadzone = opts.deadzone ?? STICK_DEADZONE;
  const dx = Math.abs(rawX) >= deadzone ? Math.max(-1, Math.min(1, rawX)) : 0;
  const dy = Math.abs(rawY) >= deadzone ? Math.max(-1, Math.min(1, rawY)) : 0;

  let flags = moveFlags(dx, dy);
  const dashHeld = isBtn(pad, 6); // LT
  if (dashHeld) flags |= BMInputFlags.DASH;

  if (isBtn(pad, 0)) {
    // A: Jump / Mash / Haunt
    if (opts.isEliminated) flags |= BMInputFlags.HAUNT;
    else if (opts.isMash) flags |= BMInputFlags.MASH;
    else flags |= BMInputFlags.JUMP;
  }
  const punchPressed = isBtn(pad, 2); // X: Punch / hold >=0.6s Charged Punch
  if (punchPressed) flags |= BMInputFlags.SLAP;
  if (isBtn(pad, 3) && opts.skillsEnabled !== false) flags |= BMInputFlags.SKILL; // Y: Skill
  if (isBtn(pad, 1)) {
    // B: Dropkick (with LT/sprint), Kick, or Ally Wake Up
    flags |= dashHeld ? BMInputFlags.DROPKICK : BMInputFlags.KICK | BMInputFlags.WAKE_UP;
  }
  if (isBtn(pad, 4)) flags |= BMInputFlags.GRAB_LEFT; // LB
  if (isBtn(pad, 5)) flags |= BMInputFlags.GRAB_RIGHT; // RB
  if (isBtn(pad, 7)) flags |= BMInputFlags.THROW | BMInputFlags.WAKE_UP; // RT
  if (isBtn(pad, 10)) flags |= BMInputFlags.HEADBUTT; // L3

  let emoteIndex: number | null = null;
  if (isBtn(pad, 12)) emoteIndex = 1; // D-pad Up
  else if (isBtn(pad, 15)) emoteIndex = 2; // D-pad Right
  else if (isBtn(pad, 13)) emoteIndex = 3; // D-pad Down
  else if (isBtn(pad, 14)) emoteIndex = 4; // D-pad Left

  return { dx, dy, flags, punchPressed, emoteIndex };
}

/** Trigger dual-rumble haptic feedback on any connected HTML5 Gamepad. */
export function triggerGamepadRumble(
  kind: 'hit' | 'ko' | 'explosion' | 'grab' | 'throw' | 'slap' | 'charged_punch',
  overridePads?: readonly (GamepadLike | null)[] | null,
): boolean {
  const preset = RUMBLE_PRESETS[kind];
  let pads: readonly (GamepadLike | null)[] = overridePads ?? [];
  if (!overridePads && typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
    try {
      pads = navigator.getGamepads();
    } catch {
      return false;
    }
  }
  let played = false;
  for (const pad of pads) {
    if (!pad?.vibrationActuator?.playEffect) continue;
    try {
      void pad.vibrationActuator.playEffect('dual-rumble', {
        startDelay: 0,
        ...preset,
      });
      played = true;
    } catch {
      // Ignore browser/gamepad actuator errors
    }
  }
  return played;
}

/** Stop active rumble on any connected HTML5 Gamepad (best effort). */
export function stopGamepadRumble(overridePads?: readonly (GamepadLike | null)[] | null): boolean {
  let pads: readonly (GamepadLike | null)[] = overridePads ?? [];
  if (!overridePads && typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
    try {
      pads = navigator.getGamepads();
    } catch {
      return false;
    }
  }
  let stopped = false;
  for (const pad of pads) {
    if (!pad?.vibrationActuator?.resetVibrationEffect) continue;
    try {
      pad.vibrationActuator.resetVibrationEffect();
      stopped = true;
    } catch {
      // Ignore browser/gamepad actuator errors
    }
  }
  return stopped;
}

export interface UseBonkimalsInputOptions {
  inActiveMatch: boolean;
  isLocalBotRoom: boolean;
  socketConnected: boolean;
  skillsEnabled: boolean;
  reducedMotion: boolean;
  mashActive: boolean;
  eliminated: boolean;
  isHolding?: boolean;
  arenaContainerRef: React.RefObject<HTMLDivElement | null>;
  emitSocketAction: (action: BonkimalsAction) => void;
  emitEmote: (index: number) => void;
  onLocalEmote?: (index: number) => void;
  onCycleSpectate?: () => void;
  keymap?: KeyMap;
  gamepadDeadzone?: number;
}

export function useBonkimalsInput({
  inActiveMatch,
  isLocalBotRoom,
  socketConnected,
  skillsEnabled,
  reducedMotion,
  mashActive,
  eliminated,
  isHolding = false,
  arenaContainerRef,
  emitSocketAction,
  emitEmote,
  onLocalEmote,
  onCycleSpectate,
  keymap,
  gamepadDeadzone,
}: UseBonkimalsInputOptions) {
  const [emoteWheelOpen, setEmoteWheelOpen] = React.useState(false);
  const [chargeProgress, setChargeProgress] = React.useState(0);

  const lastPadEmoteRef = React.useRef<number | null>(null);
  const padPunchStartRef = React.useRef<number | null>(null);
  const deadzoneRef = React.useRef(gamepadDeadzone);
  deadzoneRef.current = gamepadDeadzone ?? STICK_DEADZONE;

  const stateRef = React.useRef<InputControllerState>({
    inActiveMatch,
    skillsEnabled,
    mashActive,
    eliminated,
    emoteWheelOpen,
    isHolding,
  });
  stateRef.current = {
    inActiveMatch,
    skillsEnabled,
    mashActive,
    eliminated,
    emoteWheelOpen,
    isHolding,
  };

  const emitActionEffectsRef = React.useRef<(action: BonkimalsAction) => void>(() => undefined);
  const fireEmoteRef = React.useRef<(index: number) => void>(() => undefined);
  const cycleSpectateRef = React.useRef<(() => void) | undefined>(onCycleSpectate);
  cycleSpectateRef.current = onCycleSpectate;

  const controllerRef = React.useRef<BonkimalsInputController | null>(null);
  if (!controllerRef.current) {
    controllerRef.current = createBonkimalsInputController({
      onTriggerAction: (action) => emitActionEffectsRef.current(action),
      onToggleEmoteWheel: () => setEmoteWheelOpen((v) => !v),
      onFireEmote: (index) => fireEmoteRef.current(index),
      onChargeProgress: setChargeProgress,
      onCycleSpectate: () => cycleSpectateRef.current?.(),
      keymap: keymap ?? undefined,
    });
  }
  const controller = controllerRef.current;

  const inputRef = React.useRef<LocalEngineInput>(controller.input);
  inputRef.current = controller.input;

  const applyActionEffects = React.useCallback(
    (action: BonkimalsAction) => {
      if (action === 'slap' || action === 'charged_slap' || action === 'dropkick') {
        sound.play('slap');
      } else if (action === 'kick') {
        sound.play('kick');
      } else if (action === 'headbutt') {
        sound.play('headbutt');
      } else if (action === 'bump') {
        sound.play(controller.input.commandoRoll ? 'commandoRoll' : 'bump');
      } else if (action === 'jump' && controller.input.climb) {
        sound.play('climb');
      } else if (action === 'throw') {
        sound.play('throw');
      } else {
        sound.play('click');
      }

      if (
        !reducedMotion &&
        arenaContainerRef.current &&
        (action === 'bump' ||
          action === 'slap' ||
          action === 'charged_slap' ||
          action === 'dropkick' ||
          action === 'kick' ||
          action === 'headbutt' ||
          action === 'skill')
      ) {
        const rect = arenaContainerRef.current.getBoundingClientRect();
        spawnHitSparks(
          arenaContainerRef.current,
          rect.width * 0.5,
          rect.height * 0.55,
          action === 'charged_slap' || action === 'dropkick' ? 18 : 12,
        );
      }

      if (isLocalBotRoom) {
        // Keyboard/mouse paths already pulse controller.input booleans via emitAction();
        // touch HUD callers use triggerAction() directly so skip only if already pulsed cleanly.
      } else if (socketConnected) {
        emitSocketAction(action);
      }
    },
    [arenaContainerRef, controller, emitSocketAction, isLocalBotRoom, reducedMotion, socketConnected],
  );
  emitActionEffectsRef.current = applyActionEffects;

  const triggerAction = React.useCallback(
    (action: BonkimalsAction) => {
      const flag = ACTION_FLAGS[action] ?? BMInputFlags.NONE;
      controller.pulseFlag(flag);
      if (isLocalBotRoom) {
        const localKey: keyof LocalEngineInput =
          action === 'jump'
            ? 'jump'
            : action === 'dropkick'
              ? 'dropkick'
              : action === 'kick'
                ? 'kick'
                : action === 'headbutt'
                  ? 'headbutt'
                  : action === 'charged_slap'
                    ? 'slap'
                    : action === 'throw'
                      ? 'throwAction'
                      : action === 'grab_left'
                        ? 'grabLeft'
                        : action === 'grab_right'
                          ? 'grabRight'
                          : action === 'wake_up'
                            ? 'grab'
                            : action === 'ultimate'
                              ? 'ultimate'
                              : action;
        if (typeof controller.input[localKey] === 'boolean') {
          (controller.input[localKey] as boolean) = true;
          window.setTimeout(() => {
            (controller.input[localKey] as boolean) = false;
          }, 150);
        }
      }
      applyActionEffects(action);
    },
    [applyActionEffects, controller, isLocalBotRoom],
  );

  const fireEmote = React.useCallback(
    (idx: number) => {
      sound.play('emote');
      setEmoteWheelOpen(false);
      if (isLocalBotRoom) {
        controller.input.emote = idx;
        onLocalEmote?.(idx);
        window.setTimeout(() => {
          controller.input.emote = 0;
        }, 160);
      } else if (socketConnected) {
        emitEmote(idx);
      }
    },
    [controller, emitEmote, isLocalBotRoom, onLocalEmote, socketConnected],
  );
  fireEmoteRef.current = fireEmote;

  const setHoldAction = React.useCallback(
    (flag: number, pressed: boolean) => {
      controller.setHoldAction(flag, pressed);
    },
    [controller],
  );

  const setJoystickMove = React.useCallback(
    (dx: number, dy: number) => {
      controller.setJoystickMove(dx, dy);
    },
    [controller],
  );

  React.useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      controller.handleKeyDown(e, stateRef.current);
    };
    const onUp = (e: KeyboardEvent) => {
      controller.handleKeyUp(e);
    };
     const onBlur = () => {
       controller.reset();
     };
     const onVisibility = () => {
       if (document.visibilityState === 'hidden') controller.reset();
     };

     window.addEventListener('keydown', onDown);
     window.addEventListener('keyup', onUp);
     window.addEventListener('blur', onBlur);
     document.addEventListener('visibilitychange', onVisibility);
     return () => {
       window.removeEventListener('keydown', onDown);
       window.removeEventListener('keyup', onUp);
       window.removeEventListener('blur', onBlur);
       document.removeEventListener('visibilitychange', onVisibility);
     };
  }, [controller]);

  // Official Party Animals PC mouse bindings & combos on arena
  React.useEffect(() => {
    const el = arenaContainerRef.current;
    if (!el || !inActiveMatch) {
      controller.reset();
      return undefined;
    }

    const onPointerDown = (e: PointerEvent) => {
      controller.handleArenaPointerDown(e, stateRef.current);
    };
    const onPointerMove = (e: PointerEvent) => {
      controller.handlePointerMove?.(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      controller.handlePointerUp(e);
    };
    const onPointerCancel = () => {
      controller.reset();
    };
    const onWheel = (e: WheelEvent) => {
      controller.handleArenaWheel(e, stateRef.current);
    };
    const onCtx = (e: MouseEvent) => {
      controller.handleArenaContextMenu(e, stateRef.current);
    };

    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    el.addEventListener('wheel', onWheel, { passive: true });
    el.addEventListener('contextmenu', onCtx);

    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('contextmenu', onCtx);
      controller.reset();
    };
  }, [arenaContainerRef, controller, inActiveMatch]);

  const pollCombinedInput = React.useCallback(() => {
    const now = performance.now();
    const charge = controller.getChargeProgress();
    if (charge > 0) {
      setChargeProgress(charge);
    }

    let gpFlags = 0;
    let gpDx = 0;
    let gpDy = 0;
    if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      try {
        const pads = navigator.getGamepads();
        const pad = Array.from(pads).find((p) => p !== null);
        const res = readGamepadInput(pad, {
          isEliminated: stateRef.current.eliminated,
          isMash: stateRef.current.mashActive,
          skillsEnabled: stateRef.current.skillsEnabled,
          deadzone: deadzoneRef.current,
        });
        gpDx = res.dx;
        gpDy = res.dy;
        gpFlags = res.flags;
        if (res.punchPressed && padPunchStartRef.current === null) {
          padPunchStartRef.current = now;
        } else if (!res.punchPressed && padPunchStartRef.current !== null) {
          const heldMs = now - padPunchStartRef.current;
          padPunchStartRef.current = null;
          if (heldMs >= CHARGED_PUNCH_HOLD_MS) controller.pulseFlag(BMInputFlags.CHARGED_SLAP);
        }
        if (res.emoteIndex !== null && res.emoteIndex !== lastPadEmoteRef.current) {
          lastPadEmoteRef.current = res.emoteIndex;
          fireEmoteRef.current(res.emoteIndex);
        } else if (res.emoteIndex === null) {
          lastPadEmoteRef.current = null;
        }
      } catch {
        // ignore gamepad poll failures
      }
    }

    const dx = Math.abs(gpDx) > 0.05 ? gpDx : controller.input.dx;
    const dy = Math.abs(gpDy) > 0.05 ? gpDy : controller.input.dy;
    controller.input.dx = dx;
    controller.input.dy = dy;
    const flags = controller.getCombinedFlags(gpFlags);
    return { dx, dy, flags };
  }, [controller]);

  return {
    inputRef,
    emoteWheelOpen,
    setEmoteWheelOpen,
    toggleEmoteWheel: () => setEmoteWheelOpen((v) => !v),
    chargeProgress,
    setJoystickMove,
    triggerAction,
    setHoldAction,
    fireEmote,
    pollCombinedInput,
    rumble: triggerGamepadRumble,
    stopRumble: stopGamepadRumble,
  };
}
