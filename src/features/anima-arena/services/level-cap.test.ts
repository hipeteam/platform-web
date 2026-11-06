import { describe, it, expect, beforeEach } from 'vitest';
import { beastInventoryService, MAX_BEAST_LEVEL, createStarterBeast } from './beastInventoryService';

describe('Level Cap & Level Squish Compensation System', () => {
  beforeEach(() => {
    beastInventoryService.resetForTests();
  });

  it('caps max beast level at MAX_BEAST_LEVEL (65)', () => {
    expect(MAX_BEAST_LEVEL).toBe(65);
    const starter = createStarterBeast('ember_lizard', 'Hỏa Thần');
    starter.level = 65;
    beastInventoryService.saveBeasts([starter]);

    // Attempting to train or add EXP when already at level 65 should not exceed 65
    const trainRes = beastInventoryService.trainBeast(starter.instanceId);
    expect(trainRes.success).toBe(false);
    expect(trainRes.message).toContain('trần cấp độ tối đa');

    const expRes = beastInventoryService.addExpToBeast(starter.instanceId, 999999);
    expect(expRes.beast?.level).toBe(65);
    expect(expRes.levelsGained).toBe(0);
  });

  it('automatically detects over-leveled beasts, squishes to 65 and grants compensation gifts', () => {
    const overleveledBeast1 = createStarterBeast('ember_lizard', 'Hỏa Tích Cũ');
    overleveledBeast1.level = 80; // 15 levels over cap

    const overleveledBeast2 = createStarterBeast('aqua_turtle', 'Thủy Quy Cũ');
    overleveledBeast2.level = 70; // 5 levels over cap

    const normalBeast = createStarterBeast('rabbit_moon', 'Tiểu Thố');
    normalBeast.level = 30; // within cap

    beastInventoryService.saveBeasts([overleveledBeast1, overleveledBeast2, normalBeast]);

    const initialRes = beastInventoryService.getResources();

    // Run squish migration
    const result = beastInventoryService.checkAndApplyLevelSquish();

    expect(result.migrated).toBe(true);
    expect(result.totalReducedLevels).toBe(20); // 15 + 5
    expect(result.compensation.gems).toBe(20 * 25); // 500 gems
    expect(result.compensation.gold).toBe(20 * 1200); // 24,000 gold
    expect(result.compensation.shards).toBe(20 * 6); // 120 shards

    // Beasts should now be capped at 65
    const updatedBeasts = beastInventoryService.getBeasts();
    const b1 = updatedBeasts.find((b) => b.instanceId === overleveledBeast1.instanceId);
    const b2 = updatedBeasts.find((b) => b.instanceId === overleveledBeast2.instanceId);
    const b3 = updatedBeasts.find((b) => b.instanceId === normalBeast.instanceId);

    expect(b1?.level).toBe(65);
    expect(b2?.level).toBe(65);
    expect(b3?.level).toBe(30);

    // Resources should be incremented with compensation
    const afterRes = beastInventoryService.getResources();
    expect(afterRes.gems).toBe(initialRes.gems + 500);
    expect(afterRes.gold).toBe(initialRes.gold + 24000);
    expect(afterRes.shards).toBe(initialRes.shards + 120);

    // Second check should not duplicate rewards
    const secondCheck = beastInventoryService.checkAndApplyLevelSquish();
    expect(secondCheck.migrated).toBe(false);
    expect(secondCheck.totalReducedLevels).toBe(0);
  });

  it('resets all existing player beasts to Level 1 and grants fair reset compensation', () => {
    const beast1 = createStarterBeast('ember_lizard', 'Hỏa Tích Lv 40');
    beast1.level = 40;
    beast1.xp = 350;

    const beast2 = createStarterBeast('aqua_turtle', 'Thủy Quy Lv 25');
    beast2.level = 25;
    beast2.xp = 120;

    const beast3 = createStarterBeast('rabbit_moon', 'Thỏ Trắng Lv 1');
    beast3.level = 1;
    beast3.xp = 0;

    beastInventoryService.saveBeasts([beast1, beast2, beast3]);

    const initialRes = beastInventoryService.getResources();

    // Run Level 1 Hard Reset migration
    const resetResult = beastInventoryService.checkAndApplyLevelResetLv1();

    expect(resetResult.migrated).toBe(true);
    // (40 - 1) + (25 - 1) = 39 + 24 = 63
    expect(resetResult.totalReducedLevels).toBe(63);
    expect(resetResult.compensation.gems).toBe(63 * 20);
    expect(resetResult.compensation.gold).toBe(63 * 1000);
    expect(resetResult.compensation.shards).toBe(63 * 5);

    // All beasts must be reset to level 1 and xp 0
    const beasts = beastInventoryService.getBeasts();
    expect(beasts[0].level).toBe(1);
    expect(beasts[0].xp).toBe(0);
    expect(beasts[1].level).toBe(1);
    expect(beasts[1].xp).toBe(0);
    expect(beasts[2].level).toBe(1);
    expect(beasts[2].xp).toBe(0);

    // Resources updated
    const updatedRes = beastInventoryService.getResources();
    expect(updatedRes.gems).toBe(initialRes.gems + 63 * 20);
    expect(updatedRes.gold).toBe(initialRes.gold + 63 * 1000);

    // Second run should be a no-op
    const secondRun = beastInventoryService.checkAndApplyLevelResetLv1();
    expect(secondRun.migrated).toBe(false);
    expect(secondRun.totalReducedLevels).toBe(0);
  });
});
