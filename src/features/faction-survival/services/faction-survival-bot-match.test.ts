import { describe, expect, it } from 'vitest';

import {
  advanceBotPractice,
  BOT_PRACTICE_PLAYER_ID,
  BOT_PRACTICE_FLAG_CAPTURE_DURATION_MS,
  DEFAULT_BOT_PRACTICE_CONFIG,
  createBotPracticeSnapshot,
  performBotPracticeAction,
} from './faction-survival-bot-match';
import type { FsMatchEvent } from '../types/protocol';
import type { BotPracticeSnapshot } from './faction-survival-bot-match';
import { isPositionBlocked } from '../game/factionSurvivalCollision';

describe('Faction Survival bot practice', () => {
  function carryRedFlagToBlueBase(): BotPracticeSnapshot {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 1, ZOMBIE: 0 },
    });
    const blueFlag = initial.flags.blue;
    return {
      ...initial,
      players: initial.players.map((player) => {
        if (player.playerId === BOT_PRACTICE_PLAYER_ID) {
          return {
            ...player,
            x: blueFlag.baseX,
            y: blueFlag.baseY,
            carriedFlag: 'RED' as const,
          };
        }
        return player.playerId === 'bot-red-1'
          ? { ...player, x: 900, y: 800 }
          : player;
      }),
      flags: {
        ...initial.flags,
        red: {
          ...initial.flags.red,
          state: 'CARRIED' as const,
          carrierPlayerId: BOT_PRACTICE_PLAYER_ID,
          x: blueFlag.baseX,
          y: blueFlag.baseY,
        },
      },
    };
  }

  it('creates an active local match with a player and opponents from each faction', () => {
    const snapshot = createBotPracticeSnapshot(
      DEFAULT_BOT_PRACTICE_CONFIG,
      new Date('2026-01-01T00:00:00.000Z')
    );

    expect(snapshot.status).toBe('ACTIVE');
    expect(snapshot.roomId).toBe('offline-bot-practice');
    expect(snapshot.players.map(({ faction }) => faction)).toEqual(['BLUE', 'BLUE', 'RED', 'RED', 'ZOMBIE']);
    expect(snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID)?.x).toBe(300);
  });

  it('creates only the configured team counts and selected player faction', () => {
    const snapshot = createBotPracticeSnapshot({
      playerFaction: 'RED',
      botCounts: { BLUE: 3, RED: 0, ZOMBIE: 2 },
    });

    expect(snapshot.players.filter(({ faction }) => faction === 'BLUE')).toHaveLength(3);
    expect(snapshot.players.filter(({ faction }) => faction === 'RED')).toHaveLength(1);
    expect(snapshot.players.filter(({ faction }) => faction === 'ZOMBIE')).toHaveLength(2);
    expect(snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID)?.faction).toBe('RED');
  });

  it('lets practice players choose a distinct human class and assigns zombie skills to zombies', () => {
    const ranger = createBotPracticeSnapshot({ ...DEFAULT_BOT_PRACTICE_CONFIG, playerClass: 'RANGER' });
    const zombie = createBotPracticeSnapshot({
      ...DEFAULT_BOT_PRACTICE_CONFIG,
      playerFaction: 'ZOMBIE',
      playerClass: 'TANK',
    });

    expect(ranger.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID)?.characterClass).toBe('RANGER');
    expect(zombie.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID)?.characterClass).toBe('ZOMBIE_DEFAULT');
  });

  it('moves the player and makes nearby bots attack over time', () => {
    let snapshot = createBotPracticeSnapshot();
    let botAttackEvent = false;

    for (let tick = 0; tick < 100; tick += 1) {
      const result = advanceBotPractice(snapshot, { dx: 1, dy: 0, facing: 'RIGHT' });
      snapshot = result.snapshot;
      botAttackEvent ||= result.event?.eventType === 'BOT_ATTACK';
    }

    const player = snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID);
    const combatOccurred = snapshot.players.some(
      ({ playerId, hp }) => playerId !== BOT_PRACTICE_PLAYER_ID && hp < 1000
    );
    expect(player?.x).toBeGreaterThan(300);
    expect(botAttackEvent).toBe(true);
    expect(combatOccurred).toBe(true);
  });

  it('keeps offline player movement outside the north-route ruin collider', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 1, ZOMBIE: 0 },
    });
    let snapshot: BotPracticeSnapshot = {
      ...initial,
      players: initial.players.map((player) => {
        if (player.playerId === BOT_PRACTICE_PLAYER_ID) return { ...player, x: 600, y: 182 };
        return { ...player, x: 1400, y: 800 };
      }),
    };

    for (let tick = 0; tick < 10; tick += 1) {
      snapshot = advanceBotPractice(snapshot, { dx: 1, dy: 0, facing: 'RIGHT' }).snapshot;
    }

    const player = snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID);
    expect(player?.x).toBeLessThan(642);
    expect(player && isPositionBlocked(player.x, player.y)).toBe(false);
  });

  it('reports the affected players and actual damage for bot attack feedback', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 1, ZOMBIE: 0 },
    });
    let snapshot = {
      ...initial,
      players: initial.players.map((player) =>
        player.playerId === 'bot-red-1' ? { ...player, x: 360, y: 360 } : player
      ),
    };
    let attackEvent: FsMatchEvent | null = null;

    for (let tick = 0; tick < 8; tick += 1) {
      const result = advanceBotPractice(snapshot);
      snapshot = result.snapshot;
      if (result.event?.eventType === 'BOT_ATTACK') attackEvent = result.event;
    }

    expect(attackEvent?.payload.targetPlayerIds).toEqual([BOT_PRACTICE_PLAYER_ID]);
    expect(attackEvent?.payload.damageByTarget).toEqual({ [BOT_PRACTICE_PLAYER_ID]: 9 });
    expect(snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID)?.hp).toBe(991);
  });

  it('lets warriors close distance while rangers hold a firing lane and report ranged attacks', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 2, ZOMBIE: 0 },
    });
    const snapshot = {
      ...initial,
      players: initial.players.map((player) => {
        if (player.playerId === BOT_PRACTICE_PLAYER_ID) return { ...player, x: 790, y: 360 };
        if (player.playerId === 'bot-red-1') return { ...player, x: 1200, y: 360 };
        if (player.playerId === 'bot-red-2') return { ...player, x: 800, y: 360 };
        return player;
      }),
    };
    let current = snapshot;
    let rangedAttack: FsMatchEvent | null = null;
    for (let tick = 0; tick < 16; tick += 1) {
      const result = advanceBotPractice(current);
      current = result.snapshot;
      if (result.event?.eventType === 'BOT_ATTACK') rangedAttack = result.event;
    }

    expect(current.players.find(({ playerId }) => playerId === 'bot-red-2')?.x).toBeGreaterThan(800);
    expect(rangedAttack?.payload.attacks).toContainEqual({
      attackerPlayerId: 'bot-red-2',
      attackerClass: 'RANGER',
      targetPlayerId: BOT_PRACTICE_PLAYER_ID,
    });
    expect(current.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID)?.hp).toBeLessThan(1000);
  });

  it('lets rangers prioritize a wounded target over a nearby healthy target', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 1, RED: 2, ZOMBIE: 0 },
    });
    const snapshot = {
      ...initial,
      serverTick: 3,
      players: initial.players.map((player) => {
        if (player.playerId === BOT_PRACTICE_PLAYER_ID) return { ...player, x: 780, y: 360 };
        if (player.playerId === 'bot-blue-1') return { ...player, x: 690, y: 360, hp: 100 };
        if (player.playerId === 'bot-red-1') return { ...player, x: 1300, y: 360 };
        if (player.playerId === 'bot-red-2') return { ...player, x: 800, y: 360 };
        return player;
      }),
    };

    const result = advanceBotPractice(snapshot);

    expect(result.event?.payload.attacks).toContainEqual({
      attackerPlayerId: 'bot-red-2',
      attackerClass: 'RANGER',
      targetPlayerId: 'bot-blue-1',
    });
  });

  it('makes zombie bots close distance faster than warrior bots', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 1, ZOMBIE: 0 },
    });
    const placed = {
      ...initial,
      players: initial.players.map((player) =>
        player.playerId === 'bot-red-1' ? { ...player, x: 500, y: 300 } : player
      ),
    };
    const zombieSnapshot = {
      ...placed,
      players: placed.players.map((player) =>
        player.playerId === 'bot-red-1'
          ? { ...player, faction: 'ZOMBIE' as const, characterClass: 'ZOMBIE_DEFAULT' as const }
          : player
      ),
    };

    const warriorAfterTick = advanceBotPractice(placed).snapshot.players
      .find(({ playerId }) => playerId === 'bot-red-1');
    const zombieAfterTick = advanceBotPractice(zombieSnapshot).snapshot.players
      .find(({ playerId }) => playerId === 'bot-red-1');

    expect(Math.hypot(500 - (warriorAfterTick?.x ?? 500), 300 - (warriorAfterTick?.y ?? 300)))
      .toBeCloseTo(9.5);
    expect(Math.hypot(500 - (zombieAfterTick?.x ?? 500), 300 - (zombieAfterTick?.y ?? 300)))
      .toBeCloseTo(13);
  });

  it('makes tanks intercept enemies threatening their nearest ally', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 1, RED: 3, ZOMBIE: 0 },
    });
    const snapshot = {
      ...initial,
      players: initial.players.map((player) => {
        if (player.playerId === BOT_PRACTICE_PLAYER_ID) return { ...player, x: 850, y: 600 };
        if (player.playerId === 'bot-blue-1') return { ...player, x: 510, y: 360 };
        if (player.playerId === 'bot-red-1') return { ...player, x: 500, y: 360 };
        if (player.playerId === 'bot-red-2') return { ...player, x: 1350, y: 360 };
        if (player.playerId === 'bot-red-3') return { ...player, x: 900, y: 360 };
        return player;
      }),
    };

    const tank = snapshot.players.find(({ playerId }) => playerId === 'bot-red-3');
    const result = advanceBotPractice(snapshot);
    const tankAfterTick = result.snapshot.players.find(({ playerId }) => playerId === 'bot-red-3');

    expect(tank?.characterClass).toBe('TANK');
    expect(tankAfterTick?.vx).toBeLessThan(0);
    expect(tankAfterTick?.vx).toBe(-62);
    expect(tankAfterTick?.vy).toBeCloseTo(0);
  });

  it('uses gentle separation steering instead of stacking bots at the same position', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 2, ZOMBIE: 0 },
    });
    const snapshot = {
      ...initial,
      players: initial.players.map((player) => {
        if (player.playerId === 'bot-red-1') return { ...player, x: 400, y: 360 };
        if (player.playerId === 'bot-red-2') return { ...player, x: 402, y: 360 };
        return player;
      }),
    };

    const result = advanceBotPractice(snapshot);
    const firstBot = result.snapshot.players.find(({ playerId }) => playerId === 'bot-red-1');
    const secondBot = result.snapshot.players.find(({ playerId }) => playerId === 'bot-red-2');

    expect(Math.hypot((firstBot?.x ?? 0) - (secondBot?.x ?? 0), (firstBot?.y ?? 0) - (secondBot?.y ?? 0)))
      .toBeGreaterThan(2);
    expect(Math.hypot((firstBot?.x ?? 400) - 400, (firstBot?.y ?? 360) - 360)).toBeLessThanOrEqual(16);
    expect(Math.hypot((secondBot?.x ?? 402) - 402, (secondBot?.y ?? 360) - 360)).toBeLessThanOrEqual(16);
  });

  it('marks defeated bots down and excludes them from later combat updates', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 1, ZOMBIE: 0 },
    });
    const placed = {
      ...initial,
      players: initial.players.map((player) =>
        player.playerId === 'bot-red-1' ? { ...player, x: 340, y: 360 } : player
      ),
    };
    let current = placed;
    for (let hit = 0; hit < 9; hit += 1) {
      current = performBotPracticeAction(current, {
        actionType: 'LIGHT_ATTACK',
        targetEntityId: 'bot-red-1',
        targetX: 340,
        targetY: 360,
      }).snapshot;
    }

    const defeatedBot = current.players.find(({ playerId }) => playerId === 'bot-red-1');
    const afterDown = advanceBotPractice(current);

    expect(defeatedBot).toMatchObject({ hp: 0, isAlive: false, isDowned: true });
    expect(afterDown.event).toBeNull();
    expect(afterDown.snapshot.players.find(({ playerId }) => playerId === 'bot-red-1')?.isDowned).toBe(true);
    expect(afterDown.snapshot.scores.blue).toBe(1);
  });

  it('applies local attack damage and heals through practice actions', () => {
    const initial = createBotPracticeSnapshot();
    const hit = performBotPracticeAction(initial, {
      actionType: 'RANGED_SHOT',
      targetEntityId: 'bot-zombie-1',
    });
    const undead = hit.snapshot.players.find(({ playerId }) => playerId === 'bot-zombie-1');
    const heal = performBotPracticeAction(hit.snapshot, { actionType: 'USE_POTION' });
    const player = heal.snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID);

    expect(undead?.hp).toBe(860);
    expect(hit.event?.eventType).toBe('BOT_HIT');
    expect(player?.hp).toBe(1000);
    expect(heal.event?.eventType).toBe('PLAYER_HEALED');
  });

  it('limits melee attacks to the aimed 110-degree sector', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 1, ZOMBIE: 0 },
    });
    const targetId = 'bot-red-1';
    const snapshot = {
      ...initial,
      players: initial.players.map((player) =>
        player.playerId === targetId ? { ...player, x: 350, y: 360 } : player
      ),
    };

    const hit = performBotPracticeAction(snapshot, {
      actionType: 'LIGHT_ATTACK',
      targetX: 350,
      targetY: 360,
    });
    const miss = performBotPracticeAction(snapshot, {
      actionType: 'LIGHT_ATTACK',
      targetX: 350,
      targetY: 450,
    });

    expect(hit.snapshot.players.find(({ playerId }) => playerId === targetId)?.hp).toBe(880);
    expect(hit.event?.eventType).toBe('BOT_HIT');
    expect(miss.snapshot.players.find(({ playerId }) => playerId === targetId)?.hp).toBe(1000);
    expect(miss.event?.eventType).toBe('ACTION_MISSED');
  });

  it('keeps defensive skills from damaging enemies at ranged distance', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 1, ZOMBIE: 0 },
    });
    const targetId = 'bot-red-1';

    for (const skillId of ['SHIELD_WALL', 'FORTIFY'] as const) {
      const result = performBotPracticeAction(initial, {
        actionType: 'USE_SKILL',
        skillId,
        targetEntityId: targetId,
      });

      expect(result.snapshot.players.find(({ playerId }) => playerId === targetId)?.hp).toBe(1000);
      expect(result.event?.eventType).toBe(skillId === 'SHIELD_WALL' ? 'PLAYER_SHIELDED' : 'STRUCTURE_FORTIFIED');
      expect(result.event?.payload.skillId).toBe(skillId);
    }
  });

  it('uses ranged distance only for ranged offensive skills', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 1, ZOMBIE: 0 },
    });
    const targetId = 'bot-red-1';
    const snapshot = {
      ...initial,
      players: initial.players.map((player) =>
        player.playerId === targetId ? { ...player, x: 700, y: 360 } : player
      ),
    };

    const melee = performBotPracticeAction(snapshot, {
      actionType: 'USE_SKILL',
      skillId: 'HEAVY_STRIKE',
      targetEntityId: targetId,
    });
    const ranged = performBotPracticeAction(snapshot, {
      actionType: 'USE_SKILL',
      skillId: 'MULTI_SHOT',
      targetEntityId: targetId,
    });

    expect(melee.event?.eventType).toBe('ATTACK_OUT_OF_RANGE');
    expect(melee.snapshot.players.find(({ playerId }) => playerId === targetId)?.hp).toBe(1000);
    expect(ranged.event?.eventType).toBe('BOT_HIT');
    expect(ranged.snapshot.players.find(({ playerId }) => playerId === targetId)?.hp).toBe(820);
  });

  it('gives each offensive class skill a distinct damage pattern', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 2, ZOMBIE: 0 },
    });
    const snapshot = {
      ...initial,
      players: initial.players.map((player) => {
        if (player.playerId === 'bot-red-1') return { ...player, x: 340, y: 360 };
        if (player.playerId === 'bot-red-2') return { ...player, x: 325, y: 405 };
        return player;
      }),
    };

    const strike = performBotPracticeAction(snapshot, {
      actionType: 'USE_SKILL',
      skillId: 'HEAVY_STRIKE',
      targetEntityId: 'bot-red-1',
    });
    const whirlwind = performBotPracticeAction(snapshot, {
      actionType: 'USE_SKILL',
      skillId: 'WHIRLWIND',
    });

    expect(strike.snapshot.players.find(({ playerId }) => playerId === 'bot-red-1')?.hp).toBe(740);
    expect(whirlwind.snapshot.players.find(({ playerId }) => playerId === 'bot-red-1')?.hp).toBe(865);
    expect(whirlwind.snapshot.players.find(({ playerId }) => playerId === 'bot-red-2')?.hp).toBe(865);
    expect(whirlwind.event?.payload.hitCount).toBe(2);
  });

  it('lets explosive arrows damage nearby enemies around the selected target', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 2, ZOMBIE: 0 },
    });
    const snapshot = {
      ...initial,
      players: initial.players.map((player) => {
        if (player.playerId === 'bot-red-1') return { ...player, x: 440, y: 360 };
        if (player.playerId === 'bot-red-2') return { ...player, x: 470, y: 390 };
        return player;
      }),
    };
    const result = performBotPracticeAction(snapshot, {
      actionType: 'USE_SKILL',
      skillId: 'EXPLOSIVE_ARROW',
      targetEntityId: 'bot-red-1',
    });

    expect(result.snapshot.players.find(({ playerId }) => playerId === 'bot-red-1')?.hp).toBe(870);
    expect(result.snapshot.players.find(({ playerId }) => playerId === 'bot-red-2')?.hp).toBe(870);
    expect(result.event?.payload.hitCount).toBe(2);
  });

  it('gives tanks a shield that absorbs incoming practice damage', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 1, ZOMBIE: 0 },
    });
    const snapshot = {
      ...initial,
      players: initial.players.map((player) =>
        player.playerId === 'bot-red-1' ? { ...player, x: 350, y: 360 } : player
      ),
    };
    const shielded = performBotPracticeAction(snapshot, {
      actionType: 'USE_SKILL',
      skillId: 'SHIELD_WALL',
    });
    let tickSnapshot = shielded.snapshot;
    for (let tick = 0; tick < 8; tick += 1) {
      tickSnapshot = advanceBotPractice(tickSnapshot, { dx: 0, dy: 0, facing: 'RIGHT' }, 100).snapshot;
    }
    const player = tickSnapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID);

    expect(shielded.event?.eventType).toBe('PLAYER_SHIELDED');
    expect(player?.hp).toBe(1000);
    expect(player?.shieldHp).toBe(241);
  });

  it('lets tanks fortify friendly structures', () => {
    const initial = createBotPracticeSnapshot();
    const damaged = {
      ...initial,
      structures: initial.structures.map((structure) =>
        structure.ownerFaction === 'BLUE'
          ? { ...structure, currentHp: 700, isBreached: true }
          : structure
      ),
    };
    const result = performBotPracticeAction(damaged, {
      actionType: 'USE_SKILL',
      skillId: 'FORTIFY',
    });

    expect(result.snapshot.structures.find(({ ownerFaction }) => ownerFaction === 'BLUE')).toMatchObject({
      currentHp: 1000,
      isBreached: false,
    });
    expect(result.snapshot.structures.find(({ ownerFaction }) => ownerFaction === 'RED')?.currentHp).toBe(1200);
    expect(result.event?.eventType).toBe('STRUCTURE_FORTIFIED');
    expect(result.event?.payload).toMatchObject({
      skillId: 'FORTIFY',
      actionType: 'USE_SKILL',
      amount: 300,
    });
  });

  it('lets zombies reveal nearby enemies with a scent pulse', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'ZOMBIE',
      botCounts: { BLUE: 1, RED: 0, ZOMBIE: 0 },
    });
    const snapshot = {
      ...initial,
      players: initial.players.map((player) =>
        player.playerId === 'bot-blue-1' ? { ...player, x: 650, y: 380 } : player
      ),
    };
    const result = performBotPracticeAction(snapshot, { actionType: 'SCENT_PULSE' });

    expect(result.event?.eventType).toBe('ZOMBIE_SCENT_PULSE');
    expect(result.event?.payload.targetPlayerIds).toEqual(['bot-blue-1']);
    expect(result.event?.payload.actionType).toBe('SCENT_PULSE');
    expect(result.snapshot.players.find(({ playerId }) => playerId === 'bot-blue-1')?.hp).toBe(1000);
  });

  it('allows zombie pounce to hit within its leap range', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'ZOMBIE',
      botCounts: { BLUE: 1, RED: 0, ZOMBIE: 0 },
    });
    const snapshot = {
      ...initial,
      players: initial.players.map((player) =>
        player.playerId === 'bot-blue-1' ? { ...player, x: 850, y: 380 } : player
      ),
    };
    const result = performBotPracticeAction(snapshot, {
      actionType: 'ZOMBIE_POUNCE',
      targetEntityId: 'bot-blue-1',
    });

    expect(result.snapshot.players.find(({ playerId }) => playerId === 'bot-blue-1')?.hp).toBe(790);
    expect(result.event?.eventType).toBe('BOT_HIT');
    expect(result.snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID)?.x).toBeGreaterThan(740);
    expect(result.event?.payload).toMatchObject({
      actionType: 'ZOMBIE_POUNCE',
      originX: 740,
      impactX: 812,
    });
  });

  it('lets a player pick up the opposing flag while keeping its home faction', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 0, ZOMBIE: 0 },
    });
    const snapshot = {
      ...initial,
      players: initial.players.map((player) =>
        player.playerId === BOT_PRACTICE_PLAYER_ID ? { ...player, x: 1482, y: 510 } : player
      ),
    };
    const result = performBotPracticeAction(snapshot, { actionType: 'INTERACT_FLAG' });
    const player = result.snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID);

    expect(result.event?.eventType).toBe('FLAG_PICKED_UP');
    expect(player?.carriedFlag).toBe('RED');
    expect(result.snapshot.flags.red).toMatchObject({
      faction: 'RED',
      state: 'CARRIED',
      carrierPlayerId: BOT_PRACTICE_PLAYER_ID,
      x: 1482,
      y: 510,
    });
    expect(result.snapshot.flags.blue.state).toBe('AT_BASE');
  });

  it('starts capture on home-base entry, pauses while contested, resumes, and scores on completion', () => {
    let snapshot = carryRedFlagToBlueBase();
    let result = advanceBotPractice(snapshot);
    snapshot = result.snapshot;
    expect(result.event?.eventType).toBe('FLAG_CAPTURE_STARTED');
    expect(snapshot.objectiveCapture.BLUE).toMatchObject({
      captureProgressMs: 100,
      isCapturing: true,
      isContested: false,
    });

    for (let tick = 0; tick < 9; tick += 1) {
      snapshot = advanceBotPractice(snapshot).snapshot;
    }
    const progressBeforeContest = snapshot.objectiveCapture.BLUE.captureProgressMs;
    snapshot = {
      ...snapshot,
      players: snapshot.players.map((player) =>
        player.playerId === 'bot-red-1'
          ? { ...player, x: snapshot.flags.blue.baseX, y: snapshot.flags.blue.baseY }
          : player
      ),
    };
    result = advanceBotPractice(snapshot);
    snapshot = result.snapshot;
    expect(result.event?.eventType).toBe('FLAG_CONTESTED');
    expect(snapshot.objectiveCapture.BLUE).toMatchObject({
      captureProgressMs: progressBeforeContest,
      isCapturing: true,
      isContested: true,
    });

    snapshot = {
      ...snapshot,
      players: snapshot.players.map((player) =>
        player.playerId === 'bot-red-1'
          ? { ...player, hp: 0, isAlive: false, isDowned: true }
          : player
      ),
    };
    result = advanceBotPractice(snapshot);
    snapshot = result.snapshot;
    expect(result.event?.eventType).toBe('FLAG_CAPTURE_RESUMED');
    expect(snapshot.objectiveCapture.BLUE.captureProgressMs).toBe(progressBeforeContest + 100);

    for (let tick = 0; tick < BOT_PRACTICE_FLAG_CAPTURE_DURATION_MS / 100; tick += 1) {
      result = advanceBotPractice(snapshot);
      snapshot = result.snapshot;
      if (result.event?.eventType === 'FLAG_CAPTURED') break;
    }

    expect(result.event?.eventType).toBe('FLAG_CAPTURED');
    expect(snapshot.scores.blue).toBe(1);
    expect(snapshot.flags.red).toMatchObject({
      faction: 'RED',
      state: 'AT_BASE',
      carrierPlayerId: null,
      x: snapshot.flags.red.baseX,
      y: snapshot.flags.red.baseY,
    });
    expect(snapshot.flags.blue.faction).toBe('BLUE');
    expect(snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID)?.carriedFlag).toBeNull();
    expect(snapshot.objectiveCapture.BLUE).toMatchObject({
      captureProgressMs: 0,
      isCapturing: false,
      isContested: false,
    });
  });

  it('interrupts and resets capture progress if the carrier leaves the home zone', () => {
    let snapshot = carryRedFlagToBlueBase();
    for (let tick = 0; tick < 10; tick += 1) {
      snapshot = advanceBotPractice(snapshot).snapshot;
    }
    expect(snapshot.objectiveCapture.BLUE.captureProgressMs).toBeGreaterThan(0);

    snapshot = {
      ...snapshot,
      players: snapshot.players.map((player) =>
        player.playerId === BOT_PRACTICE_PLAYER_ID ? { ...player, x: 500, y: 510 } : player
      ),
    };
    const result = advanceBotPractice(snapshot);

    expect(result.event?.eventType).toBe('FLAG_CAPTURE_INTERRUPTED');
    expect(result.snapshot.objectiveCapture.BLUE).toMatchObject({
      captureProgressMs: 0,
      isCapturing: false,
      isContested: false,
    });
    expect(result.snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID)?.carriedFlag).toBe('RED');
  });

  it('returns a dropped home flag without dropping the opposing flag being carried', () => {
    const initial = carryRedFlagToBlueBase();
    const snapshot = {
      ...initial,
      flags: {
        ...initial.flags,
        blue: {
          ...initial.flags.blue,
          state: 'DROPPED' as const,
          carrierPlayerId: null,
          x: initial.flags.blue.baseX + 30,
        },
      },
    };
    const result = performBotPracticeAction(snapshot, { actionType: 'INTERACT_FLAG' });

    expect(result.event?.eventType).toBe('FLAG_RETURNED');
    expect(result.snapshot.flags.blue).toMatchObject({
      state: 'AT_BASE',
      carrierPlayerId: null,
      x: result.snapshot.flags.blue.baseX,
      y: result.snapshot.flags.blue.baseY,
    });
    expect(result.snapshot.flags.red.state).toBe('CARRIED');
    expect(result.snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID)?.carriedFlag).toBe('RED');
  });

  it('rejects flag interactions when unavailable and drops a carried flag on a downed carrier', () => {
    const initial = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 0, ZOMBIE: 0 },
    });
    const nearHome = {
      ...initial,
      players: initial.players.map((player) =>
        player.playerId === BOT_PRACTICE_PLAYER_ID ? { ...player, x: 118, y: 510 } : player
      ),
    };
    const unavailable = performBotPracticeAction(nearHome, { actionType: 'INTERACT_FLAG' });
    expect(unavailable.event?.eventType).toBe('FLAG_INTERACTION_REJECTED');
    expect(unavailable.event?.payload.reason).toBe('own_flag_already_home');

    const blockedCapture = carryRedFlagToBlueBase();
    blockedCapture.flags.blue = {
      ...blockedCapture.flags.blue,
      state: 'CARRIED',
      carrierPlayerId: 'bot-red-1',
    };
    const blocked = performBotPracticeAction(blockedCapture, { actionType: 'INTERACT_FLAG' });
    expect(blocked.event?.eventType).toBe('FLAG_INTERACTION_REJECTED');
    expect(blocked.event?.payload.reason).toBe('own_flag_not_at_base');
    expect(blocked.snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID)?.carriedFlag).toBe('RED');

    const downedPlayer = {
      ...initial,
      players: initial.players.map((player) =>
        player.playerId === BOT_PRACTICE_PLAYER_ID
          ? { ...player, x: 1482, y: 510, hp: 0, isAlive: false, isDowned: true }
          : player
      ),
    };
    const rejectedDownedAction = performBotPracticeAction(downedPlayer, { actionType: 'INTERACT_FLAG' });
    expect(rejectedDownedAction.event?.eventType).toBe('FLAG_INTERACTION_REJECTED');
    expect(rejectedDownedAction.event?.payload.reason).toBe('player_unavailable');
    expect(rejectedDownedAction.snapshot.flags.red.state).toBe('AT_BASE');

    let snapshot = carryRedFlagToBlueBase();
    snapshot = {
      ...snapshot,
      players: snapshot.players.map((player) =>
        player.playerId === BOT_PRACTICE_PLAYER_ID
          ? { ...player, hp: 9 }
          : player.playerId === 'bot-red-1'
            ? { ...player, x: 118, y: 510 }
            : player
      ),
    };
    let dropped: FsMatchEvent | null = null;
    for (let tick = 0; tick < 12; tick += 1) {
      const result = advanceBotPractice(snapshot);
      snapshot = result.snapshot;
      if (result.event?.eventType === 'FLAG_DROPPED') dropped = result.event;
    }

    expect(dropped?.payload).toMatchObject({
      flagFaction: 'RED',
      reason: 'carrier_downed',
    });
    expect(snapshot.flags.red.state).toBe('DROPPED');
    expect(snapshot.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID)).toMatchObject({
      hp: 0,
      isDowned: true,
      carriedFlag: null,
    });
  });

  it.each([
    [{ blue: 2, red: 1, zombieConversions: 3 }, 'BLUE'],
    [{ blue: 1, red: 2, zombieConversions: 0 }, 'RED'],
    [{ blue: 2, red: 2, zombieConversions: 4 }, 'DRAW'],
  ] as const)('concludes once at the existing practice time limit with score outcome %s', (scores, winner) => {
    const active = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 0, ZOMBIE: 0 },
      matchDurationSec: 30,
    });
    const almostExpired: BotPracticeSnapshot = {
      ...active,
      matchTimeRemainingSec: 0.05,
      scores,
    };

    const result = advanceBotPractice(almostExpired, undefined, 100);

    expect(result.snapshot.status).toBe('COMPLETED');
    expect(result.snapshot.matchTimeRemainingSec).toBe(0);
    expect(result.event).toMatchObject({
      eventType: 'MATCH_CONCLUDED',
      payload: {
        matchId: active.matchId,
        winner,
        reason: 'TIME_LIMIT',
        scores,
      },
    });
    expect(advanceBotPractice(result.snapshot).event).toBeNull();
  });

  it('does not move, capture, or accept actions after match completion', () => {
    const active = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 0, ZOMBIE: 0 },
    });
    const completed: BotPracticeSnapshot = {
      ...active,
      status: 'COMPLETED',
    };
    const moved = advanceBotPractice(completed, { dx: 1, dy: 0, facing: 'RIGHT' });
    const action = performBotPracticeAction(completed, { actionType: 'INTERACT_FLAG' });

    expect(moved).toEqual({ snapshot: completed, event: null });
    expect(action).toEqual({ snapshot: completed, event: null });
  });

  it('creates a clean new practice match with its configured duration', () => {
    const first = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 1, ZOMBIE: 0 },
      matchDurationSec: 30,
    });
    const replay = createBotPracticeSnapshot({
      playerFaction: 'BLUE',
      botCounts: { BLUE: 0, RED: 1, ZOMBIE: 0 },
      matchDurationSec: 30,
    });
    const replayPlayer = replay.players.find(({ playerId }) => playerId === BOT_PRACTICE_PLAYER_ID);

    expect(first.matchId).not.toBe(replay.matchId);
    expect(replay).toMatchObject({
      status: 'ACTIVE',
      matchTimeRemainingSec: 30,
      scores: { blue: 0, red: 0, zombieConversions: 0 },
      flags: {
        blue: { state: 'AT_BASE', carrierPlayerId: null },
        red: { state: 'AT_BASE', carrierPlayerId: null },
      },
      objectiveCapture: {
        BLUE: { captureProgressMs: 0, isCapturing: false, isContested: false },
        RED: { captureProgressMs: 0, isCapturing: false, isContested: false },
      },
    });
    expect(replayPlayer).toMatchObject({
      hp: 1000,
      isAlive: true,
      isDowned: false,
      carriedFlag: null,
    });
  });
});
