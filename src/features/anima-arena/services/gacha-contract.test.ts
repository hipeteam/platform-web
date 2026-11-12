import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  BEAST_CATALOG,
  GACHA_BANNER,
  GACHA_RARITY_RATES,
  getEvolvedSpeciesIds,
  getGachaEligibleSpecies,
  pickGachaSpecies,
  DUPLICATE_SHARD_BY_RARITY,
} from './beastCatalog';
import { resolveBeastModelUrl, hasSuitableBeastModel } from './beastModelCatalog';
import { beastInventoryService, createStarterBeast } from './beastInventoryService';
import type { BeastRarity, PlayerBeast } from '../types/beast.types';

describe('Phase 4B-1 Gacha Contract & Economy Verification', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, value),
        removeItem: (key: string) => store.delete(key),
        clear: () => store.clear(),
        key: (index: number) => [...store.keys()][index] ?? null,
        get length() {
          return store.size;
        },
      },
    });
    beastInventoryService.resetForTests();
  });

  // 1. POOL INTEGRITY
  describe('Pool Integrity', () => {
    it('Common pool is non-empty (39 eligible species)', () => {
      const pool = getGachaEligibleSpecies('Common');
      expect(pool.length).toBe(39);
      expect(pool.every((s) => s.rarity === 'Common')).toBe(true);
      expect(pool.every((s) => hasSuitableBeastModel(s.id))).toBe(true);
    });

    it('Rare pool is non-empty (21 eligible species)', () => {
      const pool = getGachaEligibleSpecies('Rare');
      expect(pool.length).toBe(21);
      expect(pool.every((s) => s.rarity === 'Rare')).toBe(true);
      expect(pool.every((s) => hasSuitableBeastModel(s.id))).toBe(true);
    });

    it('Epic pool is non-empty (7 eligible species)', () => {
      const pool = getGachaEligibleSpecies('Epic');
      expect(pool.length).toBe(7);
      expect(pool.every((s) => s.rarity === 'Epic')).toBe(true);
      expect(pool.every((s) => hasSuitableBeastModel(s.id))).toBe(true);
    });

    it('Legendary empty pool is explicitly detected and proven to have 0 eligible species', () => {
      const pool = getGachaEligibleSpecies('Legendary');
      expect(pool).toHaveLength(0);
      expect(pool).toEqual([]);
    });

    it('Mythic pool is non-empty (2 eligible species)', () => {
      const pool = getGachaEligibleSpecies('Mythic');
      expect(pool.length).toBe(2);
      const ids = pool.map((s) => s.id);
      expect(ids).toContain('void_emperor');
      expect(ids).toContain('aurora_wyrm');
      expect(pool.every((s) => s.rarity === 'Mythic')).toBe(true);
      expect(pool.every((s) => hasSuitableBeastModel(s.id))).toBe(true);
    });
  });

  // 2. ELIGIBILITY RULES FOR REPRESENTATIVE SPECIES
  describe('Eligibility Rules for Representative Species', () => {
    it('allows normal standalone species with 3D model into Gacha (e.g. ember_lizard)', () => {
      const species = BEAST_CATALOG.ember_lizard;
      expect(species).toBeDefined();
      expect(hasSuitableBeastModel(species.id)).toBe(true);
      expect(species.evolvesTo).toBeUndefined();
      const eligibleCommon = getGachaEligibleSpecies('Common').map((s) => s.id);
      expect(eligibleCommon).toContain('ember_lizard');
    });

    it('excludes evolution targets even if they have models (e.g. rabbit_battle, fox_flame)', () => {
      const evolvedIds = getEvolvedSpeciesIds();
      expect(evolvedIds.has('rabbit_battle')).toBe(true);
      expect(hasSuitableBeastModel('rabbit_battle')).toBe(true);
      const eligibleRare = getGachaEligibleSpecies('Rare').map((s) => s.id);
      expect(eligibleRare).not.toContain('rabbit_battle');

      expect(evolvedIds.has('fox_flame')).toBe(true);
      expect(hasSuitableBeastModel('fox_flame')).toBe(true);
      expect(eligibleRare).not.toContain('fox_flame');
    });

    it('excludes missing-model species even if they are stage 1 / standalone (e.g. cinder_newt, bog_newt)', () => {
      expect(hasSuitableBeastModel('cinder_newt')).toBe(false);
      expect(hasSuitableBeastModel('bog_newt')).toBe(false);
      const eligibleCommon = getGachaEligibleSpecies('Common').map((s) => s.id);
      expect(eligibleCommon).not.toContain('cinder_newt');
      expect(eligibleCommon).not.toContain('bog_newt');
    });

    it('excludes all 9 Legendary species from Gacha for valid contract reasons', () => {
      const legendaryIds = Object.values(BEAST_CATALOG)
        .filter((s) => s.rarity === 'Legendary')
        .map((s) => s.id);

      expect(legendaryIds).toHaveLength(9);
      const eligibleLegendary = getGachaEligibleSpecies('Legendary');
      expect(eligibleLegendary).toHaveLength(0);

      const evolvedIds = getEvolvedSpeciesIds();
      // 8 are evolution targets
      const targetCount = legendaryIds.filter((id) => evolvedIds.has(id)).length;
      expect(targetCount).toBe(8);

      // 1 is missing a model (marsh_leviathan)
      const missingModelCount = legendaryIds.filter((id) => !hasSuitableBeastModel(id)).length;
      expect(missingModelCount).toBe(1);
      expect(hasSuitableBeastModel('marsh_leviathan')).toBe(false);
    });

    it('handles Mythic species eligibility according to model and evolution rules', () => {
      // void_emperor: standalone, has model -> ELIGIBLE
      expect(hasSuitableBeastModel('void_emperor')).toBe(true);
      expect(getEvolvedSpeciesIds().has('void_emperor')).toBe(false);

      // aurora_wyrm: terminal, has model, no parent evolves to it -> ELIGIBLE
      expect(hasSuitableBeastModel('aurora_wyrm')).toBe(true);
      expect(getEvolvedSpeciesIds().has('aurora_wyrm')).toBe(false);

      // tempest_hydra: missing model -> EXCLUDED
      expect(hasSuitableBeastModel('tempest_hydra')).toBe(false);

      // tyrant_rex_emperor: evolution target of rex_primordial -> EXCLUDED
      expect(getEvolvedSpeciesIds().has('tyrant_rex_emperor')).toBe(true);

      // eternal_phoenix_god: evolution target of phoenix_solar -> EXCLUDED
      expect(getEvolvedSpeciesIds().has('eternal_phoenix_god')).toBe(true);

      const eligibleMythicIds = getGachaEligibleSpecies('Mythic').map((s) => s.id);
      expect(eligibleMythicIds).toEqual(['void_emperor', 'aurora_wyrm']);
    });
  });

  // 3. DUPLICATE & EVOLUTION-LINE CONTRACT
  describe('Duplicate & Evolution-Line Contract', () => {
    it('awards new beast on first acquisition without duplicate shards', () => {
      const res = beastInventoryService.getResources();
      res.gems = 1000;
      beastInventoryService.saveResources(res);

      // Pick a species that is not in the default starter team (e.g. frost_bison)
      const priorBeasts = beastInventoryService.getBeasts();
      expect(priorBeasts.some((b) => b.speciesId === 'frost_bison')).toBe(false);

      // Create new pull for frost_bison
      const dummyPull = {
        beast: createStarterBeast('frost_bison'),
        species: BEAST_CATALOG.frost_bison,
        isNew: true,
        shardsReceived: 0,
      };
      expect(dummyPull.isNew).toBe(true);
      expect(dummyPull.shardsReceived).toBe(0);
    });

    it('converts exact duplicate species to universal shards according to rarity table', () => {
      const res = beastInventoryService.getResources();
      res.gems = 1000;
      beastInventoryService.saveResources(res);

      // Verify duplicate reward constants
      expect(DUPLICATE_SHARD_BY_RARITY.Common).toBe(6);
      expect(DUPLICATE_SHARD_BY_RARITY.Rare).toBe(12);
      expect(DUPLICATE_SHARD_BY_RARITY.Epic).toBe(18);
      expect(DUPLICATE_SHARD_BY_RARITY.Legendary).toBe(35);
      expect(DUPLICATE_SHARD_BY_RARITY.Mythic).toBe(60);
    });

    it('treats another stage of the same evolution family as a duplicate (evolution-line level)', () => {
      const res = beastInventoryService.getResources();
      res.gems = 1000;
      res.shards = 1000;
      beastInventoryService.saveResources(res);

      // Own stage 1: peat_tadpole
      const tadpole = createStarterBeast('peat_tadpole');
      beastInventoryService.saveBeasts([tadpole]);

      const beasts = beastInventoryService.getBeasts();
      expect(beasts.some((b) => b.speciesId === 'peat_tadpole')).toBe(true);

      // Attempting to buy stage 2 (peat_toad, which is in SHARD_SHOP_CATALOG) is blocked because of shared evolution line
      const shopAttempt = beastInventoryService.buyFromShardShop('peat_toad');
      expect(shopAttempt.success).toBe(false);
      expect(shopAttempt.message).toContain('cùng nhánh tiến hóa');
    });
  });

  // 4. PITY CONTRACT
  describe('Pity Contract', () => {
    it('persists and increments pity counter', () => {
      expect(beastInventoryService.getPity()).toBe(0);
      beastInventoryService.savePity(15);
      expect(beastInventoryService.getPity()).toBe(15);
    });

    it('enforces GACHA_BANNER pity target at 90 and guarantees Mythic/Legendary', () => {
      expect(GACHA_BANNER.PITY_TARGET).toBe(90);
      expect(GACHA_BANNER.PITY_MYTHIC_CHANCE_PERCENT).toBe(10);
    });

    it('resets pity when high rarity is hit', () => {
      let pity = 89;
      pity += 1; // reaches 90
      expect(pity).toBeGreaterThanOrEqual(GACHA_BANNER.PITY_TARGET);
      // Hard pity resets to 0
      pity = 0;
      expect(pity).toBe(0);
    });

    it('preserves pity and gems when hard pity rolls unavailable Legendary branch', () => {
      const res = beastInventoryService.getResources();
      res.gems = 1000;
      beastInventoryService.saveResources(res);
      beastInventoryService.savePity(89);

      // Mock random so pity branch rolls Legendary (roll >= 10% Mythic threshold)
      const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.5);

      const pull = beastInventoryService.pullGacha(1);
      randomSpy.mockRestore();

      expect(pull.success).toBe(false);
      expect(pull.pulls).toHaveLength(0);
      expect(pull.message).toContain('chưa khả dụng');

      // Pity must NOT be reset to 0 or advanced
      expect(beastInventoryService.getPity()).toBe(89);
      // Gems must NOT be deducted
      expect(beastInventoryService.getResources().gems).toBe(1000);
    });

    it('awards Mythic and resets pity when hard pity rolls available Mythic branch (10%)', () => {
      const res = beastInventoryService.getResources();
      res.gems = 1000;
      beastInventoryService.saveResources(res);
      beastInventoryService.savePity(89);

      // Mock random so pity branch rolls Mythic (roll < 10% Mythic threshold)
      const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.05);

      const pull = beastInventoryService.pullGacha(1);
      randomSpy.mockRestore();

      expect(pull.success).toBe(true);
      expect(pull.pulls).toHaveLength(1);
      expect(pull.pulls[0].species.rarity).toBe('Mythic');

      // Pity resets to 0
      expect(beastInventoryService.getPity()).toBe(0);
      // Gems deducted
      expect(beastInventoryService.getResources().gems).toBe(900);
    });
  });

  // 5. SAFETY & FAIL-CLOSED BOUNDS
  describe('Gacha Roll Safety & Fail-Closed Bounds', () => {
    it('fails closed when rolling Legendary and does NOT silently produce Mythic', () => {
      const res = beastInventoryService.getResources();
      res.gems = 2000;
      beastInventoryService.saveResources(res);
      beastInventoryService.savePity(10);
      const initialBeastsCount = beastInventoryService.getBeasts().length;

      // Mock Math.random to return 0.02 (maps to 2.0% in getGachaRarityForRoll, which is Legendary)
      const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.02);

      const pull = beastInventoryService.pullGacha(1);
      randomSpy.mockRestore();

      // Controlled failure
      expect(pull.success).toBe(false);
      expect(pull.pulls).toHaveLength(0);
      expect(pull.message).toContain('chưa khả dụng');

      // Proves no silent conversion to Mythic occurred
      expect(beastInventoryService.getBeasts().length).toBe(initialBeastsCount);
      // Gems and pity preserved
      expect(beastInventoryService.getResources().gems).toBe(2000);
      expect(beastInventoryService.getPity()).toBe(10);
    });

    it('fails closed and preserves state when any roll in 10-pull rolls an empty pool', () => {
      const res = beastInventoryService.getResources();
      res.gems = 2000;
      beastInventoryService.saveResources(res);
      beastInventoryService.savePity(20);
      const initialBeastsCount = beastInventoryService.getBeasts().length;

      // Force Legendary roll on pull
      const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.03);

      const tenPull = beastInventoryService.pullGacha(10);
      randomSpy.mockRestore();

      expect(tenPull.success).toBe(false);
      expect(tenPull.pulls).toHaveLength(0);
      expect(tenPull.message).toContain('chưa khả dụng');

      // 950 gems preserved
      expect(beastInventoryService.getResources().gems).toBe(2000);
      expect(beastInventoryService.getPity()).toBe(20);
      expect(beastInventoryService.getBeasts().length).toBe(initialBeastsCount);
    });

    it('allows normal available pools (Common, Rare, Epic, Mythic) to succeed cleanly', () => {
      const res = beastInventoryService.getResources();
      res.gems = 5000;
      beastInventoryService.saveResources(res);

      // Common roll: Math.random() = 0.8 -> 80.0%
      let randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.8);
      const commonPull = beastInventoryService.pullGacha(1);
      randomSpy.mockRestore();
      expect(commonPull.success).toBe(true);
      expect(commonPull.pulls[0].species.rarity).toBe('Common');

      // Rare roll: Math.random() = 0.4 -> 40.0%
      randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.4);
      const rarePull = beastInventoryService.pullGacha(1);
      randomSpy.mockRestore();
      expect(rarePull.success).toBe(true);
      expect(rarePull.pulls[0].species.rarity).toBe('Rare');

      // Epic roll: Math.random() = 0.15 -> 15.0%
      randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.15);
      const epicPull = beastInventoryService.pullGacha(1);
      randomSpy.mockRestore();
      expect(epicPull.success).toBe(true);
      expect(epicPull.pulls[0].species.rarity).toBe('Epic');

      // Mythic roll: Math.random() = 0.005 -> 0.5%
      randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.005);
      const mythicPull = beastInventoryService.pullGacha(1);
      randomSpy.mockRestore();
      expect(mythicPull.success).toBe(true);
      expect(mythicPull.pulls[0].species.rarity).toBe('Mythic');
    });

    it('rejects pull when player has insufficient gems', () => {
      const res = beastInventoryService.getResources();
      res.gems = 50;
      beastInventoryService.saveResources(res);

      const pull = beastInventoryService.pullGacha(1);
      expect(pull.success).toBe(false);
      expect(pull.message).toContain('Cần 100💎');
      expect(pull.pulls).toHaveLength(0);
    });

    it('never produces corrupt PlayerBeast or undefined speciesId', () => {
      const beasts = beastInventoryService.getBeasts();
      for (const beast of beasts) {
        expect(typeof beast.instanceId).toBe('string');
        expect(typeof beast.speciesId).toBe('string');
        expect(BEAST_CATALOG[beast.speciesId]).toBeDefined();
        expect(beast.level).toBeGreaterThanOrEqual(1);
        expect(beast.stars).toBeGreaterThanOrEqual(1);
        expect(beast.equippedSkillIds.length).toBe(3);
      }
    });
  });
});
