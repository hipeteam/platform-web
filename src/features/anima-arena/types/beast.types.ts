// Beast Arena Types & Domain Model v3 (5 Groups × 9 Elements × 6 Rarities × 6 Roles × 5 Variants)

export type CreatureGroup = 'beast' | 'ancient' | 'mythic' | 'arcane' | 'aberrant';

export type BeastElement =
  | 'fire'
  | 'water'
  | 'nature'
  | 'wind'
  | 'earth'
  | 'ice'
  | 'lightning'
  | 'light'
  | 'dark';

export type BeastRarity =
  | 'Common'
  | 'Rare'
  | 'Epic'
  | 'Legendary'
  | 'Mythic';

export type BeastRole =
  | 'tank'
  | 'fighter'
  | 'assassin'
  | 'ranged'
  | 'support'
  | 'controller'
  | 'attacker'
  | 'control';

export type BeastVariant =
  | 'normal'
  | 'shiny'
  | 'ancient'
  | 'corrupted'
  | 'celestial';

export type SpiritRuneType = 'fury' | 'swift' | 'vitality' | 'vampire';

export type BeastArchetype =
  | 'rabbit'
  | 'fox'
  | 'wolf'
  | 'turtle'
  | 'raptor'
  | 'mammoth'
  | 'dragon'
  | 'phoenix'
  | 'slime'
  | 'golem'
  | 'aberrant'
  | 'rodent'
  | 'ray'
  | 'lizard'
  | 'titan';

export type SkillEffectType =
  | 'burn'
  | 'freeze'
  | 'stun'
  | 'barrier'
  | 'def_break'
  | 'atk_up'
  | 'lifesteal'
  | 'cleanse'
  | 'taunt'
  | 'mark'
  | 'counter';

export interface BeastSkill {
  id: string;
  name: string;
  element: BeastElement;
  power: number; // 0 to 200 (0 for pure buff/shield/heal status)
  energyCost: number; // 0 (basic generator) to 3 (ultimate)
  category: 'physical' | 'special' | 'status';
  description: string;
  targeting?: 'single_enemy' | 'all_enemies';
  healPercent?: number;
  healTarget?: 'self' | 'all_allies' | 'lowest_hp_ally';
  barrierPercent?: number;
  effectType?: SkillEffectType;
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
  pokedexId: number;
  name: string;
  title: string;
  group: CreatureGroup;
  archetype: BeastArchetype;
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
  defaultVariant?: BeastVariant;
  season?: BeastSeason;
}

export type BeastSeason = 'marsh' | 'caldera' | 'storm' | 'aurora' | 'eclipse';

export interface PlayerBeast {
  instanceId: string;
  speciesId: string;
  nickname: string;
  level: number;
  xp: number;
  stars: number; // 1 to 5
  isShiny: boolean;
  variant?: BeastVariant;
  bond: number; // 0 to 100
  currentHp: number;
  energy: number; // 0 to 3 for ultimate
  equippedSkillIds: string[];
  equippedRune?: SpiritRuneType;
}

export interface DamageCalculationResult {
  rawDamage: number;
  finalDamage: number;
  isCrit: boolean;
  isStatusOnly: boolean;
  elementMultiplier: number;
  elementRating: 'super_effective' | 'resisted' | 'neutral';
  speciesElementBonus: number;
  defMitigationPercent: number;
  barrierGranted?: number;
  lifestealHealed?: number;
  statusApplied?: {
    type: SkillEffectType;
    duration: number;
  };
  oneShotSaved?: boolean;
  isExecute?: boolean;
  log: string;
}

export interface GachaPullResult {
  beast: PlayerBeast;
  species: BeastSpeciesDef;
  isNew: boolean;
  shardsReceived: number; // if duplicate
  bonusRelic?: {
    id: string;
    category: 'pedestal' | 'arena' | 'habitat';
    name: string;
    rarity: BeastRarity;
    icon: string;
    cssColor: string;
    isNew: boolean;
    upgradedHabitatLevel?: number;
    shardsReceived: number;
    goldReceived: number;
  };
}

export interface CombatStatusEffect {
  type: SkillEffectType;
  duration: number;
  value?: number;
}
