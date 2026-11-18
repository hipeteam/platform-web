import React from 'react';
import { spawnHitSparks } from '../components/ParticleSystem';
import { sound } from '../lib/sound';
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
  emote: number;
  mash: boolean;
  haunt: boolean;
}

const STICK_DEADZONE = 0.18;
export const CHARGED_PUNCH_HOLD_MS = 600;

const RUMBLE_PRESETS: Record<
  'hit' | 'ko' | 'explosion',
  { duration: number; weakMagnitude: number; strongMagnitude: number }
> = {
  hit: { duration: 90, weakMagnitude: 0.35, strongMagnitude: 0.2 },
  ko: { duration: 240, weakMagnitude: 0.65, strongMagnitude: 0.85 },
  explosion: { duration: 320, weakMagnitude: 0.85, strongMagnitude: 1.0 },
};

function isBtn(pad: GamepadLike, idx: number): boolean {
  const b = pad.buttons[idx];
  return Boolean(b && (b.pressed || (typeof b.value === 'number' && b.value > 0.5)));
}

/** Pure HTML5 Gamepad state decoder (stick, face buttons, shoulders, triggers, D-pad). */
export function readGamepadInput(
  pad: GamepadLike | null | undefined,
  opts: { isEliminated?: boolean; isMash?: boolean; skillsEnabled?: boolean } = {},
): GamepadPollResult {
  if (!pad) return { dx: 0, dy: 0, flags: 0, punchPressed: false, emoteIndex: null };
  const rawX = pad.axes[0] ?? 0;
  const rawY = pad.axes[1] ?? 0;
  const dx = Math.abs(rawX) >= STICK_DEADZONE ? Math.max(-1, Math.min(1, rawX)) : 0;
  const dy = Math.abs(rawY) >= STICK_DEADZONE ? Math.max(-1, Math.min(1, rawY)) : 0;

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
  kind: 'hit' | 'ko' | 'explosion',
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

interface UseBonkimalsInputOptions {
  inActiveMatch: boolean;
  isLocalBotRoom: boolean;
  socketConnected: boolean;
  skillsEnabled: boolean;
  reducedMotion: boolean;
  mashActive: boolean;
  eliminated: boolean;
  arenaContainerRef: React.RefObject<HTMLDivElement | null>;
  emitSocketAction: (action: BonkimalsAction) => void;
  emitEmote: (index: number) => void;
}

export function useBonkimalsInput({
  inActiveMatch,
  isLocalBotRoom,
  socketConnected,
  skillsEnabled,
  reducedMotion,
  mashActive,
  eliminated,
  arenaContainerRef,
  emitSocketAction,
  emitEmote,
}: UseBonkimalsInputOptions) {
  const inputRef = React.useRef<LocalEngineInput>({
    dx: 0, dy: 0, bump: false, slap: false, grab: false, skill: false, emote: 0, mash: false, haunt: false,
  });
  const keysRef = React.useRef<Set<string>>(new Set());
  const heldFlagsRef = React.useRef<number>(0);
  const pulseFlagsRef = React.useRef<number>(0);
  const joystickRef = React.useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const punchStartMsRef = React.useRef<number | null>(null);
  const lastPadEmoteRef = React.useRef<number | null>(null);
  const padPunchStartRef = React.useRef<number | null>(null);

  const [emoteWheelOpen, setEmoteWheelOpen] = React.useState(false);
  const [chargeProgress, setChargeProgress] = React.useState(0);

  const mashActiveRef = React.useRef(mashActive);
  mashActiveRef.current = mashActive;
  const eliminatedRef = React.useRef(eliminated);
  eliminatedRef.current = eliminated;
  const skillsRef = React.useRef(skillsEnabled);
  skillsRef.current = skillsEnabled;
  const emoteOpenRef = React.useRef(emoteWheelOpen);
  emoteOpenRef.current = emoteWheelOpen;

  const pulseFlag = React.useCallback((flag: number, durationMs = 110) => {
    pulseFlagsRef.current |= flag;
    window.setTimeout(() => {
      pulseFlagsRef.current &= ~flag;
    }, durationMs);
  }, []);

  const triggerAction = React.useCallback(
    (action: BonkimalsAction) => {
      if (action === 'slap' || action === 'charged_slap' || action === 'dropkick' || action === 'kick') {
        sound.play('slap');
      } else if (action === 'bump' || action === 'headbutt') {
        sound.play('bump');
      } else if (action === 'throw') {
        sound.play('throw');
      } else {
        sound.play('click');
      }

      const flag = ACTION_FLAGS[action] ?? BMInputFlags.NONE;
      pulseFlag(flag);

      if (!reducedMotion && arenaContainerRef.current && (action === 'bump' || action === 'slap' || action === 'charged_slap' || action === 'dropkick' || action === 'skill')) {
        const rect = arenaContainerRef.current.getBoundingClientRect();
        spawnHitSparks(arenaContainerRef.current, rect.width * 0.5, rect.height * 0.55, action === 'charged_slap' ? 18 : 12);
      }

      if (isLocalBotRoom) {
        const localKey: keyof LocalEngineInput =
          action === 'jump' || action === 'dropkick' || action === 'headbutt'
            ? 'bump'
            : action === 'charged_slap' || action === 'kick'
              ? 'slap'
              : action === 'grab_left' || action === 'grab_right' || action === 'throw' || action === 'wake_up'
                ? 'grab'
                : action;
        if (typeof inputRef.current[localKey] === 'boolean') {
          (inputRef.current[localKey] as boolean) = true;
          window.setTimeout(() => {
            (inputRef.current[localKey] as boolean) = false;
          }, 120);
        }
      } else if (socketConnected) {
        emitSocketAction(action);
      }
    },
    [arenaContainerRef, emitSocketAction, isLocalBotRoom, pulseFlag, reducedMotion, socketConnected],
  );

  const triggerActionRef = React.useRef(triggerAction);
  triggerActionRef.current = triggerAction;

  const fireEmote = React.useCallback(
    (idx: number) => {
      sound.play('emote');
      setEmoteWheelOpen(false);
      if (isLocalBotRoom) {
        inputRef.current.emote = idx;
        window.setTimeout(() => { inputRef.current.emote = 0; }, 160);
      } else if (socketConnected) {
        emitEmote(idx);
      }
    },
    [emitEmote, isLocalBotRoom, socketConnected],
  );
  const fireEmoteRef = React.useRef(fireEmote);
  fireEmoteRef.current = fireEmote;

  const setHoldAction = React.useCallback((flag: number, pressed: boolean) => {
    if (pressed) {
      heldFlagsRef.current |= flag;
      if (flag === BMInputFlags.GRAB_LEFT || flag === BMInputFlags.GRAB_RIGHT) {
        inputRef.current.grab = true;
      }
      if (flag === BMInputFlags.SLAP && punchStartMsRef.current === null) {
        punchStartMsRef.current = performance.now();
      }
    } else {
      heldFlagsRef.current &= ~flag;
      if ((heldFlagsRef.current & (BMInputFlags.GRAB_LEFT | BMInputFlags.GRAB_RIGHT)) === 0) {
        inputRef.current.grab = false;
      }
      if (flag === BMInputFlags.SLAP && punchStartMsRef.current !== null) {
        const heldMs = performance.now() - punchStartMsRef.current;
        punchStartMsRef.current = null;
        setChargeProgress(0);
        triggerActionRef.current(heldMs >= CHARGED_PUNCH_HOLD_MS ? 'charged_slap' : 'slap');
      }
    }
  }, []);

  const setJoystickMove = React.useCallback((dx: number, dy: number) => {
    joystickRef.current = { dx, dy };
    inputRef.current.dx = dx;
    inputRef.current.dy = dy;
  }, []);

  const syncKeyboardMove = React.useCallback(() => {
    const k = keysRef.current;
    const kx = (k.has('ArrowRight') || k.has('d') || k.has('D') ? 1 : 0) - (k.has('ArrowLeft') || k.has('a') || k.has('A') ? 1 : 0);
    const ky = (k.has('ArrowDown') || k.has('s') || k.has('S') ? 1 : 0) - (k.has('ArrowUp') || k.has('w') || k.has('W') ? 1 : 0);
    inputRef.current.dx = kx !== 0 ? kx : joystickRef.current.dx;
    inputRef.current.dy = ky !== 0 ? ky : joystickRef.current.dy;
  }, []);

  React.useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();

      if (inActiveMatch && !e.repeat) {
        if (e.code === 'Space') {
          e.preventDefault();
          triggerActionRef.current(eliminatedRef.current ? 'haunt' : mashActiveRef.current ? 'mash' : 'jump');
          return;
        }
        if (e.key === 'h' || e.key === 'H') {
          if (eliminatedRef.current) { triggerActionRef.current('haunt'); return; }
        }
        if (e.key === 't' || e.key === 'T') {
          setEmoteWheelOpen((v) => !v);
          return;
        }
        if (emoteOpenRef.current && ['1', '2', '3', '4', '5', '6'].includes(e.key)) {
          fireEmoteRef.current(Number(e.key));
          return;
        }
        if (e.key === 'j' || e.key === 'J') {
          setHoldAction(BMInputFlags.SLAP, true);
          return;
        }
        if (e.key === 'k' || e.key === 'K') {
          triggerActionRef.current(e.shiftKey || keysRef.current.has('Shift') ? 'dropkick' : 'kick');
          return;
        }
        if (e.key === 'c' || e.key === 'C') { triggerActionRef.current('headbutt'); return; }
        if (e.key === 'q' || e.key === 'Q') { setHoldAction(BMInputFlags.GRAB_LEFT, true); return; }
        if (e.key === 'e' || e.key === 'E') { setHoldAction(BMInputFlags.GRAB_RIGHT, true); return; }
        if (e.key === 'f' || e.key === 'F') {
          triggerActionRef.current('throw');
          pulseFlag(BMInputFlags.WAKE_UP);
          return;
        }
        if ((e.key === 'r' || e.key === 'R') && skillsRef.current) {
          triggerActionRef.current('skill');
          return;
        }
        if (e.key === 'Shift') {
          heldFlagsRef.current |= BMInputFlags.DASH;
          inputRef.current.bump = true;
        }
      }
      keysRef.current.add(e.key);
      syncKeyboardMove();
    };

    const onUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key);
      keysRef.current.delete(e.key.toLowerCase());
      keysRef.current.delete(e.key.toUpperCase());
      if (e.key === 'j' || e.key === 'J') setHoldAction(BMInputFlags.SLAP, false);
      if (e.key === 'q' || e.key === 'Q') setHoldAction(BMInputFlags.GRAB_LEFT, false);
      if (e.key === 'e' || e.key === 'E') setHoldAction(BMInputFlags.GRAB_RIGHT, false);
      if (e.key === 'Shift') {
        heldFlagsRef.current &= ~BMInputFlags.DASH;
        inputRef.current.bump = false;
      }
      syncKeyboardMove();
    };

    const onBlur = () => {
      keysRef.current.clear();
      heldFlagsRef.current = 0;
      punchStartMsRef.current = null;
      setChargeProgress(0);
      syncKeyboardMove();
    };

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [inActiveMatch, pulseFlag, setHoldAction, syncKeyboardMove]);

  // Pointer LMB (punch / hold 0.6s charged punch) & RMB (grab_right) directly on arena canvas
  React.useEffect(() => {
    const el = arenaContainerRef.current;
    if (!el || !inActiveMatch) return;
    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement)?.tagName !== 'CANVAS') return;
      if (e.button === 0) setHoldAction(BMInputFlags.SLAP, true);
      else if (e.button === 2) setHoldAction(BMInputFlags.GRAB_RIGHT, true);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 0) setHoldAction(BMInputFlags.SLAP, false);
      else if (e.button === 2) setHoldAction(BMInputFlags.GRAB_RIGHT, false);
    };
    const onCtx = (e: MouseEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'CANVAS') e.preventDefault();
    };
    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    el.addEventListener('contextmenu', onCtx);
    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('contextmenu', onCtx);
    };
  }, [arenaContainerRef, inActiveMatch, setHoldAction]);

  const pollCombinedInput = React.useCallback(() => {
    const now = performance.now();
    if (punchStartMsRef.current !== null) {
      setChargeProgress(Math.min(1, (now - punchStartMsRef.current) / CHARGED_PUNCH_HOLD_MS));
    }
    let gpFlags = 0;
    let gpDx = 0;
    let gpDy = 0;
    if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      try {
        const pads = navigator.getGamepads();
        const pad = Array.from(pads).find((p) => p !== null);
        const res = readGamepadInput(pad, {
          isEliminated: eliminatedRef.current,
          isMash: mashActiveRef.current,
          skillsEnabled: skillsRef.current,
        });
        gpDx = res.dx;
        gpDy = res.dy;
        gpFlags = res.flags;
        if (res.punchPressed && padPunchStartRef.current === null) {
          padPunchStartRef.current = now;
        } else if (!res.punchPressed && padPunchStartRef.current !== null) {
          const heldMs = now - padPunchStartRef.current;
          padPunchStartRef.current = null;
          if (heldMs >= CHARGED_PUNCH_HOLD_MS) pulseFlag(BMInputFlags.CHARGED_SLAP);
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

    const dx = Math.abs(gpDx) > 0.05 ? gpDx : inputRef.current.dx;
    const dy = Math.abs(gpDy) > 0.05 ? gpDy : inputRef.current.dy;
    inputRef.current.dx = dx;
    inputRef.current.dy = dy;
    const flags = moveFlags(dx, dy, heldFlagsRef.current | pulseFlagsRef.current | gpFlags);
    return { dx, dy, flags };
  }, [pulseFlag]);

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
  };
}
