import { describe, it, expect, beforeEach } from 'vitest';
import { STAMINA_COST, STAMINA_GEM_PACK } from './beastEconomy';
import { beastInventoryService } from './beastInventoryService';

describe('Stamina & Energy Balancing System', () => {
  beforeEach(() => {
    beastInventoryService.resetForTests();
  });

  it('provides default resources with 10/10 stamina', () => {
    const res = beastInventoryService.getResources();
    expect(res.stamina).toBe(10);
    expect(res.maxStamina).toBe(10);
  });

  it('consumes stamina correctly when player launches battles', () => {
    const consumeRes = beastInventoryService.consumeStamina(STAMINA_COST.normal);
    expect(consumeRes.success).toBe(true);
    expect(consumeRes.currentStamina).toBe(9);

    const updatedRes = beastInventoryService.getResources();
    expect(updatedRes.stamina).toBe(9);
  });

  it('rejects battle launch when stamina is insufficient', () => {
    beastInventoryService.consumeStamina(8);

    const failRes = beastInventoryService.consumeStamina(STAMINA_COST.boss);
    expect(failRes.success).toBe(false);
    expect(failRes.currentStamina).toBe(2);
    expect(failRes.message).toContain('Không đủ thể lực');
  });

  it('allows stamina refill using gems', () => {
    beastInventoryService.consumeStamina(4);
    const beforeGems = beastInventoryService.getResources().gems;

    const refillRes = beastInventoryService.buyStaminaWithGems();
    expect(refillRes.success).toBe(true);
    expect(refillRes.currentStamina).toBe(9);

    const afterRes = beastInventoryService.getResources();
    expect(afterRes.gems).toBe(beforeGems - STAMINA_GEM_PACK.gems);
    expect(afterRes.stamina).toBe(9);
  });

  it('does not overcap stamina above max', () => {
    const full = beastInventoryService.buyStaminaWithGems();
    expect(full.success).toBe(false);
    expect(full.currentStamina).toBe(10);
  });

  it('clamps a saved bar of 100 down to the new cap', () => {
    const resources = beastInventoryService.getResources();
    beastInventoryService.saveResources({ ...resources, stamina: 100, maxStamina: 100 });
    expect(beastInventoryService.getResources().stamina).toBe(10);
    expect(beastInventoryService.getResources().maxStamina).toBe(10);
  });
});
