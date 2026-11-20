import { describe, expect, it } from 'vitest';
import {
  BOT_DIFFICULTY_CONFIGS,
  computeArenaBotInput,
  normalizeBotDifficulty,
} from '../engine/arenaBotAi';
import { PartyPhysicsEngine } from '../engine/partyPhysicsEngine';
import { getPlushieStats, PLUSHIE_STATS } from '../engine/plushieStats';
import { computeReconnectDelayMs, MAX_RECONNECT_ATTEMPTS } from '../hooks/useBonkimalsSocket';
import {
  interpolateSnapshots,
  slerpQuat,
  SnapshotBuffer,
} from '../hooks/useSnapshotInterpolation';
import { sanitizePredictedFrame } from '../hooks/useWasmPrediction';
import type { RoomSnapshot } from '../transport/roomSnapshot';
import type { HCMapId, HCPlushieId } from '../types';

const ALL_14_SPECIES: readonly HCPlushieId[] = [
  'bo', 'miu', 'mochi', 'bep', 'com', 'bong', 'hatde', 'bu',
  'bang', 'suong', 'gai', 'bot', 'li', 'mai',
];

function makeArenaEngine(
  speciesA: HCPlushieId = 'bo',
  speciesB: HCPlushieId = 'miu',
  mapId: HCMapId = 'bouncy_arena',
  maxRounds = 2,
  opts?: { botDifficulty?: string; chaosEnabled?: boolean; p2IsBot?: boolean },
) {
  const engine = new PartyPhysicsEngine(
    'plushie_knockout',
    mapId,
    [
      { id: 'p1', name: 'Hero', plushieId: speciesA, color: '#FF6B6B', accessory: 'none', teamId: null, isHost: true, isLocal: true, isBot: false },
      { id: opts?.p2IsBot ? 'bot_1' : 'p2', name: 'Rival', plushieId: speciesB, color: '#4DABF7', accessory: 'none', teamId: null, isHost: false, isLocal: false, isBot: Boolean(opts?.p2IsBot) },
    ],
    'p1',
    maxRounds,
    opts,
  );
  engine.startMatch();
  return engine;
}

function makeRoomSnap(tick: number, overrides: Partial<RoomSnapshot> = {}): RoomSnapshot {
  return {
    room_code: 'SYNC1',
    mode: 'plushie_knockout',
    map_id: 'bouncy_arena',
    phase: 'scramble',
    tick,
    round_number: 1,
    max_rounds: 3,
    win_target: 2,
    round_time_remaining: 40,
    players: [
      {
        id: 'p1',
        name: 'Hero',
        plushie_type: 'bo',
        position: [tick * 0.1, 0, 0],
        rotation: [0, 0, 0, 1],
        linear_velocity: [0, 0, 0],
        angular_velocity: [0, 0, 0],
        state: 'idle',
        stamina: 100,
        max_stamina: 100,
        score: 0,
        round_wins: 0,
        is_host: true,
        is_eliminated: false,
      },
    ],
    hazards: [],
    ground_items: [],
    ghosts: [],
    podium: [],
    winner_id: null,
    ...overrides,
  };
}

