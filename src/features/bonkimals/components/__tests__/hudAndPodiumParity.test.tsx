import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/language-context', () => ({
  useLanguage: () => ({
    lang: 'vi' as const,
    setLang: () => undefined,
    toggleLang: () => undefined,
    t: (viText: string) => viText,
  }),
}));

import { MatchHudOverlay, type MatchHudSnapshot } from '../MatchHudOverlay';
import {
  computeMatchSuperlatives,
  ResultsPodium,
  type PodiumPlacement,
} from '../ResultsPodium';

const theme = createTheme();

function withTheme(node: React.ReactElement): React.ReactElement {
  return <ThemeProvider theme={theme}>{node}</ThemeProvider>;
}

function makeHud(overrides: Partial<MatchHudSnapshot> = {}): MatchHudSnapshot {
  return {
    mode: 'plushie_knockout',
    phase: 'SCRAMBLE',
    roundNumber: 1,
    maxRounds: 3,
    safeColor: null,
    remainingSec: 42,
    chaosCard: null,
    stamina: 100,
    maxStamina: 100,
    dizzy: 0,
    koRemaining: 0,
    heldItem: null,
    grabLeft: false,
    grabRight: false,
    placements: [],
    ...overrides,
  };
}

const baseHudProps = {
  vi: true,
  meId: 'p1',
  busy: null,
  skillsEnabled: true,
  reducedMotion: true,
  selectedPlushieId: 'bo',
  selectedColor: null,
  selectedAccessory: 'none' as const,
  emoteWheelOpen: false,
  recentEmote: null,
  chargeProgress: 0,
  inputModeOverride: 'desktop' as const,
  onJoystickMove: () => undefined,
  onTriggerAction: () => undefined,
  onHoldAction: () => undefined,
  onToggleEmoteWheel: () => undefined,
  onSelectEmote: () => undefined,
  onCloseEmoteWheel: () => undefined,
  onQuickRematch: () => undefined,
  onRestart: () => undefined,
  onBackToLobby: () => undefined,
};

