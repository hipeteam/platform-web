import { api } from './api';

export interface BattleSpecies {
  id: string;
  name: string;
  title: string;
  description: string;
  element: 'fire' | 'water' | 'earth' | 'lightning' | 'ice' | 'nature' | 'dark' | 'light';
  role: 'attacker' | 'tank' | 'assassin' | 'support' | 'controller';
  is_starter: boolean;
  base_hp: number;
  base_atk: number;
  base_def: number;
  base_spd: number;
  skills: Array<{
    id: string;
    name: string;
    type: string;
    power?: number;
    desc?: string;
  }>;
  evolution_line: string[];
}

export interface PlayerCreature {
  id: string;
  species_id: string;
  name: string;
  title: string;
  nickname: string;
  element: 'fire' | 'water' | 'earth' | 'lightning' | 'ice' | 'nature' | 'dark' | 'light';
  role: 'attacker' | 'tank' | 'assassin' | 'support' | 'controller';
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
  is_in_team: boolean;
  skills: Array<{
    id: string;
    name: string;
    type: string;
    power?: number;
    desc?: string;
  }>;
}

export interface BattleResult {
  is_victory: boolean;
  opponent_name: string;
  coins_reward: number;
  xp_reward: number;
  level_up: boolean;
  new_level: number;
  combat_log: string[];
}

export interface SocialTamer {
  guest_id: string;
  display_name: string;
  avatar_species_id: string;
  arena_score: number;
  defense_power: number;
  habitat_theme: string;
}

export async function fetchStarterCreatures(): Promise<BattleSpecies[]> {
  const { data } = await api.get<BattleSpecies[]>('/battle-pets/starters');
  return data;
}

export async function fetchFullCatalog(): Promise<BattleSpecies[]> {
  const { data } = await api.get<BattleSpecies[]>('/battle-pets/catalog');
  return data;
}

export async function fetchMyCreatures(guestId: string): Promise<PlayerCreature[]> {
  const { data } = await api.get<PlayerCreature[]>('/battle-pets/my-creatures', {
    params: { guest_id: guestId },
  });
  return data;
}

export async function adoptStarterCreature(speciesId: string, nickname: string, guestId: string): Promise<PlayerCreature> {
  const { data } = await api.post<PlayerCreature>('/battle-pets/adopt-starter', {
    species_id: speciesId,
    nickname,
    guest_id: guestId,
  });
  return data;
}

export async function trainCreature(creatureId: string, guestId: string): Promise<PlayerCreature> {
  const { data } = await api.post<PlayerCreature>(`/battle-pets/train/${creatureId}`, null, {
    params: { guest_id: guestId },
  });
  return data;
}

export async function evolveCreature(creatureId: string, guestId: string): Promise<PlayerCreature> {
  const { data } = await api.post<PlayerCreature>(`/battle-pets/evolve/${creatureId}`, null, {
    params: { guest_id: guestId },
  });
  return data;
}

export async function executePvEBattle(guestId: string, creatureId?: string): Promise<BattleResult> {
  const { data } = await api.post<BattleResult>('/battle-pets/battle/pve', {
    guest_id: guestId,
    creature_id: creatureId,
  });
  return data;
}

export async function fetchOtherTamers(excludeGuestId: string): Promise<SocialTamer[]> {
  const { data } = await api.get<SocialTamer[]>('/battle-pets/social/tamers', {
    params: { exclude_guest_id: excludeGuestId },
  });
  return data;
}

export async function performSocialInteraction(
  guestId: string,
  targetGuestId: string,
  actionType: 'cheer' | 'prank' | 'raid',
): Promise<{ success: boolean; message: string; coins_delta: number }> {
  const { data } = await api.post('/battle-pets/social/interact', {
    guest_id: guestId,
    target_guest_id: targetGuestId,
    action_type: actionType,
  });
  return data;
}
