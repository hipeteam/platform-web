import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import {
  diffEliminationsToKillFeed,
  dispatchOnlineCombatEvent,
  resolveHazardTelegraph,
  resolveHeldItemHudMeta,
  resolveWeaponImpactSfx,
} from '../useRoomMatchLoop';
import type { KillFeedItem } from '../../components/MatchHudOverlay';
import { sound } from '../../lib/sound';
import { VfxSystem } from '../../three/VfxSystem';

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

  it('dispatchOnlineCombatEvent routes item_used, item_picked_up, skill_triggered, and round_end audio', () => {
    const playSpy = vi.spyOn(sound, 'play').mockImplementation(() => undefined);
    const gruntSpy = vi.spyOn(sound, 'playPlushieGrunt').mockImplementation(() => undefined);

    dispatchOnlineCombatEvent('item_used', { item_type: 'frying_pan' });
    dispatchOnlineCombatEvent('item_picked_up', {});
    dispatchOnlineCombatEvent('skill_triggered', { plushie_type: 'bo' });
    dispatchOnlineCombatEvent('round_end');

    expect(playSpy).toHaveBeenCalledWith('frying_pan_clang');
    expect(playSpy).toHaveBeenCalledWith('pickup');
    expect(playSpy).toHaveBeenCalledWith('crowd_cheer');
    expect(gruntSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 'bo' }), 'skill');

    playSpy.mockRestore();
    gruntSpy.mockRestore();
  });

  it('resolveHeldItemHudMeta and resolveHazardTelegraph compute ammo/bomb fuse and 1.5s hazard warnings', () => {
    const pan = resolveHeldItemHudMeta('frying_pan');
    expect(pan).toEqual({ heldItemUses: 5, heldItemMaxUses: 5, bombFuseSec: null });

    const bomb = resolveHeldItemHudMeta('bomb');
    expect(bomb.bombFuseSec).toBe(2.5);

    const steamWarn = resolveHazardTelegraph('steaming_dimsum_table', 48);
    expect(steamWarn?.severity).toBe('warning');
    expect(steamWarn?.labelVi).toContain('Hơi nước');

    const iceWarn = resolveHazardTelegraph('cotton_peaks', 34);
    expect(iceWarn?.severity).toBe('warning');
    expect(iceWarn?.labelVi).toContain('Nước lạnh');

    const suddenDeathWarn = resolveHazardTelegraph('bouncy_arena', 31);
    expect(suddenDeathWarn?.labelVi).toContain('Tử Chiến');
  });

  it('VfxSystem.triggerFinalKoSlowMo slows timeScale to 0.25x and respects reducedMotion', () => {
    const scene = new THREE.Scene();
    const vfx = new VfxSystem(scene);
    expect(vfx.consumeHitStop(1 / 60)).toBe(1.0);

    vfx.triggerFinalKoSlowMo(0.75, 0.25);
    expect(vfx.consumeHitStop(0.1)).toBe(0.25);
    expect(vfx.consumeHitStop(0.7)).toBe(0.25);
    // Recovered to normal 1.0x after duration elapses
    expect(vfx.consumeHitStop(0.1)).toBe(1.0);

    // Reduced motion disables slow-mo
    vfx.setReducedMotion(true);
    vfx.triggerFinalKoSlowMo(0.75, 0.25);
    expect(vfx.consumeHitStop(0.1)).toBe(1.0);
    vfx.dispose();
  });
});