describe('Phase F — 14 Plushie Stats & Unique Arena Skills (F3)', () => {
  it('defines balanced stats inside 0.90..1.12 multipliers for all 14 species', () => {
    expect(Object.keys(PLUSHIE_STATS).sort()).toEqual([...ALL_14_SPECIES].sort());

    for (const id of ALL_14_SPECIES) {
      const s = getPlushieStats(id);
      expect(s.id).toBe(id);
      expect(s.speed).toBeGreaterThanOrEqual(1);
      expect(s.speed).toBeLessThanOrEqual(5);
      expect(s.weight).toBeGreaterThanOrEqual(1);
      expect(s.weight).toBeLessThanOrEqual(5);
      expect(s.power).toBeGreaterThanOrEqual(1);
      expect(s.power).toBeLessThanOrEqual(5);
      expect(s.reach).toBeGreaterThanOrEqual(1);
      expect(s.reach).toBeLessThanOrEqual(5);

      expect(s.speedMul).toBeGreaterThanOrEqual(0.90);
      expect(s.speedMul).toBeLessThanOrEqual(1.12);
      expect(s.weightMul).toBeGreaterThanOrEqual(0.90);
      expect(s.weightMul).toBeLessThanOrEqual(1.12);
      expect(s.powerMul).toBeGreaterThanOrEqual(0.90);
      expect(s.powerMul).toBeLessThanOrEqual(1.12);
      expect(s.reachMul).toBeGreaterThanOrEqual(0.90);
      expect(s.reachMul).toBeLessThanOrEqual(1.12);
      expect(s.skillCooldownSec).toBeGreaterThanOrEqual(4);
    }

    // Safe fallback for unknown species
    expect(getPlushieStats('unknown_species').id).toBe('bo');
  });

  it('executes all 14 distinct signature arena skills with cooldowns', () => {
    const baseInput = {
      dx: 0, dy: 0, bump: false, slap: false, grab: false, skill: true, emote: 0, mash: false, haunt: false,
    };

    for (const species of ALL_14_SPECIES) {
      const engine = makeArenaEngine(species, 'bo', 'bouncy_arena');
      const st = engine.getState();
      st.phase = 'SCRAMBLE';
      st.phaseEndsAt = Number.MAX_SAFE_INTEGER;
      const p1 = st.players.get('p1')!;
      const p2 = st.players.get('p2')!;
      p1.x = 5.5;
      p1.y = 4.0;
      p1.yaw = 0;
      p2.x = 6.9;
      p2.y = 4.0;

      const itemsBefore = st.groundItems.length;
      engine.setLocalInput(baseInput);
      engine.step(1 / 60);

      // Skill enters a 0.4s telegraph wind-up before firing.
      expect(p1.actionState).toBe('skill_windup');
      expect(p1.skillCooldown).toBe(0);

      // Step until the wind-up completes and the skill executes.
      let executed = false;
      for (let i = 0; i < 40 && !executed; i += 1) {
        engine.step(1 / 60);
        if (p1.skillCooldown! > 0) executed = true;
      }
      expect(executed).toBe(true);

      if (species === 'mochi') {
        expect(p1.vz).toBeGreaterThan(2.0);
      } else if (species === 'com') {
        expect(p1.puffReflectTimer).toBeGreaterThan(1.0);
      } else if (species === 'hatde') {
        expect(st.groundItems.length).toBeGreaterThan(itemsBefore);
        expect(st.groundItems[st.groundItems.length - 1].kind).toBe('banana');
      } else if (species === 'bu' || species === 'bep') {
        expect(p2.actionState).toBe('stunned');
      } else if (species === 'bo' || species === 'bong') {
        expect(Math.hypot(p2.vx, p2.vy)).toBeGreaterThan(2.0);
      } else if (species === 'miu') {
        expect(p1.vx).toBeGreaterThan(4.0);
      }
    }
  });
});

describe('Phase F — Smart Arena Bot AI (F1)', () => {
  it('supports chill, normal, chaotic difficulties and steers inward near shrinking edges', () => {
    expect(normalizeBotDifficulty('chill')).toBe('chill');
    expect(normalizeBotDifficulty('chaotic')).toBe('chaotic');
    expect(normalizeBotDifficulty('invalid')).toBe('normal');
    expect(BOT_DIFFICULTY_CONFIGS.chaotic.attackChance).toBeGreaterThan(BOT_DIFFICULTY_CONFIGS.chill.attackChance);

    const engine = makeArenaEngine('bo', 'miu', 'bouncy_arena', 2, { botDifficulty: 'chaotic', p2IsBot: true });
    const st = engine.getState();
    st.phase = 'SCRAMBLE';
    const bot = st.players.get('bot_1')!;

    // Place bot dangerously near left edge -> must steer strongly right (+dx) toward center!
    bot.x = st.knockoutZone.minX + 0.35;
    bot.y = 4.0;
    const recovery = computeArenaBotInput(bot, st, 20, 'normal', true);
    expect(recovery.dx).toBeGreaterThan(0.5);
  });

  it('mashes when stunned, seeks nearby weapons, and attacks nearby rivals', () => {
    const engine = makeArenaEngine('bo', 'miu', 'bouncy_arena', 2, { botDifficulty: 'chaotic', p2IsBot: true });
    const st = engine.getState();
    st.phase = 'SCRAMBLE';
    const hero = st.players.get('p1')!;
    const bot = st.players.get('bot_1')!;

    // Stunned -> mashes out
    bot.x = 6.0;
    bot.y = 4.0;
    bot.actionState = 'stunned';
    const mashInput = computeArenaBotInput(bot, st, 8, 'chaotic', true);
    expect(mashInput.mash).toBe(true);

    // Near safe weapon -> seeks and grabs it
    bot.actionState = 'idle';
    hero.x = 9.5;
    hero.y = 6.0;
    st.groundItems.push({ id: 'w1', kind: 'toy_hammer', x: 6.4, y: 4.0, z: 0, vx: 0, vy: 0, vz: 0, fuse: 0 });
    const pickupInput = computeArenaBotInput(bot, st, 16, 'chaotic', true);
    expect(pickupInput.dx).toBeGreaterThan(0.5);
    expect(pickupInput.grab).toBe(true);

    // Next to living rival -> engages combat (punch/headbutt)
    st.groundItems = [];
    hero.x = 6.7;
    hero.y = 4.0;
    let attacked = false;
    for (let tick = 0; tick < 80; tick += 1) {
      const inp = computeArenaBotInput(bot, st, tick, 'chaotic', true);
      if (inp.slap || inp.punchLeft || inp.punchRight || inp.headbutt) {
        attacked = true;
        break;
      }
    }
    expect(attacked).toBe(true);
  });
});

