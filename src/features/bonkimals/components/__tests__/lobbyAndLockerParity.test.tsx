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

describe('Party Animals 3D Locker Title Screen & Room Lobby Parity', () => {
  it('getPlushieStatBars returns distinct tactical profiles for light, medium, and heavy plushies', () => {
    const light = getPlushieStatBars('light');
    const medium = getPlushieStatBars('medium');
    const heavy = getPlushieStatBars('heavy');
    const fallback = getPlushieStatBars(undefined);

    expect(light.labelVi).toBe('Hạng Nhẹ');
    expect(light.labelEn).toBe('Light Class');
    expect(light.speed).toBeGreaterThan(heavy.speed);
    expect(heavy.knockbackResist).toBeGreaterThan(light.knockbackResist);
    expect(light.jump).toBeGreaterThan(heavy.jump);
    expect(fallback).toEqual(medium);
  });

  it('getMapHazardBadge returns localized hazard tags for the 4 signature arenas', () => {
    expect(getMapHazardBadge('steaming_dimsum_table', true)).toContain('Hơi nước');
    expect(getMapHazardBadge('cotton_peaks', true)).toContain('Băng trơn');
    expect(getMapHazardBadge('floating_ducky_tub', true)).toContain('Sóng');
    expect(getMapHazardBadge('bouncy_arena', true)).toContain('Đệm nhún');
    expect(getMapHazardBadge('unknown_arena', true)).toBe('⚡ Sàn hỗn chiến');
  });

  it('resolveQuickBotRoomCode always routes to pure Party Animals BOT-PARTY room', () => {
    expect(resolveQuickBotRoomCode('plushie_knockout')).toBe('BOT-PARTY');
    expect(resolveQuickBotRoomCode()).toBe('BOT-PARTY');
  });

  it('BonkimalsLobbyPage renders 3D Locker Dock without fake leaderboard or legacy mode chips', () => {
    const html = renderToStaticMarkup(withProviders(<BonkimalsLobbyPage />));
    expect(html).toContain('bonkimals-home-quick-play');
    expect(html).toContain('bonkimals-home-create-room');
    expect(html).toContain('bonkimals-home-rooms-btn');
    expect(html).toContain('bonkimals-tutorial-btn');
    expect(html).toContain('bonkimals-locker-dock');
    expect(html).toContain('locker-prev-plushie');
    expect(html).toContain('locker-next-plushie');
    expect(html).toContain('bonkimals-home-roster-btn');
    expect(html).not.toContain('1,420');
    expect(html).not.toContain('Sàn Đổi Màu');
    expect(html).not.toContain('Kẹo Dẻo Rush');
  });

  it('LobbySettingsPanel renders 4 signature arena cards, weight class, stat bars, and ZERO secondary 360 WebGL preview', () => {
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
          selectedMapId="steaming_dimsum_table"
          teamMode={false}
          botCount={5}
          botDifficulty="normal"
          mobileTab="character"
          onMobileTabChange={() => undefined}
          onSelectPlushie={() => undefined}
          onSelectColor={() => undefined}
          onSelectAccessory={() => undefined}
          onSelectMap={() => undefined}
          onToggleTeamMode={() => undefined}
          onSelectTeam={() => undefined}
          onConfigureBots={() => undefined}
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
    expect(html).toContain('map-card-steaming_dimsum_table');
    expect(html).toContain('map-card-cotton_peaks');
    expect(html).toContain('map-card-floating_ducky_tub');
    expect(html).toContain('map-card-bouncy_arena');
    expect(html).not.toContain('lobby-plushie-360-preview');
    expect(html).not.toContain('lobby-chaos-toggle');
  });

  it('pickRandomPlushieLoadout returns valid playable plushie, swatch color, and accessory', () => {
    const loadout = pickRandomPlushieLoadout(() => 0.5);
    expect(PLAYABLE_PLUSHIES.some((p) => p.id === loadout.plushieId)).toBe(true);
    expect(PLUSHIE_COLOR_SWATCHES.some((s) => s.color === loadout.color)).toBe(true);
    expect(SOCKET_ACCESSORIES.some((a) => a.id === loadout.accessory)).toBe(true);
  });

  it('exports DEFAULT_PARTY_ROUND_DURATION_SEC = 90, ROUND_DURATION_OPTIONS = [60, 90, 120], and 4 official arenas', () => {
    expect(DEFAULT_PARTY_ROUND_DURATION_SEC).toBe(90);
    expect(ROUND_DURATION_OPTIONS).toEqual([60, 90, 120]);
    expect(ARENA_MAP_IDS).toHaveLength(4);
  });
});
