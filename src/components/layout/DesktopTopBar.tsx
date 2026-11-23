import { Link } from 'react-router-dom';
import { Box, Chip, Tooltip, type PaletteMode, type SxProps, type Theme } from '@mui/material';
import {
  DarkModeOutlined as DarkModeIcon,
  LightModeOutlined as LightModeIcon,
} from '@mui/icons-material';
import type { Language } from '@/lib/language-context';
import { translate } from '@/lib/i18n';
import { DaylightQuoteCard } from '@/features/daylight/components/DaylightQuoteCard';
import { UserAccountMenu } from '@/components/auth/UserAccountMenu';
import { accent, borderTokens, text } from '@/lib/design-tokens';
import type { LayoutNavItem } from './navConfig';

export interface DesktopTopBarProps {
  hidden: boolean;
  mode: PaletteMode;
  lang: Language;
  activeItem: LayoutNavItem;
  glassSurfaceSx: SxProps<Theme>;
  onToggleLang: () => void;
  onToggleTheme: () => void;
}

export function DesktopTopBar({
  hidden,
  mode,
  lang,
  activeItem,
  glassSurfaceSx,
  onToggleLang,
  onToggleTheme,
}: DesktopTopBarProps) {
  const isDark = mode === 'dark';

  return (
    <Box
      sx={{
        display: hidden ? 'none' : 'block',
        position: 'sticky',
        top: { xs: 8, md: 16 },
        zIndex: 90,
        ml: { xs: 0, md: '96px' },
        px: { xs: 1.5, sm: 2.5, md: 3 },
        mt: { xs: 1, md: 2 },
        mb: { xs: 1, md: 1.5 },
      }}
    >
      <Box
        component="header"
        sx={{
          ...glassSurfaceSx,
          width: '100%',
          maxWidth: 1536,
          mx: 'auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1.5,
          px: { xs: 1.5, sm: 2 },
          py: 0.75,
          transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Left Section: Mobile Brand + Active Module Pill */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
          <Box
            component={Link}
            to="/"
            sx={{
              display: { xs: 'flex', md: 'none' },
              alignItems: 'center',
              justifyContent: 'center',
              width: 30,
              height: 30,
              borderRadius: '9px',
              overflow: 'hidden',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
              flexShrink: 0,
            }}
          >
            <Box component="img" src="/favicon.svg" alt="Logo" sx={{ width: '100%', height: '100%' }} />
          </Box>

          <Tooltip title={activeItem.label} arrow>
            <Chip
              size="small"
              icon={
                <Box sx={{ display: 'flex', alignItems: 'center', ml: 0.3, '& svg': { fontSize: '0.9rem' } }}>
                  {activeItem.icon}
                </Box>
              }
              label={activeItem.shortLabel}
              sx={{
                display: { xs: 'none', sm: 'inline-flex' },
                height: 24,
                fontWeight: 700,
                fontSize: '0.74rem',
                bgcolor: accent('primaryBg', mode),
                color: accent('primary', mode),
                border: `1px solid ${borderTokens.accent[mode]}`,
                borderRadius: '8px',
              }}
            />
          </Tooltip>
        </Box>

        {/* Center Section: 1-Line Auto-Rotating Quote on Desktop */}
        <Box sx={{ display: { xs: 'none', lg: 'flex' }, flex: 1, minWidth: 0, mx: { lg: 1.5, xl: 2.2 } }}>
          <DaylightQuoteCard lang={lang} variant="inline" />
        </Box>

        {/* Right Section: Mobile Toggles + Global User Account Menu */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.8, sm: 1.2 }, flexShrink: 0 }}>
          <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: { xs: 0.8, sm: 1.2 }, flexShrink: 0 }}>
            <Tooltip
              title={translate(lang, lang === 'vi' ? 'common.switchToEn' : 'common.switchToVi')}
              arrow
            >
              <Box
                role="button"
                tabIndex={0}
                onClick={onToggleLang}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onToggleLang()}
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  position: 'relative',
                  width: { xs: 64, sm: 72 },
                  height: 26,
                  borderRadius: '9px',
                  p: '2px',
                  cursor: 'pointer',
                  userSelect: 'none',
                  bgcolor: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(226, 232, 240, 0.9)',
                  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(203, 213, 225, 0.95)'}`,
                  boxShadow: isDark ? 'inset 0 2px 4px rgba(0,0,0,0.3)' : 'inset 0 1px 2px rgba(0,0,0,0.05)',
                  transition: 'all 0.2s ease',
                }}
              >
                <Box
                  sx={{
                    position: 'absolute',
                    top: 2,
                    bottom: 2,
                    left: lang === 'vi' ? 2 : 'calc(50% + 1px)',
                    width: 'calc(50% - 3px)',
                    borderRadius: '7px',
                    bgcolor: isDark ? accent('primarySolid', mode) : accent('surfacePill', mode),
                    boxShadow: isDark
                      ? '0 2px 6px rgba(37, 99, 235, 0.45)'
                      : '0 2px 5px rgba(0,0,0,0.15)',
                    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                  }}
                />
                <Box
                  sx={{
                    flex: 1,
                    zIndex: 1,
                    textAlign: 'center',
                    fontWeight: 800,
                    fontSize: '0.7rem',
                    color: lang === 'vi' ? (isDark ? text('primary', mode) : accent('primary', mode)) : text('secondary', mode),
                    transition: 'color 0.2s ease',
                  }}
                >
                  VI
                </Box>
                <Box
                  sx={{
                    flex: 1,
                    zIndex: 1,
                    textAlign: 'center',
                    fontWeight: 800,
                    fontSize: '0.7rem',
                    color: lang === 'en' ? (isDark ? text('primary', mode) : accent('primary', mode)) : text('secondary', mode),
                    transition: 'color 0.2s ease',
                  }}
                >
                  EN
                </Box>
              </Box>
            </Tooltip>
            <Tooltip
              title={translate(lang, isDark ? 'common.lightMode' : 'common.darkMode')}
              arrow
            >
              <Box
                role="button"
                tabIndex={0}
                onClick={onToggleTheme}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onToggleTheme()}
                aria-label={translate(lang, isDark ? 'common.switchToLight' : 'common.switchToDark')}
                sx={{
                  width: 26,
                  height: 26,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '9px',
                  cursor: 'pointer',
                  color: accent('amber', mode),
                  bgcolor: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(226, 232, 240, 0.9)',
                  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(203, 213, 225, 0.95)'}`,
                }}
              >
                {isDark ? <LightModeIcon sx={{ fontSize: 16 }} /> : <DarkModeIcon sx={{ fontSize: 16 }} />}
              </Box>
            </Tooltip>
          </Box>

          <UserAccountMenu />
        </Box>
      </Box>
    </Box>
  );
}
