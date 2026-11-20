export type GraphicsQuality = 'low' | 'medium' | 'high';
export type ArenaSizePreset = 'small' | 'normal' | 'large';
export type HighContrastMode = 'off' | 'on';
export type ColorblindMode = 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia';
export type FpsLimitPreset = '30' | '60' | 'uncapped';

export const COLORBLIND_CSS_FILTERS: Record<ColorblindMode, string> = {
  none: 'none',
  protanopia: 'sepia(0.25) hue-rotate(-18deg) saturate(1.15)',
  deuteranopia: 'sepia(0.2) hue-rotate(15deg) saturate(1.1)',
  tritanopia: 'sepia(0.2) hue-rotate(165deg) saturate(1.1)',
};

export function getColorblindFilterCss(mode: ColorblindMode): string {
  return COLORBLIND_CSS_FILTERS[mode] ?? 'none';
}

export const ARENA_SIZE_SCALES: Record<ArenaSizePreset, number> = {
  small: 0.78,
  normal: 1.0,
  large: 1.32,
};

export interface BonkimalsSettings {
  graphicsQuality: GraphicsQuality;
  cameraSensitivity: number;
  arenaSize: ArenaSizePreset;
  highContrast: HighContrastMode;
  gamepadDeadzone: number;
  colorblindMode: ColorblindMode;
  uiScale: number;
  oneButtonMode: boolean;
  fpsLimit?: FpsLimitPreset;
}

export const BONKIMALS_SETTINGS_STORAGE_KEY = 'bonkimals_settings_v1';

export const DEFAULT_BONKIMALS_SETTINGS: BonkimalsSettings = {
  graphicsQuality: 'medium',
  cameraSensitivity: 1.0,
  arenaSize: 'normal',
  highContrast: 'off',
  gamepadDeadzone: 0.18,
  colorblindMode: 'none',
  uiScale: 1.0,
  oneButtonMode: false,
  fpsLimit: '60',
};

function clampSensitivity(val: unknown): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : DEFAULT_BONKIMALS_SETTINGS.cameraSensitivity;
  return Math.max(0.4, Math.min(2.0, Math.round(n * 10) / 10));
}

function normalizeQuality(val: unknown): GraphicsQuality {
  if (val === 'low' || val === 'medium' || val === 'high') return val;
  return DEFAULT_BONKIMALS_SETTINGS.graphicsQuality;
}

function normalizeArenaSize(val: unknown): ArenaSizePreset {
  if (val === 'small' || val === 'normal' || val === 'large') return val;
  return DEFAULT_BONKIMALS_SETTINGS.arenaSize;
}

function normalizeHighContrast(val: unknown): HighContrastMode {
  if (val === 'on' || val === 'off') return val;
  return DEFAULT_BONKIMALS_SETTINGS.highContrast;
}

function normalizeGamepadDeadzone(val: unknown): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : DEFAULT_BONKIMALS_SETTINGS.gamepadDeadzone;
  return Math.max(0.05, Math.min(0.40, Math.round(n * 100) / 100));
}

function normalizeColorblindMode(val: unknown): ColorblindMode {
  if (val === 'none' || val === 'protanopia' || val === 'deuteranopia' || val === 'tritanopia') {
    return val;
  }
  return DEFAULT_BONKIMALS_SETTINGS.colorblindMode;
}

function normalizeUiScale(val: unknown): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : DEFAULT_BONKIMALS_SETTINGS.uiScale;
  return Math.max(0.8, Math.min(1.4, Math.round(n * 20) / 20));
}

function normalizeFpsLimit(val: unknown): FpsLimitPreset {
  if (val === '30' || val === '60' || val === 'uncapped') return val;
  return DEFAULT_BONKIMALS_SETTINGS.fpsLimit ?? '60';
}

export function loadBonkimalsSettings(): BonkimalsSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_BONKIMALS_SETTINGS };
  try {
    const raw = localStorage.getItem(BONKIMALS_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_BONKIMALS_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<BonkimalsSettings>;
    return {
      graphicsQuality: normalizeQuality(parsed.graphicsQuality),
      cameraSensitivity: clampSensitivity(parsed.cameraSensitivity),
      arenaSize: normalizeArenaSize(parsed.arenaSize),
      highContrast: normalizeHighContrast(parsed.highContrast),
      gamepadDeadzone: normalizeGamepadDeadzone(parsed.gamepadDeadzone),
      colorblindMode: normalizeColorblindMode(parsed.colorblindMode),
      uiScale: normalizeUiScale(parsed.uiScale),
      oneButtonMode: Boolean(parsed.oneButtonMode),
      fpsLimit: normalizeFpsLimit(parsed.fpsLimit),
    };
  } catch {
    return { ...DEFAULT_BONKIMALS_SETTINGS };
  }
}

export function saveBonkimalsSettings(next: BonkimalsSettings): BonkimalsSettings {
  const normalized: BonkimalsSettings = {
    graphicsQuality: normalizeQuality(next.graphicsQuality),
    cameraSensitivity: clampSensitivity(next.cameraSensitivity),
    arenaSize: normalizeArenaSize(next.arenaSize),
    highContrast: normalizeHighContrast(next.highContrast),
    gamepadDeadzone: normalizeGamepadDeadzone(next.gamepadDeadzone),
    colorblindMode: normalizeColorblindMode(next.colorblindMode),
    uiScale: normalizeUiScale(next.uiScale),
    oneButtonMode: Boolean(next.oneButtonMode),
    fpsLimit: normalizeFpsLimit(next.fpsLimit),
  };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(BONKIMALS_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // ignore storage quota / privacy mode errors
    }
  }
  return normalized;
}
