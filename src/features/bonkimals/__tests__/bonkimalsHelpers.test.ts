import { describe, expect, it } from 'vitest';
import { normalizeStoredRenderMode } from '../lib/useRenderMode';
import { resolveContrastingAccessoryPalette } from '../three/corgiSculptBuilder';
import { getPlushieGlbUrl } from '../three/plushieGlbLoader';
import { resolveSpeciesId } from '../three/plushieSculptMath';
import {
  HC_CR_GRID_COLS,
  HC_CR_GRID_ROWS,
  HC_GAME_ID,
  HC_MAPS,
  HC_MAX_PLAYERS,
  HC_MIN_PLAYERS,
  HC_PROTOCOL,
  HC_RECONNECT_GRACE_S,
} from '../types';

describe('bonkimals constants and helpers', () => {
  it('exposes protocol/game constants and locks official arenas to 4 signature Last Stand maps', () => {
    expect(HC_PROTOCOL).toBe('bonkimals.v1');
    expect(HC_GAME_ID).toBe('bonkimals');
    expect(HC_MIN_PLAYERS).toBe(2);
    expect(HC_MAX_PLAYERS).toBe(10);
    expect(HC_RECONNECT_GRACE_S).toBe(30);
    expect(HC_CR_GRID_COLS).toBe(12);
    expect(HC_CR_GRID_ROWS).toBe(8);
    expect(HC_MAPS.map((m) => m.id)).toEqual([
      'steaming_dimsum_table',
      'cotton_peaks',
      'floating_ducky_tub',
      'bouncy_arena',
    ]);
    expect(HC_MAPS.every((m) => m.mode === 'plushie_knockout')).toBe(true);
  });

  it('maps render modes and GLB model URLs', () => {
    expect(normalizeStoredRenderMode(null)).toBe('3d-glb');
    expect(normalizeStoredRenderMode('3d')).toBe('3d-glb');
    expect(normalizeStoredRenderMode('3d-glb')).toBe('3d-glb');
    expect(normalizeStoredRenderMode('2.5d')).toBe('3d-geo');
    expect(normalizeStoredRenderMode('3d-geo')).toBe('3d-geo');

    expect(resolveSpeciesId('hatde')).toBe('hatde');
    expect(resolveSpeciesId('unknown')).toBe('bo');
    expect(getPlushieGlbUrl('hatde')).toContain('bonkimals/models/hatde.glb');
    expect(getPlushieGlbUrl('unknown')).toContain('bonkimals/models/bo.glb');
  });

  it('picks contrasting accessory colors based on fur color', () => {
    const yellowFur = resolveContrastingAccessoryPalette('#FFD43B');
    expect(yellowFur.crownMetal).toBe('#E2E8F0');
    expect(yellowFur.ribbonPrimary).not.toBe('#FFD43B');

    const greenFur = resolveContrastingAccessoryPalette('#51CF66');
    expect(greenFur.sproutLeaf).toBe('#FDE047');

    const redFur = resolveContrastingAccessoryPalette('#FF6B6B');
    const blueFur = resolveContrastingAccessoryPalette('#4DABF7');
    expect(redFur.ribbonPrimary).not.toBe(blueFur.ribbonPrimary);
  });
});
