export const MAX_BARRIER_HP_FRACTION = 0.25;

export interface BarrierState {
  barrierHp: number;
  barrierTurnsLeft: number;
}

export function grantBarrier(
  currentBarrierHp: number,
  maxHp: number,
  amount: number,
  currentTurnsLeft = 0,
  duration = 2,
): BarrierState {
  const cap = Math.max(0, Math.round(maxHp * MAX_BARRIER_HP_FRACTION));
  const barrierHp = Math.min(cap, Math.max(0, currentBarrierHp) + Math.max(0, amount));
  const nextDuration = Math.max(1, Math.floor(duration));
  return {
    barrierHp,
    barrierTurnsLeft: barrierHp > 0 ? Math.max(currentTurnsLeft, nextDuration) : 0,
  };
}

export function absorbBarrierDamage(
  barrierHp: number,
  barrierTurnsLeft: number,
  incomingDamage: number,
): BarrierState & { remainingDamage: number } {
  const absorbed = Math.min(Math.max(0, barrierHp), Math.max(0, incomingDamage));
  const nextBarrierHp = Math.max(0, barrierHp - absorbed);
  return {
    barrierHp: nextBarrierHp,
    barrierTurnsLeft: nextBarrierHp > 0 ? Math.max(0, barrierTurnsLeft) : 0,
    remainingDamage: Math.max(0, incomingDamage - absorbed),
  };
}

export function tickBarrier(barrierHp: number, turnsLeft: number): BarrierState {
  const barrierTurnsLeft = Math.max(0, turnsLeft - 1);
  return {
    barrierHp: barrierTurnsLeft === 0 ? 0 : Math.max(0, barrierHp),
    barrierTurnsLeft,
  };
}

export function resolveLifestealForHpDamage(
  calculatedHealing: number,
  calculatedDamage: number,
  hpDamage: number,
): number {
  if (calculatedHealing <= 0 || calculatedDamage <= 0 || hpDamage <= 0) return 0;
  return Math.min(calculatedHealing, Math.round(calculatedHealing * Math.min(1, hpDamage / calculatedDamage)));
}