describe('Phase F — Arena Map Hazards, Ring-Out Kill Feed & Round Lifecycle (F2, F4, F5)', () => {
  it('activates bouncy_arena launch pads and attributes ring-out KO to last attacker in killFeed', () => {
    const engine = makeArenaEngine('bu', 'mochi', 'bouncy_arena', 2, { chaosEnabled: false });
    const st = engine.getState();
    st.phase = 'SCRAMBLE';
    st.phaseEndsAt = Number.MAX_SAFE_INTEGER;
    const p1 = st.players.get('p1')!;
    const p2 = st.players.get('p2')!;

    // Place p1 on bouncy_arena launch pad (3.2, 2.4) -> bounces upward!
    p1.x = 3.2;
    p1.y = 2.4;
    p1.z = 0;
    engine.step(1 / 60);
    expect(p1.vz).toBeGreaterThan(1.5);

    // Heavy hit by p1 sends p2 out of bounds -> ring-out killFeed + round win!
    p1.x = st.knockoutZone.maxX - 0.9;
    p1.y = 4.0;
    p1.yaw = 0;
    p1.actionState = 'dropkick';
    p1.actionTimer = 0.3;
    p2.x = st.knockoutZone.maxX - 0.4;
    p2.y = 4.0;
    p2.z = 0;

    for (let i = 0; i < 30 && !p2.eliminated; i += 1) {
      engine.step(1 / 60);
    }

    expect(p2.eliminated).toBe(true);
    expect(st.killFeed.length).toBeGreaterThanOrEqual(1);
    const ev = st.killFeed[st.killFeed.length - 1];
    expect(ev.victimId).toBe('p2');
    expect(ev.killerId).toBe('p1');
    expect(ev.killerName).toBe('Hero');
    expect(st.roundWinnerId).toBe('p1');
    expect(st.phase).toBe('RESOLVE');
  });

  it('completes crisp COUNTDOWN -> SCRAMBLE -> RESOLVE -> next COUNTDOWN -> FINISHED lifecycle', () => {
    const engine = makeArenaEngine('bo', 'miu', 'velvet_valley', 2, { chaosEnabled: false });
    const st = engine.getState();
    expect(st.phase).toBe('COUNTDOWN');
    expect(st.roundNumber).toBe(1);

    // Advance 3s countdown -> SCRAMBLE
    for (let i = 0; i < 185; i += 1) engine.step(1 / 60);
    expect(st.phase).toBe('SCRAMBLE');

    // Ring out p2 -> RESOLVE round 1
    st.players.get('p2')!.x = st.knockoutZone.maxX + 2;
    engine.step(1 / 60);
    expect(st.phase).toBe('RESOLVE');
    expect(st.roundWinnerId).toBe('p1');

    // Advance 2.6s resolve -> Round 2 COUNTDOWN with players reset
    for (let i = 0; i < 160; i += 1) engine.step(1 / 60);
    expect(st.roundNumber).toBe(2);
    expect(st.phase).toBe('COUNTDOWN');
    expect(st.players.get('p2')!.eliminated).toBe(false);

    // Advance Round 2 COUNTDOWN -> SCRAMBLE -> ring out -> RESOLVE -> FINISHED
    for (let i = 0; i < 185; i += 1) engine.step(1 / 60);
    expect(st.phase).toBe('SCRAMBLE');
    st.players.get('p2')!.x = st.knockoutZone.minX - 2;
    engine.step(1 / 60);
    expect(st.phase).toBe('RESOLVE');
    for (let i = 0; i < 160; i += 1) engine.step(1 / 60);
    expect(st.phase).toBe('FINISHED');
  });
});

