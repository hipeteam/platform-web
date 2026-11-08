import { describe, expect, it } from 'vitest';
import { beastFacingYaw } from './beastFacing';

describe('beast facing yaw', () => {
  it('turns noses that do not already point forward', () => {
    expect(beastFacingYaw('rabbit_moon')).toBeCloseTo(Math.PI / 2);
    expect(beastFacingYaw('gale_hare')).toBeCloseTo(Math.PI / 2);
    expect(beastFacingYaw('lumen_hare')).toBeCloseTo(Math.PI / 2);
    expect(beastFacingYaw('ember_lizard')).toBe(0);
    expect(beastFacingYaw('phoenix_solar')).toBeCloseTo(-Math.PI / 2);
    expect(beastFacingYaw('static_finch')).toBeCloseTo(-Math.PI / 2);
    expect(beastFacingYaw('granite_boar')).toBeCloseTo(Math.PI / 2);
    expect(beastFacingYaw('snow_lynx')).toBeCloseTo(Math.PI / 2);
    expect(beastFacingYaw('ember_parrot')).toBe(0);
    expect(beastFacingYaw('halo_crane')).toBeCloseTo(Math.PI / 2);
    expect(beastFacingYaw('dusk_crane')).toBeCloseTo(Math.PI / 2);
    expect(beastFacingYaw('fox_spirit')).toBeCloseTo(Math.PI / 2);
    expect(beastFacingYaw('rex_primordial')).toBeCloseTo(-Math.PI / 2);
    expect(beastFacingYaw('aurora_wyrm')).toBe(0);
    expect(beastFacingYaw('aqua_turtle')).toBe(0);
    expect(beastFacingYaw('gale_tortoise')).toBe(0);
    expect(beastFacingYaw('coral_manta')).toBe(0);
    expect(beastFacingYaw('cloud_ram')).toBe(0);
    expect(beastFacingYaw('flame_raptor')).toBe(0);
  });

  it('leaves meshes that already face forward alone', () => {
    expect(beastFacingYaw('tempest_hydra')).toBe(0);
    expect(beastFacingYaw('peat_toad')).toBe(0);
    expect(beastFacingYaw('glacier_toad')).toBe(0);
    expect(beastFacingYaw('obsidian_lynx')).toBe(0);
    expect(beastFacingYaw('dawn_lion')).toBe(0);
    expect(beastFacingYaw('rabbit_battle')).toBe(0);
    expect(beastFacingYaw('halo_bison')).toBe(0);
    expect(beastFacingYaw('inferno_dragon')).toBe(0);
    expect(beastFacingYaw('fox_flame')).toBe(0);
  });

  it('uses the shared file yaw for every species on that mesh', () => {
    expect(beastFacingYaw('seed_sprout')).toBe(0);
    expect(beastFacingYaw('aberrant_wolf')).toBe(0);
    expect(beastFacingYaw('gale_hare')).toBe(beastFacingYaw('rabbit_moon'));
  });

  it('uses the beast stage when the mesh file changes', () => {
    expect(beastFacingYaw('quartz_golem', 1)).toBe(0);
    expect(beastFacingYaw('quartz_golem', 2)).toBe(0);
    expect(beastFacingYaw('golem_rune')).toBe(0);
    expect(beastFacingYaw('dew_moth', 1)).toBe(0);
    expect(beastFacingYaw('dew_moth', 2)).toBe(0);
  });
});
