import { api } from './api';

export interface PetSpecies {
  id: string;
  display_name: string;
  description: string;
  base_stats: Record<string, unknown>;
  asset_bundle_id: string;
}

export interface PetStats {
  id: string;
  species_id: string;
  name: string;
  stage: 'baby' | 'teen' | 'adult' | 'ascended';
  level: number;
  xp: number;
  hunger: number;
  happiness: number;
  energy: number;
  cleanliness: number;
  health: number;
  affection: number;
  mood: 'happy' | 'neutral' | 'hungry' | 'sleepy' | 'sick' | 'excited';
  is_sleeping: boolean;
  last_evaluated_at: string;
  adopted_at: string;
}

export interface PetActionResponse {
  success: boolean;
  message: string;
  pet: PetStats;
  evolution_occurred: boolean;
  evolution_message: string;
}

export async function fetchSpeciesCatalog(): Promise<PetSpecies[]> {
  const { data } = await api.get<PetSpecies[]>('/pet-world/species');
  return data;
}

export async function fetchPetCollection(userId: string = 'default_caretaker'): Promise<PetStats[]> {
  const { data } = await api.get<PetStats[]>('/pet-world/collection', {
    params: { user_id: userId },
  });
  return data;
}

export async function fetchMyPet(userId: string = 'default_caretaker', petId?: string): Promise<PetStats | null> {
  const { data } = await api.get<PetStats | null>('/pet-world/my-pet', {
    params: { user_id: userId, pet_id: petId },
  });
  return data;
}

export async function adoptPet(speciesId: string, name: string, userId: string = 'default_caretaker'): Promise<PetStats> {
  const { data } = await api.post<PetStats>('/pet-world/adopt', { species_id: speciesId, name }, {
    params: { user_id: userId },
  });
  return data;
}

export async function switchActivePet(petId: string, userId: string = 'default_caretaker'): Promise<PetStats> {
  const { data } = await api.post<PetStats>(`/pet-world/switch-active/${petId}`, {}, {
    params: { user_id: userId },
  });
  return data;
}

export async function performPetAction(
  action: 'feed' | 'play' | 'bathe' | 'sleep' | 'heal',
  itemId?: string,
  userId: string = 'default_caretaker',
): Promise<PetActionResponse> {
  const { data } = await api.post<PetActionResponse>(
    '/pet-world/action',
    { action, item_id: itemId },
    { params: { user_id: userId } },
  );
  return data;
}
