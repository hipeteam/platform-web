import React from 'react';

export type DeviceInputMode = 'desktop' | 'touch';

export interface DeviceInputEnv {
  matchMedia?: (query: string) => { matches: boolean } | null | undefined;
  maxTouchPoints?: number;
  hasTouchStart?: boolean;
}

/**
 * Pure helper resolving whether the current device uses desktop (mouse + keyboard)
 * or touch-only (mobile/tablet) controls.
 *
 * Rules:
 * - Desktop with mouse / fine primary pointer ALWAYS resolves to `'desktop'`,
 *   even on Windows 2-in-1 / touchscreen laptops that also expose `maxTouchPoints > 0`.
 * - Touch / mobile devices with primary `(pointer: coarse)` resolve to `'touch'`.
 * - SSR / non-browser environments safely default to `'desktop'`.
 */
export function detectDeviceInputMode(env?: DeviceInputEnv): DeviceInputMode {
  const hasWindow = typeof window !== 'undefined';
  const matchMediaFn =
    env?.matchMedia ??
    (hasWindow && typeof window.matchMedia === 'function'
      ? (query: string) => window.matchMedia(query)
      : undefined);

  const maxTouchPoints =
    env?.maxTouchPoints ??
    (typeof navigator !== 'undefined' && typeof navigator.maxTouchPoints === 'number'
      ? navigator.maxTouchPoints
      : 0);

  const hasTouchStart =
    env?.hasTouchStart ?? (hasWindow && 'ontouchstart' in window);

  const hasTouch = maxTouchPoints > 0 || hasTouchStart;

  if (matchMediaFn) {
    const coarse = Boolean(matchMediaFn('(pointer: coarse)')?.matches);
    const fine = Boolean(matchMediaFn('(pointer: fine)')?.matches);
    const hoverNone = Boolean(matchMediaFn('(hover: none)')?.matches);

    if (coarse && !fine) {
      return 'touch';
    }
    if (fine && !coarse) {
      return 'desktop';
    }
    if (hoverNone && hasTouch) {
      return 'touch';
    }
    if (coarse && hasTouch) {
      return 'touch';
    }
    return 'desktop';
  }

  return hasTouch ? 'touch' : 'desktop';
}

function subscribeMediaQuery(
  mql: MediaQueryList,
  listener: () => void,
): () => void {
  if (typeof mql.addEventListener === 'function') {
    mql.addEventListener('change', listener);
    return () => mql.removeEventListener('change', listener);
  }
  // Legacy Safari fallback
  const legacyMql = mql as MediaQueryList & {
    addListener?: (cb: () => void) => void;
    removeListener?: (cb: () => void) => void;
  };
  if (typeof legacyMql.addListener === 'function') {
    legacyMql.addListener(listener);
    return () => legacyMql.removeListener?.(listener);
  }
  return () => undefined;
}

/**
 * React hook returning `'desktop'` or `'touch'`, reacting dynamically to
 * `(pointer: coarse)` / `(pointer: fine)` media query changes.
 */
export function useDeviceInputMode(): DeviceInputMode {
  const [mode, setMode] = React.useState<DeviceInputMode>(() => detectDeviceInputMode());

  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }

    const update = () => {
      setMode(detectDeviceInputMode());
    };

    // Sync once on mount in case SSR/hydration defaulted to desktop
    update();

    const coarseMql = window.matchMedia('(pointer: coarse)');
    const fineMql = window.matchMedia('(pointer: fine)');
    const unsubCoarse = subscribeMediaQuery(coarseMql, update);
    const unsubFine = subscribeMediaQuery(fineMql, update);

    return () => {
      unsubCoarse();
      unsubFine();
    };
  }, []);

  return mode;
}
