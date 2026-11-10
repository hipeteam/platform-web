export const WORLD_WIDTH = 1600;
export const WORLD_HEIGHT = 900;
export const PLAYER_RADIUS = 18;

export const BLUE_SPAWN_POINTS = [
  { x: 256, y: 456 },
  { x: 310, y: 520 },
  { x: 240, y: 596 },
  { x: 326, y: 644 },
] as const;

export const RED_SPAWN_POINTS = [
  { x: 1344, y: 456 },
  { x: 1288, y: 520 },
  { x: 1360, y: 596 },
  { x: 1274, y: 644 },
] as const;

export const ZOMBIE_SPAWN_POINTS = [
  { x: 740, y: 390 },
  { x: 812, y: 420 },
  { x: 868, y: 466 },
  { x: 794, y: 536 },
  { x: 860, y: 612 },
  { x: 738, y: 658 },
] as const;

export const FACTION_SPAWN_POINTS = {
  BLUE: BLUE_SPAWN_POINTS,
  RED: RED_SPAWN_POINTS,
  ZOMBIE: ZOMBIE_SPAWN_POINTS,
} as const;

export const BLOCKED_ZONE_RECTS = [
  { x: 94, y: 370, width: 180, height: 180 },
  { x: 1326, y: 370, width: 180, height: 180 },
  { x: 490, y: 330, width: 620, height: 220 },
] as const;

export function clampToPlayableWorld(x: number, y: number): { x: number; y: number } {
  let nextX = Math.min(Math.max(x, PLAYER_RADIUS), WORLD_WIDTH - PLAYER_RADIUS);
  let nextY = Math.min(Math.max(y, PLAYER_RADIUS), WORLD_HEIGHT - PLAYER_RADIUS);

  for (const zone of BLOCKED_ZONE_RECTS) {
    const centerX = zone.x + zone.width / 2;
    const centerY = zone.y + zone.height / 2;
    const dx = nextX - centerX;
    const dy = nextY - centerY;
    const overlapWidth = zone.width / 2 + PLAYER_RADIUS - Math.abs(dx);
    const overlapHeight = zone.height / 2 + PLAYER_RADIUS - Math.abs(dy);

    if (overlapWidth > 0 && overlapHeight > 0) {
      if (overlapWidth < overlapHeight) {
        nextX = nextX < centerX ? zone.x - PLAYER_RADIUS : zone.x + zone.width + PLAYER_RADIUS;
      } else {
        nextY = nextY < centerY ? zone.y - PLAYER_RADIUS : zone.y + zone.height + PLAYER_RADIUS;
      }
    }
  }

  nextX = Math.min(Math.max(nextX, PLAYER_RADIUS), WORLD_WIDTH - PLAYER_RADIUS);
  nextY = Math.min(Math.max(nextY, PLAYER_RADIUS), WORLD_HEIGHT - PLAYER_RADIUS);

  return { x: nextX, y: nextY };
}

export function isPositionBlocked(x: number, y: number): boolean {
  for (const zone of BLOCKED_ZONE_RECTS) {
    const centerX = zone.x + zone.width / 2;
    const centerY = zone.y + zone.height / 2;
    const dx = x - centerX;
    const dy = y - centerY;
    if (Math.abs(dx) <= zone.width / 2 + PLAYER_RADIUS && Math.abs(dy) <= zone.height / 2 + PLAYER_RADIUS) {
      return true;
    }
  }
  return false;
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
