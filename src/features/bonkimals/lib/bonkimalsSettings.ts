export type GraphicsQuality = 'low' | 'medium' | 'high';
export type ArenaSizePreset = 'small' | 'normal' | 'large';

export const ARENA_SIZE_SCALES: Record<ArenaSizePreset, number> = {
  small: 0.78,
  normal: 1.0,
  large: 1.32,
};

export interface BonkimalsSettings {
  graphicsQuality: GraphicsQuality;
  cameraSensitivity: number;
  arenaSize: ArenaSizePreset;
}

export const BONKIMALS_SETTINGS_STORAGE_KEY = 'bonkimals_settings_v1';

export const DEFAULT_BONKIMALS_SETTINGS: BonkimalsSettings = {
  graphicsQuality: 'medium',
  cameraSensitivity: 1.0,
  arenaSize: 'normal',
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
