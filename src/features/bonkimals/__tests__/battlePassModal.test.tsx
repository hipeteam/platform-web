import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { BattlePassModal } from '../components/BattlePassModal';

vi.mock('@/lib/language-context', () => ({
  useLanguage: () => ({
    lang: 'vi' as const,
    setLang: () => undefined,
    toggleLang: () => undefined,
    t: (viText: string) => viText,
  }),
}));

describe('BattlePassModal', () => {
  it('renders skeleton loading on initial modal opening markup', () => {
    const html = renderToStaticMarkup(<BattlePassModal open onClose={() => undefined} />);

    // Initially, skeleton markup should be rendered
    expect(html).toContain('data-testid="battlepass-skeleton"');
    expect(html).toContain('MuiSkeleton-root');
    expect(html).toContain('bonkimals-battlepass-modal');
  });

  it('renders closed dialog when open is false', () => {
    const html = renderToStaticMarkup(<BattlePassModal open={false} onClose={() => undefined} />);
    expect(html).not.toContain('battlepass-skeleton');
  });
});
