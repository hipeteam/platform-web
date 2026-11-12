import { describe, expect, it } from 'vitest';

import { calculateNameplateOffsets } from './factionSurvivalNameplates';

describe('calculateNameplateOffsets', () => {
  it('keeps separated nameplates at their default position', () => {
    const offsets = calculateNameplateOffsets([
      { playerId: 'player-a', x: 100, y: 120, width: 90, height: 24, priority: 2, distance: 80 },
      { playerId: 'player-b', x: 260, y: 120, width: 90, height: 24, priority: 2, distance: 240 },
    ]);

    expect(offsets.get('player-a')).toBe(0);
    expect(offsets.get('player-b')).toBe(0);
  });

  it('stacks overlapping nameplates and keeps the higher-priority identity closest to its player', () => {
    const offsets = calculateNameplateOffsets([
      { playerId: 'ally', x: 100, y: 120, width: 100, height: 24, priority: 2, distance: 50 },
      { playerId: 'target', x: 102, y: 120, width: 100, height: 24, priority: 1, distance: 70 },
      { playerId: 'local', x: 101, y: 120, width: 100, height: 24, priority: 0, distance: 0 },
    ]);

    expect(offsets.get('local')).toBe(0);
    expect(offsets.get('target')).toBeGreaterThan(0);
    expect(offsets.get('ally')).toBeGreaterThan(offsets.get('target') ?? 0);
  });

  it('resolves overlaps caused by nearby players at different heights', () => {
    const offsets = calculateNameplateOffsets([
      { playerId: 'player-a', x: 100, y: 120, width: 100, height: 24, priority: 0, distance: 0 },
      { playerId: 'player-b', x: 100, y: 95, width: 100, height: 24, priority: 1, distance: 25 },
    ]);

    expect(offsets.get('player-a')).toBe(0);
    expect(offsets.get('player-b')).toBeGreaterThan(0);
  });

  it('uses the selected target side lane to avoid the centered damage-number lane', () => {
    const centeredOffsets = calculateNameplateOffsets([
      { playerId: 'ally', x: 100, y: 120, width: 100, height: 24, priority: 0, distance: 0 },
      { playerId: 'target', x: 100, y: 120, width: 100, height: 24, priority: 1, distance: 0 },
    ]);
    const sideLaneOffsets = calculateNameplateOffsets([
      { playerId: 'ally', x: 100, y: 120, width: 100, height: 24, priority: 0, distance: 0 },
      {
        playerId: 'target',
        x: 100,
        y: 120,
        width: 100,
        height: 24,
        priority: 1,
        distance: 0,
        horizontalOffset: 128,
      },
    ]);

    expect(centeredOffsets.get('target')).toBeGreaterThan(0);
    expect(sideLaneOffsets.get('target')).toBe(0);
  });
});
