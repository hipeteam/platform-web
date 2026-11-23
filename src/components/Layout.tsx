import { useContext, useMemo, type ReactNode } from 'react';
import {
  Link,
  UNSAFE_DataRouterStateContext,
  useLocation,
} from 'react-router-dom';
import { Box } from '@mui/material';
import { HomeOutlined as HomeIcon } from '@mui/icons-material';
import { useThemeMode } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import { useAuth } from '@/lib/auth-context';
import { useAiHubAuth } from '@/features/ai-hub/auth-context';
import { AmbientAtmosphere } from '@/components/effects/AmbientAtmosphere';
import {
  borderTokens,
  shadowTokens,
  surfaceTokens,
  text,
} from '@/lib/design-tokens';
import {
  getNavItems,
  resolveRouteMeta,
  type RouteMatchLike,
} from './layout/navConfig';
import { DesktopTopBar } from './layout/DesktopTopBar';
import { DesktopSidebar } from './layout/DesktopSidebar';
import { MobileNavBar } from './layout/MobileNavBar';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const dataRouterState = useContext(UNSAFE_DataRouterStateContext);
  const { mode, toggleTheme } = useThemeMode();
  const { lang, toggleLang, tr } = useLanguage();
  const { user } = useAuth();
  const { isAdmin: isAiHubAdmin } = useAiHubAuth();

  const isDark = mode === 'dark';
  const isAdminUser = Boolean(
    isAiHubAdmin || (user && (user.role === 'admin' || user.role === 'owner'))
  );

  const menuItems = useMemo(
    () => getNavItems(lang, isAdminUser),
    [lang, isAdminUser]
  );

  const routeMatches = useMemo<readonly RouteMatchLike[]>(
    () =>
      dataRouterState?.matches.map((match) => ({
        handle: match.route.handle,
      })) ?? [],
    [dataRouterState]
  );

  const { navKey, chrome, isDaylight } = useMemo(
    () => resolveRouteMeta(routeMatches, location.pathname),
    [routeMatches, location.pathname]
  );

  const activeItem =
    menuItems.find((item) => item.key === navKey) ?? menuItems[0];
  const isImmersiveGame = chrome === 'immersive';
  const isFocusedWorkspace = chrome === 'focused';
  const hideOuterNav = isImmersiveGame || isFocusedWorkspace;
  const isBonkimalsLobby =
    location.pathname.startsWith('/bonkimals') &&
    !location.pathname.startsWith('/bonkimals/rooms');

  const glassSurface = {
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    bgcolor: surfaceTokens.glass[mode],
    border: `1px solid ${borderTokens.default[mode]}`,
    boxShadow: shadowTokens.panel[mode],
    borderRadius: '16px',
  };

  const content = (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        bgcolor: 'transparent',
      }}
    >
      <DesktopTopBar
        hidden={hideOuterNav}
        mode={mode}
        lang={lang}
        activeItem={activeItem}
        glassSurfaceSx={glassSurface}
        onToggleLang={toggleLang}
        onToggleTheme={toggleTheme}
      />

      <DesktopSidebar
        hidden={hideOuterNav}
        mode={mode}
        lang={lang}
        menuItems={menuItems}
        activeNavKey={navKey}
        glassSurfaceSx={glassSurface}
        onToggleLang={toggleLang}
        onToggleTheme={toggleTheme}
      />

      <MobileNavBar
        hidden={hideOuterNav}
        mode={mode}
        menuItems={menuItems}
        activeNavKey={navKey}
      />

      <Box
        component="main"
        sx={{
          flex: 1,
          ml: hideOuterNav ? 0 : { xs: 0, md: '96px' },
          px: isImmersiveGame ? 0 : { xs: 1.5, sm: 2.5, md: 3 },
          pt: isFocusedWorkspace ? { xs: 1.5, md: 2.5 } : 0,
          pb: isImmersiveGame
            ? 0
            : isFocusedWorkspace
              ? 4
              : { xs: '84px', md: '36px' },
          minWidth: 0,
          minHeight: isImmersiveGame ? '100dvh' : undefined,
          position: 'relative',
        }}
      >
        <Box
          sx={{
            width: '100%',
            maxWidth: hideOuterNav ? 'none' : 1536,
            mx: 'auto',
            height: isImmersiveGame ? '100%' : undefined,
          }}
        >
          {isBonkimalsLobby && (
            <Box
              component={Link}
              to="/"
              aria-label={tr('common.home')}
              sx={{
                position: 'fixed',
                top: 12,
                left: 12,
                zIndex: 1200,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.75,
                px: 1.5,
                py: 0.75,
                borderRadius: '12px',
                textDecoration: 'none',
                fontWeight: 800,
                fontSize: '0.82rem',
                color: text('primary', mode),
                bgcolor: isDark
                  ? 'rgba(15, 23, 42, 0.82)'
                  : 'rgba(255, 255, 255, 0.88)',
                backdropFilter: 'blur(12px)',
                border: `1px solid ${
                  isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.12)'
                }`,
                boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
                transition: 'transform 150ms ease, background-color 150ms ease',
                '&:hover': {
                  transform: 'translateY(-1px)',
                  bgcolor: isDark
                    ? 'rgba(30, 41, 59, 0.95)'
                    : 'rgba(255, 255, 255, 0.98)',
                },
              }}
            >
              <HomeIcon sx={{ fontSize: 18 }} />
              <span>{tr('common.home')}</span>
            </Box>
          )}
          {children}
        </Box>
      </Box>
    </Box>
  );

  return isDaylight ? content : <AmbientAtmosphere>{content}</AmbientAtmosphere>;
}
