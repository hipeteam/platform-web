import { describe, expect, it } from 'vitest';
import { normalizeTeamSlotIds, rowBeastCount, TEAM_BEAST_LIMIT, TEAM_FRONT_ROW, TEAM_SLOT_COUNT, teamSlotIndex } from './beastInventoryService';

describe('team slot normalization', () => {
  it('keeps holes in a full eight-slot save', () => {
    const saved = ['a', '', 'b', '', 'c', '', 'd', ''];
    expect(normalizeTeamSlotIds(saved)).toEqual(saved);
    expect(normalizeTeamSlotIds(saved)).toHaveLength(TEAM_SLOT_COUNT);
  });

  it('packs a legacy squad into the front row', () => {
    expect(normalizeTeamSlotIds(['a', 'b', 'c'])).toEqual(['a', 'b', 'c', '', '', '', '', '']);
  });

  it('accepts both rows of four and rejects a ninth slot', () => {
    expect(teamSlotIndex('0')).toBe(0);
    expect(teamSlotIndex('7')).toBe(7);
    expect(teamSlotIndex('8')).toBeNull();
    expect(teamSlotIndex(2.5)).toBeNull();
    const ids = ['a', 'b', 'c', 'd', '', '', '', ''];
    expect(rowBeastCount(ids, 1)).toBe(TEAM_FRONT_ROW);
    expect(rowBeastCount(ids, 5)).toBe(0);
  });

  it('keeps the first four beasts across flexible 1-3, 2-2, 3-1, 4-0 formations and drops fifth+', () => {
    expect(TEAM_BEAST_LIMIT).toBe(4);
    expect(normalizeTeamSlotIds(['a', '', 'b', 'c', 'd', 'e', '', ''])).toEqual(['a', '', 'b', 'c', 'd', '', '', '']);
    expect(normalizeTeamSlotIds(['a', '', '', '', 'b', 'c', 'd', ''])).toEqual(['a', '', '', '', 'b', 'c', 'd', '']); // 1 front, 3 back
    expect(normalizeTeamSlotIds(['a', 'b', 'c', '', 'd', '', '', ''])).toEqual(['a', 'b', 'c', '', 'd', '', '', '']); // 3 front, 1 back
    expect(normalizeTeamSlotIds(['a', 'b', '', '', 'c', 'd', '', ''])).toEqual(['a', 'b', '', '', 'c', 'd', '', '']); // 2 front, 2 back
    expect(normalizeTeamSlotIds(['a', 'b', 'c', 'd'])).toEqual(['', 'a', 'b', '', 'c', '', '', 'd']); // 2 front center (1, 2), 2 back flanks (4, 7)
    expect(normalizeTeamSlotIds(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']).filter(Boolean)).toHaveLength(TEAM_BEAST_LIMIT);
  });
});
