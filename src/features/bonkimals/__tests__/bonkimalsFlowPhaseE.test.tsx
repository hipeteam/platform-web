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
  LanguageProviderWrapper: ({ children }: { children: React.ReactNode }) => React.createElement(React.Fragment, null, children),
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

import { CountdownOverlay } from '../components/CountdownOverlay';
import {
  ARENA_MAP_IDS,
  LobbySettingsPanel,
  ROOM_MODE_OPTIONS,
} from '../components/LobbySettingsPanel';
import { MatchHudOverlay, type KillFeedItem, type MatchHudSnapshot } from '../components/MatchHudOverlay';
import { PauseSettingsModal } from '../components/PauseSettingsModal';
import { PhaseBanner } from '../components/PhaseBanner';
import { PlushieRosterModal } from '../components/PlushieRosterModal';
import { ResultsPodium } from '../components/ResultsPodium';
import { listBonkimalsRooms } from '../api/bonkimalsApi';
import {
  BONKIMALS_SETTINGS_STORAGE_KEY,
  DEFAULT_BONKIMALS_SETTINGS,
  loadBonkimalsSettings,
  saveBonkimalsSettings,
} from '../lib/bonkimalsSettings';
import { BonkimalsLobbyPage } from '../pages/BonkimalsLobbyPage';
import { PLAYABLE_PLUSHIES } from '../theme';
import { api } from '@/services/api';

const theme = createTheme();

function withProviders(node: React.ReactElement): React.ReactElement {
  return (
    <ThemeProvider theme={theme}>
      <MemoryRouter>{node}</MemoryRouter>
    </ThemeProvider>
  );
}

