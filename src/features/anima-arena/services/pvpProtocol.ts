import type {
  CombatRole,
  Creature,
  ElementType,
  PetSkill,
  PvpDuelState,
  PvpOpponentUnit,
  TurnCombatEvent,
} from '../types';
import type { PvpChallengePet } from './pvpLobbyService';

export const MAX_PVP_SQUAD_SIZE = 4;
export const DEFAULT_PVP_STAGE_ID = 'arena';
export const DEFAULT_PVP_TURN_SECONDS = 15;

export interface PvpArenaStageOption {
  id: string;
  label: string;
  desc: string;
}

export const PVP_ARENA_STAGES: readonly PvpArenaStageOption[] = [
  { id: 'arena', label: 'Đấu Trường Chuẩn', desc: 'Cân bằng mọi nguyên tố' },
  { id: 'volcano', label: 'Hỏa Sơn', desc: 'Hỏa/Thổ +15% ST · Băng/Mộc -10%' },
  { id: 'ocean', label: 'Thủy Cung', desc: 'Thủy/Băng +15% ST · Hỏa -10%' },
  { id: 'forest', label: 'Rừng Cổ Thụ', desc: 'Mộc/Thổ +15% ST · Hồi máu +15%' },
  { id: 'sky_island', label: 'Đảo Thiên Lôi', desc: 'Lôi +15% ST & +10 Tốc · Thổ -10%' },
  { id: 'void', label: 'Hư Không', desc: 'Ám/Quang +15% ST · +8% Chí mạng' },
] as const;

export const CANONICAL_PVP_SPECIES_IDS = [
  'ember_wolf',
  'moss_golem',
  'storm_hawk',
  'frost_serpent',
  'bloom_guardian',
  'shadow_abyss_tiger',
  'flame_drake',
  'coral_leviathan',
  'crystal_rhino',
  'thunder_panther',
  'lunar_stag',
  'iron_beetle',
  'venom_spider',
  'abyss_shark',
  'phoenix_wisp',
] as const;

const CANONICAL_SPECIES_SET = new Set<string>(CANONICAL_PVP_SPECIES_IDS);

/**
 * Maps a client catalog species ID (or element + role pair) onto one of the 15
 * canonical species IDs enforced by `games/anima-arena/src/species.rs`.
 */
export function toCanonicalPvpSpeciesId(
  speciesId: string | undefined,
  element?: string,
  role?: string,
): string {
  const normId = (speciesId || '').trim().toLowerCase();
  if (CANONICAL_SPECIES_SET.has(normId)) {
    return normId;
  }

  const normElem = (element || '').trim().toLowerCase();
  const normRole = (role || '').trim().toLowerCase();

  switch (normElem) {
    case 'fire':
      return 'ember_wolf';
    case 'earth':
      return normRole === 'controller' || normRole === 'control' ? 'iron_beetle' : 'moss_golem';
    case 'lightning':
    case 'wind':
      return 'storm_hawk';
    case 'ice':
      return 'frost_serpent';
    case 'water':
      if (normRole === 'tank') return 'coral_leviathan';
      if (normRole === 'attacker' || normRole === 'fighter' || normRole === 'ranged' || normRole === 'assassin') {
        return 'abyss_shark';
      }
      return 'frost_serpent';
    case 'nature':
    case 'wood':
      return normRole === 'controller' || normRole === 'control' ? 'venom_spider' : 'bloom_guardian';
    case 'dark':
      return 'shadow_abyss_tiger';
    case 'light':
      return normRole === 'support' ? 'lunar_stag' : 'phoenix_wisp';
    default:
      return 'ember_wolf';
  }
}

export function sanitizePvpStageId(stageId?: string): string {
  const trimmed = (stageId || '').trim();
  return trimmed ? trimmed.slice(0, 48) : DEFAULT_PVP_STAGE_ID;
}

export function getPvpStageLabel(stageId?: string): string {
  const norm = sanitizePvpStageId(stageId).toLowerCase();
  return PVP_ARENA_STAGES.find((s) => s.id === norm)?.label || norm;
}

function normalizeElement(raw: unknown): ElementType {
  const value = String(raw || 'fire').trim().toLowerCase();
  const valid: readonly ElementType[] = [
    'fire',
    'water',
    'earth',
    'lightning',
    'ice',
    'nature',
    'dark',
    'light',
    'wood',
    'metal',
  ];
  return (valid as readonly string[]).includes(value) ? (value as ElementType) : 'fire';
}

function normalizeRole(raw: unknown): CombatRole {
  const value = String(raw || 'attacker').trim().toLowerCase();
  const valid: readonly CombatRole[] = [
    'attacker',
    'tank',
    'assassin',
    'support',
    'controller',
    'speedster',
    'disruptor',
  ];
  return (valid as readonly string[]).includes(value) ? (value as CombatRole) : 'attacker';
}

