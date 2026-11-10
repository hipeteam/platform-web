import { FS_PROTOCOL_VERSION } from '../types/protocol';
import type {
  ActiveSkillId,
  ActionType,
  FsMatchEvent,
  FsPlayerSnapshot,
  FsStateSnapshot,
} from '../types/protocol';

export const BOT_PRACTICE_PLAYER_ID = 'training-player';
export const MAX_BOT_PRACTICE_BOTS = 9;

export interface BotPracticeConfig {
  playerFaction: FsPlayerSnapshot['faction'];
  playerClass?: FsPlayerSnapshot['characterClass'];
  botCounts: Record<FsPlayerSnapshot['faction'], number>;
}

export const DEFAULT_BOT_PRACTICE_CONFIG: BotPracticeConfig = {
  playerFaction: 'BLUE',
  playerClass: 'WARRIOR',
  botCounts: { BLUE: 1, RED: 2, ZOMBIE: 1 },
};

export interface BotPracticeInput {
  dx: number;
  dy: number;
  facing: 'LEFT' | 'RIGHT';
}

export interface BotPracticeAction {
  actionType: ActionType;
  skillId?: ActiveSkillId;
  targetEntityId?: string;
  targetX?: number;
  targetY?: number;
}

export interface BotPracticeResult {
  snapshot: FsStateSnapshot;
  event: FsMatchEvent | null;
}

const WORLD_WIDTH = 1600;
const WORLD_HEIGHT = 900;
const DEFAULT_INPUT: BotPracticeInput = { dx: 0, dy: 0, facing: 'RIGHT' };
const MELEE_RANGE = 84;
const MELEE_HALF_ANGLE = (55 * Math.PI) / 180;
const MAX_SHIELD_HP = 250;

interface AttackProfile {
  damage: number;
  range: number;
  ranged?: boolean;
  areaRadius?: number;
}

function getAttackProfile(action: BotPracticeAction): AttackProfile | null {
  if (action.actionType === 'USE_SKILL') {
    switch (action.skillId) {
      case 'HEAVY_STRIKE': return { damage: 260, range: 96 };
      case 'WHIRLWIND': return { damage: 135, range: 100, areaRadius: 100 };
      case 'CHARGE': return { damage: 200, range: 190 };
      case 'MULTI_SHOT': return { damage: 180, range: 500, ranged: true };
      case 'EXPLOSIVE_ARROW': return { damage: 130, range: 500, ranged: true, areaRadius: 92 };
      default: return null;
    }
  }

  switch (action.actionType) {
    case 'LIGHT_ATTACK': return { damage: 120, range: MELEE_RANGE };
    case 'HEAVY_STRIKE': return { damage: 260, range: 96 };
    case 'WHIRLWIND': return { damage: 135, range: 100, areaRadius: 100 };
    case 'CHARGE': return { damage: 200, range: 190 };
    case 'RANGED_SHOT': return { damage: 140, range: 500, ranged: true };
    case 'MULTI_SHOT': return { damage: 180, range: 500, ranged: true };
    case 'ZOMBIE_CLAW': return { damage: 150, range: MELEE_RANGE };
    case 'ZOMBIE_POUNCE': return { damage: 210, range: 190 };
    default: return null;
  }
}

function createPlayer(
  playerId: string,
  faction: FsPlayerSnapshot['faction'],
  characterClass: FsPlayerSnapshot['characterClass'],
  x: number,
  y: number
): FsPlayerSnapshot {
  return {
    playerId,
    faction,
    characterClass,
    x,
    y,
    vx: 0,
    vy: 0,
    facing: 'right',
    hp: 1000,
    maxHp: 1000,
    shieldHp: 0,
    infectionMeter: 0,
    isDowned: false,
    carriedFlag: null,
    isAlive: true,
    inGraveyardHabitat: false,
  };
}

function factionSpawn(faction: FsPlayerSnapshot['faction'], index: number) {
  const y = 360 + (index % 4) * 62;
  if (faction === 'BLUE') return { x: 300 + Math.floor(index / 4) * 48, y };
  if (faction === 'RED') return { x: 1300 - Math.floor(index / 4) * 48, y };
  return { x: 740 + (index % 3) * 60, y: 380 + Math.floor(index / 3) * 66 };
}

