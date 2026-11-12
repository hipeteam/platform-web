import {
  MAP_DEFINITIONS,
  MapVariantId,
  getMapDefinition,
  MapDefinition,
  FactionBase,
  SpawnPoints,
} from './factionSurvivalMaps';

export const WORLD_WIDTH = 1600;
export const WORLD_HEIGHT = 900;
export const PLAYER_RADIUS = 18;

export interface MapCollisionRect {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: 'wall' | 'ruin' | 'wreck';
  faction?: 'BLUE' | 'RED';
}

let currentMapDefinition: MapDefinition = getMapDefinition();

export function setCurrentMapVariant(variant: MapVariantId): void {
  currentMapDefinition = getMapDefinition(variant);
}

export function getCurrentMapDefinition(): MapDefinition {
  return currentMapDefinition;
}

export function getFactionBases(): Record<'BLUE' | 'RED', FactionBase> {
  return currentMapDefinition.bases;
}

export function getBlockedZoneRects(): readonly MapCollisionRect[] {
  return currentMapDefinition.collisionRects;
}

export function getFactionSpawnPoints(): SpawnPoints {
  return currentMapDefinition.spawnPoints;
}

export function getControlPoints() {
  return currentMapDefinition.controlPoints;
}

export function getFactionSpawnPoint(faction: 'BLUE' | 'RED' | 'ZOMBIE', index: number) {
  const points = getFactionSpawnPoints()[faction];
  return points[Math.abs(Math.floor(index)) % points.length];
}

export const FACTION_BASES = {
  BLUE: { centerX: 164, centerY: 505, gateX: 220, flagX: 118, flagY: 510 },
  RED: {
    centerX: WORLD_WIDTH - 164,
    centerY: 505,
    gateX: WORLD_WIDTH - 220,
    flagX: WORLD_WIDTH - 118,
    flagY: 510,
  },
} as const;

function clampWorldPosition(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.min(Math.max(x, PLAYER_RADIUS), WORLD_WIDTH - PLAYER_RADIUS),
    y: Math.min(Math.max(y, PLAYER_RADIUS), WORLD_HEIGHT - PLAYER_RADIUS),
  };
}

export function isPositionBlocked(x: number, y: number): boolean {
  return getBlockedZoneRects().some((zone) =>
    x >= zone.x - PLAYER_RADIUS
    && x <= zone.x + zone.width + PLAYER_RADIUS
    && y >= zone.y - PLAYER_RADIUS
    && y <= zone.y + zone.height + PLAYER_RADIUS
  );
}

export function clampToPlayableWorld(x: number, y: number): { x: number; y: number } {
  const bounded = clampWorldPosition(x, y);
  if (!isPositionBlocked(bounded.x, bounded.y)) return bounded;

  const candidates = getBlockedZoneRects().flatMap((zone) => {
    const minX = zone.x - PLAYER_RADIUS - 1;
    const maxX = zone.x + zone.width + PLAYER_RADIUS + 1;
    const minY = zone.y - PLAYER_RADIUS - 1;
    const maxY = zone.y + zone.height + PLAYER_RADIUS + 1;
    return [
      clampWorldPosition(minX, Math.min(Math.max(bounded.y, minY), maxY)),
      clampWorldPosition(maxX, Math.min(Math.max(bounded.y, minY), maxY)),
      clampWorldPosition(Math.min(Math.max(bounded.x, minX), maxX), minY),
      clampWorldPosition(Math.min(Math.max(bounded.x, minX), maxX), maxY),
    ];
  }).filter((candidate) => !isPositionBlocked(candidate.x, candidate.y));

  if (candidates.length === 0) return bounded;
  return candidates.reduce((nearest, candidate) =>
    Math.hypot(candidate.x - bounded.x, candidate.y - bounded.y)
      < Math.hypot(nearest.x - bounded.x, nearest.y - bounded.y)
      ? candidate
      : nearest
  );
}

export function moveToPlayableWorld(
  currentX: number,
  currentY: number,
  targetX: number,
  targetY: number,
): { x: number; y: number } {
  const start = clampToPlayableWorld(currentX, currentY);
  const target = clampWorldPosition(targetX, targetY);
  const distance = Math.max(Math.abs(target.x - start.x), Math.abs(target.y - start.y));
  const steps = Math.max(1, Math.ceil(distance / 8));
  const stepX = (target.x - start.x) / steps;
  const stepY = (target.y - start.y) / steps;
  let x = start.x;
  let y = start.y;

  for (let step = 0; step < steps; step += 1) {
    const nextX = x + stepX;
    const nextY = y + stepY;
    if (!isPositionBlocked(nextX, y)) x = nextX;
    if (!isPositionBlocked(x, nextY)) y = nextY;
  }

  return { x, y };
}

export function clampCameraScroll(
  scrollX: number,
  scrollY: number,
  viewportWidth: number,
  viewportHeight: number,
): { x: number; y: number } {
  const maxScrollX = Math.max(0, WORLD_WIDTH - viewportWidth);
  const maxScrollY = Math.max(0, WORLD_HEIGHT - viewportHeight);

  return {
    x: Math.min(Math.max(scrollX, 0), maxScrollX),
    y: Math.min(Math.max(scrollY, 0), maxScrollY),
  };
}

// Re-export types
export type { MapDefinition, FactionBase, SpawnPoints } from './factionSurvivalMaps';