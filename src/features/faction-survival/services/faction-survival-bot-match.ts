import { FS_PROTOCOL_VERSION, MatchMode, MapVariantId } from '../types/protocol';
import {
  FACTION_BASES,
  getFactionSpawnPoint,
  moveToPlayableWorld,
  getCurrentMapDefinition,
  getBlockedZoneRects,
  getControlPoints,
  setCurrentMapVariant,
} from '../game/factionSurvivalCollision';
import type {
  ActiveSkillId,
  ActionType,
  FsMatchEvent,
  FsPlayerSnapshot,
  FsStateSnapshot,
} from '../types/protocol';
import { ControlPoint } from '../game/factionSurvivalMaps';

export const BOT_PRACTICE_PLAYER_ID = 'training-player';
export const MAX_BOT_PRACTICE_BOTS = 9;
export type BotPracticeDurationSec = 30 | 60 | 1200;

export interface BotPracticeConfig {
  playerFaction: FsPlayerSnapshot['faction'];
  playerClass?: FsPlayerSnapshot['characterClass'];
  botCounts: Record<FsPlayerSnapshot['faction'], number>;
  matchDurationSec?: BotPracticeDurationSec;
  matchMode?: MatchMode;
  mapVariant?: MapVariantId;
}

export const DEFAULT_BOT_PRACTICE_CONFIG: BotPracticeConfig = {
  playerFaction: 'BLUE',
  playerClass: 'WARRIOR',
  botCounts: { BLUE: 1, RED: 2, ZOMBIE: 1 },
  matchDurationSec: 1200,
  matchMode: 'CTF',
  mapVariant: 'PLAINS_VALLEY',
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

export interface BotPracticeObjectiveCapture {
  captureProgressMs: number;
  isCapturing: boolean;
  isContested: boolean;
}

export interface BotPracticeSnapshot extends FsStateSnapshot {
  matchId: string;
  objectiveCapture: Record<'BLUE' | 'RED', BotPracticeObjectiveCapture>;
  controlPoints: Record<string, ControlPoint & { owner: 'BLUE' | 'RED' | null; captureProgress: { BLUE: number; RED: number } }>;
}

export interface BotPracticeResult {
  snapshot: BotPracticeSnapshot;
  event: FsMatchEvent | null;
}

const DEFAULT_INPUT: BotPracticeInput = { dx: 0, dy: 0, facing: 'RIGHT' };
const MELEE_RANGE = 84;
const MELEE_HALF_ANGLE = (55 * Math.PI) / 180;
const MAX_SHIELD_HP = 250;
const BOT_SEPARATION_RADIUS = 44;
const BOT_SEPARATION_STEP = 3;
export const BOT_PRACTICE_FLAG_INTERACTION_RADIUS = 220;
export const BOT_PRACTICE_FLAG_CAPTURE_RADIUS = 220;
export const BOT_PRACTICE_FLAG_CAPTURE_DURATION_MS = 4_000;

interface AttackProfile {
  damage: number;
  range: number;
  ranged?: boolean;
  areaRadius?: number;
}

interface BotRoleProfile {
  attackRange: number;
  attackPeriodTicks: number;
  damage: number;
  moveSpeed: number;
  preferredRange: number;
  retreatRange?: number;
}

const BOT_ROLE_PROFILES: Record<FsPlayerSnapshot['characterClass'], BotRoleProfile> = {
  WARRIOR: {
    attackRange: 68,
    attackPeriodTicks: 12,
    damage: 9,
    moveSpeed: 95,
    preferredRange: 60,
  },
  RANGER: {
    attackRange: 340,
    attackPeriodTicks: 16,
    damage: 9,
    moveSpeed: 100,
    preferredRange: 275,
    retreatRange: 205,
  },
  TANK: {
    attackRange: 76,
    attackPeriodTicks: 16,
    damage: 9,
    moveSpeed: 62,
    preferredRange: 68,
  },
  ZOMBIE_DEFAULT: {
    attackRange: 54,
    attackPeriodTicks: 9,
    damage: 12,
    moveSpeed: 130,
    preferredRange: 48,
  },
};
let nextBotPracticeMatchId = 0;

interface BotAttackRecord {
  attackerPlayerId: string;
  attackerClass: FsPlayerSnapshot['characterClass'];
  targetPlayerId: string;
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
  return getFactionSpawnPoint(faction, index);
}

export function createBotPracticeSnapshot(
  config: BotPracticeConfig = DEFAULT_BOT_PRACTICE_CONFIG,
  now = new Date()
): BotPracticeSnapshot {
  // Set the map variant for collision detection
  if (config.mapVariant) {
    setCurrentMapVariant(config.mapVariant);
  }
  const mapDef = getCurrentMapDefinition();
  const bases = mapDef.bases;
  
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
    matchId: `offline-bot-practice-${++nextBotPracticeMatchId}`,
    serverTick: 0,
    sequenceNumber: 0,
    timestamp: now.toISOString(),
    matchTimeRemainingSec: config.matchDurationSec ?? DEFAULT_BOT_PRACTICE_CONFIG.matchDurationSec ?? 1200,
    isOvertime: false,
    status: 'ACTIVE',
    matchMode: config.matchMode ?? 'CTF',
    mapVariantId: config.mapVariant ?? 'PLAINS_VALLEY',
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
        x: bases.BLUE.flagX,
        y: bases.BLUE.flagY,
        baseX: bases.BLUE.flagX,
        baseY: bases.BLUE.flagY,
      },
      red: {
        faction: 'RED',
        state: 'AT_BASE',
        carrierPlayerId: null,
        x: bases.RED.flagX,
        y: bases.RED.flagY,
        baseX: bases.RED.flagX,
        baseY: bases.RED.flagY,
      },
    },
    controlPoints: Object.fromEntries(
      mapDef.controlPoints.map(cp => [
        cp.id,
        { ...cp, owner: null, captureProgress: { BLUE: 0, RED: 0 } }
      ])
    ),
    objectiveCapture: {
      BLUE: { captureProgressMs: 0, isCapturing: false, isContested: false },
      RED: { captureProgressMs: 0, isCapturing: false, isContested: false },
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

function movePlayerTo(
  player: FsPlayerSnapshot,
  targetX: number,
  targetY: number
): FsPlayerSnapshot {
  const position = moveToPlayableWorld(player.x, player.y, targetX, targetY);
  return {
    ...player,
    ...position,
  };
}

function getTargetScore(
  candidate: FsPlayerSnapshot,
  target: FsPlayerSnapshot,
  players: FsPlayerSnapshot[],
): number {
  const distance = Math.hypot(target.x - candidate.x, target.y - candidate.y);
  if (candidate.characterClass === 'RANGER') {
    return distance + (target.hp / Math.max(1, target.maxHp)) * 120;
  }
  if (candidate.characterClass === 'TANK') {
    const allies = players.filter((player) =>
      player.isAlive
      && player.playerId !== candidate.playerId
      && player.faction === candidate.faction
    );
    const protectedAlly = allies.reduce<FsPlayerSnapshot | null>((nearest, ally) => {
      if (!nearest) return ally;
      const nearestDistance = Math.hypot(nearest.x - candidate.x, nearest.y - candidate.y);
      const allyDistance = Math.hypot(ally.x - candidate.x, ally.y - candidate.y);
      return allyDistance < nearestDistance ? ally : nearest;
    }, null);
    if (protectedAlly) {
      const threatDistance = Math.hypot(target.x - protectedAlly.x, target.y - protectedAlly.y);
      return threatDistance + distance * 0.35;
    }
  }
  return distance;
}

function getSeparationOffset(
  playerId: string,
  x: number,
  y: number,
  players: FsPlayerSnapshot[],
): { x: number; y: number } {
  let offsetX = 0;
  let offsetY = 0;
  for (const other of players) {
    if (!other.isAlive || other.playerId === playerId) continue;
    const dx = x - other.x;
    const dy = y - other.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= 0 || distance >= BOT_SEPARATION_RADIUS) continue;
    const strength = (BOT_SEPARATION_RADIUS - distance) / BOT_SEPARATION_RADIUS;
    offsetX += (dx / distance) * strength;
    offsetY += (dy / distance) * strength;
  }
  const magnitude = Math.hypot(offsetX, offsetY);
  if (magnitude <= 0) return { x: 0, y: 0 };
  const step = Math.min(BOT_SEPARATION_STEP, magnitude * BOT_SEPARATION_STEP);
  return { x: (offsetX / magnitude) * step, y: (offsetY / magnitude) * step };
}