export function createBotPracticeSnapshot(
  config: BotPracticeConfig = DEFAULT_BOT_PRACTICE_CONFIG,
  now = new Date()
): FsStateSnapshot {
  const players = [createPlayer(
    BOT_PRACTICE_PLAYER_ID,
    config.playerFaction,
    config.playerFaction === 'ZOMBIE'
      ? 'ZOMBIE_DEFAULT'
      : config.playerClass && config.playerClass !== 'ZOMBIE_DEFAULT' ? config.playerClass : 'WARRIOR',
    factionSpawn(config.playerFaction, 0).x,
    factionSpawn(config.playerFaction, 0).y
  )];

  for (const faction of ['BLUE', 'RED', 'ZOMBIE'] as const) {
    const botCount = Math.max(0, Math.min(5, Math.floor(config.botCounts[faction])));
    for (let index = 0; index < botCount; index += 1) {
      const spawn = factionSpawn(faction, index + (faction === config.playerFaction ? 1 : 0));
      const characterClass = faction === 'ZOMBIE'
        ? 'ZOMBIE_DEFAULT'
        : index % 3 === 1 ? 'RANGER' : index % 3 === 2 ? 'TANK' : 'WARRIOR';
      players.push(createPlayer(`bot-${faction.toLowerCase()}-${index + 1}`, faction, characterClass, spawn.x, spawn.y));
    }
  }

  return {
    protocol: FS_PROTOCOL_VERSION,
    type: 'FS_STATE_SNAPSHOT',
    roomId: 'offline-bot-practice',
    serverTick: 0,
    sequenceNumber: 0,
    timestamp: now.toISOString(),
    matchTimeRemainingSec: 1200,
    isOvertime: false,
    status: 'ACTIVE',
    scores: { blue: 0, red: 0, zombieConversions: 0 },
    players,
    structures: [
      {
        structureId: 'blue-gate',
        structureType: 'GATE',
        ownerFaction: 'BLUE',
        currentHp: 1200,
        maxHp: 1200,
        isBreached: false,
      },
      {
        structureId: 'red-gate',
        structureType: 'GATE',
        ownerFaction: 'RED',
        currentHp: 1200,
        maxHp: 1200,
        isBreached: false,
      },
    ],
    flags: {
      blue: {
        faction: 'BLUE',
        state: 'AT_BASE',
        carrierPlayerId: null,
        x: 118,
        y: 510,
        baseX: 118,
        baseY: 510,
      },
      red: {
        faction: 'RED',
        state: 'AT_BASE',
        carrierPlayerId: null,
        x: 1482,
        y: 510,
        baseX: 1482,
        baseY: 510,
      },
    },
  };
}

function createEvent(
  snapshot: FsStateSnapshot,
  eventType: string,
  actorPlayerId: string,
  payload: Record<string, unknown> = {}
): FsMatchEvent {
  return {
    protocol: FS_PROTOCOL_VERSION,
    type: 'FS_MATCH_EVENT',
    roomId: snapshot.roomId,
    sequenceNumber: snapshot.sequenceNumber,
    timestamp: new Date().toISOString(),
    eventType,
    actorPlayerId,
    payload,
  };
}

function clampPosition(player: FsPlayerSnapshot): FsPlayerSnapshot {
  return {
    ...player,
    x: Math.max(24, Math.min(WORLD_WIDTH - 24, player.x)),
    y: Math.max(24, Math.min(WORLD_HEIGHT - 24, player.y)),
  };
}

