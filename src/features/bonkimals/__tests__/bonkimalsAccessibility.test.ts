import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BONKIMALS_SETTINGS,
  getColorblindFilterCss,
  saveBonkimalsSettings,
} from '../lib/bonkimalsSettings';

describe('Bonkimals Phase 9 Accessibility Settings', () => {
  it('returns valid CSS filters for all 3 colorblind modes', () => {
    expect(getColorblindFilterCss('none')).toBe('none');
    expect(getColorblindFilterCss('protanopia')).toContain('hue-rotate');
    expect(getColorblindFilterCss('deuteranopia')).toContain('hue-rotate');
    expect(getColorblindFilterCss('tritanopia')).toContain('hue-rotate');
  });

  it('clamps uiScale to [0.8, 1.4] and normalizes colorblindMode & oneButtonMode', () => {
    const saved = saveBonkimalsSettings({
      ...DEFAULT_BONKIMALS_SETTINGS,
      colorblindMode: 'deuteranopia',
      uiScale: 2.5,
      oneButtonMode: true,
    });
    expect(saved.colorblindMode).toBe('deuteranopia');
    expect(saved.uiScale).toBe(1.4);
    expect(saved.oneButtonMode).toBe(true);

    const low = saveBonkimalsSettings({
      ...DEFAULT_BONKIMALS_SETTINGS,
      uiScale: 0.2,
    });
    expect(low.uiScale).toBe(0.8);
  });
});