export function advanceBotPractice(
  snapshot: BotPracticeSnapshot,
  input: BotPracticeInput = DEFAULT_INPUT,
  deltaMs = 100
): BotPracticeResult {
  if (snapshot.status !== 'ACTIVE') return { snapshot, event: null };

  const deltaSeconds = Math.min(Math.max(deltaMs, 0), 100) / 1000;
  const nextTick = snapshot.serverTick + 1;
  const player = snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID);
  if (!player) return { snapshot, event: null };

  const speed = 180 * deltaSeconds;
  const humanPosition = moveToPlayableWorld(
    player.x,
    player.y,
    player.x + input.dx * speed,
    player.y + input.dy * speed
  );
  const movementElapsed = Math.max(deltaSeconds, 0.001);
  const movedHuman = {
    ...player,
    ...humanPosition,
    vx: (humanPosition.x - player.x) / movementElapsed,
    vy: (humanPosition.y - player.y) / movementElapsed,
    facing: input.facing === 'LEFT' ? 'left' as const : 'right' as const,
  };
  const players = snapshot.players.map((candidate) =>
    candidate.playerId === BOT_PRACTICE_PLAYER_ID ? movedHuman : candidate
  );
  let flags = snapshot.flags;
  let droppedFlag: { playerId: string; faction: 'BLUE' | 'RED' } | null = null;
  const incomingDamage = new Map<string, number>();
  const attackEvents: BotAttackRecord[] = [];
  for (let index = 0; index < snapshot.players.length; index += 1) {
    const candidate = snapshot.players[index];
    if (!candidate || candidate.playerId === BOT_PRACTICE_PLAYER_ID || !candidate.isAlive) continue;
    const bot = players[index];
    if (!bot) continue;
    const profile = BOT_ROLE_PROFILES[bot.characterClass];

    let target: FsPlayerSnapshot | undefined;
    let targetScore = Number.POSITIVE_INFINITY;
    for (const other of players) {
      if (!other.isAlive || other.faction === bot.faction || other.playerId === bot.playerId) continue;
      const score = getTargetScore(bot, other, players);
      if (score < targetScore) {
        target = other;
        targetScore = score;
      }
    }
    if (!target) continue;

    const targetX = target.x;
    const targetY = target.y;
    const dx = targetX - candidate.x;
    const dy = targetY - candidate.y;
    const targetDistance = Math.hypot(dx, dy);
    const isRanger = bot.characterClass === 'RANGER';
    const wantsToRetreat = isRanger
      && profile.retreatRange !== undefined
      && targetDistance < profile.retreatRange;
    const wantsToApproach = targetDistance > profile.preferredRange;
    let directionX = 0;
    let directionY = 0;
    if (targetDistance > 0 && wantsToRetreat) {
      directionX = -dx / targetDistance;
      directionY = -dy / targetDistance;
    } else if (targetDistance > 0 && wantsToApproach) {
      directionX = dx / targetDistance;
      directionY = dy / targetDistance;
      const stopAt = isRanger ? profile.preferredRange : profile.attackRange;
      const travelDistance = Math.min(profile.moveSpeed * deltaSeconds, Math.max(0, targetDistance - stopAt));
      directionX *= travelDistance > 0 ? travelDistance / (profile.moveSpeed * deltaSeconds) : 0;
      directionY *= travelDistance > 0 ? travelDistance / (profile.moveSpeed * deltaSeconds) : 0;
    }
    const velocityX = directionX * profile.moveSpeed;
    const velocityY = directionY * profile.moveSpeed;
    const proposedX = bot.x + velocityX * deltaSeconds;
    const proposedY = bot.y + velocityY * deltaSeconds;
    const separation = getSeparationOffset(bot.playerId, proposedX, proposedY, players);
    const position = moveToPlayableWorld(
      bot.x,
      bot.y,
      proposedX + separation.x,
      proposedY + separation.y
    );
    const intendedX = proposedX + separation.x;
    const intendedY = proposedY + separation.y;
    players[index] = {
      ...bot,
      ...position,
      vx: Math.abs(position.x - intendedX) < 0.001
        ? velocityX
        : (position.x - bot.x) / Math.max(deltaSeconds, 0.001),
      vy: Math.abs(position.y - intendedY) < 0.001
        ? velocityY
        : (position.y - bot.y) / Math.max(deltaSeconds, 0.001),
      facing: dx < 0 ? 'left' : 'right',
    };

    if (targetDistance <= profile.attackRange && (nextTick + index * 4) % profile.attackPeriodTicks === 0) {
      incomingDamage.set(target.playerId, (incomingDamage.get(target.playerId) ?? 0) + profile.damage);
      attackEvents.push({
        attackerPlayerId: bot.playerId,
        attackerClass: bot.characterClass,
        targetPlayerId: target.playerId,
      });
    }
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
    if (hp <= 0 && target.carriedFlag) {
      const flagFaction = target.carriedFlag;
      const flagKey = flagFaction.toLowerCase() as 'blue' | 'red';
      const flag = flags[flagKey];
      flags = {
        ...flags,
        [flagKey]: {
          ...flag,
          state: 'DROPPED',
          carrierPlayerId: null,
          x: target.x,
          y: target.y,
        },
      };
      players[targetIndex] = { ...players[targetIndex], carriedFlag: null };
      droppedFlag = { playerId: target.playerId, faction: flagFaction };
    }
    if (hp <= 0) {
      let killer: BotAttackRecord | undefined;
      for (const attack of attackEvents) {
        if (attack.targetPlayerId === targetPlayerId) killer = attack;
      }
      const killerFaction = players.find(({ playerId }) => playerId === killer?.attackerPlayerId)?.faction;
      if (killerFaction === 'BLUE') scores = { ...scores, blue: scores.blue + 1 };
      if (killerFaction === 'RED') scores = { ...scores, red: scores.red + 1 };
      if (killerFaction === 'ZOMBIE') scores = { ...scores, zombieConversions: scores.zombieConversions + 1 };
    }
  }
  for (const flagFaction of ['BLUE', 'RED'] as const) {
    const flagKey = flagFaction.toLowerCase() as 'blue' | 'red';
    const flag = flags[flagKey];
    if (flag.state !== 'CARRIED' || !flag.carrierPlayerId) continue;
    const carrier = players.find(({ playerId: id }) => id === flag.carrierPlayerId);
    if (!carrier) continue;
    flags = {
      ...flags,
      [flagKey]: { ...flag, x: carrier.x, y: carrier.y },
    };
  }

  const nextSnapshot: BotPracticeSnapshot = {
    ...snapshot,
    serverTick: nextTick,
    sequenceNumber: snapshot.sequenceNumber + 1,
    timestamp: new Date().toISOString(),
    matchTimeRemainingSec: Math.max(0, snapshot.matchTimeRemainingSec - deltaSeconds),
    players,
    scores,
    flags,
  };

  // Handle objective based on match mode
  const matchMode = snapshot.matchMode ?? 'CTF';
  let objectiveResult: { snapshot: BotPracticeSnapshot; event: FsMatchEvent | null };
  
  if (matchMode === 'CONTROL') {
    objectiveResult = advanceControlCapture(nextSnapshot, deltaSeconds * 1000);
  } else {
    objectiveResult = advanceObjectiveCapture(nextSnapshot, deltaSeconds * 1000);
  }

  const event = objectiveResult.event?.eventType === 'FLAG_CAPTURED'
    ? objectiveResult.event
    : objectiveResult.event?.eventType === 'CONTROL_POINT_CAPTURED'
      ? objectiveResult.event
      : droppedFlag
        ? createEvent(objectiveResult.snapshot, 'FLAG_DROPPED', droppedFlag.playerId, {
            flagFaction: droppedFlag.faction,
            x: objectiveResult.snapshot.flags[droppedFlag.faction.toLowerCase() as 'blue' | 'red'].x,
            y: objectiveResult.snapshot.flags[droppedFlag.faction.toLowerCase() as 'blue' | 'red'].y,
            reason: 'carrier_downed',
          })
        : objectiveResult.event ?? (attackEvents.length > 0
          ? createEvent(objectiveResult.snapshot, 'BOT_ATTACK', attackEvents[0].attackerPlayerId, {
              targetPlayerId: attackEvents[0].targetPlayerId,
              targetPlayerIds: attackEvents.map(a => a.targetPlayerId),
              attacks: attackEvents,
              damageByTarget: Object.fromEntries(
                attackEvents.map(a => [a.targetPlayerId, incomingDamage.get(a.targetPlayerId) ?? 0])
              ),
            })
          : null);

  if (objectiveResult.snapshot.matchTimeRemainingSec > 0) {
    return {
      snapshot: objectiveResult.snapshot,
      event,
    };
  }

  const completedSnapshot: BotPracticeSnapshot = {
    ...objectiveResult.snapshot,
    status: 'COMPLETED',
  };
  const { blue, red } = completedSnapshot.scores;
  const winner = blue === red ? 'DRAW' : blue > red ? 'BLUE' : 'RED';
  return {
    snapshot: completedSnapshot,
    event: createEvent(completedSnapshot, 'MATCH_CONCLUDED', BOT_PRACTICE_PLAYER_ID, {
      matchId: completedSnapshot.matchId,
      winner,
      reason: 'TIME_LIMIT',
      scores: completedSnapshot.scores,
    }),
  };
}

