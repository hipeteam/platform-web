import { describe, expect, it } from 'vitest';
import { fasterSide, livingSideOrder, nextRoundNumber } from './sideTurn';

describe('side turns', () => {
  it('skips a fainted beast and a beast with no health', () => {
    const order = livingSideOrder(
      [
        { spd: 40, isFainted: true, currentHp: 10 },
        { spd: 10, currentHp: 20 },
        { spd: 80, currentHp: 0 },
        { spd: 30, currentHp: 5 },
      ],
      'player',
    );
    expect(order).toEqual([
      { side: 'player', index: 3 },
      { side: 'player', index: 1 },
    ]);
  });

  it('keeps one side together before the other side acts', () => {
    const players = livingSideOrder(
      [{ spd: 12 }, { spd: 40 }, { spd: 20 }],
      'player',
    );
    const enemies = livingSideOrder([{ spd: 100 }], 'opp');
    const round = [...players, ...enemies];
    const firstEnemy = round.findIndex((actor) => actor.side === 'opp');
    expect(round.slice(0, firstEnemy).every((actor) => actor.side === 'player')).toBe(true);
    expect(round[firstEnemy]).toEqual({ side: 'opp', index: 0 });
  });

  it('lets the single fastest beast open, even against a slower team of three', () => {
    expect(fasterSide(
      [{ spd: 10 }, { spd: 11 }, { spd: 12 }],
      [{ spd: 40 }],
    )).toBe('opp');
    expect(fasterSide(
      [{ spd: 50, isFainted: true }, { spd: 15 }],
      [{ spd: 20 }],
    )).toBe('opp');
  });

  it('holds the round number through the answering side', () => {
    expect(nextRoundNumber(1, 'opp', 'player', 'opp')).toBe(1);
    expect(nextRoundNumber(1, 'player', 'opp', 'opp')).toBe(2);
    expect(nextRoundNumber(1, 'player', 'opp', 'player')).toBe(1);
    expect(nextRoundNumber(1, 'opp', 'player', 'player')).toBe(2);
  });
});
