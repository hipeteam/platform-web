import { gamePalette } from '@/lib/design-tokens';

/**
 * Anima Arena shell & modal game-intensity palette.
 * Kept in a dedicated `*Palette.ts` file per P1 token convention.
 */
export const arenaPalette = {
  hudBg: gamePalette.hud,
  hudBorder: gamePalette.hudBorder,
  textLight: '#f8fafc',
  textMuted: '#cbd5e1',
  textDim: '#94a3b8',
  loadingText: '#b7c6a6',
  accentSky: '#38bdf8',
  accentSkyDark: '#082f49',
  accentPurple: '#c084fc',
  accentViolet: '#a855f7',
  accentPink: '#ec4899',
  accentAmber: '#f59e0b',
  accentGold: gamePalette.gold,
  accentGoldDim: gamePalette.goldDim,
  accentGreen: gamePalette.stamina,
  accentRed: '#f87171',
  accentRedSolid: '#ef4444',
  accentBlue: '#60a5fa',
  starYellow: '#eab308',
  starterModalBg: 'linear-gradient(135deg, #090e17 0%, #15102a 60%, #1a0b2e 100%)',
  summonBtnBg: 'linear-gradient(90deg, #8b5cf6 0%, #ec4899 100%)',
  summonBtnHoverBg: 'linear-gradient(90deg, #7c3aed 0%, #db2777 100%)',
  confirmBtnBg: 'linear-gradient(90deg, #0284c7 0%, #38bdf8 50%, #22c55e 100%)',
  confirmBtnHoverBg: 'linear-gradient(90deg, #0369a1 0%, #0284c7 50%, #16a34a 100%)',
  progressBarBg: 'linear-gradient(90deg, #8b5cf6 0%, #ec4899 50%, #38bdf8 100%)',
  claimBtnBg: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
  seasonBtnBg: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
} as const;
