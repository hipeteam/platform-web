import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { registerMap, getMap, getMapsByMode, createEmptyMap, type HCMapData } from '../mapSchema';

describe('map schema', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('createEmptyMap returns valid 12x8 grid', () => {
    const map = createEmptyMap('test_map', 'Test Map', 'color_rush');
    expect(map.id).toBe('test_map');
    expect(map.width).toBe(12);
    expect(map.height).toBe(8);
    expect(map.tiles.length).toBe(8);
    map.tiles.forEach((row) => {
      expect(row.length).toBe(12);
      row.forEach((t) => expect(t.type).toBe('gummy'));
    });
  });

  it('registerMap and getMap round-trip', () => {
    const map: HCMapData = createEmptyMap('reg_test', 'Reg Test', 'plushie_knockout');
    registerMap(map);
    expect(getMap('reg_test')).toBe(map);
    expect(getMap('nonexistent')).toBeUndefined();
  });

  it('getMapsByMode filters correctly', () => {
    const colorRush = createEmptyMap('cr1', 'CR 1', 'color_rush');
    const knockout = createEmptyMap('pk1', 'PK 1', 'plushie_knockout');
    registerMap(colorRush);
    registerMap(knockout);

    const crMaps = getMapsByMode('color_rush');
    expect(crMaps.map((m) => m.id)).toContain('cr1');
    expect(crMaps.map((m) => m.id)).not.toContain('pk1');
    expect(crMaps.map((m) => m.id)).not.toContain('nonexistent');

    const partyMaps = getMapsByMode('party_cup');
    expect(partyMaps.map((m) => m.id)).toHaveLength(0);
  });

  it('createEmptyMap produces valid spawn points', () => {
    const map = createEmptyMap('spawn_test', 'Spawn Test', 'color_rush');
    map.spawnPoints = [
      { x: 1, y: 3, team: 0 },
      { x: 10, y: 4, team: 1 },
    ];
    expect(map.spawnPoints.length).toBeGreaterThan(0);
    map.spawnPoints.forEach((sp) => {
      expect(sp.x).toBeGreaterThanOrEqual(0);
      expect(sp.x).toBeLessThan(12);
      expect(sp.y).toBeGreaterThanOrEqual(0);
      expect(sp.y).toBeLessThan(8);
    });
  });
});
