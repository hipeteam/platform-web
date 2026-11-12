import { describe, expect, it } from 'vitest';

import { getCameraFollowAlpha, getCombatImpactProfile } from './factionSurvivalGameFeel';

describe('combat impact profiles', () => {
  const warriorAttack = getCombatImpactProfile({
    actionType: 'LIGHT_ATTACK',
    attackerClass: 'WARRIOR',
  });

  it('keeps normal attacks light and free of hit-stop', () => {
    expect(warriorAttack.hitPauseMs).toBe(0);
    expect(warriorAttack.cameraShakeIntensity).toBeLessThan(0.002);
    expect(warriorAttack.burstScale).toBeLessThan(1);
  });

  it('gives skill and heavy hits stronger responses than normal attacks', () => {
    const skillHit = getCombatImpactProfile({
      actionType: 'USE_SKILL',
      skillId: 'WHIRLWIND',
      attackerClass: 'WARRIOR',
    });
    const heavyHit = getCombatImpactProfile({
      actionType: 'USE_SKILL',
      skillId: 'HEAVY_STRIKE',
      attackerClass: 'WARRIOR',
    });

    expect(skillHit.knockback).toBeGreaterThan(warriorAttack.knockback);
    expect(skillHit.hitPauseMs).toBeGreaterThan(0);
    expect(heavyHit.knockback).toBeGreaterThan(skillHit.knockback);
    expect(heavyHit.cameraShakeIntensity).toBeGreaterThan(skillHit.cameraShakeIntensity);
  });

  it('reserves the strongest response for a downing impact', () => {
    const down = getCombatImpactProfile({
      actionType: 'LIGHT_ATTACK',
      attackerClass: 'RANGER',
      targetDowned: true,
    });

    expect(down.knockback).toBeGreaterThan(
      getCombatImpactProfile({ actionType: 'USE_SKILL', skillId: 'HEAVY_STRIKE', attackerClass: 'WARRIOR' }).knockback
    );
    expect(down.hitPauseMs).toBeGreaterThan(0);
    expect(down.burstScale).toBeGreaterThan(1);
  });

  it('preserves a restrained class cue for Tank and Zombie basic hits', () => {
    const tankHit = getCombatImpactProfile({ actionType: 'LIGHT_ATTACK', attackerClass: 'TANK' });
    const zombieHit = getCombatImpactProfile({ actionType: 'ZOMBIE_CLAW', attackerClass: 'ZOMBIE_DEFAULT' });

    expect(tankHit.knockback).toBeGreaterThan(warriorAttack.knockback);
    expect(zombieHit.knockback).toBeGreaterThan(warriorAttack.knockback);
    expect(tankHit.hitPauseMs).toBe(0);
    expect(zombieHit.hitPauseMs).toBe(0);
  });
});

describe('camera follow easing', () => {
  it('is frame-independent in range and bounded for pauses', () => {
    expect(getCameraFollowAlpha(0)).toBe(0);
    expect(getCameraFollowAlpha(16)).toBeGreaterThan(0);
    expect(getCameraFollowAlpha(16)).toBeLessThan(1);
    expect(getCameraFollowAlpha(500)).toBe(getCameraFollowAlpha(80));
  });
});