/**
 * Normalizes a server-issued `SkillSpec` (snake_case from `species.rs`) into
 * the frontend `PetSkill` structure.
 */
export function normalizeServerSkill(raw: unknown): PetSkill {
  const record = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const id = String(record.id || 'basic');
  const name = String(record.name || id);
  const type = String(record.type || 'basic');
  const power = Number(record.power ?? 0);
  const healPercent = Number(record.healPercent ?? record.heal_percent ?? 0);
  const shieldPercent = Number(record.shieldPercent ?? record.shield_percent ?? 0);
  const isAoe = Boolean(record.isAoe ?? record.is_aoe ?? false);
  const cooldownTurns = Number(record.cooldownTurns ?? record.cd ?? 0);
  const isSupport = healPercent > 0 || shieldPercent > 0 || (power === 0 && id !== 'basic');

  return {
    id,
    name,
    type,
    power,
    cooldownTurns,
    healPercent,
    shieldPercent,
    isAoe,
    category: isSupport ? 'status' : 'physical',
    desc: typeof record.desc === 'string' ? record.desc : undefined,
  };
}

/**
 * Converts a local `Creature` into a canonical squad entry sent to `ws.rs`.
 * Client stats are only fallback hints for local offline modes; `ws.rs` resolves
 * authoritative stats/skills server-side from `species.rs` or PostgreSQL.
 */
export function creatureToSquadMember(
  pet: Creature & { formationSlot?: number },
): PvpChallengePet {
  const canonicalSpecies = toCanonicalPvpSpeciesId(pet.species_id, pet.element, pet.role);
  return {
    petId: pet.id,
    speciesId: canonicalSpecies,
    name: pet.nickname || pet.name,
    level: pet.level,
    stars: pet.stars || 1,
    bond: pet.bond,
    isShiny: Boolean(pet.is_shiny),
    equippedRune: pet.equipped_rune,
    element: pet.element,
    maxHp: pet.max_hp,
    currentHp: pet.current_hp,
    atk: pet.attack,
    def: pet.defense,
    spd: pet.speed,
    formationSlot: pet.formationSlot,
    skills: pet.skills?.map((skill) => ({
      id: skill.id,
      name: skill.name,
      power: skill.power,
      energyCost: skill.energyCost,
    })),
  };
}

/**
 * Builds a squad payload capped strictly at `MAX_PVP_SQUAD_SIZE` (4) creatures
 * with canonical backend species IDs.
 */
export function buildSquadPayload(
  team: Array<Creature & { formationSlot?: number }>,
  fallbackPet: Creature & { formationSlot?: number },
): PvpChallengePet[] {
  const source = team.length > 0 ? team : [fallbackPet];
  return source.slice(0, MAX_PVP_SQUAD_SIZE).map(creatureToSquadMember);
}

/**
 * Hydrates a frontend `Creature` strictly from a server-authoritative `Fighter` payload.
 */
export function serverFighterToCreature(
  raw: Record<string, unknown>,
  idx: number,
): Creature & { formationSlot?: number } {
  const speciesId = String(raw.speciesId || raw.species_id || 'ember_wolf');
  const name = String(raw.name || speciesId || `Linh thú ${idx + 1}`);
  const maxHp = Math.max(1, Number(raw.maxHp ?? raw.max_hp ?? 520));
  const currentHp = Math.max(0, Math.min(maxHp, Number(raw.currentHp ?? raw.current_hp ?? maxHp)));
  const rawSkills = Array.isArray(raw.skills) ? raw.skills : [];
  const skills =
    rawSkills.length > 0
      ? rawSkills.map(normalizeServerSkill)
      : [normalizeServerSkill({ id: 'basic', name: 'Đòn Cơ Bản', type: 'basic', power: 45 })];

  return {
    id: String(raw.petId || raw.id || `pvp_pet_${idx}`),
    species_id: speciesId,
    name,
    title: name,
    nickname: name,
    element: normalizeElement(raw.element),
    role: normalizeRole(raw.role),
    level: Math.max(1, Number(raw.level ?? 1)),
    xp: 0,
    evolution_tier: 1,
    evolution_line: [name],
    max_hp: maxHp,
    current_hp: currentHp,
    attack: Math.max(1, Number(raw.atk ?? raw.attack ?? 90)),
    defense: Math.max(0, Number(raw.def ?? raw.defense ?? 48)),
    speed: Math.max(1, Number(raw.spd ?? raw.speed ?? 75)),
    bond: 0,
    stars: Number(raw.stars ?? 1),
    is_in_team: true,
    formationSlot: typeof raw.formationSlot === 'number' ? raw.formationSlot : idx,
    skills,
  };
}

