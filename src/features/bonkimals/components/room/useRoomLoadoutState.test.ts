import { describe, expect, it } from 'vitest';
import { DEFAULT_LOCAL_BOT_COUNT } from './useRoomLoadoutState';
import { localRoomConfigPatch } from './useRoomHttpLoader';
import { localBotCountForMatch } from '../../hooks/useRoomMatchLoop';

describe('local solo-practice configuration', () => {
  it('does not overwrite the player-selected bot count when the local room loads', () => {
    expect(localRoomConfigPatch()).not.toHaveProperty('botCount');
  });

  it('starts new local rooms with the documented three-bot default', () => {
    expect(DEFAULT_LOCAL_BOT_COUNT).toBe(3);
  });

  it('passes a selected zero bot count through to the local match and clamps 0..7', () => {
    expect(localBotCountForMatch(0)).toBe(0);
    expect(localBotCountForMatch(-2)).toBe(0);
    expect(localBotCountForMatch(12)).toBe(7);
  });
});
