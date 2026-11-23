import { describe, expect, it } from 'vitest';
import {
  PEN_MAX_X,
  PEN_MAX_Y,
  PEN_MIN_X,
  PEN_MIN_Y,
  clampInsidePen,
  compareCodexEntries,
  computeHabitatCapacity,
  computeHabitatUpgradeCost,
  getElementAdvantageTooltip,
  randomPointInPen,
} from '../sanctuaryUtils';

describe('sanctuaryUtils', () => {
  it('clampInsidePen clamps coordinates and reflects velocity at walls', () => {
    expect(clampInsidePen(0, 50, -2, 1)).toEqual({ x: PEN_MIN_X, y: 50, vx: 2, vy: 1 });
    expect(clampInsidePen(100, 90, 3, 2)).toEqual({ x: PEN_MAX_X, y: PEN_MAX_Y, vx: -3, vy: -2 });
    expect(clampInsidePen(40, 10, 1, -2)).toEqual({ x: 40, y: PEN_MIN_Y, vx: 1, vy: 2 });
  });

  it('randomPointInPen always stays inside pen bounds', () => {
    const lo = randomPointInPen(0.85, () => 0);
    const hi = randomPointInPen(0.85, () => 1);
    expect(lo.x).toBeGreaterThanOrEqual(PEN_MIN_X);
    expect(hi.x).toBeLessThanOrEqual(PEN_MAX_X);
    expect(lo.y).toBeGreaterThanOrEqual(PEN_MIN_Y);
    expect(hi.y).toBeLessThanOrEqual(PEN_MAX_Y);
  });

  it('compareCodexEntries sorts by rarity descending, name, or pokedexId', () => {
    const a = { name: 'Bạch Hổ', pokedexId: 2, rarity: 'Legendary', element: 'fire' };
    const b = { name: 'Ám Lang', pokedexId: 1, rarity: 'Rare', element: 'water' };
    expect(compareCodexEntries(a, b, 'rarity', false)).toBeLessThan(0);
    expect(compareCodexEntries(a, b, 'pokedex', false)).toBeGreaterThan(0);
    expect(compareCodexEntries(a, b, 'name', false)).toBeGreaterThan(0);
    expect(compareCodexEntries(a, b, 'name', true)).toBeGreaterThan(0);
  });

  it('getElementAdvantageTooltip formats element strengths and weaknesses', () => {
    const tip = getElementAdvantageTooltip('fire');
    expect(tip).toContain('+40% ST');
    expect(tip).toContain('-25% ST');
  });

  it('computeHabitatCapacity and computeHabitatUpgradeCost scale linearly with level', () => {
    expect(computeHabitatCapacity(1)).toBe(4);
    expect(computeHabitatCapacity(5)).toBe(8);
    expect(computeHabitatUpgradeCost(1)).toBe(800);
    expect(computeHabitatUpgradeCost(3)).toBe(2400);
  });
});
