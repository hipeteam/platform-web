import { describe, expect, it } from 'vitest';

import {
  FACTION_BASES,
  clampToPlayableWorld,
  isPositionBlocked,
  getBlockedZoneRects,
  getFactionSpawnPoints,
  moveToPlayableWorld,
  PLAYER_RADIUS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './factionSurvivalCollision';

describe('faction survival map collision', () => {
  it('keeps projected positions inside world bounds and outside solid map geometry', () => {
    const clamped = clampToPlayableWorld(-400, 1500);

    expect(clamped.x).toBeGreaterThanOrEqual(PLAYER_RADIUS);
    expect(clamped.y).toBeGreaterThanOrEqual(PLAYER_RADIUS);
    expect(clamped.x).toBeLessThanOrEqual(WORLD_WIDTH - PLAYER_RADIUS);
    expect(clamped.y).toBeLessThanOrEqual(WORLD_HEIGHT - PLAYER_RADIUS);
    expect(isPositionBlocked(clamped.x, clamped.y)).toBe(false);
  });

  it('keeps the keep walls solid while leaving the courtyard, flag, and central arena walkable', () => {
    const blockedRects = getBlockedZoneRects();
    const blueWall = blockedRects.find(r => r.id === 'west-bastion') || blockedRects.find(r => r.faction === 'BLUE' && r.kind === 'wall')!;
    expect(isPositionBlocked(blueWall.x + 10, blueWall.y + 20)).toBe(true);
    expect(isPositionBlocked(FACTION_BASES.BLUE.flagX, FACTION_BASES.BLUE.flagY)).toBe(false);
    expect(isPositionBlocked(FACTION_BASES.RED.flagX, FACTION_BASES.RED.flagY)).toBe(false);
    expect(isPositionBlocked(164, 505)).toBe(false);
    expect(isPositionBlocked(800, 420)).toBe(false);
    expect(isPositionBlocked(800, 450)).toBe(false);
  });

  it('prevents movement from tunneling through a visible ruin blocker', () => {
    const blockedRects = getBlockedZoneRects();
    const northRuin = blockedRects.find(r => r.id === 'north-ruin-west')!;
    const crossingY = northRuin.y + northRuin.height / 2;
    expect(isPositionBlocked(northRuin.x - PLAYER_RADIUS, crossingY)).toBe(true);
    const result = moveToPlayableWorld(
      northRuin.x - 100,
      crossingY,
      northRuin.x + northRuin.width + 100,
      crossingY
    );

    expect(isPositionBlocked(result.x, result.y)).toBe(false);
    expect(result.x).toBeLessThan(northRuin.x - PLAYER_RADIUS);
  });

  it('allows the northern flank route around the same ruin', () => {
    const blockedRects = getBlockedZoneRects();
    const northRuin = blockedRects.find(r => r.id === 'north-ruin-west')!;
    const result = moveToPlayableWorld(
      northRuin.x - 100,
      northRuin.y - 100,
      northRuin.x + northRuin.width + 100,
      northRuin.y - 100
    );

    expect(result.x).toBeGreaterThan(northRuin.x + northRuin.width);
    expect(isPositionBlocked(result.x, result.y)).toBe(false);
  });

  it('places every offline spawn and flag landmark on walkable ground', () => {
    const spawnPoints = getFactionSpawnPoints();
    for (const spawn of Object.values(spawnPoints).flat()) {
      expect(isPositionBlocked(spawn.x, spawn.y)).toBe(false);
    }

    for (const base of Object.values(FACTION_BASES)) {
      expect(isPositionBlocked(base.flagX, base.flagY)).toBe(false);
    }
  });
});
