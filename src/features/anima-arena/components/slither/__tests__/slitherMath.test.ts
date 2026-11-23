import { describe, expect, it } from 'vitest';
import {
  applySegmentIK,
  computeCorpseFoods,
  computeDesiredBotCount,
  computeLeaderboard,
  computeMatchReward,
  computeOffScreenCompassPosition,
  createDeterministicFoods,
  normalizeAngleDiff,
} from '../slitherMath';
import { MAX_FOOD_PELLETS, SEGMENT_DISTANCE, type Snake } from '../slitherTypes';

function makeSnake(id: string, name: string, score: number): Snake {
  return {
    id,
    name,
    isBot: false,
    skinId: 'gold',
    x: 500,
    y: 500,
    angle: 0,
    targetAngle: 0,
    speed: 3.6,
    isBoosting: false,
    segments: [{ x: 500, y: 500 }],
    score,
    kills: 0,
    isDead: false,
  };
}

describe('slitherMath', () => {
  it('normalizeAngleDiff wraps angles to [-PI, PI]', () => {
    expect(normalizeAngleDiff(Math.PI * 1.5, 0)).toBeCloseTo(-Math.PI / 2, 5);
    expect(normalizeAngleDiff(-Math.PI * 1.5, 0)).toBeCloseTo(Math.PI / 2, 5);
    expect(normalizeAngleDiff(0.2, 0.1)).toBeCloseTo(0.1, 5);
  });

  it('createDeterministicFoods produces identical maps for the same roomId', () => {
    const a = createDeterministicFoods('arena', 20);
    const b = createDeterministicFoods('ARENA', 20);
    const c = createDeterministicFoods('other-room', 20);
    expect(a).toEqual(b);
    expect(a[0].x).not.toEqual(c[0].x);
    expect(a).toHaveLength(20);
  });

  it('computeCorpseFoods respects MAX_FOOD_PELLETS cap and increments IDs', () => {
    const segments = Array.from({ length: 20 }, (_, i) => ({ x: 500 + i * 10, y: 500 }));
    const res = computeCorpseFoods(segments, 'fire', MAX_FOOD_PELLETS - 3, 100, () => 0.5);
    expect(res.foods).toHaveLength(3);
    expect(res.foods[0].id).toBe(100);
    expect(res.nextFoodId).toBe(103);
    expect(res.foods[0].color).toBe('#f87171');
  });

  it('applySegmentIK pulls trailing segments to SEGMENT_DISTANCE', () => {
    const segs = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }];
    applySegmentIK(segs, 50, 0, SEGMENT_DISTANCE);
    expect(segs[0]).toEqual({ x: 50, y: 0 });
    expect(Math.hypot(segs[0].x - segs[1].x, segs[0].y - segs[1].y)).toBeCloseTo(SEGMENT_DISTANCE, 3);
    expect(Math.hypot(segs[1].x - segs[2].x, segs[1].y - segs[2].y)).toBeCloseTo(SEGMENT_DISTANCE, 3);
  });

  it('computeMatchReward enforces minimum thresholds and caps', () => {
    expect(computeMatchReward(50, 0)).toEqual({ food: 0, gold: 0 });
    expect(computeMatchReward(160, 1)).toEqual({ food: 1, gold: 11 });
    expect(computeMatchReward(99999, 50)).toEqual({ food: 6, gold: 120 });
  });

  it('computeLeaderboard sorts descending, marks isMe, and slices to limit', () => {
    const snakes = [
      makeSnake('p1', 'Alpha', 300),
      makeSnake('p2', 'Beta', 900),
      makeSnake('p3', 'Gamma', 600),
    ];
    const board = computeLeaderboard(snakes, 'p3', 2);
    expect(board).toEqual([
      { name: 'Beta', score: 900, isMe: false },
      { name: 'Gamma', score: 600, isMe: true },
    ]);
  });

  it('computeDesiredBotCount scales down bots as remote players join', () => {
    expect(computeDesiredBotCount(0)).toBe(13);
    expect(computeDesiredBotCount(5)).toBe(8);
    expect(computeDesiredBotCount(20)).toBe(0);
  });

  it('computeOffScreenCompassPosition returns null on-screen and edge clamp off-screen', () => {
    expect(computeOffScreenCompassPosition(400, 300, 800, 600, 48)).toBeNull();
    const right = computeOffScreenCompassPosition(1200, 300, 800, 600, 48);
    expect(right).not.toBeNull();
    expect(right?.clampX).toBeCloseTo(800 - 48, 2);
    expect(right?.clampY).toBeCloseTo(300, 2);
  });
});
