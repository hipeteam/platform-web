import { describe, it, expect, beforeEach } from 'vitest';
import { getRoleJobLine, suggestDefeatFix } from './rolePlaybook';
import { createStarterBeast, beastInventoryService } from './beastInventoryService';

describe('rolePlaybook', () => {
  beforeEach(() => {
    beastInventoryService.resetForTests();
  });

  it('explains each combat role in one line', () => {
    expect(getRoleJobLine('support')).toContain('Hồi máu');
    expect(getRoleJobLine('tank')).toMatch(/tiên phong/i);
  });

  it('marks campaign first-clear only once', () => {
    expect(beastInventoryService.markStageCleared(0)).toBe(true);
    expect(beastInventoryService.isStageCleared(0)).toBe(true);
    expect(beastInventoryService.markStageCleared(0)).toBe(false);
  });

  it('asks for a support beast when the team has none', () => {
    const team = [
      createStarterBeast('ember_lizard', 'Hỏa'),
      createStarterBeast('ember_lizard', 'Hỏa 2'),
    ];
    const tip = suggestDefeatFix(team, ['water']);
    expect(tip).toContain('hỗ trợ');
  });
});
