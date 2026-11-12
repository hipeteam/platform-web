import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CAMPAIGN_STAGES } from '../data/campaignStages';
import {
  DAILY_REPLAY_GEM_LIMIT,
  FIRST_CLEAR_GEMS,
  resolveBattlePayout,
  resolveDailyReplayGemReward,
  resolveStaminaCost,
  evolveGoldCost,
  starUpShardCost,
  PET_GOLD_REWARD,
} from './beastEconomy';
import { beastInventoryService, STORAGE_KEY_DAILY_CHECKIN } from './beastInventoryService';
import { BEAST_CATALOG, GACHA_BANNER, GACHA_RARITY_RATES } from './beastCatalog';

describe('beastEconomy battle payouts', () => {
  it('pays bounded gold for PvE repeats and no currency for AI repeats', () => {
    const replay = resolveBattlePayout({
      mode: 'pve',
      firstClear: false,
      kind: 'boss',
      listedGold: 8000,
      listedGems: 480,
    });
    expect(replay).toEqual({ gold: 250, gems: 0, shards: 0, food: 0, exp: 8 });
    expect(
      resolveBattlePayout({
        mode: 'ai',
        firstClear: false,
        listedGold: 3000,
        listedGems: 260,
      }),
    ).toEqual({ gold: 0, gems: 0, shards: 0, food: 0, exp: 8 });
    expect(
      resolveBattlePayout({
        mode: 'pve',
        firstClear: false,
        kind: 'normal',
        listedGold: 280,
        listedGems: 0,
      }).gold,
    ).toBe(70);
  });

  it('limits repeatable campaign gems to 60 per day', () => {
    expect(resolveDailyReplayGemReward('elite', 0)).toEqual({
      gems: 3,
      earnedToday: 3,
      remainingToday: 57,
      eligible: true,
      limitReached: false,
    });
    expect(resolveDailyReplayGemReward('final', 58)).toEqual({
      gems: 2,
      earnedToday: DAILY_REPLAY_GEM_LIMIT,
      remainingToday: 0,
      eligible: true,
      limitReached: true,
    });
    expect(resolveDailyReplayGemReward('normal', 0)).toMatchObject({
      gems: 1,
      earnedToday: 1,
      remainingToday: 59,
      eligible: true,
      limitReached: false,
    });
  });

  it('rewards gems on normal first-clears', () => {
    const payout = resolveBattlePayout({
      mode: 'pve',
      firstClear: true,
      kind: 'normal',
      listedGold: 280,
      listedGems: FIRST_CLEAR_GEMS.normal,
    });
    expect(payout.gold).toBe(280);
    expect(payout.gems).toBe(5);
    expect(payout.shards).toBe(0);
  });

  it('pays the gem amount written on the stage and never pays gems for AI', () => {
    expect(
      resolveBattlePayout({
        mode: 'pve',
        firstClear: true,
        kind: 'boss',
        listedGold: 2200,
        listedGems: FIRST_CLEAR_GEMS.boss,
      }).gems,
    ).toBe(30);
    expect(
      resolveBattlePayout({
        mode: 'pve',
        firstClear: true,
        kind: 'elite',
        listedGold: 420,
        listedGems: FIRST_CLEAR_GEMS.elite,
      }).gems,
    ).toBe(15);
    expect(
      resolveBattlePayout({
        mode: 'pve',
        firstClear: true,
        kind: 'final',
        listedGold: 8000,
        listedGems: FIRST_CLEAR_GEMS.final,
      }).gems,
    ).toBe(60);
    expect(CAMPAIGN_STAGES.every((stage) => stage.rewardGems === FIRST_CLEAR_GEMS[stage.kind])).toBe(true);
    expect(
      resolveBattlePayout({
        mode: 'ai',
        firstClear: true,
        listedGold: 3000,
        listedGems: 260,
      }).gems,
    ).toBe(0);
    expect(
      resolveBattlePayout({
        mode: 'ai',
        firstClear: true,
        listedGold: 3000,
        listedGems: 0,
      }).gold,
    ).toBe(3000);
    expect(
      resolveBattlePayout({
        mode: 'ai',
        firstClear: true,
        listedGold: 500,
        listedGems: 0,
      }).gold,
    ).toBe(500);
  });

  it('charges 1, 2, and 3 stamina on a bar of 10', () => {
    expect(resolveStaminaCost('pve', 'normal')).toBe(1);
    expect(resolveStaminaCost('pve', 'elite')).toBe(2);
    expect(resolveStaminaCost('pve', 'boss')).toBe(3);
    expect(resolveStaminaCost('pve', 'final')).toBe(3);
    expect(resolveStaminaCost('ai', undefined, 0)).toBe(1);
    expect(resolveStaminaCost('ai', undefined, 3)).toBe(3);
  });

  it('keeps evolve and star-up as sinks, not sources', () => {
    expect(evolveGoldCost(16)).toBe(2880);
    expect(starUpShardCost(3)).toBe(84);
  });

  it('keeps scarce gacha rates and a long pity', () => {
    expect(GACHA_BANNER.PITY_TARGET).toBe(90);
    expect(GACHA_RARITY_RATES.map((tier) => [tier.rarity, tier.ratePercent])).toEqual([
      ['Mythic', 1],
      ['Legendary', 4],
      ['Epic', 15],
      ['Rare', 40],
      ['Common', 40],
    ]);
  });
});