describe('Phase F — Multiplayer Sync, Interpolation & Reconnect Hardening (F6)', () => {
  it('drops stale out-of-order snapshots, resets on round transitions, and guards NaN values', () => {
    const buf = new SnapshotBuffer();
    expect(buf.push(makeRoomSnap(10), 1000)).toBe(true);
    expect(buf.push(makeRoomSnap(12), 1050)).toBe(true);
    // Out-of-order / duplicate ticks inside same round & phase are dropped
    expect(buf.push(makeRoomSnap(11), 1060)).toBe(false);
    expect(buf.push(makeRoomSnap(12), 1070)).toBe(false);
    expect(buf.size()).toBe(2);

    // Round transition resets cleanly even if tick restarts
    expect(buf.push(makeRoomSnap(1, { round_number: 2 }), 1100)).toBe(true);
    expect(buf.size()).toBe(1);

    // NaN safety in slerpQuat & interpolateSnapshots
    const badFrom = makeRoomSnap(1);
    badFrom.players[0].position = [Number.NaN, 0, 0];
    const goodTo = makeRoomSnap(2);
    goodTo.players[0].position = [4, 0, 0];
    const interp = interpolateSnapshots(badFrom, goodTo, 0.5);
    expect(Number.isFinite(interp.players[0].position[0])).toBe(true);
    const q = slerpQuat([Number.NaN, 0, 0, 1], [0, 0, 0, 1], 0.5);
    expect(q.every((v) => Number.isFinite(v))).toBe(true);
  });

  it('sanitizes WASM prediction NaN drift and bounds reconnect exponential backoff', () => {
    expect(
      sanitizePredictedFrame({
        x: Number.NaN,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        look_yaw: 0,
        stamina: 100,
        state: 'idle',
        alpha: 0.5,
        ticksStepped: 1,
      }),
    ).toBeNull();

    const valid = sanitizePredictedFrame({
      x: 1,
      y: 0,
      z: 2,
      vx: 0.5,
      vy: 0,
      vz: 0,
      look_yaw: Number.NaN,
      stamina: 150,
      state: 'running',
      alpha: 0.5,
      ticksStepped: 1,
    });
    expect(valid).not.toBeNull();
    expect(valid!.look_yaw).toBe(0);

    expect(computeReconnectDelayMs(0, 0)).toBe(250);
    expect(computeReconnectDelayMs(1, 250)).toBe(500);
    expect(computeReconnectDelayMs(MAX_RECONNECT_ATTEMPTS, 0)).toBeNull();
    expect(computeReconnectDelayMs(0, 20_000)).toBeNull();
    expect(computeReconnectDelayMs(Number.NaN, 0)).toBeNull();
  });
});