export function advanceBotPractice(
  snapshot: FsStateSnapshot,
  input: BotPracticeInput = DEFAULT_INPUT,
  deltaMs = 100
): BotPracticeResult {
  const deltaSeconds = Math.min(Math.max(deltaMs, 0), 100) / 1000;
  const nextTick = snapshot.serverTick + 1;
  const player = snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID);
  if (!player) return { snapshot, event: null };

  const speed = 180 * deltaSeconds;
  const movedHuman = clampPosition({
    ...player,
    x: player.x + input.dx * speed,
    y: player.y + input.dy * speed,
    vx: input.dx * 180,
    vy: input.dy * 180,
    facing: input.facing === 'LEFT' ? 'left' as const : 'right' as const,
  });
  const players = snapshot.players.map((candidate) =>
    candidate.playerId === BOT_PRACTICE_PLAYER_ID ? movedHuman : candidate
  );
  const incomingDamage = new Map<string, number>();
  const attackEvents: Array<{ attacker: FsPlayerSnapshot; target: FsPlayerSnapshot }> = [];
  for (let index = 0; index < snapshot.players.length; index += 1) {
    const candidate = snapshot.players[index];
    if (!candidate || candidate.playerId === BOT_PRACTICE_PLAYER_ID || !candidate.isAlive) continue;

    let target: FsPlayerSnapshot | undefined;
    let targetDistance = Number.POSITIVE_INFINITY;
    for (const other of snapshot.players) {
      if (!other.isAlive || other.faction === candidate.faction || other.playerId === candidate.playerId) continue;
      const targetX = other.playerId === BOT_PRACTICE_PLAYER_ID ? movedHuman.x : other.x;
      const targetY = other.playerId === BOT_PRACTICE_PLAYER_ID ? movedHuman.y : other.y;
      const distance = Math.hypot(targetX - candidate.x, targetY - candidate.y);
      if (distance < targetDistance) {
        target = other;
        targetDistance = distance;
      }
    }
    if (!target) continue;

    const targetX = target.playerId === BOT_PRACTICE_PLAYER_ID ? movedHuman.x : target.x;
    const targetY = target.playerId === BOT_PRACTICE_PLAYER_ID ? movedHuman.y : target.y;
    const dx = targetX - candidate.x;
    const dy = targetY - candidate.y;
    if (targetDistance > 68 && targetDistance > 0) {
      const botSpeed = Math.min(95 * deltaSeconds, targetDistance - 68);
      const directionX = dx / targetDistance;
      const directionY = dy / targetDistance;
      players[index] = clampPosition({
        ...candidate,
        x: candidate.x + directionX * botSpeed,
        y: candidate.y + directionY * botSpeed,
        vx: directionX * 95,
        vy: directionY * 95,
        facing: dx < 0 ? 'left' as const : 'right' as const,
      });
      continue;
    }

    if (targetDistance <= 68 && (nextTick + index * 4) % 12 === 0) {
      const damage = candidate.faction === 'ZOMBIE' ? 12 : 9;
      incomingDamage.set(target.playerId, (incomingDamage.get(target.playerId) ?? 0) + damage);
      attackEvents.push({ attacker: candidate, target });
    }
    players[index] = { ...candidate, vx: 0, vy: 0, facing: dx < 0 ? 'left' as const : 'right' as const };
  }

  let scores = snapshot.scores;
  for (const [targetPlayerId, damage] of incomingDamage) {
    const targetIndex = players.findIndex(({ playerId }) => playerId === targetPlayerId);
    const target = players[targetIndex];
    if (!target) continue;
    const shieldHp = Math.max(0, target.shieldHp ?? 0);
    const absorbedDamage = Math.min(shieldHp, damage);
    const hp = Math.max(0, target.hp - (damage - absorbedDamage));
    players[targetIndex] = {
      ...target,
      hp,
      shieldHp: shieldHp - absorbedDamage,
      isAlive: hp > 0,
      isDowned: hp <= 0,
    };
    if (hp <= 0) {
      const killer = attackEvents.find(({ target: attacked }) => attacked.playerId === targetPlayerId)?.attacker;
      if (killer?.faction === 'BLUE') scores = { ...scores, blue: scores.blue + 1 };
      if (killer?.faction === 'RED') scores = { ...scores, red: scores.red + 1 };
      if (killer?.faction === 'ZOMBIE') scores = { ...scores, zombieConversions: scores.zombieConversions + 1 };
    }
  }
  const nextSnapshot: FsStateSnapshot = {
    ...snapshot,
    serverTick: nextTick,
    sequenceNumber: snapshot.sequenceNumber + 1,
    timestamp: new Date().toISOString(),
    matchTimeRemainingSec: Math.max(0, snapshot.matchTimeRemainingSec - deltaSeconds),
    players,
    scores,
  };
  const affectedPlayerIds = [...new Set(attackEvents.map(({ target }) => target.playerId))];

  return {
    snapshot: nextSnapshot,
    event: attackEvents.length > 0
      ? createEvent(nextSnapshot, 'BOT_ATTACK', attackEvents[0].attacker.playerId, {
        targetPlayerId: attackEvents[0].target.playerId,
        targetPlayerIds: affectedPlayerIds,
        damageByTarget: Object.fromEntries(
          affectedPlayerIds.map((playerId) => [playerId, incomingDamage.get(playerId) ?? 0])
        ),
      })
      : null,
  };
}

