import { Link } from 'react-router-dom';
import { Box, Typography, useTheme, type PaletteMode } from '@mui/material';
import { accent } from '@/lib/design-tokens';
import type { LayoutNavItem, NavKey } from './navConfig';

export interface MobileNavBarProps {
  hidden: boolean;
  mode: PaletteMode;
  menuItems: readonly LayoutNavItem[];
  activeNavKey: NavKey;
}

export function MobileNavBar({
  hidden,
  mode,
  menuItems,
  activeNavKey,
}: MobileNavBarProps) {
  const theme = useTheme();
  const isDark = mode === 'dark';

  return (
    <Box
      component="nav"
      sx={{
        display: hidden ? 'none' : { xs: 'flex', md: 'none' },
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 1100,
        height: 64,
        bgcolor: isDark ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.94)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderTop: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.9)'}`,
        boxShadow: isDark
          ? '0 -4px 20px rgba(0, 0, 0, 0.5)'
          : '0 -4px 20px rgba(148, 163, 184, 0.2)',
        px: 0.5,
        alignItems: 'center',
        justifyContent: 'space-around',
        overflowX: 'auto',
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': { display: 'none' },
      }}
    >
      {menuItems.map((item) => {
        const active = item.key === activeNavKey;
        const isExt = Boolean(item.isExternal);
        return (
          <Box
            key={item.path}
            component={isExt ? 'a' : Link}
            {...(isExt
              ? { href: item.path, target: '_blank', rel: 'noopener noreferrer' }
              : { to: item.path })}
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: 50,
              flexShrink: 0,
              px: 0.5,
              py: 0.5,
              borderRadius: '8px',
              textDecoration: 'none',
              color: active
                ? accent('primary', mode)
                : isDark
                  ? 'rgba(255, 255, 255, 0.55)'
                  : theme.palette.text.secondary,
              transition: 'all 0.15s ease',
              '&:hover': {
                color: theme.palette.text.primary,
              },
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                '& svg': {
                  fontSize: 20,
                  filter: active ? accent('iconDropShadow', mode) : 'none',
                },
              }}
            >
              {item.icon}
            </Box>
            <Typography
              variant="caption"
              sx={{
                fontSize: '0.62rem',
                fontWeight: active ? 800 : 500,
                whiteSpace: 'nowrap',
                lineHeight: 1.2,
                mt: 0.2,
              }}
            >
              {item.shortLabel}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}
