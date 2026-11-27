import React from 'react';
import { Box, Paper, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';

export interface DesktopKeyHintItem {
  id: string;
  keycap: string;
  labelVi: string;
  labelEn: string;
  highlight?: boolean;
}

export interface DesktopKeyHintsProps {
  vi: boolean;
  skillsEnabled?: boolean;
  eliminated?: boolean;
  mashActive?: boolean;
}

export function buildDesktopKeyHintItems(opts: {
  skillsEnabled?: boolean;
  eliminated?: boolean;
  mashActive?: boolean;
}): DesktopKeyHintItem[] {
  if (opts.eliminated) {
    return [
      { id: 'move', keycap: 'WASD', labelVi: 'Bay', labelEn: 'Fly' },
      { id: 'haunt', keycap: 'Space', labelVi: 'Ném phá rối', labelEn: 'Haunt', highlight: true },
      { id: 'emote', keycap: 'V / Tab', labelVi: 'Biểu cảm', labelEn: 'Emote' },
    ];
  }

  return [
    { id: 'move', keycap: 'WASD', labelVi: 'Di chuyển', labelEn: 'Move' },
    { id: 'sprint', keycap: 'Shift', labelVi: 'Nước rút', labelEn: 'Sprint' },
    { id: 'punch', keycap: 'LMB / J', labelVi: 'Đấm · Giữ J đấm mạnh', labelEn: 'Punch · Hold J Heavy' },
    {
      id: 'jump',
      keycap: 'Space',
      labelVi: opts.mashActive ? 'Nháy Space tỉnh dậy!' : 'Nhảy',
      labelEn: opts.mashActive ? 'Mash Space Wake Up!' : 'Jump',
      highlight: Boolean(opts.mashActive),
    },
    { id: 'grab_throw', keycap: 'Giữ LMB / Q·E', labelVi: 'Túm · +RMB Ném', labelEn: 'Grab · +RMB Throw' },
    { id: 'kick_orbit', keycap: 'RMB / K', labelVi: 'Đá · Kéo xoay góc nhìn', labelEn: 'Kick · Drag Orbit' },
    { id: 'dropkick', keycap: 'Space + RMB', labelVi: 'Phi thân đá', labelEn: 'Dropkick' },
    { id: 'headbutt_roll', keycap: 'C / Ctrl', labelVi: 'Húc đầu · Shift+C Lăn', labelEn: 'Headbutt · Shift+C Roll' },
  ];
}

/**
 * Compact, collapsible, non-interactive PC key-cap legend rendered at bottom-center.
 * Auto-minimizes after 10s (toggle with H) to keep 95% of the viewport clear.
 */
export function DesktopKeyHints({
  vi,
  skillsEnabled = true,
  eliminated = false,
  mashActive = false,
}: DesktopKeyHintsProps): React.JSX.Element {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [minimized, setMinimized] = React.useState(false);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setMinimized(true), 10_000);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setMinimized((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const showFull = mashActive || !minimized;

  const items = React.useMemo(
    () => buildDesktopKeyHintItems({ skillsEnabled, eliminated, mashActive }),
    [skillsEnabled, eliminated, mashActive],
  );

  return (
    <Box
      data-testid="bonkimals-desktop-key-hints"
      aria-label={vi ? 'Hướng dẫn phím bàn phím và chuột' : 'Keyboard and mouse control hints'}
      sx={{
        display: { xs: 'none', md: 'block' },
        position: 'absolute',
        bottom: 12,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 5,
        maxWidth: 'calc(100vw - 24px)',
        pointerEvents: 'none',
        userSelect: 'none',
        opacity: showFull ? 0.94 : 0.62,
        transition: 'opacity 200ms ease',
      }}
    >
      <Paper
        elevation={0}
        sx={{
          px: showFull ? 1.4 : 1.05,
          py: showFull ? 0.55 : 0.35,
          borderRadius: '999px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: 1,
          backdropFilter: 'blur(12px)',
          backgroundColor: isDark ? 'rgba(7, 11, 20, 0.78)' : 'rgba(255, 255, 255, 0.86)',
          border: isDark
            ? '1px solid rgba(255, 255, 255, 0.14)'
            : '1px solid rgba(148, 163, 184, 0.45)',
          boxShadow: isDark
            ? '0 10px 28px rgba(0, 0, 0, 0.36)'
            : '0 10px 28px rgba(15, 23, 42, 0.12)',
          pointerEvents: 'none',
        }}
      >
        {!showFull ? (
          <Typography
            variant="caption"
            sx={{
              fontSize: '0.7rem',
              fontWeight: 700,
              color: isDark ? 'rgba(226, 232, 240, 0.88)' : 'rgba(30, 41, 59, 0.85)',
            }}
          >
            {vi ? 'Nhấn H xem phím' : 'Press H for controls'}
          </Typography>
        ) : (
          items.map((item) => (
            <Box
              key={item.id}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.5,
                pointerEvents: 'none',
              }}
            >
              <Box
                component="kbd"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  px: 0.65,
                  py: 0.16,
                  minWidth: 20,
                  borderRadius: '6px',
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  fontSize: '0.64rem',
                  fontWeight: 800,
                  lineHeight: 1.2,
                  whiteSpace: 'nowrap',
                  color: item.highlight
                    ? '#0f172a'
                    : isDark
                      ? '#f8fafc'
                      : '#0f172a',
                  backgroundColor: item.highlight
                    ? '#FFD43B'
                    : isDark
                      ? 'rgba(255, 255, 255, 0.12)'
                      : 'rgba(15, 23, 42, 0.08)',
                  border: item.highlight
                    ? '1px solid #f59e0b'
                    : isDark
                      ? '1px solid rgba(255, 255, 255, 0.22)'
                      : '1px solid rgba(15, 23, 42, 0.2)',
                  pointerEvents: 'none',
                }}
              >
                {item.keycap}
              </Box>
              <Typography
                component="span"
                sx={{
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  lineHeight: 1.15,
                  whiteSpace: 'nowrap',
                  color: item.highlight
                    ? isDark
                      ? '#fde047'
                      : '#b45309'
                    : isDark
                      ? 'rgba(241, 245, 249, 0.88)'
                      : 'rgba(15, 23, 42, 0.82)',
                  pointerEvents: 'none',
                }}
              >
                {vi ? item.labelVi : item.labelEn}
              </Typography>
            </Box>
          ))
        )}
      </Paper>
    </Box>
  );
}
