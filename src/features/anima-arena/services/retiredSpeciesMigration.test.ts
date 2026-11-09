import { beforeEach, describe, expect, it } from 'vitest';
import { beastInventoryService, createStarterBeast } from './beastInventoryService';

describe('retired species save migration', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, value),
        removeItem: (key: string) => store.delete(key),
        clear: () => store.clear(),
      },
    });
    beastInventoryService.resetForTests();
  });

  it('moves old rabbit saves onto the retained rabbit evolution without losing player data', () => {
    const legacyBeast = {
      ...createStarterBeast('rabbit_moon', 'Nguyệt Cung Tiên Thố'),
      speciesId: 'rabbit_celestial',
      level: 18,
      stars: 3,
    };
    localStorage.setItem('anima_beasts_inventory_v1', JSON.stringify([legacyBeast]));

    const [migrated] = beastInventoryService.getBeasts();
    expect(migrated).toMatchObject({
      speciesId: 'rabbit_battle',
      nickname: 'Chiến Thố Hộ Vệ',
      level: 18,
      stars: 3,
    });
    expect(migrated.equippedSkillIds).toEqual(
      expect.arrayContaining(['rapid_punch', 'moon_barrier', 'starlight_heal']),
    );
    expect(JSON.parse(localStorage.getItem('anima_beasts_inventory_v1::guest') || '[]')[0].speciesId).toBe('rabbit_battle');
  });

  it('preserves a player-assigned nickname when migrating the saved rabbit', () => {
    const legacyBeast = {
      ...createStarterBeast('rabbit_moon', 'Mây'),
      speciesId: 'rabbit_celestial',
      nickname: 'Mây',
    };
    beastInventoryService.saveBeasts([legacyBeast]);

    expect(beastInventoryService.getBeasts()[0]).toMatchObject({
      speciesId: 'rabbit_battle',
      nickname: 'Mây',
    });
  });
});
