import { describe, expect, it } from 'vitest';
import type { PaletteMode } from '@mui/material';
import {
  accent,
  accentTokens,
  border,
  borderTokens,
  semantic,
  semanticTokens,
  shadow,
  shadowTokens,
  surface,
  surfaceTokens,
  text,
  textTokens,
  type SemanticTone,
} from '../design-tokens';

const MODES: PaletteMode[] = ['light', 'dark'];

describe('design-tokens', () => {
  it('resolves all surface tokens for both light and dark modes', () => {
    const keys = ['glass', 'card', 'elevated', 'inset'] as const;
    for (const key of keys) {
      for (const mode of MODES) {
        const value = surface(key, mode);
        expect(value).toBe(surfaceTokens[key][mode]);
        expect(value.length).toBeGreaterThan(0);
      }
      expect(surface(key, 'light')).not.toBe(surface(key, 'dark'));
    }
    expect(surfaceTokens.hud).toBeTruthy();
  });

  it('resolves all border tokens for both light and dark modes', () => {
    const keys = Object.keys(borderTokens) as Array<keyof typeof borderTokens>;
    for (const key of keys) {
      for (const mode of MODES) {
        const value = border(key, mode);
        expect(value).toBe(borderTokens[key][mode]);
        expect(value.length).toBeGreaterThan(0);
      }
    }
  });

  it('resolves all shadow tokens for both light and dark modes', () => {
    const keys = Object.keys(shadowTokens) as Array<keyof typeof shadowTokens>;
    for (const key of keys) {
      for (const mode of MODES) {
        const value = shadow(key, mode);
        expect(value).toBe(shadowTokens[key][mode]);
        expect(value.length).toBeGreaterThan(0);
      }
    }
  });

  it('resolves all semantic tones with text, bg, and border for light and dark modes', () => {
    const tones: SemanticTone[] = ['success', 'warning', 'error', 'info', 'neutral'];
    for (const tone of tones) {
      for (const mode of MODES) {
        const resolved = semantic(tone, mode);
        expect(resolved).toEqual(semanticTokens[tone][mode]);
        expect(resolved.text).toMatch(/^#[0-9a-fA-F]{6}$/);
        expect(resolved.bg).toContain('rgba(');
        expect(resolved.border).toContain('rgba(');
      }
      expect(semantic(tone, 'light').text).not.toBe(semantic(tone, 'dark').text);
    }
  });

  it('resolves text and accent tokens for both light and dark modes', () => {
    const textKeys = Object.keys(textTokens) as Array<keyof typeof textTokens>;
    for (const key of textKeys) {
      for (const mode of MODES) {
        expect(text(key, mode)).toBe(textTokens[key][mode]);
      }
    }

    const accentKeys = Object.keys(accentTokens) as Array<keyof typeof accentTokens>;
    for (const key of accentKeys) {
      for (const mode of MODES) {
        expect(accent(key, mode)).toBe(accentTokens[key][mode]);
      }
    }
  });
});
