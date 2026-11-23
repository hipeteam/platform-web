import { describe, expect, it } from 'vitest';
import { formatHudTimerLabel } from '../components/MatchHudOverlay';
import { ROOM_MODE_OPTIONS } from '../components/LobbySettingsPanel';
import { TUTORIAL_STEPS } from '../components/BonkimalsTutorialModal';
import { SPECTATOR_BENCH_Y } from '../three/ArenaBackdropAndProps';

describe('Bonkimals UI/UX Audit Regressions', () => {
  it('formats WAITING/COUNTDOWN 0s as -- instead of red 0s and formats active seconds cleanly', () => {
    expect(formatHudTimerLabel('WAITING', 0)).toBe('--');
    expect(formatHudTimerLabel('COUNTDOWN', 0)).toBe('--');
    expect(formatHudTimerLabel('SCRAMBLE', 45)).toBe('45s');
    expect(formatHudTimerLabel('SCRAMBLE', 12.2)).toBe('13s');
  });

  it('grounds 3D spectators on benches instead of floating at y=1.8', () => {
    expect(SPECTATOR_BENCH_Y).toBeGreaterThanOrEqual(0);
    expect(SPECTATOR_BENCH_Y).toBeLessThan(0.5);
  });

  it('uses clean Vietnamese labels in ROOM_MODE_OPTIONS without typos', () => {
    const viLabels = ROOM_MODE_OPTIONS.map((o) => o.viLabel);
    expect(viLabels).toContain('Sàn Đổi Màu');
    expect(viLabels).toContain('Cúp Tiệc Tùng');
    expect(viLabels).not.toContain('Tóng Màu');
    expect(viLabels).not.toContain('Cung Hạ Hội');
  });

  it('has zero garbled or typo strings in TUTORIAL_STEPS', () => {
    const joined = TUTORIAL_STEPS.map((s) => `${s.titleVi} ${s.descVi} ${s.descEn}`).join('\n');
    expect(joined).not.toContain('béquip');
    expect(joined).not.toContain('circulator');
    expect(joined).not.toContain('Nhóm Phím');
  });
});
