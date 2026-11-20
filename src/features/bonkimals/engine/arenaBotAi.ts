import type { InputSnapshot, PhysicsGameState, PhysicsPlayerState } from './partyPhysicsEngine';
import { getPlushieStats } from './plushieStats';

export type BotDifficulty = 'chill' | 'normal' | 'chaotic';

export interface BotDifficultyConfig {
  id: BotDifficulty;
  decisionIntervalTicks: number;
  attackChance: number;
  blockChance: number;
  dropkickChance: number;
  skillChance: number;
  weaponSeekRange: number;
  edgeSafeMargin: number;
  moveSpeedScale: number;
}

export const BOT_DIFFICULTY_CONFIGS: Record<BotDifficulty, BotDifficultyConfig> = {
  chill: {
    id: 'chill',
    decisionIntervalTicks: 24,
    attackChance: 0.42,
    blockChance: 0.28,
    dropkickChance: 0.16,
    skillChance: 0.14,
    weaponSeekRange: 2.0,
    edgeSafeMargin: 1.15,
    moveSpeedScale: 0.84,
  },
  normal: {
    id: 'normal',
    decisionIntervalTicks: 14,
    attackChance: 0.68,
    blockChance: 0.50,
    dropkickChance: 0.34,
    skillChance: 0.28,
    weaponSeekRange: 2.8,
    edgeSafeMargin: 1.30,
    moveSpeedScale: 0.96,
  },
  chaotic: {
    id: 'chaotic',
    decisionIntervalTicks: 8,
    attackChance: 0.90,
    blockChance: 0.68,
    dropkickChance: 0.54,
    skillChance: 0.48,
    weaponSeekRange: 3.6,
    edgeSafeMargin: 1.40,
    moveSpeedScale: 1.00,
  },
};

export function normalizeBotDifficulty(raw?: string | null): BotDifficulty {
  const clean = (raw || '').toLowerCase();
  if (clean === 'chill' || clean === 'easy') return 'chill';
  if (clean === 'chaotic' || clean === 'hard') return 'chaotic';
  return 'normal';
}

