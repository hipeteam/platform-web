import { describe, expect, it, vi } from 'vitest';

import { ArtPreviewEventBus } from './art-prototype-event-bus';

describe('ArtPreviewEventBus', () => {
  it('delivers typed preview commands and stops after unsubscribe', () => {
    const bus = new ArtPreviewEventBus();
    const listener = vi.fn();
    const unsubscribe = bus.subscribe(listener);

    bus.publish({ type: 'animation', name: 'run' });
    unsubscribe();
    bus.publish({ type: 'effect', name: 'poison-cloud' });

    expect(listener).toHaveBeenNthCalledWith(1, { type: 'status', status: 'loading' });
    expect(listener).toHaveBeenNthCalledWith(2, { type: 'animation', name: 'run' });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('replays the latest engine status to new subscribers', () => {
    const bus = new ArtPreviewEventBus();
    bus.publish({ type: 'status', status: 'ready' });
    const listener = vi.fn();

    bus.subscribe(listener);

    expect(listener).toHaveBeenCalledWith({ type: 'status', status: 'ready' });
  });
});
