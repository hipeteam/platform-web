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
      { id: 'haunt', keycap: 'Space', labelVi: 'Phá rối', labelEn: 'Haunt', highlight: true },
      { id: 'emote', keycap: 'V / Tab', labelVi: 'Biểu cảm', labelEn: 'Emote' },
    ];
  }

  const items: DesktopKeyHintItem[] = [
    { id: 'move', keycap: 'WASD', labelVi: 'Di chuyển', labelEn: 'Move' },
    {
      id: 'jump',
      keycap: 'Space',
      labelVi: opts.mashActive ? 'Nháy Space/LMB tỉnh dậy!' : 'Giữ nhảy cao',
      labelEn: opts.mashActive ? 'Mash Space/LMB Wake Up!' : 'Hold High Jump',
      highlight: Boolean(opts.mashActive),
    },
    { id: 'sprint', keycap: 'Shift', labelVi: 'Chạy nhanh', labelEn: 'Sprint' },
    { id: 'punch_grab', keycap: 'LMB', labelVi: 'Đấm · Giữ Túm', labelEn: 'Punch · Hold Grab' },
    { id: 'kick_throw', keycap: 'RMB', labelVi: 'Nhấn Đá · Kéo Camera', labelEn: 'Tap Kick · Drag Camera' },
    { id: 'block_headbutt', keycap: 'Ctrl / B', labelVi: 'Đỡ · Húc', labelEn: 'Block · Headbutt' },
    { id: 'crouch', keycap: 'Z', labelVi: 'Cúi né', labelEn: 'Crouch' },
    { id: 'drop_weapon', keycap: 'F', labelVi: 'Thả · Lay đồng đội', labelEn: 'Drop / Wake Ally' },
  ];

  if (opts.skillsEnabled !== false) {
    items.push({ id: 'skill', keycap: 'R', labelVi: 'Chiêu', labelEn: 'Skill' });
  }

  items.push(
    { id: 'emote', keycap: 'V / Tab', labelVi: 'Biểu cảm', labelEn: 'Emote' },
  );

  return items;
}

/**
 * Compact, non-interactive key-cap legend rendered at bottom-center on Web Desktop.
 * Strictly `pointerEvents: 'none'` with zero clickable buttons.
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
        position: 'absolute',
        bottom: 14,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 5,
        maxWidth: 'calc(100vw - 32px)',
        pointerEvents: 'none',
        userSelect: 'none',
        opacity: showFull ? 1 : 0.65,
        transition: 'opacity 220ms ease',
      }}
    >
      <Paper
        elevation={0}
        sx={{
          px: showFull ? 1.5 : 1.1,
          py: showFull ? 0.65 : 0.4,
          borderRadius: '999px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: 1.15,
          backdropFilter: 'blur(12px)',
          backgroundColor: isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.86)',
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
              fontSize: '0.72rem',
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
              gap: 0.55,
              pointerEvents: 'none',
            }}
          >
            <Box
              component="kbd"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                px: 0.7,
                py: 0.18,
                minWidth: 20,
                borderRadius: '6px',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                fontSize: '0.66rem',
                fontWeight: 800,
                lineHeight: 1.2,
                letterSpacing: '0.01em',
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
                boxShadow: item.highlight
                  ? '0 2px 0 #d97706'
                  : isDark
                    ? '0 2px 0 rgba(0, 0, 0, 0.45)'
                    : '0 2px 0 rgba(15, 23, 42, 0.16)',
                pointerEvents: 'none',
              }}
            >
              {item.keycap}
            </Box>
            <Typography
              component="span"
              sx={{
                fontSize: '0.68rem',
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