describe('Task 7: In-Match Diegetic HUD & Photo-Op Podium Awards Parity', () => {
  it('MatchHudOverlay renders charge meter, dual-hand grab indicator, and exhausted warning badge', () => {
    const html = renderToStaticMarkup(
      withTheme(
        <MatchHudOverlay
          {...baseHudProps}
          chargeProgress={0.72}
          hud={makeHud({
            stamina: 14,
            grabLeft: true,
            grabRight: true,
          })}
        />,
      ),
    );

    expect(html).toContain('hud-charge-meter');
    expect(html).toContain('GỒNG ĐẤM 72%');
    expect(html).toContain('hud-grab-hands-indicator');
    expect(html).toContain('Tay trái');
    expect(html).toContain('Tay phải');
    expect(html).toContain('hud-exhausted-badge');
    expect(html).toContain('THỞ DỐC');
  });

  it('MatchHudOverlay renders interactive GhostToyHUD with spectatedPlayerName when eliminated', () => {
    const html = renderToStaticMarkup(
      withTheme(
        <MatchHudOverlay
          {...baseHudProps}
          spectatedPlayerName="Mochi Bot"
          onCycleSpectate={() => undefined}
          hud={makeHud({
            eliminated: true,
            hauntCooldownSec: 0,
          })}
        />,
      ),
    );

    expect(html).toContain('bonkimals-ghost-toy-hud');
    expect(html).toContain('ghost-hud-haunt-btn');
    expect(html).toContain('ghost-hud-boo-btn');
    expect(html).toContain('ghost-hud-spectate-btn');
    expect(html).toContain('Đang xem: Mochi Bot');
  });

  it('computeMatchSuperlatives assigns Party Animals titles for VI and EN', () => {
    const placements: PodiumPlacement[] = [
      { player_id: 'p1', display_name: 'Bạn', score: 30, safe_rounds: 3, rank: 1, plushie_type: 'mochi' },
      { player_id: 'p2', display_name: 'Gấu Bơ', score: 20, safe_rounds: 2, rank: 2, plushie_type: 'bo' },
      { player_id: 'p3', display_name: 'Khủng Long Bự', score: 12, safe_rounds: 1, rank: 3, plushie_type: 'bu' },
    ];

    const viAwards = computeMatchSuperlatives(placements, true);
    expect(viAwards.p1).toBe('👑 Quán Quân Võ Đài');
    expect(viAwards.p2).toBe('🥊 Tay Đấm Thép');
    expect(viAwards.p3).toBe('🛡️ Thú Bông Bất Khuất');

    const enAwards = computeMatchSuperlatives(placements, false);
    expect(enAwards.p1).toBe('👑 Arena Champion');
    expect(enAwards.p2).toBe('🥊 Heavy Striker');
    expect(enAwards.p3).toBe('🛡️ Iron Plushie');
  });

  it('ResultsPodium renders superlative titles, per-player species customization, and Polaroid frame', () => {
    const placements: PodiumPlacement[] = [
      {
        player_id: 'p1',
        display_name: 'Mochi Pro',
        score: 30,
        safe_rounds: 3,
        rank: 1,
        plushie_type: 'mochi',
        color: '#f9a8d4',
        accessory: 'crown',
      },
      {
        player_id: 'p2',
        display_name: 'Dino Bu',
        score: 20,
        safe_rounds: 2,
        rank: 2,
        plushie_type: 'bu',
        color: '#86efac',
        accessory: 'sunglasses',
      },
      {
        player_id: 'p3',
        display_name: 'Miu',
        score: 10,
        safe_rounds: 1,
        rank: 3,
        plushie_type: 'miu',
      },
    ];

    const html = renderToStaticMarkup(
      withTheme(
        <ResultsPodium
          arenaMode
          myPlayerId="p1"
          placements={placements}
          initialPolaroidOpen
        />,
      ),
    );

    expect(html).toContain('bonkimals-results-podium');
    expect(html).toContain('bonkimals-podium-photo-btn');
    expect(html).toContain('bonkimals-podium-polaroid-frame');
    expect(html).toContain('Quán Quân Võ Đài');
    expect(html).toContain('Tay Đấm Thép');
    expect(html).toContain('Thú Bông Bất Khuất');
    expect(html).toContain('#f9a8d4');
    expect(html).toContain('#86efac');
  });

  it('MatchHudOverlay renders touch-jump-btn, touch-block-btn, and large touch-mash-wake-btn when mash is active on mobile', () => {
    const htmlNormal = renderToStaticMarkup(
      withTheme(
        <MatchHudOverlay
          vi
          hud={{
            mode: 'plushie_knockout',
            phase: 'SCRAMBLE',
            roundNumber: 1,
            maxRounds: 3,
            safeColor: null,
            remainingSec: 60,
            chaosCard: null,
            stamina: 80,
            maxStamina: 100,
            dizzy: 0,
            koRemaining: 0,
            heldItem: null,
            grabLeft: false,
            grabRight: false,
            placements: [],
          }}
          meId="p1"
          busy={null}
          skillsEnabled
          reducedMotion
          selectedPlushieId="bo"
          selectedColor={null}
          selectedAccessory="none"
          emoteWheelOpen={false}
          recentEmote={null}
          chargeProgress={0}
          inputModeOverride="touch"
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
    expect(htmlNormal).toContain('touch-jump-btn');
    expect(htmlNormal).toContain('touch-block-btn');

    const htmlMash = renderToStaticMarkup(
      withTheme(
        <MatchHudOverlay
          vi
          hud={{
            mode: 'plushie_knockout',
            phase: 'SCRAMBLE',
            roundNumber: 1,
            maxRounds: 3,
            safeColor: null,
            remainingSec: 45,
            chaosCard: null,
            mash: { presses: 2, required: 8, remaining: 2.4 },
            stamina: 50,
            maxStamina: 100,
            dizzy: 100,
            koRemaining: 2.4,
            heldItem: null,
            grabLeft: false,
            grabRight: false,
            placements: [],
          }}
          meId="p1"
          busy={null}
          skillsEnabled
          reducedMotion
          selectedPlushieId="bo"
          selectedColor={null}
          selectedAccessory="none"
          emoteWheelOpen={false}
          recentEmote={null}
          chargeProgress={0}
          inputModeOverride="touch"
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
    expect(htmlMash).toContain('touch-mash-wake-btn');
    expect(htmlMash).toContain('NHÁY ĐỂ TỈNH!');
  });

  it('MatchHudOverlay renders weapon ammo/bomb fuse badge and hazard telegraph warning banner', () => {
    const html = renderToStaticMarkup(
      withTheme(
        <MatchHudOverlay
          vi
          hud={{
            mode: 'plushie_knockout',
            phase: 'SCRAMBLE',
            roundNumber: 1,
            maxRounds: 3,
            safeColor: null,
            remainingSec: 46,
            chaosCard: null,
            stamina: 80,
            maxStamina: 100,
            dizzy: 0,
            koRemaining: 0,
            heldItem: 'frying_pan',
            heldItemUses: 4,
            heldItemMaxUses: 5,
            bombFuseSec: null,
            hazardTelegraph: {
              labelVi: '🚂 CẨN THẬN: Tàu hỏa sắp lao ngang sân!',
              labelEn: '🚂 WARNING: Toy Train approaching!',
              severity: 'error',
            },
            grabLeft: false,
            grabRight: false,
            placements: [],
          }}
          meId="p1"
          busy={null}
          skillsEnabled
          reducedMotion
          selectedPlushieId="bo"
          selectedColor={null}
          selectedAccessory="none"
          emoteWheelOpen={false}
          recentEmote={null}
          chargeProgress={0}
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
    expect(html).toContain('hud-weapon-ammo-badge');
    expect(html).toContain('4/5');
    expect(html).toContain('hud-hazard-telegraph-banner');
    expect(html).toContain('Tàu hỏa');
  });
});
