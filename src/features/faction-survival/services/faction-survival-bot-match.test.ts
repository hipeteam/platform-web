import { describe, expect, it } from 'vitest';

import {
  advanceBotPractice,
  BOT_PRACTICE_PLAYER_ID,
  DEFAULT_BOT_PRACTICE_CONFIG,
  createBotPracticeSnapshot,
  performBotPracticeAction,
} from './faction-survival-bot-match';
import type { FsMatchEvent } from '../types/protocol';

describe('Faction Survival bot practice', () => {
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
});