function deterministicRoll(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function isThreatAttacking(actionState: string): boolean {
  return (
    actionState === 'punch_l' ||
    actionState === 'punch_r' ||
    actionState === 'slap' ||
    actionState === 'dropkick' ||
    actionState === 'kick' ||
    actionState === 'headbutt' ||
    actionState === 'dash' ||
    actionState === 'skill'
  );
}

/**
 * Pure per-tick Arena Bot AI decision function.
 * Prioritizes:
 * 1. Mashing out of stun/grab
 * 2. Edge avoidance & inward recovery near shrinking knockout boundaries
 * 3. Throwing carried rivals off the nearest arena edge
 * 4. Blocking imminent attacks
 * 5. Picking up nearby arena weapons safely inside the zone
 * 6. Chasing & attacking the nearest living rival (punch, grab+throw, dropkick, skill)
 */
export function computeArenaBotInput(
  bot: PhysicsPlayerState,
  state: PhysicsGameState,
  tick: number,
  difficulty: BotDifficulty = 'normal',
  skillReady = true,
): InputSnapshot {
  const cfg = BOT_DIFFICULTY_CONFIGS[difficulty] ?? BOT_DIFFICULTY_CONFIGS.normal;
  const stats = getPlushieStats(bot.plushieId);

  const out: InputSnapshot = {
    tick,
    dx: 0,
    dy: 0,
    bump: false,
    slap: false,
    grab: false,
    skill: false,
    ultimate: false,
    emote: 0,
    mash: false,
    haunt: false,
    jump: false,
    punchLeft: false,
    punchRight: false,
    grabLeft: false,
    grabRight: false,
    dropkick: false,
    kick: false,
    throwAction: false,
    block: false,
    headbutt: false,
    dash: false,
  };

  if (bot.eliminated || !bot.connected) {
    // Ghost bots occasionally prank living players when cooldown is ready
    if (bot.eliminated && bot.hauntCooldown <= 0 && tick % 90 === 0) {
      out.haunt = true;
    }
    return out;
  }

  // 1. Stunned or being carried -> mash rapidly to break free
  if (bot.actionState === 'stunned' || (bot.carriedPlayerId !== null && bot.z >= 0.8)) {
    out.mash = tick % Math.max(2, Math.floor(cfg.decisionIntervalTicks / 3)) === 0;
    return out;
  }

  const kz = state.knockoutZone;
  const cx = (kz.minX + kz.maxX) * 0.5;
  const cy = (kz.minY + kz.maxY) * 0.5;

  // 2. Edge avoidance & inward recovery
  const distLeft = bot.x - kz.minX;
  const distRight = kz.maxX - bot.x;
  const distTop = bot.y - kz.minY;
  const distBottom = kz.maxY - bot.y;
  const minEdgeDist = Math.min(distLeft, distRight, distTop, distBottom);

  const botHash = bot.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const decisionBucket = Math.floor((tick + botHash) / cfg.decisionIntervalTicks);
  const roll = deterministicRoll(decisionBucket * 31 + botHash);

  // 3. Carrying a rival -> steer to nearest edge and toss them off!
  if (bot.carriedPlayerId && bot.z < 0.8) {
    const edgeTargets = [
      { x: kz.minX + 0.5, y: bot.y, d: distLeft },
      { x: kz.maxX - 0.5, y: bot.y, d: distRight },
      { x: bot.x, y: kz.minY + 0.5, d: distTop },
      { x: bot.x, y: kz.maxY - 0.5, d: distBottom },
    ].sort((a, b) => a.d - b.d);
    const edge = edgeTargets[0];
    const ex = edge.x - bot.x;
    const ey = edge.y - bot.y;
    const eDist = Math.hypot(ex, ey) || 1;
    out.dx = (ex / eDist) * cfg.moveSpeedScale;
    out.dy = (ey / eDist) * cfg.moveSpeedScale;
    if (minEdgeDist < 1.55) {
      out.throwAction = true;
      out.grab = true;
    }
    return out;
  }

  if (minEdgeDist < cfg.edgeSafeMargin) {
    const toCx = cx - bot.x;
    const toCy = cy - bot.y;
    const cDist = Math.hypot(toCx, toCy) || 1;
    out.dx = (toCx / cDist) * cfg.moveSpeedScale;
    out.dy = (toCy / cDist) * cfg.moveSpeedScale;
    // Emergency recovery dash or jump if very close to ring-out or moving outward
    const outwardSpeed = -(bot.vx * (toCx / cDist) + bot.vy * (toCy / cDist));
    if (minEdgeDist < 0.75 || outwardSpeed > 1.2) {
      if (bot.stamina >= 35) {
        out.dash = true;
        out.bump = true;
      } else if (bot.z <= 0.05) {
        out.jump = true;
      }
    }
    return out;
  }

  // Find nearest living rival
  let target: PhysicsPlayerState | null = null;
  let targetDist = Infinity;
  state.players.forEach((other) => {
    if (other.id === bot.id || other.eliminated || !other.connected) return;
    if (bot.teamId && other.teamId && bot.teamId === other.teamId) return;
    const d = Math.hypot(other.x - bot.x, other.y - bot.y);
    if (d < targetDist) {
      targetDist = d;
      target = other;
    }
  });

  // 4. Defensive block against imminent melee attack
  if (target) {
    const rival = target as PhysicsPlayerState;
    if (targetDist <= 1.45 && isThreatAttacking(rival.actionState) && roll < cfg.blockChance) {
      out.block = true;
      return out;
    }
  }

  // 5. Seek nearby safe weapon if empty-handed
  if (bot.heldItem === 'none' && state.groundItems.length > 0) {
    let bestItem: PhysicsGameState['groundItems'][number] | null = null;
    let bestItemDist = cfg.weaponSeekRange;
    for (const item of state.groundItems) {
      if (item.kind === 'banana') continue; // Don't deliberately walk onto banana peels
      const insideSafe =
        item.x > kz.minX + 0.8 &&
        item.x < kz.maxX - 0.8 &&
        item.y > kz.minY + 0.8 &&
        item.y < kz.maxY - 0.8;
      if (!insideSafe) continue;
      const d = Math.hypot(item.x - bot.x, item.y - bot.y);
      if (d < bestItemDist) {
        bestItemDist = d;
        bestItem = item;
      }
    }
    if (bestItem && (!target || bestItemDist < targetDist * 0.85)) {
      const ix = bestItem.x - bot.x;
      const iy = bestItem.y - bot.y;
      const len = Math.hypot(ix, iy) || 1;
      out.dx = (ix / len) * cfg.moveSpeedScale;
      out.dy = (iy / len) * cfg.moveSpeedScale;
      if (bestItemDist <= 0.82) {
        out.grab = true;
        out.grabRight = true;
      }
      return out;
    }
  }

  if (!target) {
    // Roam gently near arena center
    const toCx = cx - bot.x;
    const toCy = cy - bot.y;
    const d = Math.hypot(toCx, toCy);
    if (d > 1.2) {
      out.dx = (toCx / d) * 0.5;
      out.dy = (toCy / d) * 0.5;
    }
    return out;
  }

  const rival = target as PhysicsPlayerState;
  const rx = rival.x - bot.x;
  const ry = rival.y - bot.y;
  const dist = Math.hypot(rx, ry) || 0.001;
  const nx = rx / dist;
  const ny = ry / dist;

  // Move toward rival (with slight weave to avoid deadlocks)
  const strafeSign = (decisionBucket % 2 === 0 ? 1 : -1) * 0.16;
  out.dx = Math.max(-1, Math.min(1, (nx - ny * strafeSign) * cfg.moveSpeedScale));
  out.dy = Math.max(-1, Math.min(1, (ny + nx * strafeSign) * cfg.moveSpeedScale));

  const actionTick = (tick + botHash) % cfg.decisionIntervalTicks === 0;
  if (!actionTick) return out;

  // 6a. Grab stunned/dizzy rival to carry & throw off edge
  if ((rival.actionState === 'stunned' || rival.dizzyUntil > 0.35) && dist <= 0.95 * stats.reachMul) {
    out.grab = true;
    out.grabLeft = decisionBucket % 2 === 0;
    out.grabRight = !out.grabLeft;
    return out;
  }

  // 6b. Throw explosive/throwable weapon at medium range
  if (
    (bot.heldItem === 'bomb' || bot.heldItem === 'water_balloon') &&
    dist >= 1.2 &&
    dist <= 3.5
  ) {
    out.throwAction = true;
    return out;
  }

  // 6c. Close-range punch / headbutt
  if (dist <= 1.25 * stats.reachMul && roll < cfg.attackChance) {
    if (roll < cfg.attackChance * 0.22) {
      out.headbutt = true;
    } else {
      const leftHand = decisionBucket % 2 === 0;
      out.slap = true;
      out.punchLeft = leftHand;
      out.punchRight = !leftHand;
    }
    return out;
  }

  // 6d. Mid-range dropkick or signature skill
  if (dist > 1.3 && dist <= 2.65) {
    if (skillReady && roll < cfg.skillChance) {
      out.skill = true;
    } else if (bot.stamina >= 25 && roll < cfg.dropkickChance + cfg.skillChance) {
      out.dropkick = true;
    }
  }

  return out;
}
