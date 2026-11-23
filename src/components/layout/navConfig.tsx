import type { ReactElement } from 'react';
import {
  AdminPanelSettingsOutlined as AdminConsoleIcon,
  ExtensionOutlined as ExtensionIcon,
  SportsEsportsOutlined as GameIcon,
  WbTwilightOutlined as DaylightIcon,
} from '@mui/icons-material';
import type { Language } from '@/lib/language-context';
import { translate } from '@/lib/i18n';

export type NavKey = 'daylight' | 'games' | 'hub' | 'admin';
export type ChromeMode = 'default' | 'immersive' | 'focused';

export interface RouteHandle {
  navKey?: NavKey;
  chrome?: ChromeMode;
  isDaylight?: boolean;
}

export interface RouteMatchLike {
  handle?: unknown;
}

export interface ResolvedRouteMeta {
  navKey: NavKey;
  chrome: ChromeMode;
  isDaylight: boolean;
}

export interface LayoutNavItem {
  key: NavKey;
  path: string;
  label: string;
  shortLabel: string;
  icon: ReactElement;
  isExternal?: boolean;
}

export function getNavItems(lang: Language, isAdminUser: boolean): LayoutNavItem[] {
  const items: LayoutNavItem[] = [
    {
      key: 'daylight',
      path: '/',
      label: translate(lang, 'nav.daylightLabel'),
      shortLabel: translate(lang, 'nav.daylightShort'),
      icon: <DaylightIcon />,
    },
    {
      key: 'games',
      path: '/games',
      label: translate(lang, 'nav.gamesLabel'),
      shortLabel: translate(lang, 'nav.gamesShort'),
      icon: <GameIcon />,
    },
    {
      key: 'hub',
      path: '/hub',
      label: translate(lang, 'nav.hubLabel'),
      shortLabel: translate(lang, 'nav.hubShort'),
      icon: <ExtensionIcon />,
    },
  ];

  if (isAdminUser) {
    items.push({
      key: 'admin',
      path: '/admin/ai-hub/quota-resets',
      label: translate(lang, 'nav.adminLabel'),
      shortLabel: translate(lang, 'nav.adminShort'),
      icon: <AdminConsoleIcon />,
    });
  }

  return items;
}

function isRouteHandle(value: unknown): value is RouteHandle {
  return typeof value === 'object' && value !== null;
}

function inferMetaFromPathname(pathname: string): ResolvedRouteMeta {
  const isDaylight = pathname === '/' || pathname.startsWith('/daylight');
  const isArenaImmersive =
    pathname.startsWith('/anima-arena') || pathname === '/arena';
  const isBonkimals = pathname.startsWith('/bonkimals');
  const isFocusedAdmin =
    pathname.startsWith('/admin/ai-hub') || pathname.startsWith('/admin/agentflow');

  let navKey: NavKey = 'daylight';
  if (pathname.startsWith('/admin')) {
    navKey = 'admin';
  } else if (
    pathname.startsWith('/games') ||
    isArenaImmersive ||
    isBonkimals
  ) {
    navKey = 'games';
  } else if (
    pathname === '/hub' ||
    pathname.startsWith('/table-schema') ||
    pathname.startsWith('/tablesnap') ||
    pathname.startsWith('/backlog2redmine')
  ) {
    navKey = 'hub';
  }

  const chrome: ChromeMode =
    isArenaImmersive || isBonkimals
      ? 'immersive'
      : isFocusedAdmin
        ? 'focused'
        : 'default';

  return { navKey, chrome, isDaylight };
}

/**
 * Resolve active navigation key, chrome mode, and Daylight flag.
 * Prioritizes React Router v7 `handle` metadata from `matches` (deepest match wins)
 * and falls back cleanly to pathname inference (e.g. inside a plain MemoryRouter).
 */
export function resolveRouteMeta(
  matches: readonly RouteMatchLike[],
  pathname: string
): ResolvedRouteMeta {
  const fallback = inferMetaFromPathname(pathname);
  let navKey: NavKey | undefined;
  let chrome: ChromeMode | undefined;
  let isDaylight: boolean | undefined;

  for (const match of matches) {
    if (!isRouteHandle(match.handle)) continue;
    if (match.handle.navKey !== undefined) navKey = match.handle.navKey;
    if (match.handle.chrome !== undefined) chrome = match.handle.chrome;
    if (match.handle.isDaylight !== undefined) isDaylight = match.handle.isDaylight;
  }

  return {
    navKey: navKey ?? fallback.navKey,
    chrome: chrome ?? fallback.chrome,
    isDaylight: isDaylight ?? fallback.isDaylight,
  };
}
