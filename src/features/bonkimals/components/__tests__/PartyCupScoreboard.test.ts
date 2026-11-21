import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

describe('PartyCupScoreboard sorting logic', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const standings = [
    { player_id: 'a', display_name: 'Alice', score: 10, safe_rounds: 2, rank: 2 },
    { player_id: 'b', display_name: 'Bob', score: 20, safe_rounds: 1, rank: 1 },
    { player_id: 'c', display_name: 'Carol', score: 20, safe_rounds: 3, rank: 3 },
  ];

  it('sorts by score desc, then safe_rounds desc, then rank asc', () => {
    const sorted = [...standings].sort((a, b) => b.score - a.score || b.safe_rounds - a.safe_rounds || a.rank - b.rank);
    expect(sorted[0].player_id).toBe('c'); // score 20, safe 3
    expect(sorted[1].player_id).toBe('b'); // score 20, safe 1
    expect(sorted[2].player_id).toBe('a'); // score 10
  });

  it('keeps original order when all equal', () => {
    const equal = [
      { player_id: 'x', display_name: 'X', score: 5, safe_rounds: 1, rank: 1 },
      { player_id: 'y', display_name: 'Y', score: 5, safe_rounds: 1, rank: 1 },
    ];
    const sorted = [...equal].sort((a, b) => b.score - a.score || b.safe_rounds - a.safe_rounds || a.rank - b.rank);
    expect(sorted[0].player_id).toBe('x');
    expect(sorted[1].player_id).toBe('y');
  });

  it('single standing returns itself', () => {
    const single = [{ player_id: 's', display_name: 'Solo', score: 0, safe_rounds: 0, rank: 1 }];
    const sorted = [...single].sort((a, b) => b.score - a.score || b.safe_rounds - a.safe_rounds || a.rank - b.rank);
    expect(sorted).toEqual(single);
  });
});
