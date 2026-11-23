/**
 * Design Tokens — DevNexus Platform
 *
 * Single source of truth cho surface colors, shadows, và game-specific tokens.
 * Dùng thay cho hardcode rgba() rải rác khắp components.
 *
 * Usage:
 *   import { surfaceTokens, gamePalette, shadowTokens } from '@/lib/design-tokens';
 *   bgcolor: surfaceTokens.card[isDark ? 'dark' : 'light']
 */

import type { PaletteMode } from '@mui/material';

// ---------------------------------------------------------------------------
// Surface tokens — glassmorphism và card backgrounds
// ---------------------------------------------------------------------------
export const surfaceTokens = {
  /** Floating panels: sidebar, topbar, tooltips */
  glass: {
    dark: 'rgba(19, 29, 46, 0.78)',
    light: 'rgba(255, 255, 255, 0.82)',
  },
  /** Standard card background */
  card: {
    dark: 'rgba(15, 23, 42, 0.88)',
    light: 'rgba(255, 255, 255, 0.97)',
  },
  /** Elevated surfaces: modals, dropdowns */
  elevated: {
    dark: 'rgba(10, 17, 32, 0.96)',
    light: 'rgba(248, 250, 252, 0.98)',
  },
  /** Subtle inset / section background */
  inset: {
    dark: 'rgba(255, 255, 255, 0.04)',
    light: 'rgba(0, 0, 0, 0.03)',
  },
  /** Game HUD overlay — always dark regardless of theme */
  hud: 'rgba(15, 23, 42, 0.92)',
} as const;

// ---------------------------------------------------------------------------
// Border tokens
// ---------------------------------------------------------------------------
export const borderTokens = {
  subtle: {
    dark: 'rgba(255, 255, 255, 0.08)',
    light: 'rgba(226, 232, 240, 0.85)',
  },
  default: {
    dark: 'rgba(255, 255, 255, 0.12)',
    light: 'rgba(203, 213, 225, 0.9)',
  },
  accent: {
    dark: 'rgba(56, 189, 248, 0.25)',
    light: 'rgba(37, 99, 235, 0.2)',
  },
  error: {
    dark: 'rgba(239, 68, 68, 0.4)',
    light: 'rgba(239, 68, 68, 0.35)',
  },
} as const;

// ---------------------------------------------------------------------------
// Shadow tokens
// ---------------------------------------------------------------------------
export const shadowTokens = {
  /** Standard card shadow */
  card: {
    dark: '0 8px 32px -4px rgba(0, 0, 0, 0.5)',
    light: '0 4px 20px -2px rgba(15, 23, 42, 0.07)',
  },
  /** Floating panels */
  panel: {
    dark: '0 10px 30px -5px rgba(0, 0, 0, 0.5)',
    light: '0 10px 30px -5px rgba(148, 163, 184, 0.22)',
  },
} as const;

export const glowTokens = {
  /** Brand glow — only use in game-intensity contexts */
  blue: '0 0 20px rgba(56, 189, 248, 0.35)',
  green: '0 0 20px rgba(74, 222, 128, 0.35)',
  purple: '0 0 20px rgba(168, 85, 247, 0.4)',
  amber: '0 0 20px rgba(251, 191, 36, 0.35)',
} as const;

// ---------------------------------------------------------------------------
// Game-specific palette — only use in game screens (intensity ≥ 50%)
// ---------------------------------------------------------------------------
export const gamePalette = {
  /** Resource colors */
  gold: '#fde047',
  goldDim: '#facc15',
  gems: '#38bdf8',
  stamina: '#4ade80',
  shards: '#c084fc',

  /** Faction colors — Faction Survival */
  faction: {
    blue: '#3b82f6',
    blueGlow: 'rgba(59, 130, 246, 0.4)',
    red: '#ef4444',
    redGlow: 'rgba(239, 68, 68, 0.4)',
    zombie: '#22c55e',
    zombieGlow: 'rgba(34, 197, 94, 0.4)',
  },

  /** Rarity colors — Anima Arena */
  rarity: {
    common: '#94a3b8',
    uncommon: '#4ade80',
    rare: '#38bdf8',
    epic: '#a855f7',
    legendary: '#f59e0b',
    mythic: '#ec4899',
  },

  /** HUD backgrounds — always dark */
  hud: surfaceTokens.hud,
  hudBorder: 'rgba(56, 189, 248, 0.22)',
} as const;

