import { describe, expect, it } from 'vitest';
import type { Creature, PvpDuelState, TurnCombatEvent } from '../types';
import {
  MAX_PVP_SQUAD_SIZE,
  buildActionSubmitPayload,
  buildSquadPayload,
  normalizeServerSkill,
  resolveAuthoritativeTeamsFromTurn,
  sanitizePvpStageId,
  serverFighterToCreature,
  serverFighterToOpponentUnit,
  toCanonicalPvpSpeciesId,
} from './pvpProtocol';

function makeCreature(overrides: Partial<Creature> & { id: string }): Creature {
  return {
    species_id: 'pyro_cub',
    name: 'Test Beast',
    title: 'Test Beast',
    nickname: 'Test Beast',
    element: 'fire',
    role: 'attacker',
    level: 10,
    xp: 0,
    evolution_tier: 1,
    evolution_line: ['Test Beast'],
    max_hp: 600,
    current_hp: 600,
    attack: 110,
    defense: 55,
    speed: 95,
    bond: 10,
    stars: 3,
    is_in_team: true,
    skills: [
      { id: 'basic', name: 'Đòn Thường', type: 'basic', power: 45, energyCost: 0 },
      { id: 'flame_burst', name: 'Bùng Cháy', type: 'fire', power: 90, energyCost: 1 },
      {
        id: 'solar_heal',
        name: 'Hồi Sinh',
        type: 'heal',
        power: 0,
        energyCost: 1,
        healPercent: 25,
        category: 'status',
      },
    ],
    ...overrides,
  };
}

