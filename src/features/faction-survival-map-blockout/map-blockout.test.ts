import { describe, expect, it } from 'vitest';

import {
  createMapBlockout,
  findMapRoute,
  getMapRouteDistance,
  mapVariantIds,
  type MapNodeId,
} from './map-blockout';

describe('faction survival map blockout', () => {
  it('replays the same seeded background decorations and varies them for a new seed', () => {
    const first = createMapBlockout(42, 'PLAINS_VALLEY');
    const replay = createMapBlockout(42, 'PLAINS_VALLEY');
    const next = createMapBlockout(43, 'PLAINS_VALLEY');

    expect(replay).toEqual(first);
    expect(next.backgroundDecorations).not.toEqual(first.backgroundDecorations);
  });

  it('keeps mirrored objective geometry and equal abstract flag-route distances', () => {
    const model = createMapBlockout(7, 'FOREST_EDGE');
    const mirrorPairs: [MapNodeId, MapNodeId][] = [
      ['blueSpawn', 'redSpawn'],
      ['blueGate', 'redGate'],
      ['blueFrontier', 'redFrontier'],
      ['blueFlag', 'redFlag'],
      ['westGraveyard', 'eastGraveyard'],
      ['westDescent', 'eastDescent'],
    ];

    for (const [left, right] of mirrorPairs) {
      expect(model.positions[left].x + model.positions[right].x).toBe(model.width);
      expect(model.positions[left].y).toBe(model.positions[right].y);
    }

    expect(model.positions.centralValley.x).toBe(model.width / 2);
    expect(getMapRouteDistance(model, 'blueSpawn', 'redFlag')).toBe(1360);
    expect(getMapRouteDistance(model, 'redSpawn', 'blueFlag')).toBe(1360);
  });

  it('connects each upper Graveyard to the central battlefield through its adjacent frontier', () => {
    const model = createMapBlockout(99, 'ROCKY_HIGHLANDS');

    expect(findMapRoute(model, 'westGraveyard', 'centralValley')).not.toBeNull();
    expect(findMapRoute(model, 'eastGraveyard', 'centralValley')).not.toBeNull();
    expect(findMapRoute(model, 'blueSpawn', 'westGraveyard')).not.toBeNull();
    expect(findMapRoute(model, 'redSpawn', 'eastGraveyard')).not.toBeNull();
  });

  it('requires a breach to reach the opposing flag room and preserves the same rule for both sides', () => {
    const model = createMapBlockout(123, 'GRAVEYARD_FOG');

    expect(findMapRoute(model, 'blueSpawn', 'redFlag')).toBeNull();
    expect(findMapRoute(model, 'redSpawn', 'blueFlag')).toBeNull();
    expect(findMapRoute(model, 'blueSpawn', 'redFlag', true)).not.toBeNull();
    expect(findMapRoute(model, 'redSpawn', 'blueFlag', true)).not.toBeNull();
  });

  it('does not let seed or visual variant change objectives or topology', () => {
    const baseline = createMapBlockout(0, 'PLAINS_VALLEY');

    for (const variant of mapVariantIds) {
      const alternate = createMapBlockout(0xffff_ffff, variant);
      expect(alternate.positions).toEqual(baseline.positions);
      expect(alternate.routeNodes).toEqual(baseline.routeNodes);
      expect(alternate.routeEdges).toEqual(baseline.routeEdges);
    }
  });

  it('rejects invalid seeds and variants instead of silently normalizing them', () => {
    expect(() => createMapBlockout(-1, 'PLAINS_VALLEY')).toThrow(RangeError);
    expect(() => createMapBlockout(1.5, 'PLAINS_VALLEY')).toThrow(RangeError);
    expect(() => createMapBlockout(0x1_0000_0000, 'PLAINS_VALLEY')).toThrow(RangeError);
    expect(() => createMapBlockout(1, 'UNKNOWN' as never)).toThrow(RangeError);
  });
});
