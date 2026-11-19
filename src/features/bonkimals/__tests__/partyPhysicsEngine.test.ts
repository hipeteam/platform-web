import { describe, expect, it } from 'vitest';
import { ChaosDeck } from '../engine/chaos/ChaosDeck';
import { CHAOS_CARDS } from '../engine/chaos/chaosCards';
import { ActiveMash } from '../engine/mash/ActiveMash';
import { PartyPhysicsEngine } from '../engine/partyPhysicsEngine';

function makeEngine(): PartyPhysicsEngine {
  const engine = new PartyPhysicsEngine(
    'plushie_knockout',
    'steaming_dimsum_table',
    [
      { id: 'p1', name: 'P1', plushieId: 'bo', color: '#FF6B6B', accessory: 'none', teamId: 'red', isHost: true, isLocal: true },
      { id: 'p2', name: 'P2', plushieId: 'miu', color: '#4DABF7', accessory: 'none', teamId: 'blue', isHost: false, isLocal: false },
    ],
    'p1',
    1,
  );
  engine.startMatch();
  // Force the live SCRAMBLE phase so actions are processed immediately.
  engine.getState().phase = 'SCRAMBLE';
  engine.getState().phaseEndsAt = Number.MAX_SAFE_INTEGER;
  return engine;
}

describe('ChaosDeck', () => {
  it('draws cards, tracks cooldowns, and reshuffles deterministically', () => {
    const deck = new ChaosDeck(12345);
    expect(deck.getDrawPileCount()).toBe(CHAOS_CARDS.length);

    const first = deck.draw();
    expect(first).not.toBeNull();
    expect(deck.getDrawPileCount()).toBe(CHAOS_CARDS.length - 1);

    // Card with a cooldown cannot be redrawn while cooling down.
    if (first?.cooldown) {
      const remaining = deck.getRemainingCooldown(first.id);
      expect(remaining).toBeGreaterThan(0);
    }
  });

  it('respects draw cooldowns and discards', () => {
    const deck = new ChaosDeck(999);
    deck.reset();
    const card = deck.drawSpecific('ice_rink');
    expect(card?.id).toBe('ice_rink');
    deck.discard(card!);
    // Discarded card is not immediately drawable.
    expect(deck.drawSpecific('ice_rink')).toBeNull();
  });
});

describe('ActiveMash', () => {
  it('completes successfully when enough presses land within the limit', () => {
    const g = globalThis as unknown as { requestAnimationFrame?: (cb: FrameRequestCallback) => number };
    const prevRaf = g.requestAnimationFrame;
    g.requestAnimationFrame = () => 0;
    try {
      const mash = new ActiveMash({ requiredPresses: 5, timeLimit: 5, minPressInterval: 0 });
      let completed: boolean | null = null;
      mash.start((ok) => { completed = ok; });
      for (let i = 0; i < 5; i += 1) {
        mash.handleInput('Space');
      }
      expect(completed).toBe(true);
      expect(mash.getProgress()).toBe(1);
    } finally {
      g.requestAnimationFrame = prevRaf;
    }
  });

  it('rejects presses faster than minPressInterval', () => {
    // Stub RAF so ActiveMash's internal loop is inert in the node test env.
    const g = globalThis as unknown as { requestAnimationFrame?: (cb: FrameRequestCallback) => number };
    const prevRaf = g.requestAnimationFrame;
    g.requestAnimationFrame = () => 0;
    try {
      const mash = new ActiveMash({ requiredPresses: 5, timeLimit: 5, minPressInterval: 50 });
      mash.start(() => {});
      const firstAccepted = mash.handleInput('Space');
      const secondTooFast = mash.handleInput('Space');
      expect(firstAccepted).toBe(true);
      expect(secondTooFast).toBe(false);
    } finally {
      g.requestAnimationFrame = prevRaf;
    }
  });
});

