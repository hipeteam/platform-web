import { Link } from 'react-router-dom';
import {
  Box,
  ListItemIcon,
  Tooltip,
  useTheme,
  type PaletteMode,
  type SxProps,
  type Theme,
} from '@mui/material';
import {
  DarkModeOutlined as DarkModeIcon,
  LanguageOutlined as LanguageIcon,
  LightModeOutlined as LightModeIcon,
} from '@mui/icons-material';
import type { Language } from '@/lib/language-context';
import { translate } from '@/lib/i18n';
import { accent, borderTokens, text } from '@/lib/design-tokens';
import type { LayoutNavItem, NavKey } from './navConfig';

export interface DesktopSidebarProps {
  hidden: boolean;
  mode: PaletteMode;
  lang: Language;
  menuItems: readonly LayoutNavItem[];
  activeNavKey: NavKey;
  glassSurfaceSx: SxProps<Theme>;
  onToggleLang: () => void;
  onToggleTheme: () => void;
}

export function DesktopSidebar({
  hidden,
  mode,
  lang,
  menuItems,
  activeNavKey,
  glassSurfaceSx,
  onToggleLang,
  onToggleTheme,
}: DesktopSidebarProps) {
  const theme = useTheme();
  const isDark = mode === 'dark';

  return (
    <Box
      data-testid="global-platform-sidebar"
      sx={{
        ...glassSurfaceSx,
        display: hidden ? 'none' : { xs: 'none', md: 'flex' },
        position: 'fixed',
        left: '16px',
        top: '16px',
        bottom: '16px',
        width: 80,
        flexDirection: 'column',
        alignItems: 'center',
        py: 3,
        zIndex: 100,
        overflow: 'hidden',
      }}
    >
      {/* Logo */}
      <Tooltip title={translate(lang, 'common.home')} placement="right" arrow>
        <Box
          component={Link}
          to="/"
          aria-label="Platform hub home"
          sx={{
            position: 'relative',
            width: 44,
            height: 44,
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 3,
            transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
            overflow: 'hidden',
            boxShadow: isDark
              ? '0 4px 12px rgba(0, 0, 0, 0.4)'
              : '0 4px 12px rgba(62, 91, 163, 0.15)',
            '&:hover': {
              transform: 'scale(1.08)',
              boxShadow: isDark
                ? '0 6px 20px rgba(56, 189, 248, 0.3)'
                : '0 6px 20px rgba(62, 91, 163, 0.3)',
            },
          }}
        >
          <Box
            component="img"
            src="/favicon.svg"
            alt="Logo"
            sx={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          />
        </Box>
      </Tooltip>

      {/* Nav Items */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 1.2,
          flex: 1,
          width: '100%',
          px: 1.5,
        }}
      >
        {menuItems.map((item) => {
          const active = item.key === activeNavKey;
          const isExt = Boolean(item.isExternal);
          return (
            <Tooltip key={item.path} title={item.label} placement="right" arrow>
              <Box
                component={isExt ? 'a' : Link}
                {...(isExt
                  ? { href: item.path, target: '_blank', rel: 'noopener noreferrer' }
                  : { to: item.path })}
                aria-label={item.label}
                sx={{
                  position: 'relative',
                  width: '100%',
                  aspectRatio: '1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '12px',
                  color: active
                    ? accent('primary', mode)
                    : isDark
                      ? 'rgba(255, 255, 255, 0.5)'
                      : theme.palette.text.secondary,
                  bgcolor: active
                    ? isDark
                      ? 'rgba(56, 189, 248, 0.15)'
                      : 'rgba(62, 91, 163, 0.1)'
                    : 'transparent',
                  border: active
                    ? `1px solid ${isDark ? 'rgba(56, 189, 248, 0.3)' : 'rgba(62, 91, 163, 0.2)'}`
                    : '1px solid transparent',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)',
                    color: theme.palette.text.primary,
                    transform: 'scale(1.05)',
                  },
                }}
              >
                {active && (
                  <Box
                    sx={{
                      position: 'absolute',
                      left: -4,
                      top: '25%',
                      bottom: '25%',
                      width: 4,
                      borderRadius: '0 4px 4px 0',
                      bgcolor: accent('primary', mode),
                      boxShadow: accent('activeGlow', mode),
                    }}
                  />
                )}
                <ListItemIcon
                  sx={{
                    minWidth: 'auto',
                    color: 'inherit',
                    justifyContent: 'center',
                    '& svg': { fontSize: 22 },
                  }}
                >
                  {item.icon}
                </ListItemIcon>
              </Box>
            </Tooltip>
          );
        })}
      </Box>

      {/* Bottom Sidebar Preferences */}
      <Box
        data-testid="sidebar-preferences-footer"
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 1.2,
          width: '100%',
          px: 1.5,
          pt: 1.5,
          mt: 'auto',
          borderTop: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
        }}
      >
        <Tooltip
          title={translate(lang, 'common.toggleLanguageTooltip')}
          placement="right"
          arrow
        >
          <Box
            role="button"
            tabIndex={0}
            onClick={onToggleLang}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onToggleLang()}
            aria-label={translate(lang, 'common.toggleLanguageAria')}
            sx={{
              width: 44,
              height: 44,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '12px',
              cursor: 'pointer',
              userSelect: 'none',
              bgcolor: isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(241, 245, 249, 0.85)',
              border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(203, 213, 225, 0.85)'}`,
              color: text('primary', mode),
              transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
              '&:hover': {
                bgcolor: accent('primaryBg', mode),
                borderColor: borderTokens.accent[mode],
                color: accent('primary', mode),
                transform: 'scale(1.06)',
              },
            }}
          >
            <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <LanguageIcon sx={{ fontSize: 22, color: 'inherit' }} />
              <Box
                sx={{
                  position: 'absolute',
                  bottom: -5,
                  right: -7,
                  fontSize: '0.55rem',
                  fontWeight: 900,
                  lineHeight: 1,
                  px: '3px',
                  py: '1.5px',
                  borderRadius: '4px',
                  bgcolor: accent('surfacePill', mode),
                  color: accent('primary', mode),
                  border: `1px solid ${borderTokens.accent[mode]}`,
                  boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                }}
              >
                {lang.toUpperCase()}
              </Box>
            </Box>
          </Box>
        </Tooltip>

        <Tooltip
          title={translate(lang, isDark ? 'common.lightMode' : 'common.darkMode')}
          placement="right"
          arrow
        >
          <Box
            role="button"
            tabIndex={0}
            onClick={onToggleTheme}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onToggleTheme()}
            aria-label={translate(lang, isDark ? 'common.switchToLight' : 'common.switchToDark')}
            sx={{
              width: 44,
              height: 44,
              mt: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '12px',
              cursor: 'pointer',
              bgcolor: isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(241, 245, 249, 0.85)',
              border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(203, 213, 225, 0.85)'}`,
              color: accent('amber', mode),
              '&:hover': { transform: 'scale(1.06)' },
            }}
          >
            {isDark ? <LightModeIcon sx={{ fontSize: 22 }} /> : <DarkModeIcon sx={{ fontSize: 22 }} />}
          </Box>
        </Tooltip>
      </Box>
    </Box>
  );
}
