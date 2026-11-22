import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/language-context', () => ({
  useLanguage: () => ({
    lang: 'vi' as const,
    setLang: () => undefined,
    toggleLang: () => undefined,
    t: (viText: string) => viText,
  }),
  LanguageProviderWrapper: ({ children }: { children: React.ReactNode }) =>
    React.createElement(React.Fragment, null, children),
}));

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({
    status: 'anonymous' as const,
    user: null,
    isAuthenticated: false,
    login: async () => ({ success: false, message: '' }),
    register: async () => ({ success: false, message: '' }),
    logout: async () => undefined,
    refresh: async () => false,
  }),
}));

import {
  ARENA_MAP_IDS,
  getMapHazardBadge,
  getPlushieStatBars,
  LobbySettingsPanel,
  pickRandomPlushieLoadout,
  ROUND_DURATION_OPTIONS,
} from '../LobbySettingsPanel';
import { DEFAULT_PARTY_ROUND_DURATION_SEC } from '../../lib/localWasmMatchRunner';
import {
  BonkimalsLobbyPage,
  resolveQuickBotRoomCode,
} from '../../pages/BonkimalsLobbyPage';
import { PLAYABLE_PLUSHIES, PLUSHIE_COLOR_SWATCHES, SOCKET_ACCESSORIES } from '../../theme';

const theme = createTheme();

function withProviders(node: React.ReactElement): React.ReactElement {
  return (
    <ThemeProvider theme={theme}>
      <MemoryRouter>{node}</MemoryRouter>
    </ThemeProvider>
  );
}

describe('Task 6: Title Screen Quick-Mode Selector & Character Locker Parity', () => {
  it('getPlushieStatBars returns distinct tactical profiles for light, medium, and heavy plushies', () => {
    const light = getPlushieStatBars('light');
    const medium = getPlushieStatBars('medium');
    const heavy = getPlushieStatBars('heavy');
    const fallback = getPlushieStatBars(undefined);

    expect(light.labelVi).toBe('Hạng Nhẹ');
    expect(light.labelEn).toBe('Light Class');
    expect(light.speed).toBe(92);
    expect(light.knockbackResist).toBe(55);
    expect(light.jump).toBe(95);

    expect(heavy.labelVi).toBe('Hạng Nặng');
    expect(heavy.labelEn).toBe('Heavy Class');
    expect(heavy.speed).toBe(70);
    expect(heavy.knockbackResist).toBe(95);
    expect(heavy.jump).toBe(72);

    expect(medium.labelVi).toBe('Hạng Vừa');
    expect(medium.labelEn).toBe('Balanced Class');
    expect(medium.speed).toBe(82);
    expect(medium.knockbackResist).toBe(78);
    expect(medium.jump).toBe(84);
    expect(fallback).toEqual(medium);

    expect(light.speed).toBeGreaterThan(heavy.speed);
    expect(heavy.knockbackResist).toBeGreaterThan(light.knockbackResist);
    expect(light.jump).toBeGreaterThan(heavy.jump);
  });

  it('getMapHazardBadge returns localized hazard tags for arena maps', () => {
    expect(getMapHazardBadge('steaming_dimsum_table', true)).toBe('💨 Hơi nước đẩy');
    expect(getMapHazardBadge('floating_ducky_tub', true)).toBe('🌊 Sóng bập bênh');
    expect(getMapHazardBadge('slippery_ice_breaker', true)).toBe('🧊 Băng trơn');
    expect(getMapHazardBadge('cotton_peaks', true)).toBe('🧊 Băng trơn');
    expect(getMapHazardBadge('boba_milk_tea_factory', true)).toBe('⚙️ Băng chuyền');
    expect(getMapHazardBadge('sweet_canyon', true)).toBe('🍮 Kẹo dính');
    expect(getMapHazardBadge('marshmallow_maze', true)).toBe('🍮 Kẹo dính');
    expect(getMapHazardBadge('bouncy_arena', true)).toBe('🎈 Đệm bật nảy');
    expect(getMapHazardBadge('unknown_arena', true)).toBe('⚡ Sàn hỗn chiến');

    expect(getMapHazardBadge('steaming_dimsum_table', false)).toContain('Steam');
    expect(getMapHazardBadge('boba_milk_tea_factory', false)).toContain('Conveyor');
  });

  it('resolveQuickBotRoomCode maps all 4 Party modes to their BOT room codes', () => {
    expect(resolveQuickBotRoomCode('plushie_knockout')).toBe('BOT-PARTY');
    expect(resolveQuickBotRoomCode('color_rush')).toBe('BOT-COLOR_RUSH');
    expect(resolveQuickBotRoomCode('gummy_candy_rush')).toBe('BOT-GUMMY_CANDY_RUSH');
    expect(resolveQuickBotRoomCode('party_cup')).toBe('BOT-PARTY_CUP');
  });

  it('BonkimalsLobbyPage renders quick-mode selector with all 4 modes', () => {
    const html = renderToStaticMarkup(withProviders(<BonkimalsLobbyPage />));
    expect(html).toContain('lobby-quick-mode-selector');
    expect(html).toContain('Đấu Trường');
    expect(html).toContain('Kẹo Dẻo Rush');
  });

  it('LobbySettingsPanel renders weight class badge, stat bars, randomize button, and map hazard badges', () => {
    const html = renderToStaticMarkup(
      withProviders(
        <LobbySettingsPanel
          vi={true}
          isHost={true}
          isLocalBotRoom={true}
          busy={null}
          meId="p1"
          maxPlayers={8}
          players={[
            {
              player_id: 'p1',
              display_name: 'Host',
              plushie_type: 'mochi',
              is_host: true,
              ready: true,
              connected: true,
            },
          ]}
          myReady={true}
          myTeamId={null}
          selectedPlushieId="mochi"
          selectedColor={null}
          selectedAccessory="none"
          selectedLobbyMode="plushie_knockout"
          selectedMapId="steaming_dimsum_table"
          teamMode={false}
          botCount={3}
          botDifficulty="normal"
          skillsEnabled={true}
          meshStyle="3d-glb"
          reducedMotion={true}
          mobileTab="character"
          onMobileTabChange={() => undefined}
          onSelectPlushie={() => undefined}
          onSelectColor={() => undefined}
          onSelectAccessory={() => undefined}
          onSelectMode={() => undefined}
          onSelectMap={() => undefined}
          onToggleTeamMode={() => undefined}
          onSelectTeam={() => undefined}
          onConfigureBots={() => undefined}
          onToggleSkills={() => undefined}
          onStart={() => undefined}
          onReady={() => undefined}
        />,
      ),
    );

    expect(html).toContain('locker-weight-class-badge');
    expect(html).toContain('Hạng Nhẹ');
    expect(html).toContain('Tốc độ');
    expect(html).toContain('Kháng đẩy');
    expect(html).toContain('Bật nhảy');
    expect(html).toContain('locker-randomize-plushie-btn');
    expect(html).toContain('💨 Hơi nước đẩy');
    expect(html).toContain('🌊 Sóng bập bênh');
  });

  it('pickRandomPlushieLoadout returns valid playable plushie, swatch color, and accessory', () => {
    const loadout = pickRandomPlushieLoadout(() => 0.5);
    expect(PLAYABLE_PLUSHIES.some((p) => p.id === loadout.plushieId)).toBe(true);
    expect(PLUSHIE_COLOR_SWATCHES.some((s) => s.color === loadout.color)).toBe(true);
    expect(SOCKET_ACCESSORIES.some((a) => a.id === loadout.accessory)).toBe(true);
  });
});

