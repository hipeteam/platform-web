/** Match the drawn head circle in SlitherArena (ellipse ~16x13, body head ~14). */
export const SNAKE_HEAD_RADIUS = 14;

export interface CollisionPoint {
  x: number;
  y: number;
}

export interface CollisionBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface CollisionSnake {
  x: number;
  y: number;
  prevX?: number;
  prevY?: number;
  segments: CollisionPoint[];
  score: number;
  shieldTimer?: number;
  isRemote?: boolean;
}

export function getCollisionBounds(segments: CollisionPoint[]): CollisionBounds | undefined {
  if (segments.length === 0) return undefined;
  const bounds: CollisionBounds = {
    minX: segments[0].x,
    maxX: segments[0].x,
    minY: segments[0].y,
    maxY: segments[0].y,
  };
  for (let i = 1; i < segments.length; i++) {
    const point = segments[i];
    bounds.minX = Math.min(bounds.minX, point.x);
    bounds.maxX = Math.max(bounds.maxX, point.x);
    bounds.minY = Math.min(bounds.minY, point.y);
    bounds.maxY = Math.max(bounds.maxY, point.y);
  }
  return bounds;
}

export type SnakeHitKind = "head-on" | "body";

export function bodySegmentRadius(index: number, length: number): number {
  if (index === 0) return SNAKE_HEAD_RADIUS;
  return Math.max(7, 13 - (index / Math.max(length, 1)) * 4);
}

export function clampViewportToWorld(
  cameraX: number,
  cameraY: number,
  worldSize: number,
  viewportWidth: number,
  viewportHeight: number,
  zoom = 1
): { x: number; y: number } {
  const safeZoom = Math.max(zoom, 0.0001);
  const halfViewWidth = (viewportWidth / 2) / safeZoom;
  const halfViewHeight = (viewportHeight / 2) / safeZoom;

  const minX = Math.min(halfViewWidth, worldSize / 2);
  const maxX = Math.max(worldSize - halfViewWidth, worldSize / 2);
  const minY = Math.min(halfViewHeight, worldSize / 2);
  const maxY = Math.max(worldSize - halfViewHeight, worldSize / 2);

  return {
    x: Math.min(Math.max(cameraX, minX), maxX),
    y: Math.min(Math.max(cameraY, minY), maxY),
  };
}

export function distSqPointToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const abLenSq = abx * abx + aby * aby;
  let t = 0;
  if (abLenSq > 0) {
    t = ((px - ax) * abx + (py - ay) * aby) / abLenSq;
    t = Math.max(0, Math.min(1, t));
  }
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy;
}

export function isHeadNearBodyAabb(
  headX: number,
  headY: number,
  prevX: number,
  prevY: number,
  segments: CollisionPoint[],
  extraPad = 0,
  cachedBounds?: CollisionBounds
): boolean {
  if (segments.length === 0) return false;

  let minX = cachedBounds?.minX ?? segments[0].x;
  let maxX = cachedBounds?.maxX ?? segments[0].x;
  let minY = cachedBounds?.minY ?? segments[0].y;
  let maxY = cachedBounds?.maxY ?? segments[0].y;
  if (!cachedBounds) {
    for (let i = 1; i < segments.length; i++) {
      const pt = segments[i];
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }
  }

  const sweep = Math.hypot(headX - prevX, headY - prevY);
  const pad = SNAKE_HEAD_RADIUS + 13 + sweep + extraPad;
  return !(
    headX < minX - pad ||
    headX > maxX + pad ||
    headY < minY - pad ||
    headY > maxY + pad
  );
}

export function headsOverlap(a: CollisionPoint, b: CollisionPoint): boolean {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const limit = SNAKE_HEAD_RADIUS * 2;
  return dx * dx + dy * dy < limit * limit;
}

/** Swept head path vs defender body. Index 0 is the defender head (handled separately). */
export function headHitsBody(
  head: CollisionPoint,
  prevHead: CollisionPoint,
  segments: CollisionPoint[]
): boolean {
  const len = segments.length;
  for (let i = 1; i < len; i++) {
    const seg = segments[i];
    const limit = SNAKE_HEAD_RADIUS + bodySegmentRadius(i, len);
    const limitSq = limit * limit;
    if (distSqPointToSegment(seg.x, seg.y, prevHead.x, prevHead.y, head.x, head.y) < limitSq) {
      return true;
    }
  }
  return false;
}

