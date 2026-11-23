import {
  calculateBotDifficulty,
  calculateTurnSpeed,
  isHeadNearBodyAabb,
  type CollisionBounds,
} from '../../slitherCollision';
import {
  INITIAL_FOOD_COLORS,
  SLITHER_CANVAS_COLORS,
  getSkinById,
} from './slitherPalette';
import {
  BASE_SPEED,
  BOOST_SPEED,
  MAX_FOOD_PELLETS,
  MAX_SNAKES_PER_ROOM,
  SEGMENT_DISTANCE,
  WORLD_SIZE,
  type EarnedReward,
  type FoodPellet,
  type LeaderboardEntry,
  type Point,
  type Snake,
} from './slitherTypes';

export function normalizeAngleDiff(targetAngle: number, currentAngle: number): number {
  let diff = targetAngle - currentAngle;
  while (diff < -Math.PI) diff += Math.PI * 2;
  while (diff > Math.PI) diff -= Math.PI * 2;
  return diff;
}

export function createDeterministicFoods(roomId: string, count = 320): FoodPellet[] {
  const foods: FoodPellet[] = [];
  let seed = 0;
  const cleanRoom = (roomId || 'lobby').trim().toLowerCase();
  for (let i = 0; i < cleanRoom.length; i++) {
    seed = (seed * 31 + cleanRoom.charCodeAt(i)) >>> 0;
  }
  const seededRandom = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    foods.push({
      id: i + 1,
      x: seededRandom() * (WORLD_SIZE - 200) + 100,
      y: seededRandom() * (WORLD_SIZE - 200) + 100,
      radius: seededRandom() * 2.5 + 3,
      color: INITIAL_FOOD_COLORS[Math.floor(seededRandom() * INITIAL_FOOD_COLORS.length)],
      value: Math.floor(seededRandom() * 4) + 1,
    });
  }
  return foods;
}

export function computeCorpseFoods(
  segments: readonly Point[],
  skinId: string,
  currentFoodCount: number,
  startFoodId: number,
  rng: () => number = Math.random,
): { foods: FoodPellet[]; nextFoodId: number } {
  const skin = getSkinById(skinId);
  const newFoods: FoodPellet[] = [];
  let nextId = startFoodId;
  const availableFood = Math.max(0, MAX_FOOD_PELLETS - currentFoodCount);
  const sampleStride = Math.max(2, Math.ceil(segments.length / Math.max(1, availableFood)));

  for (let i = 0; i < segments.length && newFoods.length < availableFood; i += sampleStride) {
    const seg = segments[i];
    const offset = (rng() - 0.5) * 16;
    newFoods.push({
      id: nextId++,
      x: Math.max(50, Math.min(WORLD_SIZE - 50, seg.x + offset)),
      y: Math.max(50, Math.min(WORLD_SIZE - 50, seg.y + offset)),
      radius: 5 + rng() * 3,
      color: skin.headColor,
      value: 5,
    });
  }
  return { foods: newFoods, nextFoodId: nextId };
}

export function applySegmentIK(
  segments: Point[],
  headX: number,
  headY: number,
  segmentDistance = SEGMENT_DISTANCE,
): void {
  if (segments.length === 0) return;
  segments[0] = { x: headX, y: headY };
  const maxSq = segmentDistance * segmentDistance;
  const minSq = (segmentDistance - 1) * (segmentDistance - 1);

  for (let i = 1; i < segments.length; i++) {
    const prev = segments[i - 1];
    const curr = segments[i];
    const dx = prev.x - curr.x;
    const dy = prev.y - curr.y;
    const distSq = dx * dx + dy * dy;
    if (distSq > maxSq) {
      const ratio = segmentDistance / Math.sqrt(distSq);
      curr.x = prev.x - dx * ratio;
      curr.y = prev.y - dy * ratio;
    } else if (distSq < minSq) {
      const ratio = segmentDistance / Math.max(0.001, Math.sqrt(distSq));
      curr.x = prev.x - dx * ratio;
      curr.y = prev.y - dy * ratio;
    }
  }
}

