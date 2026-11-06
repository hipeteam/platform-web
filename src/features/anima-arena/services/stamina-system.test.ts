import { describe, it, expect, beforeEach } from 'vitest';
import { beastInventoryService } from './beastInventoryService';

describe('Stamina & Energy Balancing System', () => {
  beforeEach(() => {
    beastInventoryService.resetForTests();
  });

  it('provides default resources with 100/100 stamina', () => {
    const res = beastInventoryService.getResources();
    expect(res.stamina).toBe(100);
    expect(res.maxStamina).toBe(100);
  });

  it('consumes stamina correctly when player launches battles', () => {
    const stageCost = 10;
    const consumeRes = beastInventoryService.consumeStamina(stageCost);
    expect(consumeRes.success).toBe(true);
    expect(consumeRes.currentStamina).toBe(90);

    const updatedRes = beastInventoryService.getResources();
    expect(updatedRes.stamina).toBe(90);
  });

  it('rejects battle launch when stamina is insufficient', () => {
    // Consume down to 5
    beastInventoryService.consumeStamina(95);

    // Try to enter boss stage requiring 15 stamina
    const failRes = beastInventoryService.consumeStamina(15);
    expect(failRes.success).toBe(false);
    expect(failRes.currentStamina).toBe(5);
    expect(failRes.message).toContain('Không đủ thể lực');
  });

  it('allows stamina refill using gems', () => {
    // Drain stamina
    beastInventoryService.consumeStamina(80); // 20 left
    const beforeGems = beastInventoryService.getResources().gems;

    const refillRes = beastInventoryService.buyStaminaWithGems();
    expect(refillRes.success).toBe(true);
    expect(refillRes.currentStamina).toBe(50);

    const afterRes = beastInventoryService.getResources();
    expect(afterRes.gems).toBe(beforeGems - 80);
    expect(afterRes.stamina).toBe(50);
  });

  it('does not overcap stamina above max', () => {
    const full = beastInventoryService.buyStaminaWithGems();
    expect(full.success).toBe(false);
    expect(full.currentStamina).toBe(100);
  });
});
