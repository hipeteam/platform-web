import { useEffect, useState } from 'react';
import { api } from '@/services/api';

export const WARM_WINDOW_MS = 60_000;
export const WAKEUP_NOTICE_DELAY_MS = 2_500;

let lastWarmedAt: number | null = null;
let inFlightPing: Promise<boolean> | null = null;

/** Mark the backend as recently awake so repeated modal opens avoid redundant health pings. */
export function markBackendWarm(now: number = Date.now()): void {
  lastWarmedAt = now;
}

/** Return true when the backend responded to a health check within the warm window. */
export function isBackendRecentlyWarm(now: number = Date.now()): boolean {
  return lastWarmedAt !== null && now - lastWarmedAt < WARM_WINDOW_MS;
}

/** Deduplicated non-throwing health probe used to wake idle backend instances before auth. */
export async function pingBackendHealth(options?: {
  force?: boolean;
  timeoutMs?: number;
}): Promise<boolean> {
  if (!options?.force && isBackendRecentlyWarm()) {
    return true;
  }

  if (inFlightPing) {
    return inFlightPing;
  }

  inFlightPing = api
    .get('/health', { timeout: options?.timeoutMs ?? 45_000 })
    .then(() => {
      markBackendWarm();
      return true;
    })
    .catch(() => false)
    .finally(() => {
      inFlightPing = null;
    });

  return inFlightPing;
}

export interface ServerWakeupNoticeState {
  showWakeupNotice: boolean;
  isPinging: boolean;
}

/**
 * Wake the backend when an auth surface opens if it has not been warmed recently,
 * exposing `showWakeupNotice` only if startup exceeds `delayMs` (default 2.5s).
 */
export function useServerWakeupNotice(
  active: boolean,
  delayMs: number = WAKEUP_NOTICE_DELAY_MS,
): ServerWakeupNoticeState {
  const [showWakeupNotice, setShowWakeupNotice] = useState(false);
  const [isPinging, setIsPinging] = useState(false);

  useEffect(() => {
    if (!active || isBackendRecentlyWarm()) {
      setShowWakeupNotice(false);
      setIsPinging(false);
      return;
    }

    let cancelled = false;
    setShowWakeupNotice(false);
    setIsPinging(true);

    const timerId = globalThis.setTimeout(() => {
      if (!cancelled) {
        setShowWakeupNotice(true);
      }
    }, delayMs);

    void pingBackendHealth().finally(() => {
      globalThis.clearTimeout(timerId);
      if (!cancelled) {
        setShowWakeupNotice(false);
        setIsPinging(false);
      }
    });

    return () => {
      cancelled = true;
      globalThis.clearTimeout(timerId);
    };
  }, [active, delayMs]);

  return { showWakeupNotice, isPinging };
}

export function resetColdStartStateForTests(): void {
  lastWarmedAt = null;
  inFlightPing = null;
}