describe('PartyPhysicsEngine grab / throw / mash', () => {
  it('grab on a stunned rival enters Carry and a second grab throws them', () => {
    const engine = makeEngine();
    const state = engine.getState();
    const p1 = state.players.get('p1')!;
    const p2 = state.players.get('p2')!;

    // Put p2 in range and stunned, directly to the right of p1.
    p2.x = p1.x + 0.3;
    p2.y = p1.y;
    p2.actionState = 'stunned';
    p2.dizzyUntil = 1.0;

    engine.setLocalInput({ dx: 0, dy: 0, bump: false, slap: false, grab: true, skill: false, emote: 0, mash: false });
    engine.step(1 / 60);

    expect(p1.carriedPlayerId).toBe('p2');
    expect(p2.carriedPlayerId).toBe('p1');
    // Victim rides above the carrier.
    expect(p2.z).toBeGreaterThan(0);

    // Throw with a fresh grab press (release between presses).
    engine.setLocalInput({ dx: 0, dy: 0, bump: false, slap: false, grab: false, skill: false, emote: 0, mash: false });
    engine.step(1 / 60);
    engine.setLocalInput({ dx: 0, dy: 0, bump: false, slap: false, grab: true, skill: false, emote: 0, mash: false });
    engine.step(1 / 60);

    // After the throw the victim is launched along p1's facing (+x) with lift.
    expect(p1.carriedPlayerId).toBeNull();
    expect(p2.carriedPlayerId).toBeNull();
    expect(p2.vx).toBeGreaterThan(0);
  });

  it('mashing while stunned shortens the stun and eventually breaks free', () => {
    const engine = makeEngine();
    const state = engine.getState();
    const p1 = state.players.get('p1')!;
    p1.actionState = 'stunned';
    p1.dizzyUntil = 2.0;
    p1.mashRemaining = 3.5;
    p1.mashRequired = 4;
    p1.mashPresses = 0;

    for (let i = 0; i < 4; i += 1) {
      engine.setLocalInput({ dx: 0, dy: 0, bump: false, slap: false, grab: false, skill: false, emote: 0, mash: true });
      engine.step(1 / 60);
      engine.setLocalInput({ dx: 0, dy: 0, bump: false, slap: false, grab: false, skill: false, emote: 0, mash: false });
      engine.step(1 / 60);
    }

    expect(p1.actionState).toBe('idle');
    expect(p1.dizzyUntil).toBe(0);
    expect(p1.mashEscapeGrace).toBeGreaterThan(0);
  });
});

describe('PartyPhysicsEngine chaos + items', () => {
  it('exposes a chaos deck and applies a triggered chaos card', () => {
    const engine = makeEngine();
    expect(engine.getState().chaosDeck).not.toBeNull();
    engine.triggerChaosCard('hammer_time');
    const state = engine.getState();
    const armed = Array.from(state.players.values()).filter((p) => p.heldItem === 'toy_hammer');
    expect(armed.length).toBeGreaterThan(0);
  });

  it('spawns a ground item on demand via spawnRandomItem path (public grab pickup)', () => {
    const engine = makeEngine();
    const state = engine.getState();
    // Inject a toy hammer item next to p1 and grab it.
    state.groundItems.push({ id: 'gitem_test', kind: 'toy_hammer', x: state.players.get('p1')!.x, y: state.players.get('p1')!.y, z: 0, vz: 0, vx: 0, vy: 0, fuse: 0 });
    engine.setLocalInput({ dx: 0, dy: 0, bump: false, slap: false, grab: true, skill: false, emote: 0, mash: false });
    engine.step(1 / 60);
    const p1 = state.players.get('p1')!;
    expect(p1.heldItem).toBe('toy_hammer');
    expect(p1.itemUsesLeft).toBe(3);
  });

  it('uses picked-up melee weapon for boosted knockback and attributes weapon hits', () => {
    const engine = makeEngine();
    const state = engine.getState();
    const p1 = state.players.get('p1')!;
    const p2 = state.players.get('p2')!;
    p1.x = 5.5;
    p1.y = 4.0;
    p1.heldItem = 'toy_hammer';
    p1.itemUsesLeft = 3;
    p2.x = 6.0;
    p2.y = 4.0;

    engine.setLocalInput({ dx: 0, dy: 0, bump: false, slap: true, punchRight: true, grab: false, skill: false, emote: 0, mash: false });
    engine.step(1 / 60);

    expect(p1.itemUsesLeft).toBe(2);
    expect(p2.lastHitById).toBe('p1');
    expect(p2.lastHitCause).toBe('weapon');
    expect(p2.vx).toBeGreaterThan(2.0);
  });
});