/** Collision check from the head position at the end of the last simulation tick. */
export function headHitsBodySnapshot(
  head: CollisionPoint,
  segments: CollisionPoint[],
  headIndex = 1
): boolean {
  const len = segments.length;
  for (let i = Math.max(1, headIndex); i < len; i++) {
    const seg = segments[i];
    const limit = SNAKE_HEAD_RADIUS + bodySegmentRadius(i, len);
    const dx = head.x - seg.x;
    const dy = head.y - seg.y;
    if (dx * dx + dy * dy < limit * limit) return true;
  }
  return false;
}

export function detectSnakeHit(attacker: CollisionSnake, defender: CollisionSnake, defenderBounds?: CollisionBounds): SnakeHitKind | null {
  const attackerShielded = Boolean(attacker.shieldTimer && attacker.shieldTimer > 0);
  const defenderShielded = Boolean(defender.shieldTimer && defender.shieldTimer > 0);
  const prevX = attacker.prevX ?? attacker.x;
  const prevY = attacker.prevY ?? attacker.y;

  if (!isHeadNearBodyAabb(attacker.x, attacker.y, prevX, prevY, defender.segments, 0, defenderBounds)) {
    return null;
  }

  if (!attackerShielded && !defenderShielded && headsOverlap(attacker, defender)) {
    return "head-on";
  }

  if (attackerShielded) return null;

  // Remote bodies are rebuilt from a smaller network snapshot, not simulated as a
  // authoritative continuous path. Test the current head against that snapshot;
  // sweeping from a stale previous position causes remote victims to be killed
  // repeatedly by false positives when packets arrive out of step.
  if (attacker.isRemote) {
    if (headHitsBodySnapshot(attacker, defender.segments)) return "body";
    return null;
  }

  if (headHitsBody(attacker, { x: prevX, y: prevY }, defender.segments)) {
    return "body";
  }

  return null;
}

export function resolveHeadOnDeath(
  attackerScore: number,
  defenderScore: number
): { attackerDies: boolean; defenderDies: boolean } {
  if (attackerScore < defenderScore * 0.85) {
    return { attackerDies: true, defenderDies: false };
  }
  if (defenderScore < attackerScore * 0.85) {
    return { attackerDies: false, defenderDies: true };
  }
  return { attackerDies: true, defenderDies: true };
}

/** Check if head touches the energy boundary of the arena (Insta-Death like Slither.io) */
export function checkWallCollision(
  point: CollisionPoint,
  worldSize: number,
  margin = 14
): boolean {
  return (
    point.x <= margin ||
    point.x >= worldSize - margin ||
    point.y <= margin ||
    point.y >= worldSize - margin
  );
}

/** Distance to closest boundary for HUD visual & audio danger warning */
export function getWallProximity(
  point: CollisionPoint,
  worldSize: number,
  warnDistance = 180
): { isNear: boolean; minDistance: number; dangerIntensity: number } {
  const distLeft = point.x;
  const distRight = worldSize - point.x;
  const distTop = point.y;
  const distBottom = worldSize - point.y;
  const minDistance = Math.min(distLeft, distRight, distTop, distBottom);

  if (minDistance < warnDistance) {
    const dangerIntensity = Math.max(0, Math.min(1, 1 - minDistance / warnDistance));
    return { isNear: true, minDistance, dangerIntensity };
  }
  return { isNear: false, minDistance, dangerIntensity: 0 };
}

/** Progressive steering inertia: longer snakes turn with more weighty, deliberate inertia */
export function calculateTurnSpeed(
  segmentCount: number,
  baseTurnSpeed = 6.4,
  minTurnSpeed = 3.6
): number {
  const factor = Math.min(1.0, Math.max(0, segmentCount - 16) / 120);
  return Number((baseTurnSpeed - factor * (baseTurnSpeed - minTurnSpeed)).toFixed(2));
}

/** Bot hunting parameters scaling progressively with match survival time */
export function calculateBotDifficulty(survivalSeconds: number): {
  phaseName: string;
  aggressiveRatio: number;
  huntRadius: number;
  leadFactor: number;
  boostThrottle: number;
} {
  if (survivalSeconds < 45) {
    return {
      phaseName: 'Khởi Động Tân Thủ',
      aggressiveRatio: 0.25,
      huntRadius: 400,
      leadFactor: 20,
      boostThrottle: 0.65,
    };
  }
  if (survivalSeconds < 110) {
    return {
      phaseName: 'Thợ Săn Thức Tỉnh',
      aggressiveRatio: 0.65,
      huntRadius: 560,
      leadFactor: 28,
      boostThrottle: 0.85,
    };
  }
  return {
    phaseName: 'Chiến Trường Tàn Bạo (Apex Predators)',
    aggressiveRatio: 0.9,
    huntRadius: 720,
    leadFactor: 35,
    boostThrottle: 1.15,
  };
}