export function computeMatchReward(score: number, kills: number): EarnedReward {
  const rawGold = Math.floor(score / 120) + kills * 10;
  const gold = score >= 80 ? Math.min(120, Math.max(5, rawGold)) : 0;
  const food = score >= 150 ? Math.min(6, Math.max(1, Math.floor(score / 400))) : 0;
  return { food, gold };
}

export function computeLeaderboard(
  snakes: readonly Snake[],
  playerId: string | null,
  limit = 10,
): LeaderboardEntry[] {
  return snakes
    .map((s) => ({
      name: s.name,
      score: s.score,
      isMe: playerId ? s.id === playerId : false,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function computeDesiredBotCount(
  remoteCount: number,
  targetTotalSnakes = 14,
  maxSnakesPerRoom = MAX_SNAKES_PER_ROOM,
): number {
  const humanCount = 1 + Math.max(0, remoteCount);
  return Math.max(0, Math.min(targetTotalSnakes - humanCount, maxSnakesPerRoom - humanCount));
}

export function computeOffScreenCompassPosition(
  screenX: number,
  screenY: number,
  viewW: number,
  viewH: number,
  margin = 48,
): { clampX: number; clampY: number; angle: number } | null {
  const isOffScreen =
    screenX < margin ||
    screenX > viewW - margin ||
    screenY < margin ||
    screenY > viewH - margin;
  if (!isOffScreen) return null;

  const cx = viewW / 2;
  const cy = viewH / 2;
  const angle = Math.atan2(screenY - cy, screenX - cx);
  const maxX = viewW / 2 - margin;
  const maxY = viewH / 2 - margin;
  const absCos = Math.abs(Math.cos(angle));
  const absSin = Math.abs(Math.sin(angle));
  const edgeDist =
    absCos * maxY > absSin * maxX
      ? maxX / Math.max(0.001, absCos)
      : maxY / Math.max(0.001, absSin);

  return {
    clampX: cx + Math.cos(angle) * edgeDist,
    clampY: cy + Math.sin(angle) * edgeDist,
    angle,
  };
}

export function stepBotAi(
  bots: Snake[],
  allActiveSnakes: readonly Snake[],
  foods: readonly FoodPellet[],
  bodyBoundsBySnake: Map<Snake, CollisionBounds>,
  survivalSec: number,
): void {
  const botDiff = calculateBotDifficulty(survivalSec);

  bots.forEach((bot) => {
    if (bot.isDead) return;
    bot.isBoosting = false;

    // 1. Boundary Avoidance
    const margin = 200;
    if (bot.x < margin || bot.x > WORLD_SIZE - margin || bot.y < margin || bot.y > WORLD_SIZE - margin) {
      bot.targetAngle = Math.atan2(WORLD_SIZE / 2 - bot.y, WORLD_SIZE / 2 - bot.x);
      return;
    }

    // 2. Obstacle & Body Collision Avoidance
    const lookAheadDist = 65;
    const rayX = bot.x + Math.cos(bot.angle) * lookAheadDist;
    const rayY = bot.y + Math.sin(bot.angle) * lookAheadDist;
    let imminentThreat = false;

    for (const other of allActiveSnakes) {
      if (other.id === bot.id || other.isDead) continue;
      const rayDx = rayX - other.x;
      const rayDy = rayY - other.y;
      if (rayDx * rayDx + rayDy * rayDy > 160000) continue;
      if (other.shieldTimer && other.shieldTimer > 0) continue;
      if (!isHeadNearBodyAabb(rayX, rayY, bot.x, bot.y, other.segments, 100, bodyBoundsBySnake.get(other))) continue;

      for (let s = 1; s < other.segments.length; s += 2) {
        const seg = other.segments[s];
        const rDx = rayX - seg.x;
        const rDy = rayY - seg.y;
        if (rDx * rDx + rDy * rDy < 625) {
          imminentThreat = true;
          const normalAngle = Math.atan2(bot.y - seg.y, bot.x - seg.x);
          bot.targetAngle = normalAngle + (Math.random() > 0.5 ? 1.4 : -1.4);
          break;
        }
      }
      if (imminentThreat) break;
    }
    if (imminentThreat) return;

    // 3. Combat & Hunting AI
    let closestTarget: Snake | null = null;
    let minTargetDistSq = botDiff.huntRadius * botDiff.huntRadius;

    for (const other of allActiveSnakes) {
      if (other.id === bot.id || other.isDead) continue;
      if (other.shieldTimer && other.shieldTimer > 0) continue;
      const dx = other.x - bot.x;
      const dy = other.y - bot.y;
      const dSq = dx * dx + dy * dy;
      if (dSq >= minTargetDistSq || !isHeadNearBodyAabb(bot.x, bot.y, bot.x, bot.y, other.segments, botDiff.huntRadius, bodyBoundsBySnake.get(other))) continue;
      minTargetDistSq = dSq;
      closestTarget = other;
    }

    if (closestTarget) {
      const tDist = Math.sqrt(minTargetDistSq);
      const isTargetSmaller = bot.score >= closestTarget.score * 0.9;
      const isAggressive = bot.botPersonality === 'aggressive' || bot.score > 250;

      if (isTargetSmaller && isAggressive && tDist < 360) {
        const leadTime = (tDist / (BOOST_SPEED * 60)) * botDiff.leadFactor;
        const predictX = closestTarget.x + Math.cos(closestTarget.angle) * closestTarget.speed * leadTime;
        const predictY = closestTarget.y + Math.sin(closestTarget.angle) * closestTarget.speed * leadTime;
        const interceptAngle = Math.atan2(predictY - bot.y, predictX - bot.x);
        bot.targetAngle = interceptAngle;

        const angleDiff = Math.abs(normalizeAngleDiff(interceptAngle, bot.angle));
        if (angleDiff < botDiff.boostThrottle && bot.segments.length > 12 && tDist < botDiff.huntRadius * 0.65) {
          bot.isBoosting = true;
        }
        return;
      }
      if (!isTargetSmaller && tDist < 220) {
        const fleeAngle = Math.atan2(bot.y - closestTarget.y, bot.x - closestTarget.x);
        bot.targetAngle = fleeAngle + (Math.random() - 0.5) * 0.5;
        if (bot.segments.length > 18 && tDist < 160) {
          bot.isBoosting = true;
        }
        return;
      }
    }

    // 4. Food Seeking & Feast Scavenging
    if (Math.random() < 0.3) {
      let bestFood: FoodPellet | null = null;
      let bestScore = -999999;
      const sampleLimit = Math.min(foods.length, 60);

      for (let i = 0; i < sampleLimit; i++) {
        const f = foods[i];
        const dx = f.x - bot.x;
        const dy = f.y - bot.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < 160000) {
          const score = f.value * 1500 - dSq;
          if (score > bestScore) {
            bestScore = score;
            bestFood = f;
          }
        }
      }

      if (bestFood) {
        bot.targetAngle = Math.atan2(bestFood.y - bot.y, bestFood.x - bot.x);
        if (bestFood.value >= 4 && bot.segments.length > 16 && bestScore > 0) {
          bot.isBoosting = true;
        }
      } else {
        bot.targetAngle += (Math.random() - 0.5) * 0.8;
      }
    }
  });
}

export function stepSnakeMotion(
  snake: Snake,
  dt: number,
  now: number,
  foods: FoodPellet[],
  nextFoodIdBox: { nextFoodId: number },
): void {
  snake.prevX = snake.x;
  snake.prevY = snake.y;
  if (snake.shieldTimer && snake.shieldTimer > 0) {
    snake.shieldTimer = Math.max(0, snake.shieldTimer - dt);
  }

  if (snake.isRemote) {
    const currentSpeed = snake.isBoosting ? BOOST_SPEED : (snake.speed || BASE_SPEED);
    const step = currentSpeed * (dt * 60);

    if (snake.targetX !== undefined && snake.targetY !== undefined) {
      const aimAngle = snake.targetAngle ?? snake.angle;
      const snapshotAge = Math.min(0.12, Math.max(0, (now - (snake.snapshotAt ?? now)) / 1000));
      const snapshotStep = currentSpeed * snapshotAge * 60;
      const predictedX = Math.max(20, Math.min(WORLD_SIZE - 20, (snake.snapshotX ?? snake.targetX) + Math.cos(aimAngle) * snapshotStep));
      const predictedY = Math.max(20, Math.min(WORLD_SIZE - 20, (snake.snapshotY ?? snake.targetY) + Math.sin(aimAngle) * snapshotStep));
      const lerpFactor = Math.min(1, dt * 12);
      snake.x += (predictedX - snake.x) * lerpFactor;
      snake.y += (predictedY - snake.y) * lerpFactor;
    } else {
      snake.x += Math.cos(snake.angle) * step;
      snake.y += Math.sin(snake.angle) * step;
    }

    if (snake.targetAngle !== undefined) {
      snake.angle += normalizeAngleDiff(snake.targetAngle, snake.angle) * Math.min(1, dt * 16);
    }

    const targetLength = snake.targetSegments ? snake.targetSegments.length : snake.segments.length;
    while (snake.segments.length < targetLength) {
      const last = snake.segments[snake.segments.length - 1] || { x: snake.x, y: snake.y };
      snake.segments.push({ x: last.x, y: last.y });
    }
    while (snake.segments.length > targetLength && snake.segments.length > 5) {
      snake.segments.pop();
    }

    if (snake.targetSegments?.length) {
      const bodyLerp = Math.min(1, dt * 10);
      for (let i = 0; i < snake.targetSegments.length && i < snake.segments.length; i++) {
        const current = snake.segments[i];
        current.x += (snake.targetSegments[i].x - current.x) * bodyLerp;
        current.y += (snake.targetSegments[i].y - current.y) * bodyLerp;
      }
    }

    applySegmentIK(snake.segments, snake.x, snake.y);
    return;
  }

  // Local Player & Bot Physics Simulation
  const diff = normalizeAngleDiff(snake.targetAngle, snake.angle);
  const turnSpeed = calculateTurnSpeed(snake.segments.length);
  snake.angle += diff * Math.min(turnSpeed * dt, 1);

  const speedBonus = Math.min(0.85, (snake.score / 5000) * 0.85);
  if (snake.isBoosting && snake.segments.length > 8) {
    snake.speed = BOOST_SPEED + speedBonus;
    if (foods.length < MAX_FOOD_PELLETS && Math.random() < 0.25) {
      const tail = snake.segments[snake.segments.length - 1];
      foods.push({
        id: nextFoodIdBox.nextFoodId++,
        x: tail.x + (Math.random() - 0.5) * 8,
        y: tail.y + (Math.random() - 0.5) * 8,
        radius: 3,
        color: SLITHER_CANVAS_COLORS.boostDropFood,
        value: 1,
      });
      if (snake.segments.length > 8 && Math.random() < 0.2) {
        snake.segments.pop();
        snake.score = Math.max(50, snake.score - 5);
      }
    }
  } else {
    snake.speed = BASE_SPEED + speedBonus;
  }

  const step = snake.speed * (dt * 60);
  snake.x += Math.cos(snake.angle) * step;
  snake.y += Math.sin(snake.angle) * step;
  applySegmentIK(snake.segments, snake.x, snake.y);
}
