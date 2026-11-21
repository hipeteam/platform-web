import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import lavaLake from '../lava_lake';
import skyIslands from '../sky_islands';

describe('new maps', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('lava_lake is valid 12x8 with hazard tiles', () => {
    expect(lavaLake.id).toBe('lava_lake');
    expect(lavaLake.width).toBe(12);
    expect(lavaLake.height).toBe(8);
    expect(lavaLake.tiles.length).toBe(8);
    lavaLake.tiles.forEach((row) => expect(row.length).toBe(12));
    const hazardCount = lavaLake.tiles.flat().filter((t) => t.type === 'hazard').length;
    expect(hazardCount).toBeGreaterThan(0);
    expect(lavaLake.spawnPoints.length).toBeGreaterThan(0);
  });

  it('sky_islands is valid 12x8 with conveyor tiles', () => {
    expect(skyIslands.id).toBe('sky_islands');
    expect(skyIslands.width).toBe(12);
    expect(skyIslands.height).toBe(8);
    expect(skyIslands.tiles.length).toBe(8);
    skyIslands.tiles.forEach((row) => expect(row.length).toBe(12));
    const conveyorCount = skyIslands.tiles.flat().filter((t) => t.type === 'conveyor').length;
    expect(conveyorCount).toBeGreaterThan(0);
    expect(skyIslands.spawnPoints.length).toBeGreaterThan(0);
  });

  it('all spawn points are within bounds', () => {
    for (const m of [lavaLake, skyIslands]) {
      m.spawnPoints.forEach((sp) => {
        expect(sp.x).toBeGreaterThanOrEqual(0);
        expect(sp.x).toBeLessThan(m.width);
        expect(sp.y).toBeGreaterThanOrEqual(0);
        expect(sp.y).toBeLessThan(m.height);
      });
    }
  });
});
