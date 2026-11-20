import { useCallback, useRef } from 'react';

export interface SwipeGestureOptions {
  /** Called when user swipes from right to left (next tab) */
  onSwipeLeft?: () => void;
  /** Called when user swipes from left to right (previous tab) */
  onSwipeRight?: () => void;
  /** Minimum horizontal travel distance in px to qualify as a swipe (default 45) */
  minDistance?: number;
  /** Minimum ratio of horizontal to vertical movement (default 1.25) to avoid triggering on vertical scroll */
  touchRatio?: number;
  /** Maximum duration in ms for a valid swipe (default 500ms) */
  maxDurationMs?: number;
  /** Disable gesture detection */
  disabled?: boolean;
  /** CSS selector for elements where touch swipe should be ignored (e.g. interactive controls) */
  ignoredSelectors?: string;
}

export interface SwipeGestureHandlers {
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchEnd: (e: React.TouchEvent) => void;
  onTouchCancel: () => void;
}

export function useSwipeGesture({
  onSwipeLeft,
  onSwipeRight,
  minDistance = 45,
  touchRatio = 1.25,
  maxDurationMs = 500,
  disabled = false,
  ignoredSelectors = 'canvas, input, textarea, select, button, [data-no-swipe]',
}: SwipeGestureOptions = {}): SwipeGestureHandlers {
  const startRef = useRef<{
    x: number;
    y: number;
    time: number;
    valid: boolean;
  } | null>(null);

  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (disabled || e.touches.length !== 1) {
        startRef.current = null;
        return;
      }

      const target = e.target as HTMLElement | null;
      if (ignoredSelectors && target?.closest?.(ignoredSelectors)) {
        startRef.current = null;
        return;
      }

      const touch = e.touches[0];
      startRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now(),
        valid: true,
      };
    },
    [disabled, ignoredSelectors],
  );

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (disabled || !startRef.current || !startRef.current.valid) {
        startRef.current = null;
        return;
      }

      const start = startRef.current;
      startRef.current = null;

      const touch = e.changedTouches[0];
      if (!touch) return;

      const deltaX = touch.clientX - start.x;
      const deltaY = touch.clientY - start.y;
      const absX = Math.abs(deltaX);
      const absY = Math.abs(deltaY);
      const elapsed = Date.now() - start.time;

      if (elapsed > maxDurationMs || absX < minDistance) {
        return;
      }

      if (absX >= absY * touchRatio) {
        if (deltaX < 0) {
          onSwipeLeft?.();
        } else {
          onSwipeRight?.();
        }
      }
    },
    [disabled, maxDurationMs, minDistance, onSwipeLeft, onSwipeRight, touchRatio],
  );

  const onTouchCancel = useCallback(() => {
    startRef.current = null;
  }, []);

  return {
    onTouchStart,
    onTouchEnd,
    onTouchCancel,
  };
}