describe('pvpProtocol (3v3/4v4 Server-Authoritative Sync)', () => {
  it('maps catalog species onto the 15 canonical backend species IDs', () => {
    expect(toCanonicalPvpSpeciesId('ember_wolf', 'fire', 'attacker')).toBe('ember_wolf');
    expect(toCanonicalPvpSpeciesId('iron_beetle', 'earth', 'controller')).toBe('iron_beetle');
    expect(toCanonicalPvpSpeciesId('pyro_cub', 'fire', 'attacker')).toBe('ember_wolf');
    expect(toCanonicalPvpSpeciesId('stone_colossus', 'earth', 'tank')).toBe('moss_golem');
    expect(toCanonicalPvpSpeciesId('geo_warden', 'earth', 'controller')).toBe('iron_beetle');
    expect(toCanonicalPvpSpeciesId('tide_guardian', 'water', 'tank')).toBe('coral_leviathan');
    expect(toCanonicalPvpSpeciesId('reef_striker', 'water', 'attacker')).toBe('abyss_shark');
    expect(toCanonicalPvpSpeciesId('dawn_healer', 'light', 'support')).toBe('lunar_stag');
    expect(toCanonicalPvpSpeciesId('thorn_binder', 'nature', 'controller')).toBe('venom_spider');
    expect(toCanonicalPvpSpeciesId('umbra_stalker', 'dark', 'assassin')).toBe('shadow_abyss_tiger');
  });

  it('caps squad payload strictly at 4 fighters and preserves fallback when empty', () => {
    const sixPets = Array.from({ length: 6 }, (_, idx) =>
      makeCreature({
        id: `pet_${idx + 1}`,
        species_id: idx === 0 ? 'ember_wolf' : `custom_${idx}`,
        name: `Beast ${idx + 1}`,
        element: idx % 2 === 0 ? 'fire' : 'water',
        role: idx % 2 === 0 ? 'attacker' : 'tank',
      }),
    );

    const squad = buildSquadPayload(sixPets, sixPets[0]);
    expect(squad).toHaveLength(MAX_PVP_SQUAD_SIZE);
    expect(squad.map((p) => p.petId)).toEqual(['pet_1', 'pet_2', 'pet_3', 'pet_4']);
    expect(squad[0].speciesId).toBe('ember_wolf');
    expect(squad[1].speciesId).toBe('coral_leviathan');

    const fallbackSquad = buildSquadPayload([], sixPets[0]);
    expect(fallbackSquad).toHaveLength(1);
    expect(fallbackSquad[0].petId).toBe('pet_1');
  });

  it('normalizes snake_case server skills and clamps server fighter HP', () => {
    const skill = normalizeServerSkill({
      id: 'aegis_wave',
      name: 'Khiên Thủy Triều',
      type: 'water',
      power: 0,
      heal_percent: 18,
      shield_percent: 25,
      is_aoe: true,
      cd: 3,
    });

    expect(skill.healPercent).toBe(18);
    expect(skill.shieldPercent).toBe(25);
    expect(skill.isAoe).toBe(true);
    expect(skill.cooldownTurns).toBe(3);
    expect(skill.category).toBe('status');

    const fighter = serverFighterToCreature(
      {
        petId: 'srv_1',
        speciesId: 'coral_leviathan',
        name: 'Giao Long Biển',
        element: 'water',
        role: 'tank',
        level: 15,
        maxHp: 900,
        currentHp: 1200,
        atk: 105,
        def: 85,
        spd: 72,
        skills: [skill],
      },
      0,
    );
    expect(fighter.current_hp).toBe(900);
    expect(fighter.max_hp).toBe(900);
    expect(fighter.skills[0].shieldPercent).toBe(25);
  });

  it('builds ACTION_SUBMIT with exact skillId, targetIndex, and targetGuestId for enemies and allies', () => {
    const myTeam = [
      makeCreature({ id: 'my_1', name: 'Sói Hỏa' }),
      makeCreature({ id: 'my_2', name: 'Rùa Băng', element: 'ice' }),
      makeCreature({ id: 'my_3', name: 'Ưng Lôi', element: 'lightning' }),
      makeCreature({ id: 'my_4', name: 'Hươu Quang', element: 'light' }),
    ];
    const oppTeam = [0, 1, 2, 3].map((idx) =>
      serverFighterToOpponentUnit(
        {
          petId: `opp_${idx + 1}`,
          speciesId: 'frost_serpent',
          name: `Enemy ${idx + 1}`,
          element: 'water',
          maxHp: 700,
          currentHp: 700,
        },
        idx,
      ),
    );

    const duelState: PvpDuelState = {
      roomId: 'room_4v4',
      ticket: 'tkt_1',
      stageId: sanitizePvpStageId('volcano'),
      currentTurn: 2,
      turnDeadline: new Date().toISOString(),
      myPlayerId: 'sess_me',
      opponentPlayerId: 'opp_sess',
      opponentGuestId: 'guest_opp_real',
      opponentRating: 1250,
      myPet: myTeam[0],
      opponentPet: oppTeam[0],
      myTeam,
      opponentTeam: oppTeam,
      myActionSubmitted: false,
      recentEvents: [],
      combatLogs: [],
      isFinished: false,
      opponentDisconnected: false,
      disconnectGraceSeconds: 30,
    };

    const atkEnvelope = buildActionSubmitPayload({
      pvpState: duelState,
      sessionId: 'sess_me',
      guestId: 'guest_me_real',
      skillId: 'flame_burst',
      targetId: 'opp_3',
    });
    expect(atkEnvelope).toMatchObject({
      type: 'ACTION_SUBMIT',
      roomId: 'room_4v4',
      turnId: 2,
      skillId: 'flame_burst',
      targetId: 'opp_3',
      targetIndex: 2,
      targetGuestId: 'guest_opp_real',
    });

    const healEnvelope = buildActionSubmitPayload({
      pvpState: duelState,
      sessionId: 'sess_me',
      guestId: 'guest_me_real',
      skillId: 'solar_heal',
      targetId: 'my_4',
    });
    expect(healEnvelope).toMatchObject({
      type: 'ACTION_SUBMIT',
      skillId: 'solar_heal',
      targetId: 'my_4',
      targetIndex: 3,
      targetGuestId: 'guest_me_real',
    });
  });

  it('reconciles authoritative teams: { a, b } regardless of side order without client HP overrides', () => {
    const myTeam = [
      makeCreature({ id: 'my_1', max_hp: 600, current_hp: 600 }),
      makeCreature({ id: 'my_2', max_hp: 600, current_hp: 600 }),
    ];
    const oppTeam = [
      serverFighterToOpponentUnit({ petId: 'opp_1', maxHp: 700, currentHp: 700 }, 0),
      serverFighterToOpponentUnit({ petId: 'opp_2', maxHp: 700, currentHp: 700 }, 1),
    ];
    const prev: PvpDuelState = {
      roomId: 'room_auth',
      ticket: 'tkt',
      stageId: 'ocean',
      currentTurn: 1,
      turnDeadline: new Date().toISOString(),
      myPlayerId: 'sess_b',
      opponentPlayerId: 'sess_a',
      opponentGuestId: 'guest_a',
      opponentRating: 1100,
      myPet: myTeam[0],
      opponentPet: oppTeam[0],
      myTeam,
      opponentTeam: oppTeam,
      myActionSubmitted: true,
      recentEvents: [],
      combatLogs: [],
      isFinished: false,
      opponentDisconnected: false,
      disconnectGraceSeconds: 30,
    };

    const events: TurnCombatEvent[] = [
      {
        actorId: 'sess_a',
        actorPetId: 'opp_1',
        skillId: 'basic',
        targetPetId: 'my_1',
        damageDealt: 600,
        isCrit: true,
        targetHpRemaining: 0,
      },
    ];

    // Server sends caller's team inside `teams.b` and opponent inside `teams.a`
    const reconciled = resolveAuthoritativeTeamsFromTurn({
      prev,
      teams: {
        a: [
          { petId: 'opp_1', speciesId: 'coral_leviathan', name: 'Opp 1', maxHp: 700, currentHp: 420 },
          { petId: 'opp_2', speciesId: 'abyss_shark', name: 'Opp 2', maxHp: 700, currentHp: 700 },
        ],
        b: [
          { petId: 'my_1', speciesId: 'ember_wolf', name: 'My 1', maxHp: 600, currentHp: 0 },
          { petId: 'my_2', speciesId: 'storm_hawk', name: 'My 2', maxHp: 600, currentHp: 515 },
        ],
      },
      events,
      sessionId: 'sess_b',
      guestId: 'guest_b',
    });

    expect(reconciled.myTeam.map((p) => p.current_hp)).toEqual([0, 515]);
    expect(reconciled.myPet.id).toBe('my_2');
    expect(reconciled.opponentTeam.map((p) => p.currentHp)).toEqual([420, 700]);
    expect(reconciled.opponentPet.petId).toBe('opp_1');
  });
});
