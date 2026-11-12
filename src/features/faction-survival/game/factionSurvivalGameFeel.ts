import type { ActionType, CharacterClass } from '../types/protocol';

export interface CombatImpactProfile {
  knockback: number;
  hitPauseMs: number;
  cameraShakeIntensity: number;
  cameraShakeDurationMs: number;
  burstScale: number;
}

export function getCameraFollowAlpha(deltaMs: number, responseMs = 95): number {
  const elapsed = Math.min(Math.max(deltaMs, 0), 80);
  return 1 - Math.exp(-elapsed / Math.max(responseMs, 1));
}

interface CombatImpactInput {
  actionType?: ActionType | string;
  skillId?: string;
  attackerClass: CharacterClass;
  targetDowned?: boolean;
}

const IMPACT_PROFILES: Record<'light' | 'skill' | 'heavy' | 'down', CombatImpactProfile> = {
  light: {
    knockback: 8,
    hitPauseMs: 0,
    cameraShakeIntensity: 0.0015,
    cameraShakeDurationMs: 60,
    burstScale: 0.72,
  },
  skill: {
    knockback: 12,
    hitPauseMs: 30,
    cameraShakeIntensity: 0.0032,
    cameraShakeDurationMs: 85,
    burstScale: 1.12,
  },
  heavy: {
    knockback: 16,
    hitPauseMs: 46,
    cameraShakeIntensity: 0.0048,
    cameraShakeDurationMs: 110,
    burstScale: 1.35,
  },
  down: {
    knockback: 19,
    hitPauseMs: 56,
    cameraShakeIntensity: 0.006,
    cameraShakeDurationMs: 130,
    burstScale: 1.5,
  },
};

export function getCombatImpactProfile({
  actionType,
  skillId,
  attackerClass,
  targetDowned = false,
}: CombatImpactInput): CombatImpactProfile {
  if (targetDowned) return IMPACT_PROFILES.down;

  const resolvedAction = skillId || actionType;
  if (resolvedAction === 'HEAVY_STRIKE' || resolvedAction === 'ZOMBIE_POUNCE' || resolvedAction === 'CHARGE') {
    return IMPACT_PROFILES.heavy;
  }
  if (
    resolvedAction === 'WHIRLWIND'
    || resolvedAction === 'MULTI_SHOT'
    || resolvedAction === 'EXPLOSIVE_ARROW'
  ) {
    return IMPACT_PROFILES.skill;
  }
  if (attackerClass === 'TANK') {
    return { ...IMPACT_PROFILES.light, knockback: 10, burstScale: 0.82 };
  }
  if (attackerClass === 'ZOMBIE_DEFAULT') {
    return { ...IMPACT_PROFILES.light, knockback: 9, burstScale: 0.78 };
  }
  return IMPACT_PROFILES.light;
}
