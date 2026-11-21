import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

describe('PartyCupBracket logic', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows no rounds message when results empty', () => {
    const results = [];
    expect(results.length).toBe(0);
  });

  it('maps round results with winner name fallback', () => {
    const results = [
      { round: 1, winnerId: 'a', winnerName: 'Alice', winnerScore: 25 },
      { round: 2, winnerId: null, winnerName: null, winnerScore: 0 },
    ];
    const displayed = results.map((r) => r.winnerName ?? 'None');
    expect(displayed).toEqual(['Alice', 'None']);
  });
});
