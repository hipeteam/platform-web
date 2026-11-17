export type HCChaosCardId = 
  | 'gravity_flip'
  | 'speed_boost'
  | 'shrink_ray'
  | 'giant_growth'
  | 'reverse_controls'
  | 'sticky_floor'
  | 'ice_rink'
  | 'chaos_wind'
  | 'time_warp'
  | 'phantom_tiles'
  | 'magnet_frenzy'
  | 'shield_burst';

export type HCChaosRarity = 'common' | 'uncommon' | 'rare' | 'legendary';

export interface HCChaosCard {
  id: HCChaosCardId;
  name: string;
  description: string;
  rarity: HCChaosRarity;
  duration: number;           // Seconds (0 = instant)
  weight: number;             // Draw weight (higher = more common)
  effect: 'gravity' | 'speed' | 'scale' | 'controls' | 'physics' | 'tiles' | 'wind' | 'time' | 'visibility' | 'magnet' | 'shield';
  magnitude: number;          // Effect strength (0-1 for multipliers, absolute for values)
  vfxKey: string;             // VFX identifier
  sfxKey: string;             // SFX identifier
  affectsAll: boolean;        // true = all players, false = random target
  cooldown?: number;          // Seconds before can be drawn again
}

export interface HCChaosCardInstance {
  card: HCChaosCard;
  remainingTime: number;
  targetPlayerIds?: string[];
  sourcePlayerId?: string;
}

export const CHAOS_CARDS: HCChaosCard[] = [
  {
    id: 'gravity_flip',
    name: 'Gravity Flip',
    description: 'Gravity reverses for all players! Up becomes down.',
    rarity: 'rare',
    duration: 8,
    weight: 8,
    effect: 'gravity',
    magnitude: -1,
    vfxKey: 'gravity_flip',
    sfxKey: 'chaos_gravity',
    affectsAll: true,
    cooldown: 30,
  },
  {
    id: 'speed_boost',
    name: 'Sugar Rush',
    description: 'All players move 50% faster for 10 seconds.',
    rarity: 'common',
    duration: 10,
    weight: 25,
    effect: 'speed',
    magnitude: 1.5,
    vfxKey: 'speed_boost',
    sfxKey: 'chaos_speed',
    affectsAll: true,
    cooldown: 15,
  },
  {
    id: 'shrink_ray',
    name: 'Shrink Ray',
    description: 'Random player shrinks to 50% size. Harder to hit, but slower!',
    rarity: 'uncommon',
    duration: 12,
    weight: 15,
    effect: 'scale',
    magnitude: 0.5,
    vfxKey: 'shrink',
    sfxKey: 'chaos_shrink',
    affectsAll: false,
    cooldown: 20,
  },
  {
    id: 'giant_growth',
    name: 'Giant Growth',
    description: 'Random player grows to 150% size. Easier to hit, but stronger!',
    rarity: 'uncommon',
    duration: 12,
    weight: 12,
    effect: 'scale',
    magnitude: 1.5,
    vfxKey: 'giant',
    sfxKey: 'chaos_giant',
    affectsAll: false,
    cooldown: 20,
  },
  {
    id: 'reverse_controls',
    name: 'Dizzy Dance',
    description: 'Random player\'s controls are reversed for 8 seconds.',
    rarity: 'common',
    duration: 8,
    weight: 20,
    effect: 'controls',
    magnitude: -1,
    vfxKey: 'reverse_controls',
    sfxKey: 'chaos_dizzy',
    affectsAll: false,
    cooldown: 15,
  },
  {
    id: 'sticky_floor',
    name: 'Sticky Situation',
    description: 'Floor becomes sticky! Movement speed reduced by 60%.',
    rarity: 'common',
    duration: 10,
    weight: 22,
    effect: 'physics',
    magnitude: 0.4,
    vfxKey: 'sticky_floor',
    sfxKey: 'chaos_sticky',
    affectsAll: true,
    cooldown: 15,
  },
  {
    id: 'ice_rink',
    name: 'Ice Rink',
    description: 'Floor becomes slippery! No friction, maximum slide.',
    rarity: 'uncommon',
    duration: 10,
    weight: 14,
    effect: 'physics',
    magnitude: 0.05,
    vfxKey: 'ice_rink',
    sfxKey: 'chaos_ice',
    affectsAll: true,
    cooldown: 20,
  },
  {
    id: 'chaos_wind',
    name: 'Chaos Wind',
    description: 'Strong wind pushes all players in random directions.',
    rarity: 'rare',
    duration: 6,
    weight: 10,
    effect: 'wind',
    magnitude: 1.0,
    vfxKey: 'chaos_wind',
    sfxKey: 'chaos_wind',
    affectsAll: true,
    cooldown: 30,
  },
  {
    id: 'time_warp',
    name: 'Time Warp',
    description: 'Game speed alternates between 0.5x and 2x every 2 seconds.',
    rarity: 'legendary',
    duration: 12,
    weight: 3,
    effect: 'time',
    magnitude: 0,
    vfxKey: 'time_warp',
    sfxKey: 'chaos_time',
    affectsAll: true,
    cooldown: 60,
  },
  {
    id: 'phantom_tiles',
    name: 'Phantom Tiles',
    description: '20% of tiles become invisible (but still solid).',
    rarity: 'rare',
    duration: 15,
    weight: 8,
    effect: 'visibility',
    magnitude: 0.2,
    vfxKey: 'phantom_tiles',
    sfxKey: 'chaos_phantom',
    affectsAll: true,
    cooldown: 40,
  },
  {
    id: 'magnet_frenzy',
    name: 'Magnet Frenzy',
    description: 'All players are pulled toward the center.',
    rarity: 'uncommon',
    duration: 8,
    weight: 13,
    effect: 'magnet',
    magnitude: 1.0,
    vfxKey: 'magnet',
    sfxKey: 'chaos_magnet',
    affectsAll: true,
    cooldown: 25,
  },
  {
    id: 'shield_burst',
    name: 'Shield Burst',
    description: 'All players gain temporary invincibility for 5 seconds.',
    rarity: 'rare',
    duration: 5,
    weight: 7,
    effect: 'shield',
    magnitude: 1,
    vfxKey: 'shield_burst',
    sfxKey: 'chaos_shield',
    affectsAll: true,
    cooldown: 45,
  },
];

export function getChaosCard(id: HCChaosCardId): HCChaosCard | undefined {
  return CHAOS_CARDS.find(c => c.id === id);
}

export function getChaosCardsByRarity(rarity: HCChaosRarity): HCChaosCard[] {
  return CHAOS_CARDS.filter(c => c.rarity === rarity);
}

export function getTotalWeight(): number {
  return CHAOS_CARDS.reduce((sum, c) => sum + c.weight, 0);
}