import { describe, expect, it } from 'vitest';

import { clampCameraScroll, WORLD_HEIGHT, WORLD_WIDTH } from './factionSurvivalCollision';

describe('faction survival camera bounds', () => {
  it('keeps the camera scroll inside world bounds', () => {
    const worldWidth = WORLD_WIDTH;
    const worldHeight = WORLD_HEIGHT;

    expect(clampCameraScroll(-20, -10, 800, 450)).toEqual({ x: 0, y: 0 });
    expect(clampCameraScroll(worldWidth - 100, worldHeight - 120, 800, 450)).toEqual({
      x: worldWidth - 800,
      y: worldHeight - 450,
    });
  });
});
