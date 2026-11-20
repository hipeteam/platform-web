import { describe, expect, it } from 'vitest';
import {
  addProgressionXp,
  BATTLE_PASS_MAX_TIER,
  claimChallengeReward,
  createDefaultProgression,
  purchaseCosmetic,
  tierForXp,
  XP_PER_TIER,
} from '../lib/bonkimalsProgression';

describe('Bonkimals Phase 7 Progression & Shop', () => {
  it('caps battle pass tier at 100', () => {
    expect(tierForXp(0)).toBe(0);
    expect(tierForXp(XP_PER_TIER * 5)).toBe(5);
    expect(tierForXp(XP_PER_TIER * 250)).toBe(BATTLE_PASS_MAX_TIER);

    const state = addProgressionXp(createDefaultProgression(), 999_999);
    expect(tierForXp(state.xp)).toBe(BATTLE_PASS_MAX_TIER);
  });

  it('claims completed challenge rewards once and prevents double-claim', () => {
    const initial = createDefaultProgression();
    const afterClaim = claimChallengeReward(initial, 'daily_ko_3');
    expect(afterClaim.xp).toBe(initial.xp + 400);
    expect(afterClaim.cookies).toBe(initial.cookies + 150);
    expect(afterClaim.challenges.find((c) => c.id === 'daily_ko_3')?.claimed).toBe(true);

    // Double-claim is a no-op
    const again = claimChallengeReward(afterClaim, 'daily_ko_3');
    expect(again.xp).toBe(afterClaim.xp);
    expect(again.cookies).toBe(afterClaim.cookies);
  });

  it('purchases affordable cosmetics and rejects unaffordable or owned items', () => {
    const initial = createDefaultProgression(); // 500 cookies
    const bought = purchaseCosmetic(initial, 'scarf_cozy'); // 400 cookies
    expect(bought.cookies).toBe(100);
    expect(bought.ownedCosmetics).toContain('scarf_cozy');

    // Cannot afford legendary crown (1200 cookies)
    const rejected = purchaseCosmetic(bought, 'crown_gold');
    expect(rejected.cookies).toBe(100);
    expect(rejected.ownedCosmetics).not.toContain('crown_gold');
  });
});
