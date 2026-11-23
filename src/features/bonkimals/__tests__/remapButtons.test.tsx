import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { describe, expect, it } from 'vitest';
import { RemapButtons, resolveRemapKeyEvent } from '../components/RemapButtons';
import { DEFAULT_KEYMAP } from '../lib/bonkimalsKeymap';
import { DEFAULT_BONKIMALS_SETTINGS } from '../lib/bonkimalsSettings';

describe('RemapButtons key capture & dark mode', () => {
  it('cancels listening on Escape without binding Escape', () => {
    expect(resolveRemapKeyEvent('Escape')).toEqual({ kind: 'cancel' });
  });

  it('normalizes Spacebar to Space and uppercases single-character keys', () => {
    expect(resolveRemapKeyEvent(' ')).toEqual({ kind: 'bind', normalizedKey: 'Space' });
    expect(resolveRemapKeyEvent('k')).toEqual({ kind: 'bind', normalizedKey: 'K' });
    expect(resolveRemapKeyEvent('ArrowUp')).toEqual({ kind: 'bind', normalizedKey: 'ArrowUp' });
  });

  it('ignores bare modifier / dead keys', () => {
    expect(resolveRemapKeyEvent('Unidentified')).toEqual({ kind: 'ignore' });
    expect(resolveRemapKeyEvent('Dead')).toEqual({ kind: 'ignore' });
  });

  it('renders cleanly in Dark Mode with proper Vietnamese title and live keymap prop', () => {
    const darkTheme = createTheme({ palette: { mode: 'dark' } });
    const html = renderToStaticMarkup(
      <ThemeProvider theme={darkTheme}>
        <RemapButtons
          open
          vi
          settings={DEFAULT_BONKIMALS_SETTINGS}
          keymap={{ ...DEFAULT_KEYMAP, jump: 'K' }}
          onClose={() => undefined}
          onKeymapChange={() => undefined}
          onResetKeymap={() => undefined}
        />
      </ThemeProvider>,
    );
    expect(html).toContain('Cài Đặt Gán Phím');
    expect(html).not.toContain('Nhóm Phím Cài Đặt');
    expect(html).not.toContain('#1e293b');
  });
});