/**
 * Hydrates an opponent `PvpOpponentUnit` strictly from a server-authoritative `Fighter` payload.
 */
export function serverFighterToOpponentUnit(
  raw: Record<string, unknown>,
  idx: number,
): PvpOpponentUnit {
  const maxHp = Math.max(1, Number(raw.maxHp ?? raw.max_hp ?? 520));
  const currentHp = Math.max(0, Math.min(maxHp, Number(raw.currentHp ?? raw.current_hp ?? maxHp)));
  const rawSkills = Array.isArray(raw.skills) ? raw.skills : [];

  return {
    petId: String(raw.petId || raw.id || `opp_pet_${idx}`),
    speciesId: String(raw.speciesId || raw.species_id || 'ember_wolf'),
    name: String(raw.name || 'Linh thú đối thủ'),
    element: String(raw.element || 'fire').toLowerCase(),
    role: typeof raw.role === 'string' ? raw.role.toLowerCase() : undefined,
    maxHp,
    currentHp,
    atk: Number(raw.atk ?? raw.attack ?? 90),
    def: Number(raw.def ?? raw.defense ?? 48),
    spd: Number(raw.spd ?? raw.speed ?? 75),
    skills: rawSkills.length > 0 ? rawSkills.map(normalizeServerSkill) : undefined,
    formationSlot: typeof raw.formationSlot === 'number' ? raw.formationSlot : idx,
    level: Number(raw.level ?? 1),
    stars: Number(raw.stars ?? 1),
  };
}

export function isSupportSkillInUnit(unit: Creature, skillId: string): boolean {
  const skill = unit.skills.find((s) => s.id === skillId);
  if (!skill) return false;
  return Boolean(
    (skill.healPercent && skill.healPercent > 0) ||
      (skill.shieldPercent && skill.shieldPercent > 0) ||
      skill.category === 'status' ||
      skill.effectType === 'heal' ||
      skill.power === 0,
  );
}

export interface ActionSubmitEnvelope {
  protocol: 'v1';
  type: 'ACTION_SUBMIT';
  roomId: string;
  turnId: number;
  sessionId: string;
  petInstanceId: string;
  skillId: string;
  targetId: string;
  targetIndex: number;
  targetGuestId: string;
}

/**
 * Builds an authoritative `ACTION_SUBMIT` message including `skillId`, `targetId`,
 * `targetIndex` (0-based squad slot), and `targetGuestId` for `ws.rs`.
 */
export function buildActionSubmitPayload(params: {
  pvpState: PvpDuelState;
  sessionId: string;
  guestId: string;
  skillId: string;
  targetId?: string;
}): ActionSubmitEnvelope {
  const { pvpState, sessionId, guestId, skillId, targetId } = params;
  const myTeam = pvpState.myTeam && pvpState.myTeam.length > 0 ? pvpState.myTeam : [pvpState.myPet];
  const oppTeam =
    pvpState.opponentTeam && pvpState.opponentTeam.length > 0
      ? pvpState.opponentTeam
      : [pvpState.opponentPet];

  const isSupport = isSupportSkillInUnit(pvpState.myPet, skillId);
  const allyMatchIdx = targetId ? myTeam.findIndex((p) => p.id === targetId) : -1;
  const oppMatchIdx = targetId ? oppTeam.findIndex((p) => p.petId === targetId) : -1;

  if (isSupport || (allyMatchIdx >= 0 && oppMatchIdx < 0)) {
    const resolvedIdx =
      allyMatchIdx >= 0
        ? allyMatchIdx
        : Math.max(
            0,
            myTeam.findIndex((p) => p.current_hp > 0),
          );
    const ally = myTeam[resolvedIdx] || pvpState.myPet;
    return {
      protocol: 'v1',
      type: 'ACTION_SUBMIT',
      roomId: pvpState.roomId,
      turnId: pvpState.currentTurn,
      sessionId,
      petInstanceId: pvpState.myPet.id,
      skillId,
      targetId: ally.id,
      targetIndex: resolvedIdx,
      targetGuestId: guestId || sessionId,
    };
  }

  const resolvedOppIdx =
    oppMatchIdx >= 0
      ? oppMatchIdx
      : Math.max(
          0,
          oppTeam.findIndex((p) => p.currentHp > 0),
        );
  const enemy = oppTeam[resolvedOppIdx] || pvpState.opponentPet;

  return {
    protocol: 'v1',
    type: 'ACTION_SUBMIT',
    roomId: pvpState.roomId,
    turnId: pvpState.currentTurn,
    sessionId,
    petInstanceId: pvpState.myPet.id,
    skillId,
    targetId: enemy.petId,
    targetIndex: resolvedOppIdx,
    targetGuestId: pvpState.opponentGuestId || pvpState.opponentPlayerId,
  };
}

