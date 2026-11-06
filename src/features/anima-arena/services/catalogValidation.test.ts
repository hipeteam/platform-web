import { describe, it, expect, beforeEach } from 'vitest';
import { catalogIsReleaseReady, validateBeastCatalog } from './catalogValidation';
import { getLiveOpsFeature } from './liveOpsCalendar';
import { getTopWinSpecies, recordTeamPick, recordTeamWin, resetTelemetryForTests } from './beastTelemetry';
import { BEAST_CATALOG, GROUP_CONFIG, ELEMENT_CONFIG, ROLE_CONFIG, RARITY_CONFIG } from './beastCatalog';
import { resolveBeastGlbUrl } from './threeModelCache';

describe('P4 catalog validation, live ops, telemetry', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => { store.set(key, value); },
        removeItem: (key: string) => { store.delete(key); },
        clear: () => { store.clear(); },
        key: (index: number) => [...store.keys()][index] ?? null,
        get length() { return store.size; },
      },
    });
    resetTelemetryForTests();
  });

  it('accepts the 100-species catalog with unique ids and skills', () => {
    const issues = validateBeastCatalog();
    expect(issues.filter((issue) => issue.level === 'error')).toEqual([]);
    expect(catalogIsReleaseReady()).toBe(true);
    expect(Object.keys(BEAST_CATALOG)).toHaveLength(100);
  });

  it('rotates a live-ops feature that only lists real species', () => {
    const feature = getLiveOpsFeature(new Date('2026-11-06T10:00:00+07:00'));
    expect(feature.speciesIds.length).toBeGreaterThan(0);
    feature.speciesIds.forEach((id) => {
      expect(BEAST_CATALOG[id]).toBeDefined();
    });
  });

  it('keeps group, element, role and rarity hex colors distinct', () => {
    const used = new Map<string, string>();
    const claim = (layer: string, key: string, color: string) => {
      const hex = color.toLowerCase();
      const prior = used.get(hex);
      expect(prior, `${layer}:${key} reuse ${hex} (${prior})`).toBeUndefined();
      used.set(hex, `${layer}:${key}`);
    };
    Object.entries(GROUP_CONFIG).forEach(([key, cfg]) => claim('group', key, cfg.color));
    Object.entries(ELEMENT_CONFIG).forEach(([key, cfg]) => claim('element', key, cfg.color));
    (['tank', 'fighter', 'assassin', 'ranged', 'support', 'controller'] as const).forEach((key) => {
      claim('role', key, ROLE_CONFIG[key].color);
    });
    Object.entries(RARITY_CONFIG).forEach(([key, cfg]) => claim('rarity', key, cfg.color));
  });

  it('splits clone clusters and aberrant-from-dark', () => {
    expect(BEAST_CATALOG.gale_falcon.role).toBe('ranged');
    expect(BEAST_CATALOG.zephyr_lynx.role).toBe('assassin');
    expect(BEAST_CATALOG.reed_heron.role).toBe('controller');
    expect(BEAST_CATALOG.thorn_stag.role).toBe('tank');
    expect(BEAST_CATALOG.quill_porcupine.role).toBe('fighter');
    expect(BEAST_CATALOG.peat_toad.role).toBe('controller');
    expect(BEAST_CATALOG.leviathan_cannon.role).toBe('ranged');
    expect(BEAST_CATALOG.marsh_leviathan.role).toBe('tank');
    expect(BEAST_CATALOG.soot_bat.element).toBe('fire');
    expect(BEAST_CATALOG.rift_wolf.element).toBe('lightning');
    expect(BEAST_CATALOG.silt_serpent.element).toBe('water');
  });

  it('uses distinct silhouettes for moth, crane, crab and ox', () => {
    expect(resolveBeastGlbUrl('dew_moth', 'slime', 1)).toContain('bat.glb');
    expect(resolveBeastGlbUrl('halo_crane', 'phoenix', 1)).toContain('phoenix.glb');
    expect(resolveBeastGlbUrl('gale_falcon', 'phoenix', 1)).toContain('parrot.glb');
    expect(resolveBeastGlbUrl('obsidian_crab', 'golem', 1)).toContain('turtle.glb');
    expect(resolveBeastGlbUrl('umbral_ox', 'golem', 1)).toContain('wolf.glb');
    expect(resolveBeastGlbUrl('pumice_golem', 'golem', 1)).toContain('golem.glb');
  });

  it('records local pick/win counts', () => {
    recordTeamPick(['aurora_elk', 'lumen_hare', 'frost_bison']);
    recordTeamWin(['aurora_elk', 'lumen_hare', 'frost_bison']);
    const top = getTopWinSpecies(2);
    expect(top[0].speciesId).toBe('aurora_elk');
    expect(top[0].wins).toBe(1);
    expect(top[0].picks).toBe(1);
  });
});
