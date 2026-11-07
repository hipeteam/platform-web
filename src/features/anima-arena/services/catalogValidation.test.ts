import { describe, it, expect, beforeEach } from 'vitest';
import { catalogIsReleaseReady, validateBeastCatalog } from './catalogValidation';
import { getLiveOpsFeature } from './liveOpsCalendar';
import { getTopWinSpecies, recordTeamPick, recordTeamWin, resetTelemetryForTests } from './beastTelemetry';
import { BEAST_CATALOG, GROUP_CONFIG, ELEMENT_CONFIG, ROLE_CONFIG, RARITY_CONFIG, SEASON_CONFIG, SEASON_ROAD } from './beastCatalog';
import { resolveBeastGlbUrl } from './threeModelCache';
import { P3_SPECIES_IDS } from './beastCatalogP3';
import { P4_SPECIES_IDS } from './beastCatalogP4';
import { speciesLore, speciesPassiveText } from './beastDex';
import { beastSilhouette } from './beastSilhouette';
import { passiveCombatLine } from './passiveTraitEngine';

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

  it('accepts the 99-species catalog with unique ids and skills', () => {
    const issues = validateBeastCatalog();
    expect(issues.filter((issue) => issue.level === 'error')).toEqual([]);
    expect(catalogIsReleaseReady()).toBe(true);
    expect(Object.keys(BEAST_CATALOG)).toHaveLength(99);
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
    expect(resolveBeastGlbUrl('ember_lizard', 'dragon', 1)).toContain('ember-lizard.glb');
    expect(resolveBeastGlbUrl('phoenix_solar', 'phoenix', 3)).toContain('phoenix-solar.glb');
    expect(resolveBeastGlbUrl('aqua_turtle', 'turtle', 1)).toContain('aqua-turtle.glb');
    expect(resolveBeastGlbUrl('gale_tortoise', 'turtle', 1)).toContain('aqua-turtle.glb');
    expect(resolveBeastGlbUrl('leviathan_cannon', 'turtle', 3)).toContain('turtle.glb');
    expect(resolveBeastGlbUrl('tempest_hydra', 'dragon', 3)).toContain('tempest-hydra.glb');
    expect(resolveBeastGlbUrl('fox_spirit', 'fox', 1)).toContain('fox-spirit.glb');
    expect(resolveBeastGlbUrl('nimbus_fox', 'fox', 1)).toContain('fox-spirit.glb');
    expect(resolveBeastGlbUrl('gleam_fox', 'fox', 1)).toContain('fox-spirit.glb');
    expect(resolveBeastGlbUrl('fox_flame', 'fox', 2)).toContain('Fox.gltf');
    expect(resolveBeastGlbUrl('rabbit_moon', 'rabbit', 1)).toContain('rabbit-moon.glb');
    expect(resolveBeastGlbUrl('gale_hare', 'rabbit', 1)).toContain('rabbit-moon.glb');
    expect(resolveBeastGlbUrl('lumen_hare', 'rabbit', 1)).toContain('rabbit-moon.glb');
    expect(resolveBeastGlbUrl('rabbit_celestial', 'rabbit', 3)).toContain('qm-Bunny.gltf');
    expect(resolveBeastGlbUrl('halo_crane', 'phoenix', 1)).toContain('halo-crane.glb');
    expect(resolveBeastGlbUrl('dusk_crane', 'phoenix', 1)).toContain('halo-crane.glb');
    expect(resolveBeastGlbUrl('reed_heron', 'phoenix', 1)).toContain('qm-Bird.glb');
    expect(resolveBeastGlbUrl('obsidian_lynx', 'wolf', 1)).toContain('white-tiger.glb');
    expect(resolveBeastGlbUrl('zephyr_lynx', 'wolf', 1)).toContain('qm-Cat.gltf');
    expect(resolveBeastGlbUrl('snow_lynx', 'wolf', 1)).toContain('qm-Cat.gltf');
    expect(resolveBeastGlbUrl('void_emperor', 'aberrant', 3)).toContain('aberrant.glb');
    expect(resolveBeastGlbUrl('eclipse_empress', 'aberrant', 3)).toContain('demon.glb');
    expect(resolveBeastGlbUrl('cinder_hawk', 'aberrant', 1)).toContain('demon.glb');
    expect(resolveBeastGlbUrl('dew_moth', 'slime', 1)).toContain('qm-Armabee.gltf');
    expect(resolveBeastGlbUrl('flare_ibis', 'phoenix', 1)).toContain('qm-Bird.glb');
    expect(resolveBeastGlbUrl('gale_falcon', 'phoenix', 1)).toContain('qm-Birb.gltf');
    expect(resolveBeastGlbUrl('obsidian_crab', 'golem', 1)).toContain('qm-Crab.glb');
    expect(resolveBeastGlbUrl('slag_crab', 'golem', 1)).toContain('qm-Crab.glb');
    expect(resolveBeastGlbUrl('umbral_ox', 'golem', 1)).toContain('Cow.gltf');
    expect(resolveBeastGlbUrl('frost_bison', 'golem', 1)).toContain('Bull.gltf');
    expect(resolveBeastGlbUrl('aether_fox', 'titan', 1)).toContain('Fox.gltf');
    expect(resolveBeastGlbUrl('aurora_elk', 'titan', 1)).toContain('Deer.gltf');
    expect(resolveBeastGlbUrl('cloud_ram', 'titan', 1)).toContain('qilin.glb');
    expect(resolveBeastGlbUrl('thunder_stag', 'titan', 1)).toContain('Stag.gltf');
    expect(resolveBeastGlbUrl('eclipse_stag', 'titan', 1)).toContain('Stag.gltf');
    expect(resolveBeastGlbUrl('rift_wolf', 'wolf', 1)).toContain('Wolf.gltf');
    expect(resolveBeastGlbUrl('rabbit_battle', 'rabbit', 2)).toContain('qm-Bunny.gltf');
    expect(resolveBeastGlbUrl('soot_bat', 'wolf', 1)).toContain('bat.glb');
    expect(resolveBeastGlbUrl('pumice_golem', 'golem', 1)).toContain('qm-Goleling.gltf');
    expect(resolveBeastGlbUrl('golem_rune', 'golem', 2)).toContain('qm-Goleling-Evolved.gltf');
    expect(resolveBeastGlbUrl('seed_sprout', 'titan', 1)).toContain('seed-sprout.glb');
    expect(resolveBeastGlbUrl('bloom_beast', 'titan', 2)).toContain('bloom-beast.glb');
    expect(resolveBeastGlbUrl('aurora_wyrm', 'dragon', 3)).toContain('aurora-wyrm.glb');
    expect(resolveBeastGlbUrl('flame_raptor', 'dragon', 2)).toContain('raptor.glb');
    expect(resolveBeastGlbUrl('thunder_monarch', 'rodent', 2)).toContain('qm-Cat.gltf');
    expect(resolveBeastGlbUrl('marsh_leviathan', 'turtle', 1)).toContain('fen-crocodile.glb');
    expect(resolveBeastGlbUrl('gaia_titan', 'titan', 3)).toContain('qm-MushroomKing.gltf');
    expect(resolveBeastGlbUrl('peat_toad', 'turtle', 1)).toContain('peat-toad.glb');
    expect(resolveBeastGlbUrl('glacier_toad', 'turtle', 1)).toContain('peat-toad.glb');
    expect(resolveBeastGlbUrl('fen_crocodile', 'raptor', 1)).toContain('fen-crocodile.glb');
    expect(resolveBeastGlbUrl('dawn_lion', 'wolf', 1)).toContain('dawn-lion.glb');
    expect(resolveBeastGlbUrl('rex_primordial', 'raptor', 3)).toContain('rex-primordial.glb');
    expect(resolveBeastGlbUrl('coral_manta', 'turtle', 1)).toContain('coral-manta.glb');
    expect(resolveBeastGlbUrl('leech_ray', 'turtle', 1)).toContain('coral-manta.glb');
    expect(resolveBeastGlbUrl('mangrove_ray', 'turtle', 1)).toContain('coral-manta.glb');
    expect(resolveBeastGlbUrl('spark_eel', 'slime', 1)).toContain('qm-Fish.gltf');
    expect(resolveBeastGlbUrl('bog_newt', 'raptor', 1)).toContain('qm-Dino.gltf');
    expect(resolveBeastGlbUrl('mirror_carp', 'turtle', 1)).toContain('qm-Fish.gltf');
  });

  it('tells each later season in the world voice', () => {
    expect(Object.values(SEASON_CONFIG).map((season) => season.lore).every((lore) => lore.length > 20)).toBe(true);
    expect(SEASON_ROAD.map((beat) => beat.id)).toEqual(['marsh', 'caldera', 'storm', 'aurora', 'eclipse']);
    expect(BEAST_CATALOG.polar_bear.name).toBe('Mamút Lông');
    expect(BEAST_CATALOG.iron_owl.name).toBe('Dực Long');
    expect(BEAST_CATALOG.iron_owl.element).toBe('wind');
    expect(BEAST_CATALOG.obsidian_crab.name).toBe('Bọ Ba Thùy');
    expect(BEAST_CATALOG.obsidian_crab.element).toBe('water');
    expect(BEAST_CATALOG.aether_fox.name).toBe('Bạch Trạch');
    expect(BEAST_CATALOG.aether_fox.group).toBe('mythic');
    expect(BEAST_CATALOG.cinder_hawk.name).toBe('Hỏa Tinh Lò');
    expect(BEAST_CATALOG.cinder_hawk.group).toBe('arcane');
    expect(BEAST_CATALOG.umbral_ox.group).toBe('beast');
    expect(BEAST_CATALOG.flare_ibis.group).toBe('beast');
    expect(BEAST_CATALOG.dawn_ibis.group).toBe('beast');
    expect(BEAST_CATALOG.halo_crane.group).toBe('mythic');
    expect(BEAST_CATALOG.cloud_ram.name).toBe('Kỳ Lân');
    expect(BEAST_CATALOG.cloud_ram.group).toBe('mythic');
    expect(BEAST_CATALOG.cloud_ram.element).toBe('light');
    expect(BEAST_CATALOG.cloud_ram.rarity).toBe('Legendary');
    expect(BEAST_CATALOG.aether_fox.rarity).toBe('Rare');
    expect(BEAST_CATALOG.aurora_elk.group).toBe('beast');
    expect(BEAST_CATALOG.halo_crane.rarity).toBe('Epic');
    expect(BEAST_CATALOG.slag_crab.group).toBe('beast');
    expect(BEAST_CATALOG.magma_boar.group).toBe('beast');
    expect(BEAST_CATALOG.pumice_golem.group).toBe('arcane');
    expect(BEAST_CATALOG.frost_bison.group).toBe('beast');
    expect(BEAST_CATALOG.obsidian_lynx.name).toBe('Bạch Hổ');
    expect(BEAST_CATALOG.obsidian_lynx.element).toBe('light');
    expect(BEAST_CATALOG.snow_lynx.name).toBe('Hổ Răng Kiếm');
    expect(BEAST_CATALOG.snow_lynx.group).toBe('ancient');
    expect(BEAST_CATALOG.sky_dragon.description).toMatch(/Long phương Đông/);
    expect(BEAST_CATALOG.inferno_dragon.description).toMatch(/phương Tây/);
    expect(SEASON_ROAD[0].text).toMatch(/cửa nước/i);
    expect(SEASON_ROAD[4].text).toMatch(/hoàng hậu/i);
    for (const id of [...P3_SPECIES_IDS, ...P4_SPECIES_IDS]) {
      const lore = speciesLore(BEAST_CATALOG[id]);
      expect(lore).not.toMatch(/clone|ô \d|cửa ải|cho đội|mở đội/i);
      expect(speciesPassiveText(BEAST_CATALOG[id])).not.toMatch(/clone|ô \d|đội \d/i);
    }
    expect(speciesLore(BEAST_CATALOG.ozone_moth)).not.toBe(speciesLore(BEAST_CATALOG.soot_bat));
    expect(passiveCombatLine('ice_shell')).toContain('15%');
    expect(passiveCombatLine('ice_shell')).toContain('88%');
  });

  it('stretches shared meshes so moth, crab and stag do not share a profile', () => {
    const moth = beastSilhouette('ozone_moth');
    const bat = beastSilhouette('soot_bat');
    expect(moth).toEqual({ x: 1, y: 1, z: 1 });
    expect(bat.y).toBeLessThan(1);
    expect(beastSilhouette('slag_crab')).toEqual({ x: 1, y: 1, z: 1 });
    expect(beastSilhouette('obsidian_crab').y).toBeLessThan(0.5);
    expect(beastSilhouette('halo_crane')).toEqual({ x: 1, y: 2, z: 1 });
    expect(beastSilhouette('thunder_stag')).toEqual({ x: 1, y: 1, z: 1 });
    expect(beastSilhouette('storm_lynx')).toEqual({ x: 1, y: 1, z: 1 });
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
