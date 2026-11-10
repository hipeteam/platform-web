import type { PixelFxEffectName } from '@/features/faction-survival-art-prototype/art-prototype-assets';

export type HudVfxStatus = 'loading' | 'ready' | 'error';

export type HudVfxEvent =
  | { type: 'play'; effect: PixelFxEffectName }
  | { type: 'status'; status: HudVfxStatus };

type HudVfxListener = (event: HudVfxEvent) => void;

export class HudVfxEventBus {
  private readonly listeners = new Set<HudVfxListener>();
  private status: HudVfxEvent = { type: 'status', status: 'loading' };

  subscribe(listener: HudVfxListener): () => void {
    this.listeners.add(listener);
    listener(this.status);
    return () => this.listeners.delete(listener);
  }

  publish(event: HudVfxEvent): void {
    if (event.type === 'status') this.status = event;
    for (const listener of this.listeners) listener(event);
  }
}

export const hudVfxEventBus = new HudVfxEventBus();
