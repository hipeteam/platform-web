import { describe, expect, it } from 'vitest';

import {
  clampToPlayableWorld,
  isPositionBlocked,
  PLAYER_RADIUS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './factionSurvivalCollision';

describe('faction survival collision bounds', () => {
  it('keeps player positions inside the world bounds', () => {
    const clamped = clampToPlayableWorld(-400, 1500);

    expect(clamped.x).toBeGreaterThanOrEqual(PLAYER_RADIUS);
    expect(clamped.y).toBeGreaterThanOrEqual(PLAYER_RADIUS);
    expect(clamped.x).toBeLessThanOrEqual(WORLD_WIDTH - PLAYER_RADIUS);
    expect(clamped.y).toBeLessThanOrEqual(WORLD_HEIGHT - PLAYER_RADIUS);
  });

  it('pushes players out of fortress and obstacle zones', () => {
    const insideLeftFortress = clampToPlayableWorld(150, 500);
    const insideCenterZone = clampToPlayableWorld(800, 420);

    expect(isPositionBlocked(150, 500)).toBe(true);
    expect(insideLeftFortress.y).toBeGreaterThan(500);
    expect(insideLeftFortress.y).toBeLessThanOrEqual(WORLD_HEIGHT - PLAYER_RADIUS);

    expect(isPositionBlocked(800, 420)).toBe(true);
    expect(insideCenterZone.y).toBeLessThan(420);
  });
});
