import { afterEach, describe, it, expect, beforeEach, vi } from 'vitest';
import { factionArmoryService, ARMORY_CATALOG } from './factionArmoryService';

describe('factionArmoryService', () => {
  beforeEach(() => {
    factionArmoryService.resetForTesting();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('initializes with default gold, starter items, weapon, accessory, and 3 equipped slots', () => {
    const profile = factionArmoryService.getProfile();
    expect(profile.gold).toBe(1000);
    expect(profile.equippedSlots).toHaveLength(3);
    expect(profile.equippedWeapon).toBe('weapon_sword');
    expect(profile.equippedAccessory).toBe('acc_boots');
    expect(profile.inventory['medkit_combat']).toBe(3);
    expect(profile.inventory['weapon_sword']).toBe(1);
    expect(profile.inventory['acc_boots']).toBe(1);
  });

  it('allows buying items within budget', () => {
    const res = factionArmoryService.buyItem('spike_trap_kit', 1);
    expect(res.success).toBe(true);
    expect(res.nextProfile.gold).toBe(850);
    expect(res.nextProfile.inventory['spike_trap_kit']).toBe(1);
  });

  it('rejects purchase when gold is insufficient', () => {
    // Deplete gold
    const profile = factionArmoryService.getProfile();
    profile.gold = 50;
    factionArmoryService.saveProfile(profile);

    const res = factionArmoryService.buyItem('explosive_bomb', 1);
    expect(res.success).toBe(false);
    expect(res.message).toContain('Không đủ vàng');
  });

  it('equips item into specific loadout slot and rejects unowned items', () => {
    const resReject = factionArmoryService.equipSlot(0, 'explosive_bomb');
    expect(resReject.success).toBe(false);

    // Buy bomb first
    factionArmoryService.buyItem('explosive_bomb', 1);
    const resEquip = factionArmoryService.equipSlot(0, 'explosive_bomb');
    expect(resEquip.success).toBe(true);
    expect(resEquip.nextProfile.equippedSlots[0]).toBe('explosive_bomb');
  });

  it('equips and unequips primary weapons', () => {
    // Buy heavy crossbow
    const buyRes = factionArmoryService.buyItem('weapon_crossbow', 1);
    expect(buyRes.success).toBe(true);

    const equipRes = factionArmoryService.equipWeapon('weapon_crossbow');
    expect(equipRes.success).toBe(true);
    expect(equipRes.nextProfile.equippedWeapon).toBe('weapon_crossbow');

    // Unequip weapon
    const unequipRes = factionArmoryService.equipWeapon(null);
    expect(unequipRes.success).toBe(true);
    expect(unequipRes.nextProfile.equippedWeapon).toBeNull();
  });

  it('equips and unequips passive accessories', () => {
    // Buy spiked carapace
    const buyRes = factionArmoryService.buyItem('acc_spikes', 1);
    expect(buyRes.success).toBe(true);

    const equipRes = factionArmoryService.equipAccessory('acc_spikes');
    expect(equipRes.success).toBe(true);
    expect(equipRes.nextProfile.equippedAccessory).toBe('acc_spikes');

    // Unequip accessory
    const unequipRes = factionArmoryService.equipAccessory(null);
    expect(unequipRes.success).toBe(true);
    expect(unequipRes.nextProfile.equippedAccessory).toBeNull();
  });

  it('claims the daily bonus once per local browser day and persists the claim date', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 4, 12, 12));
    const res = factionArmoryService.claimBonus();
    expect(res.success).toBe(true);
    expect(res.nextProfile.gold).toBe(1500);
    expect(res.nextProfile.lastDailyBonusClaimDate).toBe('2026-05-12');
    expect(factionArmoryService.canClaimDailyBonus(res.nextProfile)).toBe(false);

    const duplicateClaim = factionArmoryService.claimBonus();
    expect(duplicateClaim.success).toBe(false);
    expect(duplicateClaim.nextProfile.gold).toBe(1500);
    expect(duplicateClaim.message).toContain('hôm nay');
    expect(factionArmoryService.getProfile().lastDailyBonusClaimDate).toBe('2026-05-12');

    vi.setSystemTime(new Date(2026, 4, 13, 12));
    expect(factionArmoryService.canClaimDailyBonus(factionArmoryService.getProfile())).toBe(true);
    expect(factionArmoryService.claimBonus().nextProfile.gold).toBe(2000);
  });

  it('awards match rewards for win and loss', () => {
    const initial = factionArmoryService.getProfile().gold;
    const winRes = factionArmoryService.addMatchReward(true);
    expect(winRes.goldEarned).toBe(250);
    expect(winRes.nextProfile.gold).toBe(initial + 250);
    expect(winRes.nextProfile.totalMatchesPlayed).toBe(1);

    const loseRes = factionArmoryService.addMatchReward(false);
    expect(loseRes.goldEarned).toBe(100);
    expect(loseRes.nextProfile.gold).toBe(initial + 350);
    expect(loseRes.nextProfile.totalMatchesPlayed).toBe(2);
  });

  it('has valid catalog items with defined attributes and categories', () => {
    expect(ARMORY_CATALOG.length).toBeGreaterThanOrEqual(8);
    const categories = new Set(ARMORY_CATALOG.map((item) => item.category));
    expect(categories.has('weapon')).toBe(true);
    expect(categories.has('accessory')).toBe(true);
    expect(categories.has('medical')).toBe(true);
    expect(categories.has('tactical')).toBe(true);

    for (const item of ARMORY_CATALOG) {
      expect(item.id).toBeTruthy();
      expect(item.nameVi).toBeTruthy();
      expect(item.costGold).toBeGreaterThan(0);
      expect(item.iconUrl).toBeTruthy();
      expect(item.actionType).toBeTruthy();
    }
  });
});
