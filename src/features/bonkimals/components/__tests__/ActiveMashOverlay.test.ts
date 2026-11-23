import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ActiveMashOverlay } from '../ActiveMashOverlay';

describe('ActiveMashOverlay', () => {
  it('renders localized Vietnamese and English prompts without typos', () => {
    const viHtml = renderToStaticMarkup(
      React.createElement(ActiveMashOverlay, { active: true, presses: 5, required: 10, remaining: 3.2, vi: true }),
    );
    expect(viHtml).toContain('NHẤN NHANH LÊN!');
    expect(viHtml).not.toContain('NHẠNH THẾ NÀO!');
    expect(viHtml).toContain('50%');
    expect(viHtml).toContain('5 / 10');
    expect(viHtml).toContain('4s');

    const enHtml = renderToStaticMarkup(
      React.createElement(ActiveMashOverlay, { active: true, presses: 10, required: 10, remaining: 1, vi: false }),
    );
    expect(enHtml).toContain('MASH FAST!');
    expect(enHtml).toContain('100%');
  });

  it('returns null when inactive', () => {
    const html = renderToStaticMarkup(
      React.createElement(ActiveMashOverlay, { active: false, presses: 0, required: 10, remaining: 2 }),
    );
    expect(html).toBe('');
  });
});
