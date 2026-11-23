import { describe, expect, it } from 'vitest';
import {
  ANIMA_ARENA_TABS,
  buildCombatRoute,
  clampStageIdx,
  getArenaTabPath,
  isBeastArenaPath,
  isSlitherPath,
  resolveArenaTab,
} from '../arenaTabs';

describe('arenaTabs', () => {
  it('resolves active tab from nested and legacy /arena routes', () => {
    expect(resolveArenaTab('/anima-arena')).toBe('campaign');
    expect(resolveArenaTab('/anima-arena/')).toBe('campaign');
    expect(resolveArenaTab('/anima-arena/sanctuary')).toBe('sanctuary');
    expect(resolveArenaTab('/anima-arena/beasts')).toBe('beasts');
    expect(resolveArenaTab('/anima-arena/gacha')).toBe('gacha');
    expect(resolveArenaTab('/anima-arena/combat')).toBe('combat');
    expect(resolveArenaTab('/anima-arena/pvp')).toBe('pvp');
    expect(resolveArenaTab('/arena')).toBe('combat');
  });

  it('distinguishes Slither and Beast Arena paths', () => {
    expect(isSlitherPath('/anima-arena/slither')).toBe(true);
    expect(isSlitherPath('/anima-arena/slither/')).toBe(true);
    expect(isSlitherPath('/anima-arena/pvp')).toBe(false);

    expect(isBeastArenaPath('/anima-arena/sanctuary')).toBe(true);
    expect(isBeastArenaPath('/arena')).toBe(true);
    expect(isBeastArenaPath('/anima-arena/slither')).toBe(false);
    expect(isBeastArenaPath('/games')).toBe(false);
  });

  it('builds combat and section routes cleanly', () => {
    expect(ANIMA_ARENA_TABS).toEqual([
      'campaign',
      'sanctuary',
      'beasts',
      'gacha',
      'combat',
      'pvp',
    ]);
    expect(getArenaTabPath('campaign')).toBe('/anima-arena');
    expect(getArenaTabPath('sanctuary')).toBe('/anima-arena/sanctuary');
    expect(getArenaTabPath('pvp')).toBe('/anima-arena/pvp');
    expect(buildCombatRoute(3, 'pve')).toBe('/anima-arena/combat?stage=3');
    expect(buildCombatRoute(2, 'ai', 1)).toBe('/anima-arena/combat?stage=2&mode=ai&ai=1');
    expect(buildCombatRoute(-5, 'ai', -1)).toBe('/anima-arena/combat?stage=0&mode=ai&ai=0');
  });

  it('clamps requested stage indices within unlocked bounds', () => {
    expect(clampStageIdx(2, 5, 10)).toBe(2);
    expect(clampStageIdx(8, 5, 10)).toBe(5);
    expect(clampStageIdx(Number.NaN, 4, 10)).toBe(4);
    expect(clampStageIdx(-1, 3, 10)).toBe(3);
  });
});
