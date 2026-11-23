import { RARITY_CONFIG } from '../../services/beastCatalog';

export const SHORT_RARITY: Record<string, string> = {
  Mythic: 'Thần',
  Legendary: 'Huyền',
  Epic: 'Sử',
  Rare: 'Hiếm',
  Common: 'Thường',
};

export const SHORT_VARIANT: Record<string, string> = {
  celestial: 'Thiên',
  shiny: 'Lấp',
  corrupted: 'Ám',
  ancient: 'Cổ',
};

export const RARITY_COLORS: Record<string, { border: string; glow: string; label: string; text: string }> =
  Object.fromEntries(
    Object.entries(RARITY_CONFIG).map(([key, cfg]) => [
      key,
      { border: cfg.color, glow: cfg.glow, label: SHORT_RARITY[key] || cfg.label, text: cfg.text },
    ]),
  );

export function computePityProgressPercent(pityCount: number, pityTarget: number): number {
  if (pityTarget <= 0 || !Number.isFinite(pityCount) || !Number.isFinite(pityTarget)) return 0;
  return Math.min(100, Math.max(0, Math.round((pityCount / pityTarget) * 100)));
}

export function canAffordPull(
  gems: number,
  count: 1 | 10,
  cost1x: number,
  cost10x: number,
): boolean {
  const required = count === 10 ? cost10x : cost1x;
  return gems >= required;
}

export function resolveRevealDurationMs(baseMs: number, prefersReducedMotion: boolean): number {
  if (prefersReducedMotion) return 0;
  return Math.max(0, Math.floor(baseMs));
}

export function detectPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
