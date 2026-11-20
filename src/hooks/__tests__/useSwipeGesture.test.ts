import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { useSwipeGesture, type SwipeGestureHandlers, type SwipeGestureOptions } from '../useSwipeGesture';

function getSwipeHandlers(options: SwipeGestureOptions): SwipeGestureHandlers {
  let handlers!: SwipeGestureHandlers;
  function Harness() {
    handlers = useSwipeGesture(options);
    return null;
  }
  renderToStaticMarkup(React.createElement(Harness));
  return handlers;
}

function createTouchStartEvent(clientX: number, clientY: number, target?: EventTarget): React.TouchEvent {
  return {
    touches: [{ clientX, clientY } as unknown as React.Touch],
    target: target ?? ({ closest: () => null } as unknown as EventTarget),
  } as unknown as React.TouchEvent;
}

function createTouchEndEvent(clientX: number, clientY: number): React.TouchEvent {
  return {
    changedTouches: [{ clientX, clientY } as unknown as React.Touch],
  } as unknown as React.TouchEvent;
}

describe('useSwipeGesture hook', () => {
  it('triggers onSwipeLeft when user swipes horizontally from right to left', () => {
    const onSwipeLeft = vi.fn();
    const onSwipeRight = vi.fn();

    const handlers = getSwipeHandlers({
      onSwipeLeft,
      onSwipeRight,
      minDistance: 40,
    });

    handlers.onTouchStart(createTouchStartEvent(200, 100));
    handlers.onTouchEnd(createTouchEndEvent(130, 105));

    expect(onSwipeLeft).toHaveBeenCalledTimes(1);
    expect(onSwipeRight).not.toHaveBeenCalled();
  });

  it('triggers onSwipeRight when user swipes horizontally from left to right', () => {
    const onSwipeLeft = vi.fn();
    const onSwipeRight = vi.fn();

    const handlers = getSwipeHandlers({
      onSwipeLeft,
      onSwipeRight,
      minDistance: 40,
    });

    handlers.onTouchStart(createTouchStartEvent(100, 100));
    handlers.onTouchEnd(createTouchEndEvent(170, 105));

    expect(onSwipeRight).toHaveBeenCalledTimes(1);
    expect(onSwipeLeft).not.toHaveBeenCalled();
  });

  it('ignores vertical swipes (when vertical travel exceeds touch ratio)', () => {
    const onSwipeLeft = vi.fn();
    const onSwipeRight = vi.fn();

    const handlers = getSwipeHandlers({
      onSwipeLeft,
      onSwipeRight,
      minDistance: 40,
      touchRatio: 1.25,
    });

    handlers.onTouchStart(createTouchStartEvent(100, 100));
    handlers.onTouchEnd(createTouchEndEvent(150, 200));

    expect(onSwipeLeft).not.toHaveBeenCalled();
    expect(onSwipeRight).not.toHaveBeenCalled();
  });

  it('ignores swipes smaller than minDistance', () => {
    const onSwipeLeft = vi.fn();
    const handlers = getSwipeHandlers({
      onSwipeLeft,
      minDistance: 50,
    });

    handlers.onTouchStart(createTouchStartEvent(100, 100));
    handlers.onTouchEnd(createTouchEndEvent(75, 100));

    expect(onSwipeLeft).not.toHaveBeenCalled();
  });

  it('cancels touch tracking on touchCancel', () => {
    const onSwipeLeft = vi.fn();
    const handlers = getSwipeHandlers({ onSwipeLeft });

    handlers.onTouchStart(createTouchStartEvent(100, 100));
    handlers.onTouchCancel();
    handlers.onTouchEnd(createTouchEndEvent(20, 100));

    expect(onSwipeLeft).not.toHaveBeenCalled();
  });

  it('ignores touches on elements matching ignoredSelectors (e.g. button, canvas)', () => {
    const onSwipeLeft = vi.fn();
    const handlers = getSwipeHandlers({
      onSwipeLeft,
      ignoredSelectors: 'button, canvas',
    });

    const mockTarget = {
      closest: (selector: string) => (selector.includes('button') ? true : null),
    } as unknown as EventTarget;

    handlers.onTouchStart(createTouchStartEvent(100, 100, mockTarget));
    handlers.onTouchEnd(createTouchEndEvent(30, 100));

    expect(onSwipeLeft).not.toHaveBeenCalled();
  });

  it('does not trigger when disabled', () => {
    const onSwipeLeft = vi.fn();
    const handlers = getSwipeHandlers({
      onSwipeLeft,
      disabled: true,
    });

    handlers.onTouchStart(createTouchStartEvent(100, 100));
    handlers.onTouchEnd(createTouchEndEvent(20, 100));

    expect(onSwipeLeft).not.toHaveBeenCalled();
  });
});
