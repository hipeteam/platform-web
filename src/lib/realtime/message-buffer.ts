interface QueuedMessage {
  payload: string;
  enqueuedAt: number;
}

/**
 * Bounded FIFO queue with per-message TTL for reliable delivery across brief
 * socket handshakes and transient reconnects.
 */
export class OutboundMessageBuffer {
  private items: QueuedMessage[] = [];

  constructor(
    private readonly maxSize = 64,
    private readonly ttlMs = 15000,
  ) {}

  public get size(): number {
    return this.items.length;
  }

  public enqueue(serializedPayload: string, now: number = Date.now()): void {
    if (this.maxSize <= 0) return;

    while (this.items.length >= this.maxSize) {
      this.items.shift();
    }

    this.items.push({
      payload: serializedPayload,
      enqueuedAt: now,
    });
  }

  public drain(now: number = Date.now()): string[] {
    if (this.items.length === 0) return [];

    const valid: string[] = [];
    for (const item of this.items) {
      if (now - item.enqueuedAt <= this.ttlMs) {
        valid.push(item.payload);
      }
    }
    this.items = [];
    return valid;
  }

  public clear(): void {
    this.items = [];
  }
}

/**
 * Rate-limits high-frequency realtime intents (e.g. 30Hz/60Hz movement loops).
 */
export class ThrottleCoalescer {
  private lastSentAtMs = Number.NEGATIVE_INFINITY;

  public shouldSend(intervalMs: number, now: number = Date.now()): boolean {
    if (now - this.lastSentAtMs < intervalMs) {
      return false;
    }
    this.lastSentAtMs = now;
    return true;
  }

  public reset(): void {
    this.lastSentAtMs = Number.NEGATIVE_INFINITY;
  }
}
