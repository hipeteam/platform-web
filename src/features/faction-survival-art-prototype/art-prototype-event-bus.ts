import type { CharacterAnimation, CharacterClass, PixelFxEffectName } from './art-prototype-assets';

export type PreviewStatus = 'loading' | 'ready' | 'error';

export type ArtPreviewEvent =
  | { type: 'animation'; name: CharacterAnimation }
  | { type: 'character'; character: CharacterClass }
  | { type: 'trap'; action: 'spring' | 'reset' }
  | { type: 'effect'; name: PixelFxEffectName }
  | { type: 'status'; status: PreviewStatus };

type ArtPreviewListener = (event: ArtPreviewEvent) => void;
type StatusEvent = Extract<ArtPreviewEvent, { type: 'status' }>;

export class ArtPreviewEventBus {
  private readonly listeners = new Set<ArtPreviewListener>();
  private status: StatusEvent = { type: 'status', status: 'loading' };

  subscribe(listener: ArtPreviewListener): () => void {
    this.listeners.add(listener);
    listener(this.status);
    return () => this.listeners.delete(listener);
  }

  publish(event: ArtPreviewEvent): void {
    if (event.type === 'status') {
      this.status = event;
    }

    for (const listener of this.listeners) {
      listener(event);
    }
  }
}

export const artPreviewEventBus = new ArtPreviewEventBus();
