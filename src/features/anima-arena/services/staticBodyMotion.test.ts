import { describe, expect, it } from 'vitest';
import { staticBodyPlan, staticBodyPose, staticMotionPhase } from './staticBodyMotion';

describe('static body motion', () => {
  it('picks a plan from the body, not the element', () => {
    expect(staticBodyPlan('seed_sprout')).toBe('plant');
    expect(staticBodyPlan('bloom_beast')).toBe('plant');
    expect(staticBodyPlan('phoenix_solar')).toBe('tall');
    expect(staticBodyPlan('coral_manta')).toBe('swimmer');
    expect(staticBodyPlan('leech_ray')).toBe('swimmer');
    expect(staticBodyPlan('mangrove_ray')).toBe('swimmer');
    expect(staticBodyPlan('dusk_bat')).toBe('flyer');
    expect(staticBodyPlan('rabbit_battle')).toBe('quad');
    expect(staticBodyPlan('halo_crane')).toBe('tall');
    expect(staticBodyPlan('dawn_lion')).toBe('heavy');
    expect(staticBodyPlan('aqua_turtle')).toBe('heavy');
    expect(staticBodyPlan('fen_crocodile')).toBe('low');
    expect(staticBodyPlan('marsh_leviathan')).toBe('low');
    expect(staticBodyPlan('aurora_wyrm')).toBe('low');
    expect(staticBodyPlan('tempest_hydra')).toBe('low');
    expect(staticBodyPlan('fox_spirit')).toBe('quad');
  });

  it('keeps a detailed mesh rigid and inside the pad', () => {
    const plans = ['plant', 'flyer', 'heavy', 'tall', 'low', 'quad'] as const;
    const states = ['idle', 'walk', 'attack', 'hurt', 'death'] as const;
    for (const plan of plans) {
      for (const state of states) {
        for (let step = 0; step <= 8; step += 1) {
          const pose = staticBodyPose(plan, state, step * 0.4, step * 0.05, false);
          expect(pose.y).toBeGreaterThanOrEqual(-0.2);
          expect(pose.y).toBeLessThanOrEqual(0.25);
          expect(pose.z).toBeGreaterThanOrEqual(0);
          expect(pose.z).toBeLessThanOrEqual(0.62);
          expect(Math.abs(pose.rotX)).toBeLessThanOrEqual(0.42);
          expect(Math.abs(pose.rotY)).toBeLessThanOrEqual(0.1);
          expect(Math.abs(pose.rotZ)).toBeLessThanOrEqual(Math.PI * 0.45);
        }
      }
    }
  });

  it('uses a short lunge for wide bodies and the existing lunge for a quadruped', () => {
    const peak = 0.5 / 3.2;
    expect(staticBodyPose('quad', 'attack', 0, peak, false).z).toBeCloseTo(0.62);
    expect(staticBodyPose('flyer', 'attack', 0, peak, false).z).toBeLessThan(0.4);
    expect(staticBodyPose('plant', 'attack', 0, peak, false).z).toBeLessThan(0.3);
    expect(staticBodyPose('tall', 'death', 0, 0, false).rotZ).toBeLessThan(Math.PI * 0.45);
    expect(staticBodyPose('low', 'death', 0, 0, false).rotZ).toBe(0.35);
    expect(staticBodyPose('low', 'death', 0, 0, false).y).toBe(-0.08);
    expect(staticBodyPose('tall', 'idle', 1, 0, false).y).toBeLessThan(0.06);
  });

  it('rocks grounded beasts around the feet instead of hopping', () => {
    for (const plan of ['plant', 'heavy', 'tall', 'low', 'quad'] as const) {
      const pose = staticBodyPose(plan, 'idle', 0.4, 0, false);
      expect(pose.y).toBeLessThan(0.03);
      expect(Math.abs(pose.rotX) + Math.abs(pose.rotZ) + Math.abs(pose.rotY)).toBeGreaterThan(0.01);
    }
    expect(staticBodyPose('flyer', 'idle', 0.4, 0, false).y).toBeGreaterThan(0.03);
  });

  it('offsets idle so two beasts of one plan do not match', () => {
    const fox = staticBodyPose('quad', 'idle', 0, 0, false, staticMotionPhase('fox_spirit'));
    const rabbit = staticBodyPose('quad', 'idle', 0, 0, false, staticMotionPhase('rabbit_moon'));
    expect(fox.rotX).not.toBeCloseTo(rabbit.rotX);
  });

  it('holds still while idle when motion is reduced', () => {
    const pose = staticBodyPose('quad', 'idle', 1.2, 0, true);
    expect(pose).toEqual({ y: 0, z: 0, rotX: 0, rotY: 0, rotZ: 0 });
    expect(staticBodyPose('quad', 'attack', 0, 0.2, true).z).toBeGreaterThan(0);
  });
});