describe('Task 4: Default 90s Party Round Duration & Lobby Duration Selector', () => {
  it('exports DEFAULT_PARTY_ROUND_DURATION_SEC = 90 and ROUND_DURATION_OPTIONS = [60, 90, 120]', () => {
    expect(DEFAULT_PARTY_ROUND_DURATION_SEC).toBe(90);
    expect(ROUND_DURATION_OPTIONS).toEqual([60, 90, 120]);
  });

  it('LobbySettingsPanel renders round duration selector chips 60s, 90s, 120s', () => {
    const html = renderToStaticMarkup(
      withProviders(
        <LobbySettingsPanel
          vi={true}
          isHost={true}
          isLocalBotRoom={true}
          busy={null}
          meId="p1"
          maxPlayers={8}
          players={[
            {
              player_id: 'p1',
              display_name: 'Host',
              plushie_type: 'mochi',
              is_host: true,
              ready: true,
              connected: true,
            },
          ]}
          myReady={true}
          myTeamId={null}
          selectedPlushieId="mochi"
          selectedColor={null}
          selectedAccessory="none"
          selectedLobbyMode="plushie_knockout"
          selectedMapId="steaming_dimsum_table"
          teamMode={false}
          botCount={3}
          botDifficulty="normal"
          skillsEnabled={true}
          meshStyle="3d-glb"
          reducedMotion={true}
          mobileTab="match"
          roundDurationSec={90}
          onSelectRoundDuration={() => undefined}
          onMobileTabChange={() => undefined}
          onSelectPlushie={() => undefined}
          onSelectColor={() => undefined}
          onSelectAccessory={() => undefined}
          onSelectMode={() => undefined}
          onSelectMap={() => undefined}
          onToggleTeamMode={() => undefined}
          onSelectTeam={() => undefined}
          onConfigureBots={() => undefined}
          onToggleSkills={() => undefined}
          onStart={() => undefined}
          onReady={() => undefined}
        />,
      ),
    );

    expect(html).toContain('lobby-round-duration-selector');
    expect(html).toContain('lobby-round-duration-60');
    expect(html).toContain('lobby-round-duration-90');
    expect(html).toContain('lobby-round-duration-120');
    expect(html).toContain('60s');
    expect(html).toContain('90s');
    expect(html).toContain('120s');
  });

  it('ARENA_MAP_IDS unlocks all 12 canonical maps with localized hazard badges', () => {
    expect(ARENA_MAP_IDS).toHaveLength(12);
    expect(ARENA_MAP_IDS).toContain('boba_milk_tea_factory');
    expect(ARENA_MAP_IDS).toContain('sweet_canyon');
    expect(ARENA_MAP_IDS).toContain('toy_train_station');
    expect(ARENA_MAP_IDS).toContain('tet_candy_tray');
    expect(ARENA_MAP_IDS).toContain('gummy_plains');
    expect(ARENA_MAP_IDS).toContain('gummy_spring_box');

    expect(getMapHazardBadge('toy_train_station', true)).toContain('Tàu hỏa');
    expect(getMapHazardBadge('tet_candy_tray', true)).toContain('Khay mứt');
    expect(getMapHazardBadge('gummy_plains', true)).toContain('Sàn màu');
  });
});
