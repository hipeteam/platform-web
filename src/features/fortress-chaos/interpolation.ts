import type { PlayerEntity, EnemyEntity, Projectile } from './types';

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function interpolatePlayers(
  prev: PlayerEntity[],
  curr: PlayerEntity[],
  alpha: number,
): PlayerEntity[] {
  return curr.map((c) => {
    const p = prev.find((pl) => pl.id === c.id);
    if (!p) return c;
    return {
      ...c,
      x: lerp(p.x, c.x, alpha),
      y: lerp(p.y, c.y, alpha),
    };
  });
}

export function interpolateEnemies(
  prev: EnemyEntity[],
  curr: EnemyEntity[],
  alpha: number,
): EnemyEntity[] {
  return curr.map((c) => {
    const p = prev.find((e) => e.id === c.id);
    if (!p) return c;
    return {
      ...c,
      x: lerp(p.x, c.x, alpha),
      y: lerp(p.y, c.y, alpha),
    };
  });
}

export function interpolateProjectiles(
  prev: Projectile[],
  curr: Projectile[],
  alpha: number,
): Projectile[] {
  return curr.map((c) => {
    const p = prev.find((pr) => pr.id === c.id);
    if (!p) return c;
    return {
      ...c,
      x: lerp(p.x, c.x, alpha),
      y: lerp(p.y, c.y, alpha),
    };
  });
}