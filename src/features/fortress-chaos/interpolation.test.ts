import { describe, it, expect } from 'vitest';
import { lerp, interpolatePlayers, interpolateEnemies, interpolateProjectiles } from './interpolation';
import type { PlayerEntity, EnemyEntity, Projectile } from './types';

describe('interpolation', () => {
  it('lerp at 0, 0.5, 1.0', () => {
    expect(lerp(0, 100, 0)).toBe(0);
    expect(lerp(0, 100, 0.5)).toBe(50);
    expect(lerp(0, 100, 1)).toBe(100);
  });

  it('interpolatePlayers matches by id', () => {
    const prev: PlayerEntity[] = [{ id: 'p1', name: 'A', color_idx: 0, x: 0, y: 0, hp: 100, max_hp: 100, downed: false, revive_progress: 0, carrying: null }];
    const curr: PlayerEntity[] = [{ id: 'p1', name: 'A', color_idx: 0, x: 100, y: 50, hp: 100, max_hp: 100, downed: false, revive_progress: 0, carrying: null }];
    const result = interpolatePlayers(prev, curr, 0.5);
    expect(result[0].x).toBe(50);
    expect(result[0].y).toBe(25);
  });

  it('interpolateEnemies matches by id', () => {
    const prev: EnemyEntity[] = [{ id: 1, kind: 'Goblin', side: 'North', x: 0, y: 0, hp: 30, attack_cooldown: 0 }];
    const curr: EnemyEntity[] = [{ id: 1, kind: 'Goblin', side: 'North', x: 200, y: 100, hp: 30, attack_cooldown: 0 }];
    const result = interpolateEnemies(prev, curr, 0.5);
    expect(result[0].x).toBe(100);
    expect(result[0].y).toBe(50);
  });

  it('interpolateProjectiles matches by id', () => {
    const prev: Projectile[] = [{ id: 1, x: 0, y: 0, vx: 100, vy: 0, ttl: 3 }];
    const curr: Projectile[] = [{ id: 1, x: 100, y: 0, vx: 100, vy: 0, ttl: 2.95 }];
    const result = interpolateProjectiles(prev, curr, 0.5);
    expect(result[0].x).toBe(50);
  });

  it('interpolatePlayers returns curr for new players', () => {
    const curr: PlayerEntity[] = [{ id: 'p2', name: 'B', color_idx: 1, x: 50, y: 50, hp: 100, max_hp: 100, downed: false, revive_progress: 0, carrying: null }];
    const result = interpolatePlayers([], curr, 0.5);
    expect(result[0].x).toBe(50);
  });
});