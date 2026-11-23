import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GhostToyHUD, computeCooldownProgress } from '../GhostToyHUD';
import { BonkimalsMatchOverlays } from '../BonkimalsMatchOverlays';
import { INITIAL_RENDER_STATE } from '../../lib/useGameRenderState';

describe('GhostToyHUD & BonkimalsMatchOverlays', () => {
  it('computes non-negative clamped cooldown progress (0..100)', () => {
    expect(computeCooldownProgress(5, 5)).toBe(0);
    expect(computeCooldownProgress(2.5, 5)).toBe(50);
    expect(computeCooldownProgress(0, 5)).toBe(100);
    expect(computeCooldownProgress(-1, 5)).toBe(100);
    expect(computeCooldownProgress(8, 5)).toBe(0);
  });

  it('localizes GhostToyHUD labels in both Vietnamese and English', () => {
    const viHtml = renderToStaticMarkup(React.createElement(GhostToyHUD, { hauntCooldownSec: 0, vi: true }));
    expect(viHtml).toContain('SẴN SÀNG PHÁ RỐI');
    expect(viHtml).toContain('Đang xem: Tự do');

    const enHtml = renderToStaticMarkup(React.createElement(GhostToyHUD, { hauntCooldownSec: 0, vi: false }));
    expect(enHtml).toContain('READY TO HAUNT');
    expect(enHtml).toContain('Spectating: Free');
    expect(enHtml).toContain('Boo [E]');
  });

  it('does not render a duplicate GhostToyHUD inside BonkimalsMatchOverlays', () => {
    const html = renderToStaticMarkup(
      React.createElement(BonkimalsMatchOverlays, {
        vi: true,
        renderState: { ...INITIAL_RENDER_STATE, phase: 'SCRAMBLE', eliminated: true, hauntCooldownSec: 2 },
      }),
    );
    expect(html).not.toContain('bonkimals-ghost-toy-hud');
  });
});
