import type { SequenceEvaluationResult } from './types';

/**
 * Tracks monotonically increasing server sequence numbers to reject duplicate
 * or stale frames and detect packet gaps requiring snapshot resynchronization.
 */
export class SequenceTracker {
  private lastSeenSequenceNumber: number;
  private awaitingResync = false;

  constructor(initialSequence = 0) {
    this.lastSeenSequenceNumber = initialSequence;
  }

  public get lastSeen(): number {
    return this.lastSeenSequenceNumber;
  }

  public get isAwaitingResync(): boolean {
    return this.awaitingResync;
  }

  public acceptSnapshot(sequenceNumber: number): boolean {
    if (!Number.isSafeInteger(sequenceNumber) || sequenceNumber < this.lastSeenSequenceNumber) {
      return false;
    }
    this.lastSeenSequenceNumber = sequenceNumber;
    this.awaitingResync = false;
    return true;
  }

  public evaluateEvent(sequenceNumber: number): SequenceEvaluationResult {
    if (!Number.isSafeInteger(sequenceNumber) || sequenceNumber < 0) {
      return 'DUPLICATE_OR_STALE';
    }
    if (sequenceNumber <= this.lastSeenSequenceNumber) {
      return 'DUPLICATE_OR_STALE';
    }
    if (this.awaitingResync) {
      return 'AWAITING_RESYNC';
    }
    if (sequenceNumber !== this.lastSeenSequenceNumber + 1) {
      this.awaitingResync = true;
      return 'GAP_DETECTED';
    }

    this.lastSeenSequenceNumber = sequenceNumber;
    return 'ACCEPT';
  }

  public reset(initialSequence = 0): void {
    this.lastSeenSequenceNumber = initialSequence;
    this.awaitingResync = false;
  }
}
