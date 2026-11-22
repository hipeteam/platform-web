import { describe, expect, it } from 'vitest';
import {
  diffEliminationsToKillFeed,
  resolveWeaponImpactSfx,
} from '../useRoomMatchLoop';
import type { KillFeedItem } from '../../components/MatchHudOverlay';

describe('Task 3: Live Kill Feed Tracker & Weapon SimEvent SFX Resolver', () => {
  it('diffEliminationsToKillFeed emits a KillFeedItem once per newly eliminated player and caps at 4 items', () => {
    const prev = [
      { id: 'p1', name: 'Bơ', eliminated: false },
      { id: 'p2', name: 'Mochi', eliminated: false },
      { id: 'p3', name: 'Miu', eliminated: false },
      { id: 'p4', name: 'Bếp', eliminated: false },
      { id: 'p5', name: 'Cốm', eliminated: false },
    ];
    const next1 = prev.map((p) => (p.id === 'p2' ? { ...p, eliminated: true } : p));
    const feed1 = diffEliminationsToKillFeed(prev, next1, [], 1000);
    expect(feed1).toHaveLength(1);
    expect(feed1[0]).toMatchObject({
      victimId: 'p2',
      victimName: 'Mochi',
      cause: 'ring_out',
    });

    // Repeated frame with same eliminated player does not duplicate
    const feedDup = diffEliminationsToKillFeed(next1, next1, feed1, 1200);
    expect(feedDup).toHaveLength(1);

    // 4 more eliminations cap feed to latest 4 entries
    const existing: KillFeedItem[] = feed1;
    const nextAll = next1.map((p) => ({ ...p, eliminated: true }));
    const feedCapped = diffEliminationsToKillFeed(next1, nextAll, existing, 2000);
    expect(feedCapped).toHaveLength(4);
    expect(feedCapped.some((item) => item.victimId === 'p5')).toBe(true);
  });

  it('resolveWeaponImpactSfx maps weapons and gadgets to their authentic Foley SFX', () => {
    expect(resolveWeaponImpactSfx('frying_pan')).toBe('frying_pan_clang');
    expect(resolveWeaponImpactSfx('toy_hammer')).toBe('toy_hammer');
    expect(resolveWeaponImpactSfx('freeze_gun')).toBe('freeze_ray');
    expect(resolveWeaponImpactSfx('taser_gun')).toBe('taser_zap');
    expect(resolveWeaponImpactSfx('bomb')).toBe('bomb_boom');
    expect(resolveWeaponImpactSfx('water_balloon')).toBe('water_splash');
    expect(resolveWeaponImpactSfx('unknown_gadget')).toBe('heavy_slap');
  });
});