describe('Bonkimals Party Animals 4-Screen Flow', () => {
  it('Screen 1: renders BonkimalsLobbyPage 3D Locker Home with primary CTAs and safe listBonkimalsRooms fallback', async () => {
    const html = renderToStaticMarkup(withProviders(<BonkimalsLobbyPage />));
    expect(html).toContain('bonkimals-home-quick-play');
    expect(html).toContain('bonkimals-home-create-room');
    expect(html).toContain('bonkimals-home-rooms-btn');
    expect(html).toContain('bonkimals-home-roster-btn');
    expect(html).toContain('bonkimals-tutorial-btn');
    expect(html).toContain('bonkimals-locker-dock');

    const getSpy = vi.spyOn(api, 'get').mockRejectedValueOnce(new Error('Network offline'));
    const rooms = await listBonkimalsRooms();
    expect(rooms).toEqual([]);
    getSpy.mockRestore();
  });

  it('renders PlushieRosterModal with all playable plushie species and stat bars', () => {
    const html = renderToStaticMarkup(
      withProviders(
        <PlushieRosterModal
          open
          vi
          webglSupported={false}
          onClose={() => undefined}
        />,
      ),
    );
    expect(html).toContain('bonkimals-roster-modal');
    for (const pl of PLAYABLE_PLUSHIES) {
      expect(html).toContain(`roster-species-${pl.id}`);
    }
    expect(html).toContain('/5');
  });

  it('Screen 2: locks LobbySettingsPanel to Last Stand First-to-3-Crowns with 4 signature arenas and waiting roster slots', () => {
    expect(ROOM_MODE_OPTIONS).toHaveLength(1);
    expect(ROOM_MODE_OPTIONS[0].id).toBe('plushie_knockout');
    expect(ARENA_MAP_IDS).toEqual([
      'steaming_dimsum_table',
      'cotton_peaks',
      'floating_ducky_tub',
      'bouncy_arena',
    ]);

    const html = renderToStaticMarkup(
      withProviders(
        <LobbySettingsPanel
          vi
          isHost
          isLocalBotRoom
          busy={null}
          meId="guest_player"
          maxPlayers={8}
          players={[
            {
              player_id: 'guest_player',
              display_name: 'Bạn',
              is_host: true,
              ready: true,
              connected: true,
              plushie_type: 'bo',
            },
          ]}
          myReady
          myTeamId={0}
          selectedPlushieId="bo"
          selectedColor={null}
          selectedAccessory="none"
          selectedMapId="steaming_dimsum_table"
          teamMode={false}
          botCount={5}
          botDifficulty="normal"
          mobileTab="match"
          roomCode="BOT-PARTY"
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

    expect(html).toContain('bonkimals-arena-mode-badge');
    // Room code badge lives exclusively in RoomTopBar (not duplicated inside settings card)
    expect(html).not.toContain('lobby-copy-room-code');
    expect(html).toContain('lobby-roster-slot-0');
    expect(html).toContain('lobby-roster-slot-5');
    expect(html).toContain('bonkimals-start-match-btn');
    expect(html).not.toContain('Sàn Màu');
    expect(html).not.toContain('Tranh Kẹo');
    expect(html).not.toContain('Party Cup');
  });

  it('Screen 3 & 4: renders CountdownOverlay, Minimalist Match HUD, Round Banner, and 3D Championship Podium overlay', () => {
    const cd3 = renderToStaticMarkup(withProviders(<CountdownOverlay remaining={2.4} />));
    expect(cd3).toContain('bonkimals-countdown-overlay');
    expect(cd3).toContain('3');

    const cdBonk = renderToStaticMarkup(withProviders(<CountdownOverlay remaining={null} showBonk />));
    expect(cdBonk).toContain('BONK!');

    const killFeed: KillFeedItem[] = [
      {
        id: 'kf-1',
        victimId: 'bot_1',
        victimName: 'Mochi Bot',
        killerId: 'guest_player',
        killerName: 'Bạn',
        cause: 'ring_out',
        timestamp: 1000,
      },
    ];

    const hud: MatchHudSnapshot = {
      mode: 'plushie_knockout',
      partyCupMode: false,
      phase: 'SCRAMBLE',
      roundNumber: 1,
      maxRounds: 3,
      safeColor: null,
      remainingSec: 45,
      chaosCard: null,
      activeChaosCard: null,
      stamina: 88,
      maxStamina: 100,
      dizzy: 12,
      koRemaining: 0,
      heldItem: null,
      grabLeft: false,
      grabRight: false,
      aliveCount: 3,
      totalCount: 6,
      killFeed,
      playerRoster: [
        { id: 'guest_player', name: 'Bạn', plushieId: 'bo', score: 10, roundWins: 1, eliminated: false, dizzy: 0 },
        { id: 'bot_1', name: 'Mochi Bot', plushieId: 'mochi', score: 0, roundWins: 0, eliminated: true, dizzy: 100, isBot: true },
      ],
      placements: [
        { player_id: 'guest_player', display_name: 'Bạn', score: 10, safe_rounds: 1, rank: 1 },
        { player_id: 'bot_1', display_name: 'Mochi Bot', score: 0, safe_rounds: 0, rank: 2 },
      ],
    };

    const hudHtml = renderToStaticMarkup(
      withProviders(
        <MatchHudOverlay
          vi
          hud={hud}
          meId="guest_player"
          busy={null}
          skillsEnabled
          reducedMotion={false}
          selectedPlushieId="bo"
          selectedColor={null}
          selectedAccessory="none"
          emoteWheelOpen={false}
          recentEmote={null}
          chargeProgress={0}
          inputModeOverride="desktop"
          onJoystickMove={() => undefined}
          onTriggerAction={() => undefined}
          onHoldAction={() => undefined}
          onToggleEmoteWheel={() => undefined}
          onSelectEmote={() => undefined}
          onCloseEmoteWheel={() => undefined}
          onQuickRematch={() => undefined}
          onRestart={() => undefined}
          onBackToLobby={() => undefined}
        />,
      ),
    );
    expect(hudHtml).toContain('bonkimals-live-scoreboard');
    expect(hudHtml).toContain('bonkimals-kill-feed');
    expect(hudHtml).toContain('Mochi Bot');
    expect(hudHtml).toContain('bonkimals-desktop-key-hints');
    expect(hudHtml).not.toContain('bonkimals-touch-hud');

    // Screen 4 finished overlay leaves center open for 3D Podium
    const finishedHtml = renderToStaticMarkup(
      withProviders(
        <MatchHudOverlay
          vi
          hud={{ ...hud, phase: 'FINISHED' }}
          meId="guest_player"
          busy={null}
          skillsEnabled
          reducedMotion={false}
          selectedPlushieId="bo"
          selectedColor={null}
          selectedAccessory="none"
          emoteWheelOpen={false}
          recentEmote={null}
          chargeProgress={0}
          inputModeOverride="desktop"
          onJoystickMove={() => undefined}
          onTriggerAction={() => undefined}
          onHoldAction={() => undefined}
          onToggleEmoteWheel={() => undefined}
          onSelectEmote={() => undefined}
          onCloseEmoteWheel={() => undefined}
          onQuickRematch={() => undefined}
          onRestart={() => undefined}
          onBackToLobby={() => undefined}
        />,
      ),
    );
    expect(finishedHtml).toContain('bonkimals-podium-overlay');
    expect(finishedHtml).toContain('bonkimals-champion-banner');
    expect(finishedHtml).toContain('NHÀ VÔ ĐỊCH ĐẤU TRƯỜNG');
    expect(finishedHtml).toContain('bonkimals-podium-rematch-btn');
    expect(finishedHtml).toContain('bonkimals-podium-lobby-btn');

    const bannerHtml = renderToStaticMarkup(
      withProviders(
        <PhaseBanner
          state="RESOLVE"
          roundNumber={1}
          roundWinnerName="Bạn"
          vi
        />,
      ),
    );
    expect(bannerHtml).toContain('bonkimals-round-banner');
    expect(bannerHtml).toContain('Bạn');

    const podiumHtml = renderToStaticMarkup(
      withProviders(
        <ResultsPodium
          arenaMode
          myPlayerId="guest_player"
          placements={[
            { player_id: 'guest_player', display_name: 'Bạn', score: 25, safe_rounds: 3, rank: 1 },
            { player_id: 'bot_1', display_name: 'Mochi Bot', score: 10, safe_rounds: 1, rank: 2 },
          ]}
        />,
      ),
    );
    expect(podiumHtml).toContain('bonkimals-results-podium');
    expect(podiumHtml).toContain('Quán quân');
    expect(podiumHtml).toContain('Hiệp thắng');
  });

  it('persists PauseSettingsModal graphics & sensitivity settings cleanly', () => {
    const store = new Map<string, string>();
    const prevWindow = (globalThis as { window?: unknown }).window;
    const prevStorage = (globalThis as { localStorage?: unknown }).localStorage;
    Object.defineProperty(globalThis, 'window', { value: {}, configurable: true });
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => { store.set(k, v); },
        removeItem: (k: string) => { store.delete(k); },
      },
      configurable: true,
    });

    try {
      expect(loadBonkimalsSettings()).toEqual(DEFAULT_BONKIMALS_SETTINGS);
      const saved = saveBonkimalsSettings({ ...DEFAULT_BONKIMALS_SETTINGS, graphicsQuality: 'high', cameraSensitivity: 9.9, arenaSize: 'large', highContrast: 'on', gamepadDeadzone: 0.18 });
      expect(saved).toEqual({ ...DEFAULT_BONKIMALS_SETTINGS, graphicsQuality: 'high', cameraSensitivity: 2.0, arenaSize: 'large', highContrast: 'on', gamepadDeadzone: 0.18 });
      expect(store.get(BONKIMALS_SETTINGS_STORAGE_KEY)).toBeTruthy();
      expect(loadBonkimalsSettings()).toEqual({ ...DEFAULT_BONKIMALS_SETTINGS, graphicsQuality: 'high', cameraSensitivity: 2.0, arenaSize: 'large', highContrast: 'on', gamepadDeadzone: 0.18 });
    } finally {
      Object.defineProperty(globalThis, 'window', { value: prevWindow, configurable: true });
      Object.defineProperty(globalThis, 'localStorage', { value: prevStorage, configurable: true });
    }

    const pauseHtml = renderToStaticMarkup(
      withProviders(
        <PauseSettingsModal
          open
          vi
          muted={false}
          settings={{ ...DEFAULT_BONKIMALS_SETTINGS, graphicsQuality: 'medium', cameraSensitivity: 1.2, arenaSize: 'normal', highContrast: 'off', gamepadDeadzone: 0.18 }}
          onResume={() => undefined}
          onToggleMute={() => undefined}
          onSettingsChange={() => undefined}
          onOpenTutorial={() => undefined}
          onLeaveRoom={() => undefined}
          onOpenRemap={() => undefined}
        />,
      ),
    );
    expect(pauseHtml).toContain('bonkimals-pause-modal');
    expect(pauseHtml).toContain('bonkimals-pause-resume');
    expect(pauseHtml).toContain('bonkimals-graphics-low');
    expect(pauseHtml).toContain('bonkimals-graphics-medium');
    expect(pauseHtml).toContain('bonkimals-graphics-high');
  });
});
