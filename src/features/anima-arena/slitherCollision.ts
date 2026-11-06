/** Match the drawn head circle in SlitherArena (ellipse ~16x13, body head ~14). */
export const SNAKE_HEAD_RADIUS = 14;

export interface CollisionPoint {
  x: number;
  y: number;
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

export type SnakeHitKind = "head-on" | "body";

export function bodySegmentRadius(index: number, length: number): number {
  if (index === 0) return SNAKE_HEAD_RADIUS;
  return Math.max(7, 13 - (index / Math.max(length, 1)) * 4);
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
  extraPad = 0
): boolean {
  if (segments.length === 0) return false;

  let minX = segments[0].x;
  let maxX = segments[0].x;
  let minY = segments[0].y;
  let maxY = segments[0].y;
  for (let i = 1; i < segments.length; i++) {
    const pt = segments[i];
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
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

export function detectSnakeHit(attacker: CollisionSnake, defender: CollisionSnake): SnakeHitKind | null {
  const attackerShielded = Boolean(attacker.shieldTimer && attacker.shieldTimer > 0);
  const defenderShielded = Boolean(defender.shieldTimer && defender.shieldTimer > 0);
  const prevX = attacker.prevX ?? attacker.x;
  const prevY = attacker.prevY ?? attacker.y;

  if (!isHeadNearBodyAabb(attacker.x, attacker.y, prevX, prevY, defender.segments)) {
    return null;
  }

  if (!attackerShielded && !defenderShielded && headsOverlap(attacker, defender)) {
    return "head-on";
  }

  if (attackerShielded) return null;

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