function advanceControlCapture(
  snapshot: BotPracticeSnapshot,
  deltaMs: number
): { snapshot: BotPracticeSnapshot; event: FsMatchEvent | null } {
  let players = snapshot.players;
  let scores = snapshot.scores;
  const controlPoints: Record<string, ControlPoint & { owner: 'BLUE' | 'RED' | null; captureProgress: { BLUE: number; RED: number } }> = { ...snapshot.controlPoints };
  let eventType = null;
  let actorPlayerId = BOT_PRACTICE_PLAYER_ID;
  let payload = {};

  // Control point capture logic (similar to server)
  const CONTROL_POINT_CAPTURE_RADIUS = 180;
  const CONTROL_POINT_CAPTURE_SPEED = 1000; // ms per 1% capture progress
  const deltaSeconds = deltaMs / 1000;

  for (const cpKey of Object.keys(controlPoints)) {
    const cp = controlPoints[cpKey];
    
    // Count players in capture radius per faction
    let blueCount = 0;
    let redCount = 0;
    for (const player of players) {
      if (!player.isAlive || player.isDowned || player.faction === 'ZOMBIE') continue;
      const dist = Math.hypot(player.x - cp.x, player.y - cp.y);
      if (dist <= CONTROL_POINT_CAPTURE_RADIUS) {
        if (player.faction === 'BLUE') blueCount += 1;
        else if (player.faction === 'RED') redCount += 1;
      }
    }
    
    // Update capture progress
    const captureSpeedPerSecond = (CONTROL_POINT_CAPTURE_SPEED / 1000) * 100; // percentage per second
    if (blueCount > 0 && redCount === 0) {
      cp.captureProgress.BLUE = Math.min(100.0, cp.captureProgress.BLUE + captureSpeedPerSecond * deltaSeconds);
      cp.captureProgress.RED = Math.max(0.0, cp.captureProgress.RED - captureSpeedPerSecond * deltaSeconds);
    } else if (redCount > 0 && blueCount === 0) {
      cp.captureProgress.RED = Math.min(100.0, cp.captureProgress.RED + captureSpeedPerSecond * deltaSeconds);
      cp.captureProgress.BLUE = Math.max(0.0, cp.captureProgress.BLUE - captureSpeedPerSecond * deltaSeconds);
    }
    // Contested - no progress change
    
    // Check for capture completion
    if (cp.captureProgress.BLUE >= 100.0 && cp.owner !== 'BLUE') {
      cp.owner = 'BLUE';
      eventType = 'CONTROL_POINT_CAPTURED';
      actorPlayerId = players.find(p => p.faction === 'BLUE' && p.isAlive)?.playerId ?? BOT_PRACTICE_PLAYER_ID;
      payload = { controlPointId: cp.id, owner: 'BLUE' };
      scores = { ...scores, blue: scores.blue + 1 };
    } else if (cp.captureProgress.RED >= 100.0 && cp.owner !== 'RED') {
      cp.owner = 'RED';
      eventType = 'CONTROL_POINT_CAPTURED';
      actorPlayerId = players.find(p => p.faction === 'RED' && p.isAlive)?.playerId ?? BOT_PRACTICE_PLAYER_ID;
      payload = { controlPointId: cp.id, owner: 'RED' };
      scores = { ...scores, red: scores.red + 1 };
    }
    
    // Check win condition: all control points owned by one faction
    const owners = Object.values(controlPoints)
      .filter(cp => cp.owner !== null)
      .map(cp => cp.owner);
    const uniqueOwners = [...new Set(owners)];
    if (uniqueOwners.length === 1 && owners.length === Object.keys(controlPoints).length) {
      const winner = uniqueOwners[0];
      eventType = 'MATCH_CONCLUDED';
      actorPlayerId = BOT_PRACTICE_PLAYER_ID;
      payload = { winner, reason: 'CONTROL_POINTS_CAPTURED', scores };
    }
  }

  const nextSnapshot = {
    ...snapshot,
    scores,
    controlPoints,
  };

  return {
    snapshot: nextSnapshot,
    event: eventType ? createEvent(nextSnapshot, eventType, actorPlayerId, payload) : null,
  };
}