function isTargetInMeleeSector(
  attackerX: number,
  attackerY: number,
  aimAngle: number,
  targetX: number,
  targetY: number,
  range: number,
): boolean {
  const dx = targetX - attackerX;
  const dy = targetY - attackerY;
  const distance = Math.hypot(dx, dy);
  if (distance > range) return false;
  if (distance === 0) return true;

  const angleToTarget = Math.atan2(dy, dx);
  const angleDifference = Math.atan2(
    Math.sin(angleToTarget - aimAngle),
    Math.cos(angleToTarget - aimAngle),
  );
  return Math.abs(angleDifference) <= MELEE_HALF_ANGLE;
}

export function performBotPracticeAction(
  snapshot: FsStateSnapshot,
  action: BotPracticeAction
): BotPracticeResult {
  const player = snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID);
  if (!player) return { snapshot, event: null };

  let players = snapshot.players;
  let structures = snapshot.structures;
  let eventType: string = action.actionType;
  let payload: Record<string, unknown> = action.skillId ? { skillId: action.skillId } : {};
  let scores = snapshot.scores;

  const attackProfile = getAttackProfile(action);
  if (attackProfile) {
    const opponents = snapshot.players.filter(
      (candidate) => candidate.isAlive && candidate.faction !== player.faction
    );
    const primaryTarget = action.targetEntityId
      ? opponents.find(({ playerId }) => playerId === action.targetEntityId)
      : opponents.sort((left, right) => {
        const originX = action.targetX ?? player.x;
        const originY = action.targetY ?? player.y;
        return Math.hypot(left.x - originX, left.y - originY) -
          Math.hypot(right.x - originX, right.y - originY);
      })[0];
    if (!primaryTarget) {
      return {
        snapshot,
        event: createEvent(snapshot, 'ACTION_MISSED', player.playerId, { actionType: action.actionType }),
      };
    }

    const aimX = action.targetX ?? primaryTarget.x;
    const aimY = action.targetY ?? primaryTarget.y;
    const isWhirlwind = action.actionType === 'WHIRLWIND'
      || (action.actionType === 'USE_SKILL' && action.skillId === 'WHIRLWIND');
    const areaX = isWhirlwind ? player.x : aimX;
    const areaY = isWhirlwind ? player.y : aimY;
    const distanceToTarget = Math.hypot(primaryTarget.x - player.x, primaryTarget.y - player.y);
    if (distanceToTarget > attackProfile.range) {
      return {
        snapshot,
        event: createEvent(snapshot, 'ATTACK_OUT_OF_RANGE', player.playerId, { targetPlayerId: primaryTarget.playerId }),
      };
    }

    if (!attackProfile.ranged && !attackProfile.areaRadius) {
      const aimAngle = Math.atan2(aimY - player.y, aimX - player.x);
      if (!isTargetInMeleeSector(
        player.x,
        player.y,
        aimAngle,
        primaryTarget.x,
        primaryTarget.y,
        attackProfile.range,
      )) {
        return {
          snapshot,
          event: createEvent(snapshot, 'ACTION_MISSED', player.playerId, {
            actionType: action.actionType,
            reason: 'outside_melee_sector',
            targetPlayerId: primaryTarget.playerId,
          }),
        };
      }
    }

    const areaRadius = attackProfile.areaRadius;
    const targets = areaRadius !== undefined
      ? opponents.filter((candidate) =>
        Math.hypot(candidate.x - areaX, candidate.y - areaY) <= areaRadius
      )
      : [primaryTarget];
    if (targets.length === 0) {
      return {
        snapshot,
        event: createEvent(snapshot, 'ACTION_MISSED', player.playerId, {
          actionType: action.actionType,
          reason: 'no_targets_in_area',
        }),
      };
    }
    const damageByPlayerId = new Map<string, number>();
    let knockouts = 0;
    for (const target of targets) {
      const damage = attackProfile.damage;
      const hp = Math.max(0, target.hp - damage);
      damageByPlayerId.set(target.playerId, damage);
      if (hp === 0) {
        knockouts += 1;
        if (target.faction === 'RED') scores = { ...scores, blue: scores.blue + 1 };
        if (target.faction === 'BLUE') scores = { ...scores, red: scores.red + 1 };
        if (target.faction !== 'ZOMBIE' && player.faction === 'ZOMBIE') {
          scores = { ...scores, zombieConversions: scores.zombieConversions + 1 };
        }
      }
    }
    players = snapshot.players.map((candidate) => {
      const damage = damageByPlayerId.get(candidate.playerId);
      if (damage === undefined) return candidate;
      const hp = Math.max(0, candidate.hp - damage);
      return { ...candidate, hp, isAlive: hp > 0, isDowned: hp <= 0, vx: 0, vy: 0 };
    });
    const pounceOrigin = action.actionType === 'ZOMBIE_POUNCE'
      ? { x: player.x, y: player.y }
      : null;
    if (pounceOrigin) {
      const dx = primaryTarget.x - player.x;
      const dy = primaryTarget.y - player.y;
      const distance = Math.hypot(dx, dy);
      const travelDistance = Math.min(150, Math.max(0, distance - 38));
      const pouncePlayer = clampPosition({
        ...player,
        x: player.x + (distance > 0 ? (dx / distance) * travelDistance : 0),
        y: player.y + (distance > 0 ? (dy / distance) * travelDistance : 0),
        vx: 0,
        vy: 0,
        facing: dx < 0 ? 'left' : 'right',
      });
      players = players.map((candidate) =>
        candidate.playerId === player.playerId ? pouncePlayer : candidate
      );
    }
    const firstHit = targets[0];
    eventType = knockouts > 0 ? 'BOT_KNOCKOUT' : 'BOT_HIT';
    payload = {
      targetPlayerId: firstHit?.playerId,
      targetPlayerIds: targets.map(({ playerId }) => playerId),
      damage: attackProfile.damage,
      hitCount: targets.length,
      skillId: action.skillId,
      actionType: action.actionType,
      ...(pounceOrigin ? {
        originX: pounceOrigin.x,
        originY: pounceOrigin.y,
        impactX: players.find(({ playerId }) => playerId === player.playerId)?.x ?? player.x,
        impactY: players.find(({ playerId }) => playerId === player.playerId)?.y ?? player.y,
      } : {}),
    };
  } else if (action.actionType === 'USE_SKILL' && action.skillId === 'SHIELD_WALL') {
    players = snapshot.players.map((candidate) =>
      candidate.playerId === player.playerId
        ? { ...candidate, shieldHp: Math.min(MAX_SHIELD_HP, (candidate.shieldHp ?? 0) + MAX_SHIELD_HP) }
        : candidate
    );
    eventType = 'PLAYER_SHIELDED';
    payload = { skillId: action.skillId, actionType: action.actionType, shieldHp: MAX_SHIELD_HP };
  } else if (action.actionType === 'USE_SKILL' && action.skillId === 'FORTIFY') {
    structures = snapshot.structures.map((structure) =>
      structure.ownerFaction === player.faction
        ? {
          ...structure,
          currentHp: Math.min(structure.maxHp, structure.currentHp + 300),
          isBreached: false,
        }
        : structure
    );
    eventType = 'STRUCTURE_FORTIFIED';
    payload = { skillId: action.skillId, actionType: action.actionType, amount: 300 };
  } else if (action.actionType === 'SCENT_PULSE') {
    const revealed = snapshot.players
      .filter((candidate) =>
        candidate.isAlive
        && candidate.faction !== player.faction
        && Math.hypot(candidate.x - player.x, candidate.y - player.y) <= 420
      )
      .map(({ playerId }) => playerId);
    eventType = 'ZOMBIE_SCENT_PULSE';
    payload = { targetPlayerIds: revealed, radius: 420, actionType: action.actionType };
  } else if (action.actionType === 'USE_POTION') {
    players = snapshot.players.map((candidate) =>
      candidate.playerId === player.playerId
        ? { ...candidate, hp: Math.min(candidate.maxHp, candidate.hp + 250) }
        : candidate
    );
    eventType = 'PLAYER_HEALED';
  } else if (action.actionType === 'USE_ANTIDOTE') {
    players = snapshot.players.map((candidate) =>
      candidate.playerId === player.playerId
        ? { ...candidate, infectionMeter: Math.max(0, candidate.infectionMeter - 30) }
        : candidate
    );
    eventType = 'INFECTION_CURED';
  } else if (action.actionType === 'REPAIR_STRUCTURE') {
    structures = snapshot.structures.map((structure) =>
      structure.ownerFaction === player.faction
        ? { ...structure, currentHp: Math.min(structure.maxHp, structure.currentHp + 200), isBreached: false }
        : structure
    );
    eventType = 'STRUCTURE_REPAIRED';
  }

  const nextSnapshot: FsStateSnapshot = {
    ...snapshot,
    sequenceNumber: snapshot.sequenceNumber + 1,
    timestamp: new Date().toISOString(),
    players,
    structures,
    scores,
  };
  return {
    snapshot: nextSnapshot,
    event: createEvent(nextSnapshot, eventType, player.playerId, payload),
  };
}
