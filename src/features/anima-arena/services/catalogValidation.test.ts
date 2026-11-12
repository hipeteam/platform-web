import { describe, it, expect, beforeEach } from 'vitest';
import { catalogIsReleaseReady, EXPECTED_RARITY_COUNTS, validateBeastCatalog } from './catalogValidation';
import { getLiveOpsFeature } from './liveOpsCalendar';
import { getTopWinSpecies, recordTeamPick, recordTeamWin, resetTelemetryForTests } from './beastTelemetry';
import { BEAST_CATALOG, GROUP_CONFIG, ELEMENT_CONFIG, ROLE_CONFIG, RARITY_CONFIG, SEASON_CONFIG, SEASON_ROAD, SHARD_SHOP_CATALOG, getGachaEligibleSpecies } from './beastCatalog';
import { resolveBeastGlbUrl } from './threeModelCache';
import { P3_SPECIES_IDS } from './beastCatalogP3';
import { P4_SPECIES_IDS } from './beastCatalogP4';
import { speciesLore, speciesPassiveText } from './beastDex';
import { beastSilhouette } from './beastSilhouette';
import { passiveCombatLine } from './passiveTraitEngine';
import { CAMPAIGN_STAGES } from '../data/campaignStages';

describe('P4 catalog validation, live ops, telemetry', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
        removeItem: (key: string) => {
          store.delete(key);
        },
        clear: () => {
          store.clear();
        },
        key: (index: number) => [...store.keys()][index] ?? null,
        get length() {
          return store.size;
        },
      },
    });
    resetTelemetryForTests();
  });

  it('accepts the 122-species catalog with unique ids and skills', () => {
    const issues = validateBeastCatalog();
    expect(issues.filter((issue) => issue.level === 'error')).toEqual([]);
    expect(catalogIsReleaseReady()).toBe(true);
    expect(Object.keys(BEAST_CATALOG)).toHaveLength(122);
    expect(BEAST_CATALOG.rabbit_battle.evolvesTo).toBeUndefined();
    expect(BEAST_CATALOG.rabbit_battle.stage).toBe(2);
    expect(BEAST_CATALOG).not.toHaveProperty('rabbit_celestial');
    expect(BEAST_CATALOG.static_finch.evolvesTo).toBeUndefined();
    expect(BEAST_CATALOG.volt_osprey.stage).toBe(1);
  });

  it('enforces pyramid rarity distribution: Common > Rare > Epic > Legendary > Mythic', () => {
    const counts: Record<string, number> = { Common: 0, Rare: 0, Epic: 0, Legendary: 0, Mythic: 0 };
    Object.values(BEAST_CATALOG).forEach((b) => {
      counts[b.rarity] = (counts[b.rarity] || 0) + 1;
    });
    expect(counts.Common).toBeGreaterThan(counts.Rare);
    expect(counts.Rare).toBeGreaterThan(counts.Epic);
    expect(counts.Epic).toBeGreaterThan(counts.Legendary);
    expect(counts.Legendary).toBeGreaterThan(counts.Mythic);
    expect(counts).toEqual(EXPECTED_RARITY_COUNTS);
  });

  it('keeps campaign opponent rarity and stage aligned with the species catalog', () => {
    CAMPAIGN_STAGES.flatMap((stage) => stage.team).forEach((enemy) => {
      const species = BEAST_CATALOG[enemy.speciesId];
      expect(species, enemy.speciesId).toBeDefined();
      expect(enemy.stage, enemy.speciesId).toBe(species.stage);
      expect(enemy.rarity, enemy.speciesId).toBe(species.rarity);
    });
  });

  it('checks evolution tree biological rules and element consistency', () => {
    expect(validateBeastCatalog().filter((issue) => issue.level === 'error')).toEqual([]);
    Object.values(BEAST_CATALOG).forEach((def) => {
      if (!def.evolvesTo) return;
      const target = BEAST_CATALOG[def.evolvesTo];
      expect(target).toBeDefined();
      if (!target) return;
      expect(target.element).toBe(def.element);
      expect(target.group).toBe(def.group);
      expect(target.archetype).toBe(def.archetype);
      expect(target.stage).toBe(def.stage + 1);
    });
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

  it('uses only explicitly assigned species models and returns no model instead of a different animal', () => {
    expect(resolveBeastGlbUrl('ember_lizard', 'dragon')).toBe('/assets/models/beasts/ember-lizard.glb');
    expect(resolveBeastGlbUrl('snow_lynx', 'wolf')).toBe('/assets/models/beasts/saber-tooth-tiger.glb');
    expect(resolveBeastGlbUrl('obsidian_lynx', 'wolf')).toBe('/assets/models/beasts/white-tiger.glb');
    expect(resolveBeastGlbUrl('dawn_lion', 'wolf')).toBe('/assets/models/beasts/dawn-lion.glb');
    expect(resolveBeastGlbUrl('aurora_wyrm', 'dragon')).toBe('/assets/models/beasts/dragon.glb');
    expect(resolveBeastGlbUrl('caldera_tyrant', 'dragon')).toBe('/assets/models/beasts/caldera-tyrant.glb');
    expect(resolveBeastGlbUrl('gaia_titan', 'titan')).toBe('/assets/models/beasts/gaia-titan.glb');
    expect(resolveBeastGlbUrl('silt_serpent', 'dragon')).toBe('/assets/models/beasts/aurora-wyrm.glb');
    expect(resolveBeastGlbUrl('leech_ray', 'turtle')).toBeNull();
    expect(resolveBeastGlbUrl('mangrove_ray', 'turtle')).toBeNull();
    expect(resolveBeastGlbUrl('coral_manta', 'ray')).toBeNull();
    expect(resolveBeastGlbUrl('flare_ibis', 'phoenix')).toBeNull();
    expect(resolveBeastGlbUrl('tempest_hydra', 'dragon')).toBeNull();
    expect(resolveBeastGlbUrl('granite_boar', 'raptor')).toBe('/assets/models/beasts/swamp-boar.glb');
    expect(resolveBeastGlbUrl('slag_crab', 'golem')).toBe('/assets/models/beasts/qm-Crab.glb');
    expect(resolveBeastGlbUrl('glacier_toad', 'turtle')).toBe('/assets/models/beasts/qm-Frog.gltf');
    expect(resolveBeastGlbUrl('mire_wisp', 'slime')).toBe('/assets/models/beasts/qm-Ghost.gltf');
    expect(resolveBeastGlbUrl('ember_parrot', 'phoenix')).toBe('/assets/models/beasts/parrot.glb');
    expect(resolveBeastGlbUrl('bone_sentinel', 'aberrant')).toBe('/assets/models/beasts/skeleton.glb');
    expect(resolveBeastGlbUrl('spore_mushnub', 'slime')).toBe('/assets/models/beasts/qm-Mushnub.gltf');
    expect(resolveBeastGlbUrl('gaia_wisp', 'aberrant')).toBe('/assets/models/beasts/gaia-titan.glb');
    expect(resolveBeastGlbUrl('obsidian_crab', 'turtle')).toBeNull();
    expect(resolveBeastGlbUrl('fen_crocodile', 'raptor')).toBeNull();
    expect(resolveBeastGlbUrl('magma_boar', 'raptor')).toBeNull();
    expect(resolveBeastGlbUrl('polar_bear', 'mammoth')).toBeNull();
    expect(resolveBeastGlbUrl('umbral_ox', 'golem')).toBeNull();
    expect(resolveBeastGlbUrl('iron_owl', 'phoenix')).toBeNull();
    expect(resolveBeastGlbUrl('cinder_hawk', 'phoenix')).toBeNull();
    expect(resolveBeastGlbUrl('bog_newt', 'raptor')).toBeNull();
    expect(resolveBeastGlbUrl('unknown_beast', 'dragon')).toBeNull();
  });

  it('keeps model-less species hidden from summon and shard shop pools', () => {
    const unmodeled = Object.values(BEAST_CATALOG).filter((species) => !resolveBeastGlbUrl(species.id, species.archetype, species.stage));
    expect(unmodeled.length).toBeGreaterThan(0);
    expect(getGachaEligibleSpecies('Common').some((species) => unmodeled.some((entry) => entry.id === species.id))).toBe(false);
    expect(SHARD_SHOP_CATALOG.some((item) => unmodeled.some((entry) => entry.id === item.speciesId))).toBe(false);
  });

  it('tells each later season in the world voice', () => {
    expect(
      Object.values(SEASON_CONFIG)
        .map((season) => season.lore)
        .every((lore) => lore.length > 20),
    ).toBe(true);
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
    expect(BEAST_CATALOG.cloud_ram.title).toBe('Lân Đạp Mây');
    expect(BEAST_CATALOG.cloud_ram.skills[0].name).toBe('Lân Đạp Vân');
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
    expect(BEAST_CATALOG.obsidian_lynx.passiveTrait.name).toBe('Hộ Thể Bạch Hổ');
    expect(BEAST_CATALOG.obsidian_lynx.skills[0].name).toBe('Vuốt Bạch Hổ');
    expect(BEAST_CATALOG.obsidian_lynx.element).toBe('light');
    expect(BEAST_CATALOG.snow_lynx.name).toBe('Hổ Răng Kiếm');
    expect(BEAST_CATALOG.snow_lynx.group).toBe('ancient');
    expect(BEAST_CATALOG.snow_lynx.rarity).toBe('Rare');
    expect(BEAST_CATALOG.glacier_toad.rarity).toBe('Rare');
    expect(BEAST_CATALOG.gleam_fox.rarity).toBe('Rare');
    expect(BEAST_CATALOG.sky_dragon.description).toMatch(/Long phương Đông/);
    expect(BEAST_CATALOG.inferno_dragon.description).toMatch(/phương Tây/);
    expect(BEAST_CATALOG.solar_lion_king.description).toMatch(/Sư tử thần thánh/);
    expect(BEAST_CATALOG.solar_lion_king.description).not.toMatch(/Đại bàng/);
    expect(BEAST_CATALOG.solar_lion_king.skills[0].name).toBe('Sư Trảo Thái Dương');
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
    expect(beastSilhouette('halo_crane')).toEqual({ x: 1.55, y: 2, z: 1.45 });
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
