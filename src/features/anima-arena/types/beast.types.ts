// Beast Arena Types & Domain Model v2

export type BeastElement = 'fire' | 'water' | 'nature' | 'lightning' | 'earth' | 'dark' | 'light';

export type BeastRarity = 'R' | 'SR' | 'SSR' | 'UR';

export type BeastRole = 'attacker' | 'tank' | 'assassin' | 'support' | 'control';

export interface BeastSkill {
  id: string;
  name: string;
  element: BeastElement;
  power: number; // 0 to 180 (0 for pure buff/shield status)
  energyCost: number; // 0 (basic generator) to 3 (ultimate)
  category: 'physical' | 'special' | 'status';
  description: string;
  effectType?: 'burn' | 'freeze' | 'stun' | 'barrier' | 'def_break' | 'atk_up' | 'lifesteal';
  effectChance?: number; // 0.0 - 1.0
  effectDuration?: number; // turns
}

export interface PassiveTrait {
  id: string;
  name: string;
  description: string;
}

export interface BeastSpeciesDef {
  id: string;
  pokedexId: number; // mapped to PokeAPI / Showdown
  name: string;
  title: string;
  element: BeastElement;
  role: BeastRole;
  rarity: BeastRarity;
  stage: 1 | 2 | 3;
  evolvesTo?: string;
  evolveLevel?: number;
  passiveTrait: PassiveTrait;
  baseStats: {
    hp: number;
    atk: number;
    def: number;
    spd: number;
    critRate: number; // e.g. 0.15 for 15%
    critDmg: number; // e.g. 1.5 for 150%
  };
  skills: BeastSkill[];
  description: string;
}

export interface PlayerBeast {
  instanceId: string;
  speciesId: string;
  nickname: string;
  level: number;
  xp: number;
  stars: number; // 1 to 5
  isShiny: boolean;
  bond: number; // 0 to 100
  currentHp: number;
  energy: number; // 0 to 3 for ultimate
  equippedSkillIds: string[];
}

export interface DamageCalculationResult {
  rawDamage: number;
  finalDamage: number;
  isCrit: boolean;
  isStatusOnly: boolean;
  elementMultiplier: number;
  elementRating: 'super_effective' | 'resisted' | 'neutral';
  defMitigationPercent: number;
  barrierGranted?: number;
  lifestealHealed?: number;
  statusApplied?: {
    type: 'burn' | 'freeze' | 'stun' | 'barrier' | 'def_break' | 'atk_up' | 'lifesteal';
    duration: number;
  };
  log: string;
}

export interface GachaPullResult {
  beast: PlayerBeast;
  species: BeastSpeciesDef;
  isNew: boolean;
  shardsReceived: number; // if duplicate
}

export interface CombatStatusEffect {
  type: 'burn' | 'freeze' | 'stun' | 'barrier' | 'def_break' | 'atk_up';
  duration: number;
  value?: number;
}
