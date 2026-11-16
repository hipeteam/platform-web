import type { CrossTabEnvelope } from './types';

/**
 * Safe wrapper around Browser BroadcastChannel that tags messages with the
 * originating sessionId and filters out self-echoed frames.
 */
export class CrossTabChannel<TPayload = Record<string, unknown>> {
  private channel: BroadcastChannel | null = null;
  private closed = false;

  constructor(
    channelName: string,
    private readonly sessionId: string,
    private readonly onMessage?: (payload: TPayload, envelope: CrossTabEnvelope<TPayload>) => void,
  ) {
    if (typeof BroadcastChannel === 'undefined') return;

    try {
      const bc = new BroadcastChannel(channelName);
      bc.onmessage = (event: MessageEvent) => {
        if (this.closed) return;
        const envelope = event.data as CrossTabEnvelope<TPayload> | undefined;
        if (!envelope || typeof envelope !== 'object') return;
        if (!('senderSessionId' in envelope) || envelope.senderSessionId === this.sessionId) {
          return;
        }
        this.onMessage?.(envelope.payload, envelope);
      };
      this.channel = bc;
    } catch {
      this.channel = null;
    }
  }

  public publish(payload: TPayload): boolean {
    if (this.closed || !this.channel) return false;

    const envelope: CrossTabEnvelope<TPayload> = {
      senderSessionId: this.sessionId,
      timestamp: Date.now(),
      payload,
    };

    try {
      this.channel.postMessage(envelope);
      return true;
    } catch {
      return false;
    }
  }

  public close(): void {
    this.closed = true;
    if (this.channel) {
      try {
        this.channel.close();
      } catch {
        // Ignore close errors on torn-down channels
      }
      this.channel = null;
    }
  }
}