/**
 * Reconciles `PVP_TURN_RESOLVED` `teams: { a, b }` (or fallback `events`) against the
 * current duel state so server-computed HP, shields, and surviving fighters are authoritative.
 */
export function resolveAuthoritativeTeamsFromTurn(params: {
  prev: PvpDuelState;
  teams?: { a?: Array<Record<string, unknown>>; b?: Array<Record<string, unknown>> };
  events: TurnCombatEvent[];
  sessionId: string;
  guestId: string;
}): {
  myTeam: Creature[];
  opponentTeam: PvpOpponentUnit[];
  myPet: Creature;
  opponentPet: PvpOpponentUnit;
} {
  const { prev, teams, events, sessionId, guestId } = params;
  const prevMyTeam = prev.myTeam && prev.myTeam.length > 0 ? prev.myTeam : [prev.myPet];
  const prevOppTeam =
    prev.opponentTeam && prev.opponentTeam.length > 0 ? prev.opponentTeam : [prev.opponentPet];

  if (teams && Array.isArray(teams.a) && Array.isArray(teams.b)) {
    const myPetIds = new Set(prevMyTeam.map((p) => p.id));
    const oppPetIds = new Set(prevOppTeam.map((p) => p.petId));

    const aHasMine = teams.a.some((f) => myPetIds.has(String(f.petId || f.id || '')));
    const bHasMine = teams.b.some((f) => myPetIds.has(String(f.petId || f.id || '')));
    const aHasOpp = teams.a.some((f) => oppPetIds.has(String(f.petId || f.id || '')));
    const bHasOpp = teams.b.some((f) => oppPetIds.has(String(f.petId || f.id || '')));

    let myRaw: Array<Record<string, unknown>> | null = null;
    let oppRaw: Array<Record<string, unknown>> | null = null;

    if ((aHasMine && !bHasMine) || (bHasOpp && !aHasOpp)) {
      myRaw = teams.a;
      oppRaw = teams.b;
    } else if ((bHasMine && !aHasMine) || (aHasOpp && !bHasOpp)) {
      myRaw = teams.b;
      oppRaw = teams.a;
    }

    if (myRaw && oppRaw) {
      const myTeam = myRaw.map((item, idx) => serverFighterToCreature(item, idx));
      const opponentTeam = oppRaw.map((item, idx) => serverFighterToOpponentUnit(item, idx));
      const myPet = myTeam.find((p) => p.current_hp > 0) ?? myTeam[0] ?? prev.myPet;
      const opponentPet =
        opponentTeam.find((p) => p.petId === prev.opponentPet.petId && p.currentHp > 0) ??
        opponentTeam.find((p) => p.currentHp > 0) ??
        opponentTeam[0] ??
        prev.opponentPet;

      return { myTeam, opponentTeam, myPet, opponentPet };
    }
  }

  let updatedMyTeam = [...prevMyTeam];
  let updatedOpponentTeam = [...prevOppTeam];

  for (const ev of events) {
    const isMe = ev.actorId === sessionId || ev.actorId === guestId;
    const isHeal =
      ev.actionType === 'heal' ||
      (typeof ev.healAmount === 'number' && ev.healAmount > 0 && ev.damageDealt === 0);
    const isSupport = ev.actionType === 'support';

    if (isHeal || isSupport) {
      if (isMe) {
        updatedMyTeam = updatedMyTeam.map((pet) =>
          pet.id === ev.targetPetId ? { ...pet, current_hp: ev.targetHpRemaining } : pet,
        );
      } else {
        updatedOpponentTeam = updatedOpponentTeam.map((pet) =>
          pet.petId === ev.targetPetId ? { ...pet, currentHp: ev.targetHpRemaining } : pet,
        );
      }
    } else if (isMe) {
      updatedOpponentTeam = updatedOpponentTeam.map((pet) =>
        pet.petId === ev.targetPetId ? { ...pet, currentHp: ev.targetHpRemaining } : pet,
      );
    } else {
      updatedMyTeam = updatedMyTeam.map((pet) =>
        pet.id === ev.targetPetId ? { ...pet, current_hp: ev.targetHpRemaining } : pet,
      );
    }
  }

  const myPet = updatedMyTeam.find((p) => p.current_hp > 0) ?? updatedMyTeam[0] ?? prev.myPet;
  const opponentPet =
    updatedOpponentTeam.find((p) => p.petId === prev.opponentPet.petId && p.currentHp > 0) ??
    updatedOpponentTeam.find((p) => p.currentHp > 0) ??
    updatedOpponentTeam[0] ??
    prev.opponentPet;

  return {
    myTeam: updatedMyTeam,
    opponentTeam: updatedOpponentTeam,
    myPet,
    opponentPet,
  };
}
