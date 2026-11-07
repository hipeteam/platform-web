import { describe, expect, it } from 'vitest';
import { normalizeTeamSlotIds, rowBeastCount, TEAM_BEAST_LIMIT, TEAM_FRONT_ROW, TEAM_SLOT_COUNT, teamSlotIndex } from './beastInventoryService';

describe('team slot normalization', () => {
  it('keeps holes in a full six-slot save', () => {
    const saved = ['a', '', 'b', '', '', 'c'];
    expect(normalizeTeamSlotIds(saved)).toEqual(saved);
    expect(normalizeTeamSlotIds(saved)).toHaveLength(TEAM_SLOT_COUNT);
  });

  it('packs a legacy trio into the front row', () => {
    expect(normalizeTeamSlotIds(['a', 'b', 'c'])).toEqual(['a', 'b', 'c', '', '', '']);
  });

  it('accepts both rows of three and rejects a seventh slot', () => {
    expect(teamSlotIndex('0')).toBe(0);
    expect(teamSlotIndex('5')).toBe(5);
    expect(teamSlotIndex('6')).toBeNull();
    expect(teamSlotIndex(2.5)).toBeNull();
    const ids = ['a', 'b', 'c', '', '', ''];
    expect(rowBeastCount(ids, 1)).toBe(TEAM_FRONT_ROW);
    expect(rowBeastCount(ids, 4)).toBe(0);
  });

  it('keeps the first three beasts and drops the fourth', () => {
    expect(normalizeTeamSlotIds(['a', '', 'b', '', 'c', 'd'])).toEqual(['a', '', 'b', '', 'c', '']);
    expect(normalizeTeamSlotIds(['a', 'b', 'c', 'd', 'e', 'f']).filter(Boolean)).toHaveLength(TEAM_BEAST_LIMIT);
  });
});