// ---------------------------------------------------------------------------
// Semantic status tokens — WCAG AA (≥ 4.5:1) on both light and dark surfaces
// ---------------------------------------------------------------------------
export const semanticTokens = {
  success: {
    dark: {
      text: '#4ade80',
      bg: 'rgba(74, 222, 128, 0.14)',
      border: 'rgba(74, 222, 128, 0.35)',
    },
    light: {
      text: '#047857',
      bg: 'rgba(4, 120, 87, 0.10)',
      border: 'rgba(4, 120, 87, 0.28)',
    },
  },
  warning: {
    dark: {
      text: '#fbbf24',
      bg: 'rgba(251, 191, 36, 0.14)',
      border: 'rgba(251, 191, 36, 0.35)',
    },
    light: {
      text: '#b45309',
      bg: 'rgba(180, 83, 9, 0.10)',
      border: 'rgba(180, 83, 9, 0.28)',
    },
  },
  error: {
    dark: {
      text: '#f87171',
      bg: 'rgba(248, 113, 113, 0.14)',
      border: 'rgba(248, 113, 113, 0.35)',
    },
    light: {
      text: '#b91c1c',
      bg: 'rgba(185, 28, 28, 0.10)',
      border: 'rgba(185, 28, 28, 0.28)',
    },
  },
  info: {
    dark: {
      text: '#38bdf8',
      bg: 'rgba(56, 189, 248, 0.14)',
      border: 'rgba(56, 189, 248, 0.35)',
    },
    light: {
      text: '#0369a1',
      bg: 'rgba(3, 105, 161, 0.10)',
      border: 'rgba(3, 105, 161, 0.28)',
    },
  },
  neutral: {
    dark: {
      text: '#cbd5e1',
      bg: 'rgba(148, 163, 184, 0.14)',
      border: 'rgba(148, 163, 184, 0.28)',
    },
    light: {
      text: '#334155',
      bg: 'rgba(51, 65, 85, 0.08)',
      border: 'rgba(51, 65, 85, 0.22)',
    },
  },
} as const;

export type SemanticTone = keyof typeof semanticTokens;

// ---------------------------------------------------------------------------
// Text & Accent tokens — WCAG AA contrast pairs for chrome UI & workspaces
// ---------------------------------------------------------------------------
export const textTokens = {
  primary: {
    dark: '#f8fafc',
    light: '#0f172a',
  },
  secondary: {
    dark: '#cbd5e1',
    light: '#475569',
  },
  muted: {
    dark: '#94a3b8',
    light: '#475569',
  },
  inverse: {
    dark: '#0f172a',
    light: '#ffffff',
  },
} as const;

export const accentTokens = {
  primary: {
    dark: '#38bdf8',
    light: '#0369a1',
  },
  primarySolid: {
    dark: '#0369a1',
    light: '#0369a1',
  },
  primaryBg: {
    dark: 'rgba(56, 189, 248, 0.14)',
    light: 'rgba(3, 105, 161, 0.10)',
  },
  amber: {
    dark: '#fbbf24',
    light: '#b45309',
  },
  surfacePill: {
    dark: '#1e293b',
    light: '#ffffff',
  },
  activeGlow: {
    dark: '0 0 10px rgba(56, 189, 248, 0.85)',
    light: '0 0 8px rgba(3, 105, 161, 0.35)',
  },
  iconDropShadow: {
    dark: 'drop-shadow(0 0 6px rgba(56, 189, 248, 0.85))',
    light: 'none',
  },
} as const;

// ---------------------------------------------------------------------------
// Helpers: get token by mode
// ---------------------------------------------------------------------------
export function surface(
  token: keyof Omit<typeof surfaceTokens, 'hud'>,
  mode: PaletteMode
): string {
  return surfaceTokens[token][mode];
}

export function border(
  token: keyof typeof borderTokens,
  mode: PaletteMode
): string {
  return borderTokens[token][mode];
}

export function shadow(
  token: keyof typeof shadowTokens,
  mode: PaletteMode
): string {
  return shadowTokens[token][mode];
}

export function semantic(tone: SemanticTone, mode: PaletteMode) {
  return semanticTokens[tone][mode];
}

export function text(
  token: keyof typeof textTokens,
  mode: PaletteMode
): string {
  return textTokens[token][mode];
}

export function accent(
  token: keyof typeof accentTokens,
  mode: PaletteMode
): string {
  return accentTokens[token][mode];
}

// ---------------------------------------------------------------------------
// Transition presets
// ---------------------------------------------------------------------------
export const motionTokens = {
  /** Standard UI transition */
  standard: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
  /** Snappy micro-interactions */
  fast: 'all 0.15s ease',
  /** Smooth page-level */
  slow: 'all 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
  /** Spring bounce (hover lift, card pop) */
  spring: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
} as const;
