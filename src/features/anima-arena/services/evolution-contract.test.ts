import { describe, it, expect, beforeEach } from 'vitest';
import {
  BEAST_CATALOG,
  getEvolvedSpeciesIds,
} from './beastCatalog';
import {
  beastInventoryService,
  createStarterBeast,
  getEvolutionLine,
} from './beastInventoryService';
import {
  EVOLVE_SHARD_COST,
  evolveGoldCost,
  evolveShardCost,
} from './beastEconomy';
import { resolveBeastModelUrl, hasSuitableBeastModel } from './beastModelCatalog';
import type { BeastRarity, PlayerBeast } from '../types/beast.types';

describe('Phase 4B-3 Evolution & Progression Contract Audit', () => {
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

  // STEP 2 & 3: EVOLUTION SOURCES, TARGETS & CHAINS
  describe('Evolution Sources, Targets & Chains Integrity', () => {
    const allSpecies = Object.values(BEAST_CATALOG);
    const sources = allSpecies.filter((s) => Boolean(s.evolvesTo));
    const targetIds = new Set(sources.map((s) => s.evolvesTo as string));
    const targetList = sources.map((s) => s.evolvesTo as string);

    it('has exactly 31 evolution sources and 31 unique evolution targets', () => {
      expect(allSpecies.length).toBe(122);
      expect(sources.length).toBe(31);
      expect(targetIds.size).toBe(31);
      expect(targetList.length).toBe(31); // All targets are unique (no 2 sources evolve into the same target)
    });

    it('every evolution source and target exists in BEAST_CATALOG without self-reference', () => {
      for (const s of sources) {
        expect(BEAST_CATALOG[s.id]).toBeDefined();
        expect(s.evolvesTo).toBeDefined();
        const target = BEAST_CATALOG[s.evolvesTo!];
        expect(target).toBeDefined();
        expect(s.id).not.toBe(s.evolvesTo); // Source and target are never identical
      }
    });

    it('partitions exactly into 18 base, 13 intermediate, 18 terminal, and 73 standalone species', () => {
      const sourceIds = new Set(sources.map((s) => s.id));
      const evolvedTargetIds = getEvolvedSpeciesIds();

      const baseSpecies = allSpecies.filter((s) => sourceIds.has(s.id) && !evolvedTargetIds.has(s.id));
      const intermediateSpecies = allSpecies.filter((s) => sourceIds.has(s.id) && evolvedTargetIds.has(s.id));
      const terminalSpecies = allSpecies.filter((s) => !sourceIds.has(s.id) && evolvedTargetIds.has(s.id));
      const standaloneSpecies = allSpecies.filter((s) => !sourceIds.has(s.id) && !evolvedTargetIds.has(s.id));

      expect(baseSpecies.length).toBe(18);
      expect(intermediateSpecies.length).toBe(13);
      expect(terminalSpecies.length).toBe(18);
      expect(standaloneSpecies.length).toBe(73);
      expect(baseSpecies.length + intermediateSpecies.length + terminalSpecies.length + standaloneSpecies.length).toBe(122);
    });

    it('has 0 cycles and 0 broken chains across all 18 families', () => {
      const sourceIds = new Set(sources.map((s) => s.id));
      const evolvedTargetIds = getEvolvedSpeciesIds();
      const baseSpecies = allSpecies.filter((s) => sourceIds.has(s.id) && !evolvedTargetIds.has(s.id));

      expect(baseSpecies.length).toBe(18);

      for (const base of baseSpecies) {
        const visited = new Set<string>();
        let current = base;
        visited.add(current.id);

        while (current.evolvesTo) {
          const nextId = current.evolvesTo;
          expect(visited.has(nextId)).toBe(false); // No cycle
          visited.add(nextId);
          const nextSpecies = BEAST_CATALOG[nextId];
          expect(nextSpecies).toBeDefined(); // No broken chain
          current = nextSpecies;
        }

        // Terminal reached
        expect(current.evolvesTo).toBeUndefined();
        // Chain length is either 2 (base -> terminal) or 3 (base -> intermediate -> terminal)
        expect(visited.size === 2 || visited.size === 3).toBe(true);
      }
    });

    it('audits model availability across all 31 evolution transitions', () => {
      const transitionsWithMissingTargetModel: { source: string; target: string }[] = [];
      const rows: string[] = [];

      for (let i = 0; i < sources.length; i += 1) {
        const s = sources[i];
        const targetId = s.evolvesTo!;
        const target = BEAST_CATALOG[targetId];
        const reqLvl = s.evolveLevel || 16;
        const gold = evolveGoldCost(reqLvl);
        const shards = evolveShardCost(s.rarity);
        const sModel = hasSuitableBeastModel(s.id) ? 'Yes' : 'NO';
        const tModel = hasSuitableBeastModel(targetId) ? 'Yes' : 'NO';
        rows.push(
          `| ${i + 1} | \`${s.id}\` | \`${targetId}\` | ${s.rarity} | ${target.rarity} | Lv.${reqLvl} (${gold.toLocaleString('en-US')} Gold, ${shards} Shards) | Source: ${sModel} / Target: ${tModel} |`,
        );

        if (!hasSuitableBeastModel(targetId)) {
          transitionsWithMissingTargetModel.push({ source: s.id, target: targetId });
        }
      }

      console.log('\n=== 31 EVOLUTION TRANSITIONS TABLE ===\n' + rows.join('\n') + '\n======================================\n');

      // Following Phase 4D-1 gaia_titan mapping fix, exactly 2 evolution targets lack 3D models: leviathan_cannon, thunder_monarch
      expect(transitionsWithMissingTargetModel).toHaveLength(2);
      expect(transitionsWithMissingTargetModel.map((t) => t.target).sort()).toEqual([
        'leviathan_cannon',
        'thunder_monarch',
      ]);
    });
  });

  // STEP 4: EVOLUTION IDENTITY & PRESERVATION
  describe('Evolution Identity & Preservation Contract', () => {
    it('preserves immutable instanceId while updating speciesId and stats', () => {
      const beast = createStarterBeast('seed_sprout');
      beast.level = 16;
      beast.xp = 150;
      beast.stars = 3;
      beast.bond = 40;
      beast.isShiny = true;
      beast.variant = 'shiny';
      beast.equippedRune = 'vitality';
      const originalInstanceId = beast.instanceId;

      beastInventoryService.saveBeasts([beast]);
      const res = beastInventoryService.getResources();
      res.gold = 50000;
      res.shards = 1000;
      beastInventoryService.saveResources(res);

      const evolveResult = beastInventoryService.evolveBeast(originalInstanceId);
      expect(evolveResult.success).toBe(true);
      expect(evolveResult.beast).toBeDefined();

      const evolved = evolveResult.beast!;
      // Identity
      expect(evolved.instanceId).toBe(originalInstanceId); // Preserved
      expect(evolved.speciesId).toBe('bloom_beast'); // Updated
      expect(evolved.speciesId).not.toBe('seed_sprout');

      // Progression preserved
      expect(evolved.level).toBe(16);
      expect(evolved.xp).toBe(150);
      expect(evolved.stars).toBe(3);
      expect(evolved.bond).toBe(40);
      expect(evolved.isShiny).toBe(true);
      expect(evolved.variant).toBe('shiny');
      expect(evolved.equippedRune).toBe('vitality');

      // Updated fields
      expect(evolved.nickname).toBe(BEAST_CATALOG.bloom_beast.name);
      expect(evolved.equippedSkillIds).toEqual(BEAST_CATALOG.bloom_beast.skills.map((s) => s.id));
      expect(evolved.currentHp).toBeGreaterThan(0);
    });

    it('preserves custom user nickname if previously customized', () => {
      const beast = createStarterBeast('seed_sprout');
      beast.level = 16;
      beast.nickname = 'Bé Mầm Dễ Thương'; // Custom nickname
      beastInventoryService.saveBeasts([beast]);

      const res = beastInventoryService.getResources();
      res.gold = 50000;
      res.shards = 1000;
      beastInventoryService.saveResources(res);

      const evolveResult = beastInventoryService.evolveBeast(beast.instanceId);
      expect(evolveResult.success).toBe(true);
      expect(evolveResult.beast?.nickname).toBe('Bé Mầm Dễ Thương'); // Custom nickname preserved!
    });
  });

  // STEP 5 & 6: ATOMICITY OF FAILED EVOLUTION & RESOURCE CONSUMPTION
  describe('Failed Evolution Atomicity & Resource Economy', () => {
    it('fails atomically when level requirement is not met', () => {
      const beast = createStarterBeast('seed_sprout');
      beast.level = 5; // requires 16
      beastInventoryService.saveBeasts([beast]);

      const res = beastInventoryService.getResources();
      res.gold = 10000;
      res.shards = 100;
      beastInventoryService.saveResources(res);

      const result = beastInventoryService.evolveBeast(beast.instanceId);
      expect(result.success).toBe(false);
      expect(result.message).toContain('Cần Lv.16');

      // State is completely unmutated
      const reloadedBeasts = beastInventoryService.getBeasts();
      expect(reloadedBeasts[0].speciesId).toBe('seed_sprout');
      expect(reloadedBeasts[0].level).toBe(5);

      const reloadedRes = beastInventoryService.getResources();
      expect(reloadedRes.gold).toBe(10000); // 0 gold deducted
      expect(reloadedRes.shards).toBe(100); // 0 shards deducted
    });

    it('fails atomically when gold is insufficient', () => {
      const beast = createStarterBeast('seed_sprout');
      beast.level = 16;
      beastInventoryService.saveBeasts([beast]);

      const res = beastInventoryService.getResources();
      res.gold = 500; // requires 16 * 180 = 2880
      res.shards = 100;
      beastInventoryService.saveResources(res);

      const result = beastInventoryService.evolveBeast(beast.instanceId);
      expect(result.success).toBe(false);
      expect(result.message).toContain('vàng');

      const reloadedRes = beastInventoryService.getResources();
      expect(reloadedRes.gold).toBe(500);
      expect(reloadedRes.shards).toBe(100);
      expect(beastInventoryService.getBeasts()[0].speciesId).toBe('seed_sprout');
    });

    it('fails atomically when shards are insufficient', () => {
      const beast = createStarterBeast('seed_sprout');
      beast.level = 16;
      beastInventoryService.saveBeasts([beast]);

      const res = beastInventoryService.getResources();
      res.gold = 10000;
      res.shards = 2; // Common requires 10 shards
      beastInventoryService.saveResources(res);

      const result = beastInventoryService.evolveBeast(beast.instanceId);
      expect(result.success).toBe(false);
      expect(result.message).toContain('mảnh');

      const reloadedRes = beastInventoryService.getResources();
      expect(reloadedRes.gold).toBe(10000);
      expect(reloadedRes.shards).toBe(2);
      expect(beastInventoryService.getBeasts()[0].speciesId).toBe('seed_sprout');
    });

    it('correctly calculates and deducts gold and shard cost based on source rarity', () => {
      const beast = createStarterBeast('seed_sprout');
      beast.level = 16;
      beastInventoryService.saveBeasts([beast]);

      const reqLevel = BEAST_CATALOG.seed_sprout.evolveLevel || 16;
      const expectedGold = evolveGoldCost(reqLevel);
      const expectedShards = evolveShardCost(BEAST_CATALOG.seed_sprout.rarity);

      expect(expectedGold).toBe(16 * 180); // 2880
      expect(expectedShards).toBe(EVOLVE_SHARD_COST.Common); // 10

      const res = beastInventoryService.getResources();
      res.gold = 5000;
      res.shards = 50;
      beastInventoryService.saveResources(res);

      const result = beastInventoryService.evolveBeast(beast.instanceId);
      expect(result.success).toBe(true);

      const afterRes = beastInventoryService.getResources();
      expect(afterRes.gold).toBe(5000 - 2880);
      expect(afterRes.shards).toBe(50 - 10);
    });
  });

  // STEP 7: MISSING-MODEL EVOLUTION TARGETS BEHAVIOR
  describe('Missing-Model Evolution Targets Contract', () => {
    it('evolution into leviathan_cannon succeeds in inventory but resolves model to null', () => {
      const beast = createStarterBeast('tidal_tortoise');
      beast.level = 36;
      beastInventoryService.saveBeasts([beast]);

      const res = beastInventoryService.getResources();
      res.gold = 50000;
      res.shards = 1000;
      beastInventoryService.saveResources(res);

      const result = beastInventoryService.evolveBeast(beast.instanceId);
      expect(result.success).toBe(true);
      expect(result.beast?.speciesId).toBe('leviathan_cannon');

      // Model resolution check
      expect(resolveBeastModelUrl('leviathan_cannon')).toBeNull();
      expect(hasSuitableBeastModel('leviathan_cannon')).toBe(false);
    });

    it('evolution into gaia_titan succeeds and now resolves model to gaia-titan.glb (Phase 4D-1)', () => {
      const beast = createStarterBeast('bloom_beast');
      beast.level = 36;
      beastInventoryService.saveBeasts([beast]);

      const res = beastInventoryService.getResources();
      res.gold = 50000;
      res.shards = 1000;
      beastInventoryService.saveResources(res);

      const result = beastInventoryService.evolveBeast(beast.instanceId);
      expect(result.success).toBe(true);
      expect(result.beast?.speciesId).toBe('gaia_titan');

      // Model resolution check (fixed in Phase 4D-1)
      expect(resolveBeastModelUrl('gaia_titan')).toBe('/assets/models/beasts/gaia-titan.glb');
      expect(hasSuitableBeastModel('gaia_titan')).toBe(true);
    });

    it('evolution into thunder_monarch succeeds in inventory but resolves model to null', () => {
      const beast = createStarterBeast('spark_rodent');
      beast.level = 30;
      beastInventoryService.saveBeasts([beast]);

      const res = beastInventoryService.getResources();
      res.gold = 50000;
      res.shards = 1000;
      beastInventoryService.saveResources(res);

      const result = beastInventoryService.evolveBeast(beast.instanceId);
      expect(result.success).toBe(true);
      expect(result.beast?.speciesId).toBe('thunder_monarch');

      // Model resolution check
      expect(resolveBeastModelUrl('thunder_monarch')).toBeNull();
      expect(hasSuitableBeastModel('thunder_monarch')).toBe(false);
    });
  });

  // STEP 8: SKILL TRANSITION
  describe('Skill Transition Contract', () => {
    it('equipped skills are updated to evolved species skills and all skills are valid', () => {
      for (const species of Object.values(BEAST_CATALOG)) {
        if (!species.evolvesTo) continue;
        const target = BEAST_CATALOG[species.evolvesTo];
        expect(target).toBeDefined();
        expect(target.skills).toBeDefined();
        expect(target.skills.length).toBe(3);

        for (const skill of target.skills) {
          expect(skill.id).toBeTruthy();
          expect(skill.name).toBeTruthy();
          expect(skill.element).toBeTruthy();
          expect(typeof skill.power).toBe('number');
        }
      }
    });
  });

  // STEP 9: INVENTORY & PERSISTENCE
  describe('Inventory & Persistence Contract', () => {
    it('persists evolution state across save and reload cycles', () => {
      const beast = createStarterBeast('aqua_turtle');
      beast.level = 16;
      const initialInstanceId = beast.instanceId;
      beastInventoryService.saveBeasts([beast]);

      const res = beastInventoryService.getResources();
      res.gold = 50000;
      res.shards = 1000;
      beastInventoryService.saveResources(res);

      const result = beastInventoryService.evolveBeast(initialInstanceId);
      expect(result.success).toBe(true);

      // Simulate full reload from localStorage
      const reloadedBeasts = beastInventoryService.getBeasts();
      expect(reloadedBeasts).toHaveLength(1);
      expect(reloadedBeasts[0].instanceId).toBe(initialInstanceId);
      expect(reloadedBeasts[0].speciesId).toBe('tidal_tortoise');
    });
  });

  // STEP 10: EVOLUTION-LINE CONSISTENCY
  describe('Evolution-Line Duplicate Consistency', () => {
    it('returns identical evolution line regardless of which member is queried', () => {
      // 3-stage family: rex_hatchling -> rex_primordial -> tyrant_rex_emperor
      const line1 = getEvolutionLine('rex_hatchling');
      const line2 = getEvolutionLine('rex_primordial');
      const line3 = getEvolutionLine('tyrant_rex_emperor');

      expect(line1).toEqual(['rex_hatchling', 'rex_primordial', 'tyrant_rex_emperor']);
      expect(line2).toEqual(line1);
      expect(line3).toEqual(line1);

      // 3-stage family: aqua_turtle -> tidal_tortoise -> leviathan_cannon
      const turtleLine = getEvolutionLine('aqua_turtle');
      const tortoiseLine = getEvolutionLine('tidal_tortoise');
      const cannonLine = getEvolutionLine('leviathan_cannon');

      expect(turtleLine).toEqual(['aqua_turtle', 'tidal_tortoise', 'leviathan_cannon']);
      expect(tortoiseLine).toEqual(turtleLine);
      expect(cannonLine).toEqual(turtleLine);

      // 2-stage family: rabbit_moon -> rabbit_battle
      const rabbit1 = getEvolutionLine('rabbit_moon');
      const rabbit2 = getEvolutionLine('rabbit_battle');
      expect(rabbit1).toEqual(['rabbit_moon', 'rabbit_battle']);
      expect(rabbit2).toEqual(rabbit1);

      // Standalone species: e.g. ember_lizard & void_emperor
      expect(getEvolutionLine('ember_lizard')).toEqual(['ember_lizard']);
      expect(getEvolutionLine('void_emperor')).toEqual(['void_emperor']);
    });
  });

  // STEP 11: TERMINAL SPECIES
  describe('Terminal Species Contract', () => {
    it('all 18 terminal species reject further evolution attempts safely', () => {
      const sources = Object.values(BEAST_CATALOG).filter((s) => Boolean(s.evolvesTo));
      const sourceIds = new Set(sources.map((s) => s.id));
      const evolvedTargetIds = getEvolvedSpeciesIds();
      const terminalSpecies = Object.values(BEAST_CATALOG).filter((s) => !sourceIds.has(s.id) && evolvedTargetIds.has(s.id));

      expect(terminalSpecies).toHaveLength(18);

      for (const terminal of terminalSpecies) {
        expect(terminal.evolvesTo).toBeUndefined();

        const beast = createStarterBeast(terminal.id);
        beast.level = 50;
        beastInventoryService.saveBeasts([beast]);

        const res = beastInventoryService.getResources();
        res.gold = 999999;
        res.shards = 999999;
        beastInventoryService.saveResources(res);

        const result = beastInventoryService.evolveBeast(beast.instanceId);
        expect(result.success).toBe(false);
        expect(result.message).toBe('Đã tiến hóa tối đa.');

        // Verify resources are untouched
        const afterRes = beastInventoryService.getResources();
        expect(afterRes.gold).toBe(999999);
        expect(afterRes.shards).toBe(999999);
      }
    });
  });
});
