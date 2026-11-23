import type { BeastElement } from '../../types/beast.types';
import { ELEMENT_CONFIG } from '../../services/beastCatalog';
import { ELEMENT_CHART } from '../../services/combatDamageEngine';
import type { HabitatBiome } from './sanctuaryPalette';

export const PEN_MIN_X = 12;
export const PEN_MAX_X = 74;
export const PEN_MIN_Y = 28;
export const PEN_MAX_Y = 72;
export const ROAM_SPEED = 2.6;

export type HabitatConfirmAction =
  | { type: 'unlock'; biome: HabitatBiome }
  | { type: 'upgrade'; biome: HabitatBiome };

export interface PenMotion {
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number;
  nextTurn: number;
  eating: boolean;
  isIdle: boolean;
}

export interface RoamingAgent {
  instanceId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 'left' | 'right';
  moodBubble: string | null;
}

export interface DroppedFood {
  id: string;
  x: number;
  y: number;
}

export type CodexSort = 'owned' | 'pokedex' | 'name' | 'rarity' | 'element';

export const RARITY_RANK: Record<string, number> = {
  Common: 0,
  Rare: 1,
  Epic: 2,
  Legendary: 3,
  Mythic: 4,
};

const ELEMENT_ORDER = Object.keys(ELEMENT_CONFIG);

export function clampInsidePen(
  x: number,
  y: number,
  vx: number,
  vy: number,
): { x: number; y: number; vx: number; vy: number } {
  let nextX = x;
  let nextY = y;
  let nextVx = vx;
  let nextVy = vy;
  if (nextX < PEN_MIN_X) {
    nextX = PEN_MIN_X;
    if (nextVx < 0) nextVx = -nextVx;
  } else if (nextX > PEN_MAX_X) {
    nextX = PEN_MAX_X;
    if (nextVx > 0) nextVx = -nextVx;
  }
  if (nextY < PEN_MIN_Y) {
    nextY = PEN_MIN_Y;
    if (nextVy < 0) nextVy = -nextVy;
  } else if (nextY > PEN_MAX_Y) {
    nextY = PEN_MAX_Y;
    if (nextVy > 0) nextVy = -nextVy;
  }
  return { x: nextX, y: nextY, vx: nextVx, vy: nextVy };
}

export function randomPointInPen(spread = 0.85, rng: () => number = Math.random): { x: number; y: number } {
  const cx = (PEN_MIN_X + PEN_MAX_X) / 2;
  const cy = (PEN_MIN_Y + PEN_MAX_Y) / 2;
  const rx = (PEN_MAX_X - PEN_MIN_X) / 2;
  const ry = (PEN_MAX_Y - PEN_MIN_Y) / 2;
  return {
    x: cx + (rng() * 2 - 1) * rx * spread,
    y: cy + (rng() * 2 - 1) * ry * spread,
  };
}

export function compareCodexEntries(
  a: { name: string; pokedexId: number; rarity: string; element: string },
  b: { name: string; pokedexId: number; rarity: string; element: string },
  sort: CodexSort,
  hideNames: boolean,
): number {
  if (sort === 'name' && !hideNames) {
    const byName = a.name.localeCompare(b.name, 'vi');
    if (byName !== 0) return byName;
  }
  if (sort === 'rarity') {
    const byRarity = (RARITY_RANK[b.rarity] ?? 0) - (RARITY_RANK[a.rarity] ?? 0);
    if (byRarity !== 0) return byRarity;
  }
  if (sort === 'element') {
    const byElement = ELEMENT_ORDER.indexOf(a.element) - ELEMENT_ORDER.indexOf(b.element);
    if (byElement !== 0) return byElement;
  }
  return a.pokedexId - b.pokedexId;
}

export function getElementAdvantageTooltip(element: BeastElement): string {
  const chart = ELEMENT_CHART[element];
  const elemCfg = ELEMENT_CONFIG[element];
  if (!chart || !elemCfg) return elemCfg?.label || '';
  const strongStr = chart.strongAgainst.map((e) => ELEMENT_CONFIG[e]?.label || e).join(', ');
  const weakStr = chart.weakAgainst.map((e) => ELEMENT_CONFIG[e]?.label || e).join(', ');
  return `Hệ ${elemCfg.label} ${elemCfg.icon}: Khắc ${strongStr} (+40% ST) · Yếu trước ${weakStr} (-25% ST)`;
}

export function computeHabitatCapacity(biomeLevel: number): number {
  return 3 + Math.max(1, biomeLevel);
}

export function computeHabitatUpgradeCost(biomeLevel: number): number {
  return Math.max(1, biomeLevel) * 800;
}
