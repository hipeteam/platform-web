import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { describe, expect, it } from 'vitest';
import { PauseSettingsModal } from '../components/PauseSettingsModal';
import { DEFAULT_BONKIMALS_SETTINGS } from '../lib/bonkimalsSettings';

describe('PauseSettingsModal Dark Mode & Copy', () => {
  it('does not hardcode light #fffdfb surface in dark mode and uses proper Vietnamese remap copy', () => {
    const darkTheme = createTheme({ palette: { mode: 'dark' } });
    const html = renderToStaticMarkup(
      <ThemeProvider theme={darkTheme}>
        <PauseSettingsModal
          open
          vi
          muted={false}
          settings={DEFAULT_BONKIMALS_SETTINGS}
          onResume={() => undefined}
          onToggleMute={() => undefined}
          onSettingsChange={() => undefined}
          onOpenTutorial={() => undefined}
          onLeaveRoom={() => undefined}
          onOpenRemap={() => undefined}
        />
      </ThemeProvider>,
    );
    expect(html).not.toContain('#fffdfb');
    expect(html).toContain('Gán phím điều khiển');
    expect(html).toContain('Đổi phím');
    expect(html).not.toContain('Nhóm phím');
  });
});
