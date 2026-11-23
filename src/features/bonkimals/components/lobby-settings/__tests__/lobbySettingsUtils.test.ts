import { describe, expect, it } from 'vitest';
import type { HCRoomPlayer } from '../../../types';
import {
  DEFAULT_LOBBY_PRESET,
  LOBBY_PRESET_STORAGE_KEY,
  type LobbyPreset,
  buildDisplayRoster,
  canStartLobbyMatch,
  getMapHazardBadge,
  getMapsForLobbyMode,
  getPlushieStatBars,
  loadLobbyPresets,
  pickRandomPlushieLoadout,
  saveLobbyPresets,
} from '../lobbySettingsUtils';

const HOST_PLAYER: HCRoomPlayer = {
  player_id: 'p1',
  display_name: 'Host',
  is_host: true,
  ready: false,
  connected: true,
};

const GUEST_READY: HCRoomPlayer = {
  player_id: 'p2',
  display_name: 'Guest',
  is_host: false,
  ready: true,
  connected: true,
};

const GUEST_NOT_READY: HCRoomPlayer = {
  player_id: 'p3',
  display_name: 'Guest 2',
  is_host: false,
  ready: false,
  connected: true,
};

describe('lobbySettingsUtils', () => {
  describe('getPlushieStatBars', () => {
    it('returns distinct stats for light, medium, and heavy weight classes', () => {
      const light = getPlushieStatBars('light');
      const medium = getPlushieStatBars('medium');
      const heavy = getPlushieStatBars('heavy');

      expect(light.speed).toBeGreaterThan(medium.speed);
      expect(heavy.knockbackResist).toBeGreaterThan(medium.knockbackResist);
      expect(getPlushieStatBars(undefined)).toEqual(medium);
    });
  });

  describe('getMapHazardBadge', () => {
    it('returns localized hazard badges for known maps and fallback for unknown', () => {
      expect(getMapHazardBadge('steaming_dimsum_table', true)).toContain('Hơi nước');
      expect(getMapHazardBadge('steaming_dimsum_table', false)).toContain('Steam');
      expect(getMapHazardBadge('boba_milk_tea_factory', false)).toContain('Conveyor');
      expect(getMapHazardBadge('unknown_arena', false)).toContain('Brawl Arena');
    });
  });

  describe('pickRandomPlushieLoadout', () => {
    it('handles boundary rng values safely including NaN', () => {
      const low = pickRandomPlushieLoadout(() => 0);
      const high = pickRandomPlushieLoadout(() => 1.5);
      const nan = pickRandomPlushieLoadout(() => Number.NaN);

      expect(low.plushieId).toBeTruthy();
      expect(high.plushieId).toBeTruthy();
      expect(nan).toEqual(low);
    });
  });

  describe('canStartLobbyMatch', () => {
    it('always allows local bot rooms to start', () => {
      expect(canStartLobbyMatch([HOST_PLAYER], 0, true)).toBe(true);
    });

    it('requires enough total participants and all non-host players ready online', () => {
      expect(canStartLobbyMatch([HOST_PLAYER], 0, false)).toBe(false);
      expect(canStartLobbyMatch([HOST_PLAYER], 1, false)).toBe(true);
      expect(canStartLobbyMatch([HOST_PLAYER, GUEST_READY], 0, false)).toBe(true);
      expect(canStartLobbyMatch([HOST_PLAYER, GUEST_NOT_READY], 0, false)).toBe(false);
    });
  });

  describe('buildDisplayRoster', () => {
    it('appends preview bots up to botCount and assigns alternating teams when teamMode is on', () => {
      const roster = buildDisplayRoster([HOST_PLAYER], 2, true);
      expect(roster).toHaveLength(3);
      expect(roster[1]).toMatchObject({ player_id: 'preview-bot-1', is_bot: true, team_id: 1 });
      expect(roster[2]).toMatchObject({ player_id: 'preview-bot-2', is_bot: true, team_id: 0 });
    });
  });

  describe('getMapsForLobbyMode', () => {
    it('puts knockout maps first for plushie_knockout and filters strictly for color_rush', () => {
      const knockoutMaps = getMapsForLobbyMode('plushie_knockout');
      expect(knockoutMaps.length).toBeGreaterThan(0);
      expect(knockoutMaps[0].mode).toBe('plushie_knockout');

      const colorMaps = getMapsForLobbyMode('color_rush');
      expect(colorMaps.every((m) => m.mode === 'color_rush')).toBe(true);
    });
  });

  describe('loadLobbyPresets / saveLobbyPresets', () => {
    it('round-trips custom presets and falls back to default on malformed JSON', () => {
      const mem = new Map<string, string>();
      const store = {
        getItem: (k: string) => mem.get(k) ?? null,
        setItem: (k: string, v: string) => { mem.set(k, v); },
      };

      expect(loadLobbyPresets(store)).toEqual([DEFAULT_LOBBY_PRESET]);

      const custom: LobbyPreset = { ...DEFAULT_LOBBY_PRESET, id: 'p-custom', name: 'Fast 5', maxRounds: 5 };
      saveLobbyPresets([DEFAULT_LOBBY_PRESET, custom], store);
      expect(loadLobbyPresets(store)).toEqual([DEFAULT_LOBBY_PRESET, custom]);

      mem.set(LOBBY_PRESET_STORAGE_KEY, '{broken');
      expect(loadLobbyPresets(store)).toEqual([DEFAULT_LOBBY_PRESET]);
    });
  });
});