function advanceObjectiveCapture(
  snapshot: BotPracticeSnapshot,
  deltaMs: number
): { snapshot: BotPracticeSnapshot; event: FsMatchEvent | null } {
  let players = snapshot.players;
  let flags = snapshot.flags;
  let scores = snapshot.scores;
  const objectiveCapture = { ...snapshot.objectiveCapture };
  let eventType: string | null = null;
  let actorPlayerId = BOT_PRACTICE_PLAYER_ID;
  let payload: Record<string, unknown> = {};

  for (const faction of ['BLUE', 'RED'] as const) {
    const flagKey = faction.toLowerCase() as 'blue' | 'red';
    const enemyFlagFaction = faction === 'BLUE' ? 'RED' : 'BLUE';
    const enemyFlagKey = enemyFlagFaction.toLowerCase() as 'blue' | 'red';
    const homeFlag = flags[flagKey];
    const carriedFlag = flags[enemyFlagKey];
    const previous = snapshot.objectiveCapture[faction];
    const carrier = players.find((candidate) =>
      candidate.isAlive
      && !candidate.isDowned
      && candidate.faction === faction
      && candidate.carriedFlag === enemyFlagFaction
      && carriedFlag.state === 'CARRIED'
      && carriedFlag.carrierPlayerId === candidate.playerId
    );
    const inCaptureZone = carrier
      && homeFlag.state === 'AT_BASE'
      && Math.hypot(carrier.x - homeFlag.baseX, carrier.y - homeFlag.baseY) <= BOT_PRACTICE_FLAG_CAPTURE_RADIUS;

    if (!carrier || !inCaptureZone) {
      if (previous.isCapturing || previous.captureProgressMs > 0 || previous.isContested) {
        objectiveCapture[faction] = {
          captureProgressMs: 0,
          isCapturing: false,
          isContested: false,
        };
        if (!eventType && previous.captureProgressMs > 0) {
          eventType = 'FLAG_CAPTURE_INTERRUPTED';
          actorPlayerId = carrier?.playerId ?? BOT_PRACTICE_PLAYER_ID;
          payload = { scoringFaction: faction, flagFaction: enemyFlagFaction };
        }
      }
      continue;
    }

    const isContested = players.some((candidate) =>
      candidate.isAlive
      && !candidate.isDowned
      && candidate.faction !== faction
      && Math.hypot(candidate.x - homeFlag.baseX, candidate.y - homeFlag.baseY) <= BOT_PRACTICE_FLAG_CAPTURE_RADIUS
    );
    if (isContested) {
      objectiveCapture[faction] = {
        ...previous,
        isCapturing: true,
        isContested: true,
      };
      if (!previous.isContested) {
        eventType = 'FLAG_CONTESTED';
        actorPlayerId = carrier.playerId;
        payload = {
          scoringFaction: faction,
          flagFaction: enemyFlagFaction,
          captureProgress: previous.captureProgressMs / BOT_PRACTICE_FLAG_CAPTURE_DURATION_MS,
        };
      }
      continue;
    }

    const captureProgressMs = previous.captureProgressMs + deltaMs;
    objectiveCapture[faction] = {
      captureProgressMs: Math.min(captureProgressMs, BOT_PRACTICE_FLAG_CAPTURE_DURATION_MS),
      isCapturing: true,
      isContested: false,
    };
    if (!eventType) {
      eventType = !previous.isCapturing
        ? 'FLAG_CAPTURE_STARTED'
        : previous.isContested
          ? 'FLAG_CAPTURE_RESUMED'
          : null;
      actorPlayerId = carrier.playerId;
      payload = {
        scoringFaction: faction,
        flagFaction: enemyFlagFaction,
        captureProgress: captureProgressMs / BOT_PRACTICE_FLAG_CAPTURE_DURATION_MS,
      };
    }

    if (captureProgressMs >= BOT_PRACTICE_FLAG_CAPTURE_DURATION_MS) {
      scores = faction === 'BLUE'
        ? { ...scores, blue: scores.blue + 1 }
        : { ...scores, red: scores.red + 1 };
      players = players.map((candidate) =>
        candidate.playerId === carrier.playerId ? { ...candidate, carriedFlag: null } : candidate
      );
      flags = {
        ...flags,
        [enemyFlagKey]: {
          ...carriedFlag,
          state: 'AT_BASE',
          carrierPlayerId: null,
          x: carriedFlag.baseX,
          y: carriedFlag.baseY,
        },
      };
      objectiveCapture[faction] = {
        captureProgressMs: 0,
        isCapturing: false,
        isContested: false,
      };
      eventType = 'FLAG_CAPTURED';
      actorPlayerId = carrier.playerId;
      payload = {
        scoringFaction: faction,
        flagFaction: enemyFlagFaction,
        captures: faction === 'BLUE' ? scores.blue : scores.red,
      };
      break;
    }

    const previousMilestone = Math.floor(
      previous.captureProgressMs / BOT_PRACTICE_FLAG_CAPTURE_DURATION_MS * 4
    );
    const currentMilestone = Math.floor(
      captureProgressMs / BOT_PRACTICE_FLAG_CAPTURE_DURATION_MS * 4
    );
    if (!eventType && currentMilestone > previousMilestone) {
      eventType = 'FLAG_CAPTURE_PROGRESS';
      actorPlayerId = carrier.playerId;
      payload = {
        scoringFaction: faction,
        flagFaction: enemyFlagFaction,
        captureProgress: captureProgressMs / BOT_PRACTICE_FLAG_CAPTURE_DURATION_MS,
      };
    }
  }

  const nextSnapshot: BotPracticeSnapshot = {
    ...snapshot,
    players,
    flags,
    scores,
    objectiveCapture,
  };
  return {
    snapshot: nextSnapshot,
    event: eventType ? createEvent(nextSnapshot, eventType, actorPlayerId, payload) : null,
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

function performFlagInteraction(
  snapshot: BotPracticeSnapshot,
  player: FsPlayerSnapshot
): BotPracticeResult {
  const finish = (
    eventType: string,
    payload: Record<string, unknown>,
    nextPlayers = snapshot.players,
    nextFlags = snapshot.flags,
    objectiveCapture = snapshot.objectiveCapture
  ): BotPracticeResult => {
    const nextSnapshot: BotPracticeSnapshot = {
      ...snapshot,
      sequenceNumber: snapshot.sequenceNumber + 1,
      timestamp: new Date().toISOString(),
      players: nextPlayers,
      flags: nextFlags,
      objectiveCapture,
    };
    return {
      snapshot: nextSnapshot,
      event: createEvent(nextSnapshot, eventType, player.playerId, payload),
    };
  };
  const reject = (reason: string, flagFaction?: 'BLUE' | 'RED') =>
    finish('FLAG_INTERACTION_REJECTED', {
      reason,
      ...(flagFaction ? { flagFaction } : {}),
    });

  if (!player.isAlive || player.isDowned) return reject('player_unavailable');
  if (player.faction === 'ZOMBIE') return reject('faction_cannot_capture_flags');

  const ownFlagKey = player.faction.toLowerCase() as 'blue' | 'red';
  const enemyFlagFaction = player.faction === 'BLUE' ? 'RED' : 'BLUE';
  const enemyFlagKey = enemyFlagFaction.toLowerCase() as 'blue' | 'red';
  const ownFlag = snapshot.flags[ownFlagKey];
  const enemyFlag = snapshot.flags[enemyFlagKey];
  const ownFlagDistance = Math.hypot(player.x - ownFlag.x, player.y - ownFlag.y);

  if (
    ownFlag.state === 'DROPPED'
    && ownFlagDistance <= BOT_PRACTICE_FLAG_INTERACTION_RADIUS
  ) {
    return finish(
      'FLAG_RETURNED',
      { flagFaction: player.faction },
      snapshot.players,
      {
        ...snapshot.flags,
        [ownFlagKey]: {
          ...ownFlag,
          state: 'AT_BASE',
          carrierPlayerId: null,
          x: ownFlag.baseX,
          y: ownFlag.baseY,
        },
      }
    );
  }

  if (player.carriedFlag) {
    const atHomeBase = Math.hypot(player.x - ownFlag.baseX, player.y - ownFlag.baseY)
      <= BOT_PRACTICE_FLAG_CAPTURE_RADIUS;
    if (atHomeBase) {
      if (ownFlag.state !== 'AT_BASE') {
        return reject('own_flag_not_at_base', player.carriedFlag);
      }
      return finish('FLAG_CAPTURE_CHANNELING', {
        scoringFaction: player.faction,
        flagFaction: player.carriedFlag,
        captureProgress: snapshot.objectiveCapture[player.faction].captureProgressMs
          / BOT_PRACTICE_FLAG_CAPTURE_DURATION_MS,
      });
    }

    const carriedFlagKey = player.carriedFlag.toLowerCase() as 'blue' | 'red';
    const carriedFlag = snapshot.flags[carriedFlagKey];
    return finish(
      'FLAG_DROPPED',
      { flagFaction: player.carriedFlag, x: player.x, y: player.y, reason: 'player_dropped' },
      snapshot.players.map((candidate) =>
        candidate.playerId === player.playerId ? { ...candidate, carriedFlag: null } : candidate
      ),
      {
        ...snapshot.flags,
        [carriedFlagKey]: {
          ...carriedFlag,
          state: 'DROPPED',
          carrierPlayerId: null,
          x: player.x,
          y: player.y,
        },
      },
      {
        ...snapshot.objectiveCapture,
        [player.faction]: {
          captureProgressMs: 0,
          isCapturing: false,
          isContested: false,
        },
      }
    );
  }

  const enemyFlagDistance = Math.hypot(player.x - enemyFlag.x, player.y - enemyFlag.y);
  if (enemyFlagDistance <= BOT_PRACTICE_FLAG_INTERACTION_RADIUS) {
    if (enemyFlag.state === 'CARRIED') return reject('flag_already_carried', enemyFlagFaction);
    return finish(
      'FLAG_PICKED_UP',
      { flagFaction: enemyFlagFaction, carrierPlayerId: player.playerId },
      snapshot.players.map((candidate) =>
        candidate.playerId === player.playerId
          ? { ...candidate, carriedFlag: enemyFlagFaction }
          : candidate
      ),
      {
        ...snapshot.flags,
        [enemyFlagKey]: {
          ...enemyFlag,
          state: 'CARRIED',
          carrierPlayerId: player.playerId,
          x: player.x,
          y: player.y,
        },
      }
    );
  }

  if (ownFlagDistance <= BOT_PRACTICE_FLAG_INTERACTION_RADIUS) {
    return reject(ownFlag.state === 'AT_BASE' ? 'own_flag_already_home' : 'flag_unavailable', player.faction);
  }
  return reject('no_flag_in_range');
}

export function performBotPracticeAction(
  snapshot: BotPracticeSnapshot,
  action: BotPracticeAction
): BotPracticeResult {
  if (snapshot.status !== 'ACTIVE') return { snapshot, event: null };

  const player = snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID);
  if (!player) return { snapshot, event: null };
  if (action.actionType === 'INTERACT_FLAG') return performFlagInteraction(snapshot, player);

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
      const pouncePlayer = movePlayerTo(
        player,
        player.x + (distance > 0 ? (dx / distance) * travelDistance : 0),
        player.y + (distance > 0 ? (dy / distance) * travelDistance : 0)
      );
      const stoppedPouncePlayer = {
        ...pouncePlayer,
        vx: 0,
        vy: 0,
        facing: dx < 0 ? 'left' as const : 'right' as const,
      };
      players = players.map((candidate) =>
        candidate.playerId === player.playerId ? stoppedPouncePlayer : candidate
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

  const nextSnapshot: BotPracticeSnapshot = {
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
