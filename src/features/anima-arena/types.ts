export type ElementType = "fire" | "water" | "earth" | "lightning" | "ice" | "nature" | "dark" | "light" | "wood" | "metal";
export type CombatRole = "attacker" | "tank" | "assassin" | "support" | "controller" | "speedster" | "disruptor";

export interface PetSkill {
  id: string;
  name: string;
  type: string;
  power?: number;
  multiplier?: number;
  energyCost?: number;
  energy_cost?: number;
  cooldownTurns?: number;
  desc?: string;
  healPercent?: number;
  category?: string;
  healTarget?: string;
  effectType?: string;
}

export interface StarterSpecies {
  id: string;
  name: string;
  title: string;
  description: string;
  element: ElementType;
  role: CombatRole;
  is_starter: boolean;
  base_hp: number;
  base_atk: number;
  base_def: number;
  base_spd: number;
  skills: PetSkill[];
  evolution_line: string[];
}

export interface Creature {
  id: string;
  species_id: string;
  name: string;
  title: string;
  nickname: string;
  element: ElementType;
  role: CombatRole;
  level: number;
  xp: number;
  evolution_tier: number;
  evolution_line: string[];
  max_hp: number;
  current_hp: number;
  attack: number;
  defense: number;
  speed: number;
  bond: number;
  stars?: number;
  is_shiny?: boolean;
  equipped_rune?: string;
  is_in_team: boolean;
  skills: PetSkill[];
}

export type ConnectionStatus =
  | "DISCONNECTED"
  | "WAKING_UP"
  | "CONNECTING"
  | "CONNECTED"
  | "RECONNECTING"
  | "OFFLINE";

export interface PvpRatingChange {
  playerId: string;
  guestId?: string;
  previousRating: number;
  newRating: number;
  delta: number;
  wins?: number;
  losses?: number;
  streak?: number;
}

export interface PvpMatchResult {
  matchId: string;
  roomId: string;
  status: "FINISHED" | "ANNULLED" | "DRAW";
  winnerId?: string;
  loserId?: string;
  turnsTotal: number;
  ratingChanges: PvpRatingChange[];
  rewards: { playerId: string; gold: number; exp: number }[];
  annulmentReason?: string;
  settledAt: string;
}

export interface TurnCombatEvent {
  actorId: string;
  actorPetId?: string;
  skillId: string;
  actionType?: "attack" | "heal" | "support";
  targetPetId?: string;
  damageDealt: number;
  healAmount?: number;
  elementMultiplier?: number;
  targetHpRemaining: number;
  isCrit: boolean;
}

export interface PvpDuelState {
  roomId: string;
  ticket: string;
  currentTurn: number;
  turnDeadline: string;
  myPlayerId: string;
  opponentPlayerId: string;
  opponentRating: number;
  myPet: Creature;
  opponentPet: {
    petId: string;
    speciesId?: string;
    name: string;
    element: string;
    maxHp: number;
    currentHp: number;
    atk: number;
    def: number;
    spd: number;
    skills?: Array<{ id: string; name?: string; power?: number }>;
    formationSlot?: number;
    level?: number;
    stars?: number;
  };
  myTeam?: Creature[];
  opponentTeam?: Array<{
    petId: string;
    speciesId?: string;
    name: string;
    element: string;
    maxHp: number;
    currentHp: number;
    atk: number;
    def: number;
    spd: number;
    skills?: Array<{ id: string; name?: string; power?: number }>;
    formationSlot?: number;
    level?: number;
    stars?: number;
  }>;
  myActionSubmitted: boolean;
  recentEvents: TurnCombatEvent[];
  combatLogs: string[];
  isFinished: boolean;
  result?: PvpMatchResult;
  opponentDisconnected: boolean;
  disconnectGraceSeconds: number;
}
