import type { ClientInput } from './roomSnapshot';

export const DEFAULT_INPUT_BUFFER_CAPACITY = 128;

export interface RecordClientInputParams {
  playerId: string;
  flags: number;
  moveX: number;
  moveZ: number;
  lookYaw?: number;
  lookPitch?: number;
  tick?: number;
  timestampMs?: number;
  sequence?: number;
}

function clamp1(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(-1, Math.min(1, v));
}

/**
 * Single authoritative outgoing input sequence allocator and bounded unacked
 * ring buffer (default max 128) shared by the WebSocket client and WASM predictor.
 */
export class InputRingBuffer {
  private entries: ClientInput[] = [];
  private seq = 0;
  private tickCounter = 0;
  private lastAckedSeq = 0;

  constructor(private readonly capacity = DEFAULT_INPUT_BUFFER_CAPACITY) {
    if (capacity < 1) {
      throw new RangeError('InputRingBuffer capacity must be >= 1');
    }
  }

  get currentSequence(): number {
    return this.seq;
  }

  get currentTick(): number {
    return this.tickCounter;
  }

  get lastAcked(): number {
    return this.lastAckedSeq;
  }

  get size(): number {
    return this.entries.length;
  }

  nextSequence(): number {
    this.seq = (this.seq + 1) >>> 0;
    if (this.seq === 0) this.seq = 1;
    return this.seq;
  }

  record(params: RecordClientInputParams): ClientInput {
    const sequence =
      params.sequence !== undefined ? params.sequence >>> 0 : this.nextSequence();
    if (sequence > this.seq) {
      this.seq = sequence;
    }
    const tick = params.tick !== undefined ? params.tick >>> 0 : ++this.tickCounter;
    if (tick > this.tickCounter) {
      this.tickCounter = tick;
    }

    const input: ClientInput = {
      player_id: params.playerId,
      sequence,
      tick,
      flags: params.flags >>> 0,
      move_x: clamp1(params.moveX),
      move_z: clamp1(params.moveZ),
      look_yaw: Number.isFinite(params.lookYaw) ? (params.lookYaw as number) : 0,
      look_pitch: Number.isFinite(params.lookPitch) ? (params.lookPitch as number) : 0,
      timestamp_ms: params.timestampMs ?? Date.now(),
    };
    return this.push(input);
  }

  push(input: ClientInput): ClientInput {
    if (input.sequence > this.seq) {
      this.seq = input.sequence >>> 0;
    }
    this.entries.push(input);
    while (this.entries.length > this.capacity) {
      this.entries.shift();
    }
    return input;
  }

  /**
   * Drop all buffered inputs with `sequence <= lastProcessedSeq`.
   * Returns the number of acknowledged entries trimmed from the buffer.
   */
  ackSequence(lastProcessedSeq: number): number {
    if (lastProcessedSeq > this.lastAckedSeq) {
      this.lastAckedSeq = lastProcessedSeq;
    }
    if (this.entries.length === 0) return 0;
    const before = this.entries.length;
    this.entries = this.entries.filter((entry) => entry.sequence > lastProcessedSeq);
    return before - this.entries.length;
  }

  getUnacked(afterSeq?: number): ClientInput[] {
    if (afterSeq === undefined) {
      return this.entries.slice();
    }
    return this.entries.filter((entry) => entry.sequence > afterSeq);
  }

  /** Drop buffered unacked inputs while preserving monotonic sequence across reconnects. */
  clear(): void {
    this.entries = [];
  }

  /** Reset sequence, tick, and buffered entries for a fresh match/session. */
  reset(): void {
    this.entries = [];
    this.seq = 0;
    this.tickCounter = 0;
    this.lastAckedSeq = 0;
  }
}
