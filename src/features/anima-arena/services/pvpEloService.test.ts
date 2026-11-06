import { describe, it, expect, beforeEach } from 'vitest';
import { pvpEloService, getRankTierInfo, clearEloStore } from './pvpEloService';

describe('pvpEloService', () => {
  const testGuestId = 'test_tamer_pvp_001';

  beforeEach(() => {
    clearEloStore();
  });

  it('provides default profile for a new tamer with 1000 Elo and Dong tier', () => {
    const profile = pvpEloService.getProfile(testGuestId);
    expect(profile.rating).toBe(1000);
    expect(profile.wins).toBe(0);
    expect(profile.losses).toBe(0);
    expect(profile.rankTier).toBe('Đồng');
    expect(profile.rankTierIcon).toBe('🥉');
  });

  it('awards rating points on victory and tracks win streak', () => {
    const res = pvpEloService.recordMatch(testGuestId, true, 1000);
    expect(res.delta).toBeGreaterThan(0);
    expect(res.newRating).toBeGreaterThan(1000);
    expect(res.profile.wins).toBe(1);
    expect(res.profile.losses).toBe(0);
    expect(res.profile.streak).toBe(1);

    const match2 = pvpEloService.recordMatch(testGuestId, true, 1050);
    expect(match2.profile.wins).toBe(2);
    expect(match2.profile.streak).toBe(2);
  });

  it('deducts rating points on defeat and resets streak', () => {
    // Win once then lose
    pvpEloService.recordMatch(testGuestId, true, 1000);
    const loseRes = pvpEloService.recordMatch(testGuestId, false, 1000);
    expect(loseRes.delta).toBeLessThan(0);
    expect(loseRes.profile.losses).toBe(1);
    expect(loseRes.profile.streak).toBe(0);
  });

  it('correctly maps rank tiers by rating thresholds', () => {
    expect(getRankTierInfo(950).label).toBe('Đồng');
    expect(getRankTierInfo(1150).label).toBe('Bạc');
    expect(getRankTierInfo(1350).label).toBe('Vàng');
    expect(getRankTierInfo(1650).label).toBe('Bạch Kim');
    expect(getRankTierInfo(1950).label).toBe('Kim Cương');
    expect(getRankTierInfo(2300).label).toBe('Thách Đấu');
  });
});