describe('beastInventoryService economy locks', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    beastInventoryService.resetForTests();
  });

  it('claims first-clear payout once and grants 0 gems on AI', () => {
    expect(beastInventoryService.claimFirstClearReward('pve', 0)).toBe(true);
    expect(beastInventoryService.claimFirstClearReward('pve', 0)).toBe(false);
    const first = resolveBattlePayout({
      mode: 'ai',
      firstClear: beastInventoryService.claimFirstClearReward('ai', 0),
      listedGold: 3000,
      listedGems: 260,
    });
    beastInventoryService.applyBattlePayout(first);
    expect(first.gems).toBe(0);
    expect(beastInventoryService.getResources().gems).toBe(400);
    expect(beastInventoryService.claimFirstClearReward('ai', 0)).toBe(false);
  });

  it('caps daily replay gems and resets the allowance at the next UTC day', () => {
    const dayOne = Date.UTC(2026, 2, 18, 12);
    expect(beastInventoryService.claimDailyReplayGemReward('elite', dayOne).gems).toBe(3);
    expect(beastInventoryService.claimDailyReplayGemReward('boss', dayOne).gems).toBe(5);
    expect(beastInventoryService.claimDailyReplayGemReward('final', dayOne).gems).toBe(8);
    // 3 + 5 + 8 = 16. Add 5 * 8 = 40 => 56 gems earned.
    for (let i = 0; i < 5; i++) {
      beastInventoryService.claimDailyReplayGemReward('final', dayOne);
    }
    expect(beastInventoryService.claimDailyReplayGemReward('final', dayOne).gems).toBe(4);
    expect(beastInventoryService.claimDailyReplayGemReward('boss', dayOne)).toMatchObject({
      gems: 0,
      earnedToday: DAILY_REPLAY_GEM_LIMIT,
      limitReached: true,
    });

    const dayTwo = Date.UTC(2026, 2, 19, 0);
    expect(beastInventoryService.getDailyReplayGemProgress(dayTwo).earned).toBe(0);
    expect(beastInventoryService.claimDailyReplayGemReward('elite', dayTwo).gems).toBe(3);
  });

  it('includes daily gem progress in account save snapshots', () => {
    beastInventoryService.claimDailyReplayGemReward('elite');
    const snapshot = beastInventoryService.exportSnapshot();
    expect(snapshot.dailyReplayGems?.earned).toBe(3);

    beastInventoryService.importSnapshot(snapshot);
    expect(beastInventoryService.getDailyReplayGemProgress().earned).toBe(3);
  });

  it('does not grant fake AFK hours on first collect', () => {
    const first = beastInventoryService.collectAfkHabitatRewards();
    expect(first).toEqual({ gold: 0, food: 0, hours: 0 });
  });

  it('pets without gold farm and respects cooldown', () => {
    const beast = beastInventoryService.getBeasts()[0];
    const goldBefore = beastInventoryService.getResources().gold;
    const pet = beastInventoryService.petBeast(beast.instanceId);
    expect(pet.success).toBe(true);
    expect(pet.gold).toBe(PET_GOLD_REWARD);
    expect(beastInventoryService.getResources().gold).toBe(goldBefore);
    const again = beastInventoryService.petBeast(beast.instanceId);
    expect(again.success).toBe(false);
  });

  it('charges evolve gold/shards and star-up via starUpShardCost', () => {
    const beast = beastInventoryService.getBeasts()[0];
    beast.speciesId = 'rabbit_moon';
    beast.level = 15;
    const resources = beastInventoryService.getResources();
    resources.gold = 0;
    beastInventoryService.saveResources(resources);
    const evolve = beastInventoryService.evolveBeast(beast.instanceId);
    expect(evolve.success).toBe(false);
    expect(evolve.message).toMatch(/vàng|mảnh/i);
    expect(starUpShardCost(beast.stars)).toBe(beast.stars * 28);
  });

  it('uses the evolved species rarity after evolution', () => {
    const beast = beastInventoryService.getBeasts()[0];
    beast.speciesId = 'aqua_turtle';
    beast.level = 16;
    beastInventoryService.saveBeasts([beast]);
    const resources = beastInventoryService.getResources();
    resources.gold = 5000;
    resources.shards = 24;
    beastInventoryService.saveResources(resources);

    const result = beastInventoryService.evolveBeast(beast.instanceId);

    expect(result.success).toBe(true);
    expect(result.beast?.speciesId).toBe('tidal_tortoise');
    if (!result.beast) {
      throw new Error('Expected evolution to return the evolved beast');
    }
    expect(BEAST_CATALOG[result.beast.speciesId].rarity).toBe('Rare');
  });

  it('forges a rune into stock and consumes it on equip', () => {
    const goldBefore = beastInventoryService.getResources().gold;
    const forge = beastInventoryService.forgeRune('swift');
    expect(forge.success).toBe(true);
    expect(beastInventoryService.getResources().runeStock?.swift).toBe(1);
    expect(beastInventoryService.getResources().gold).toBeLessThan(goldBefore);
    const beast = beastInventoryService.getBeasts()[0];
    const equipped = beastInventoryService.equipRune(beast.instanceId, 'swift');
    expect(equipped.success).toBe(true);
    expect(equipped.beast?.equippedRune).toBe('swift');
    expect(beastInventoryService.getResources().runeStock?.swift).toBe(0);
  });

  it('handles daily check-in rewards and streak progression', () => {
    beastInventoryService.resetForTests();
    const day1 = Date.UTC(2026, 2, 20, 8, 0, 0);
    const statusBefore = beastInventoryService.getDailyCheckInStatus(day1);
    expect(statusBefore.canClaim).toBe(true);
    expect(statusBefore.currentDay).toBe(1);

    const gemsBefore = beastInventoryService.getResources().gems;
    const claim1 = beastInventoryService.claimDailyCheckIn(day1);
    expect(claim1.success).toBe(true);
    expect(claim1.reward?.day).toBe(1);
    expect(claim1.reward?.gems).toBe(30);
    expect(beastInventoryService.getResources().gems).toBe(gemsBefore + 30);

    // Second claim on same day is rejected
    const claimSameDay = beastInventoryService.claimDailyCheckIn(day1);
    expect(claimSameDay.success).toBe(false);

    // Day 2 (consecutive -> streak 2)
    const day2 = Date.UTC(2026, 2, 21, 9, 0, 0);
    const statusDay2 = beastInventoryService.getDailyCheckInStatus(day2);
    expect(statusDay2.canClaim).toBe(true);
    expect(statusDay2.currentDay).toBe(2);

    const claim2 = beastInventoryService.claimDailyCheckIn(day2);
    expect(claim2.success).toBe(true);
    expect(claim2.reward?.day).toBe(2);
    expect(claim2.reward?.gems).toBe(40);
    expect(claim2.status.streak).toBe(2);

    // Snapshot includes check-in state
    const snapshot = beastInventoryService.exportSnapshot();
    expect(snapshot.dailyCheckIn?.claimedDays).toBe(2);
    expect(snapshot.dailyCheckIn?.streak).toBe(2);
  });

  it('re-reads persisted daily check-in state before awarding a claim', () => {
    const values = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
      clear: () => values.clear(),
    });
    beastInventoryService.resetForTests();
    const now = Date.UTC(2026, 2, 20, 8, 0, 0);
    beastInventoryService.getDailyCheckInStatus(now);

    localStorage.setItem(
      `${STORAGE_KEY_DAILY_CHECKIN}::guest`,
      JSON.stringify({
        lastDate: '2026-03-20',
        claimedDays: 1,
        streak: 1,
        totalClaimed: 1,
      }),
    );

    const gemsBefore = beastInventoryService.getResources().gems;
    const claim = beastInventoryService.claimDailyCheckIn(now);

    expect(claim.success).toBe(false);
    expect(beastInventoryService.getResources().gems).toBe(gemsBefore);
  });
});