describe('Code Review Regression Fixes — Sprint, Carry, Rising-Edge & Cone Kick', () => {
  it('Shift sprint boosts movement speed smoothly without spamming belly bump or draining 35 stamina', () => {
    const walkEngine = makeArenaEngine('bo', 'miu', 'bouncy_arena', 1);
    const runEngine = makeArenaEngine('bo', 'miu', 'bouncy_arena', 1);
    walkEngine.getState().phase = 'SCRAMBLE';
    runEngine.getState().phase = 'SCRAMBLE';
    const w1 = walkEngine.getState().players.get('p1')!;
    const r1 = runEngine.getState().players.get('p1')!;
    const startX = w1.x;

    for (let i = 0; i < 15; i += 1) {
      walkEngine.setLocalInput({ dx: 1, dy: 0, bump: false, dash: false, slap: false, grab: false, skill: false, emote: 0, mash: false, haunt: false });
      runEngine.setLocalInput({ dx: 1, dy: 0, bump: false, dash: true, slap: false, grab: false, skill: false, emote: 0, mash: false, haunt: false });
      walkEngine.step(1 / 60);
      runEngine.step(1 / 60);
    }

    expect(r1.x - startX).toBeGreaterThan(w1.x - startX);
    expect(r1.actionState).not.toBe('dash');
    expect(r1.stamina).toBeGreaterThan(90);
  });

  it('keeps carrier mobile during Grab -> Carry -> Throw and credits thrower', () => {
    const engine = makeArenaEngine('bo', 'miu', 'bouncy_arena', 1);
    const st = engine.getState();
    st.phase = 'SCRAMBLE';
    const p1 = st.players.get('p1')!;
    const p2 = st.players.get('p2')!;
    p2.x = p1.x + 0.35;
    p2.y = p1.y;
    p2.actionState = 'stunned';
    p2.dizzyUntil = 1.5;

    engine.setLocalInput({ dx: 0, dy: 0, bump: false, slap: false, grab: true, skill: false, emote: 0, mash: false, haunt: false });
    engine.step(1 / 60);

    expect(p1.carriedPlayerId).toBe('p2');
    expect(p1.isBeingCarried).toBe(false);
    expect(p2.isBeingCarried).toBe(true);
    expect(p1.z).toBe(0);
    expect(p2.z).toBeGreaterThan(0.5);

    // Carrier can walk with victim overhead (send input each tick like stepLoop)
    const xBefore = p1.x;
    for (let i = 0; i < 10; i += 1) {
      engine.setLocalInput({ dx: 1, dy: 0, bump: false, slap: false, grab: false, skill: false, emote: 0, mash: false, haunt: false });
      engine.step(1 / 60);
    }
    expect(p1.x).toBeGreaterThan(xBefore);
    expect(p2.x).toBeCloseTo(p1.x, 4);

    // Throw victim and verify hit attribution
    engine.setLocalInput({ dx: 1, dy: 0, bump: false, slap: false, grab: false, throwAction: true, skill: false, emote: 0, mash: false, haunt: false });
    engine.step(1 / 60);
    expect(p1.carriedPlayerId).toBeNull();
    expect(p2.isBeingCarried).toBe(false);
    expect(p2.lastHitById).toBe('p1');
    expect(p2.vx).toBeGreaterThan(2);
  });

  it('fires climb and commandoRoll only once per rising edge when held across 10 ticks', () => {
    const engine = makeArenaEngine('bo', 'miu', 'bouncy_arena', 1);
    const st = engine.getState();
    st.phase = 'SCRAMBLE';
    const p1 = st.players.get('p1')!;

    for (let i = 0; i < 10; i += 1) {
      engine.setLocalInput({ dx: 0, dy: 0, bump: false, slap: false, grab: false, commandoRoll: true, climb: true, skill: false, emote: 0, mash: false, haunt: false });
      engine.step(1 / 60);
    }

    // Should fire once (16 stamina cost for roll, gentle height from single climb) — NOT 10x stamina wipeout
    expect(p1.stamina).toBeGreaterThanOrEqual(84);
    expect(p1.z).toBeLessThan(2.0);
  });

  it('RMB kick lands cone knockback and dizzy on a rival in front', () => {
    const engine = makeArenaEngine('bo', 'miu', 'bouncy_arena', 1);
    const st = engine.getState();
    st.phase = 'SCRAMBLE';
    const p1 = st.players.get('p1')!;
    const p2 = st.players.get('p2')!;
    p1.x = 5.0;
    p1.y = 4.0;
    p1.yaw = 0;
    p2.x = 6.0;
    p2.y = 4.0;

    engine.setLocalInput({ dx: 0, dy: 0, bump: false, slap: false, kick: true, grab: false, skill: false, emote: 0, mash: false, haunt: false });
    engine.step(1 / 60);

    expect(p1.actionState).toBe('kick');
    expect(p2.lastHitById).toBe('p1');
    expect(p2.vx).toBeGreaterThan(2.0);
    expect(p2.dizzyUntil).toBeGreaterThan(0);
  });
});
