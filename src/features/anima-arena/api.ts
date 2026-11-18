import { api, getApiErrorMessage } from "@/services/api";
import type { Creature, StarterSpecies } from "./types";

export interface RealtimeTicketResponse {
  ticket: string;
  ws_url: string;
  guest_id: string;
  room_id: string;
  expires_at: number;
}

export interface PvpLeaderboardEntry {
  rank: number;
  guest_id: string;
  display_name: string;
  avatar_species_id: string;
  rating: number;
  wins: number;
  losses: number;
  streak: number;
  updated_at: string;
}

export interface PvpLeaderboardResponse {
  total_players: number;
  entries: PvpLeaderboardEntry[];
}

export interface PvpProfileResponse {
  guest_id: string;
  rating: number;
  wins: number;
  losses: number;
  streak: number;
}

export interface PvpMatchHistoryEntry {
  id: string;
  room_id: string;
  player_a_guest_id: string;
  player_b_guest_id: string;
  winner_guest_id: string | null;
  status: string;
  turns_total: number;
  settled_at: string;
}

export const FALLBACK_STARTERS: StarterSpecies[] = [
  {
    id: "ember_wolf",
    name: "Ember Wolf",
    title: "Crimson Blaze Predator",
    description: "A ferocious wolf enveloped in wild flames. Excels at swift physical lunges and burning strike assaults.",
    element: "fire",
    role: "attacker",
    is_starter: true,
    base_hp: 520,
    base_atk: 92,
    base_def: 48,
    base_spd: 75,
    skills: [
      { id: "flame_fang", name: "Flame Fang", type: "basic", power: 45, desc: "Bites enemy with blazing teeth." },
      { id: "inferno_burst", name: "Inferno Burst", type: "skill", power: 85, desc: "Releases an explosive fiery blast." },
      { id: "solar_howl", name: "Solar Howl Ultimate", type: "ultimate", power: 140, desc: "Howls to scorch all foes with radiant sunfire." },
    ],
    evolution_line: ["Ember Wolf", "Inferno Wolf", "Solar Fenrir"],
  },
  {
    id: "moss_golem",
    name: "Moss Golem",
    title: "Ancient Granite Guardian",
    description: "A colossal earthen sentinel clad in living moss and vines. High endurance, absorbing blows for the team.",
    element: "earth",
    role: "tank",
    is_starter: true,
    base_hp: 750,
    base_atk: 65,
    base_def: 85,
    base_spd: 40,
    skills: [
      { id: "stone_slam", name: "Stone Slam", type: "basic", power: 40, desc: "Slams fist into enemy." },
      { id: "earthen_bastion", name: "Earthen Bastion", type: "skill", power: 30, desc: "Grants high protective shield and fortifies armor." },
      { id: "tectonic_cataclysm", name: "Tectonic Cataclysm", type: "ultimate", power: 110, desc: "Shatters earth to stun and crush opponents." },
    ],
    evolution_line: ["Moss Golem", "Ancient Guardian", "Earth Titan"],
  },
  {
    id: "storm_hawk",
    name: "Storm Hawk",
    title: "Lightning Gale Raider",
    description: "A raptor crowned with crackling thunder. Strikes with supersonic velocity and electrifying criticals.",
    element: "lightning",
    role: "assassin",
    is_starter: true,
    base_hp: 460,
    base_atk: 98,
    base_def: 42,
    base_spd: 95,
    skills: [
      { id: "volt_talons", name: "Volt Talons", type: "basic", power: 50, desc: "Quick electrical slash." },
      { id: "lightning_dive", name: "Lightning Dive", type: "skill", power: 90, desc: "Dives from skies with shockwave impact." },
      { id: "tempest_vortex", name: "Tempest Vortex", type: "ultimate", power: 150, desc: "Summons lightning maelstrom." },
    ],
    evolution_line: ["Storm Hawk", "Thunder Roc", "Tempest Phoenix"],
  },
  {
    id: "frost_serpent",
    name: "Frost Serpent",
    title: "Glacial Coil Dominator",
    description: "Slithers from frozen abysses. Freezes targets in permafrost, slowing turn speeds and crippling attacks.",
    element: "ice",
    role: "controller",
    is_starter: true,
    base_hp: 540,
    base_atk: 80,
    base_def: 60,
    base_spd: 65,
    skills: [
      { id: "ice_shard", name: "Ice Shard", type: "basic", power: 45, desc: "Hurls sharp icy needle." },
      { id: "permafrost_prison", name: "Permafrost Prison", type: "skill", power: 70, desc: "Freezes target to prevent next action." },
      { id: "blizzard_wipeout", name: "Blizzard Wipeout", type: "ultimate", power: 125, desc: "Sweeps field with absolute zero blizzard." },
    ],
    evolution_line: ["Frost Serpent", "Glacier Wyrm", "Eternal Ice Dragon"],
  },
  {
    id: "bloom_guardian",
    name: "Bloom Guardian",
    title: "Verdant Life Tender",
    description: "A mystical flora fairy. Heals allies, purifies negative debuffs and empowers team stats with natural essence.",
    element: "nature",
    role: "support",
    is_starter: true,
    base_hp: 580,
    base_atk: 60,
    base_def: 58,
    base_spd: 68,
    skills: [
      { id: "petal_strike", name: "Petal Strike", type: "basic", power: 40, desc: "Throws sharp jade petals." },
      { id: "spring_dew_heal", name: "Spring Dew Heal", type: "skill", power: 0, desc: "Restores 35% HP to lowest ally." },
      { id: "sanctuary_rebirth", name: "Sanctuary Rebirth", type: "ultimate", power: 80, desc: "Heals whole team and grants regeneration aura." },
    ],
    evolution_line: ["Bloom Guardian", "Lotus Archon", "World Tree Deity"],
  },
];

function getLocalCreaturesKey(guestId: string): string {
  return `anima_arena_local_creatures_${guestId}`;
}

function loadLocalCreatures(guestId: string): Creature[] {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const raw = window.localStorage.getItem(getLocalCreaturesKey(guestId));
      if (raw) {
        return JSON.parse(raw) as Creature[];
      }
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function saveLocalCreatures(guestId: string, creatures: Creature[]): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(getLocalCreaturesKey(guestId), JSON.stringify(creatures));
    }
  } catch {
    // ignore storage errors
  }
}

export async function fetchStarterCreatures(): Promise<StarterSpecies[]> {
  try {
    const { data } = await api.get<StarterSpecies[]>("/battle-pets/starters");
    return data.length > 0 ? data : FALLBACK_STARTERS;
  } catch {
    return FALLBACK_STARTERS;
  }
}

export async function adoptStarterCreature(
  guestId: string,
  speciesId: string,
  nickname: string
): Promise<Creature> {
  try {
    const { data } = await api.post<Creature>("/battle-pets/adopt-starter", {
      guest_id: guestId,
      species_id: speciesId,
      nickname,
    });
    saveLocalCreatures(guestId, [data]);
    return data;
  } catch {
    const sp = FALLBACK_STARTERS.find((s) => s.id === speciesId) || FALLBACK_STARTERS[0];
    const fallbackCreature: Creature = {
      id: `local_${speciesId}_${Date.now()}`,
      species_id: sp.id,
      name: sp.name,
      title: sp.title,
      nickname: nickname.trim() || sp.name,
      element: sp.element,
      role: sp.role,
      level: 1,
      xp: 0,
      evolution_tier: 1,
      evolution_line: sp.evolution_line,
      max_hp: sp.base_hp,
      current_hp: sp.base_hp,
      attack: sp.base_atk,
      defense: sp.base_def,
      speed: sp.base_spd,
      bond: 15,
      is_in_team: true,
      skills: sp.skills,
    };
    saveLocalCreatures(guestId, [fallbackCreature]);
    return fallbackCreature;
  }
}

export async function fetchMyCreatures(guestId: string): Promise<Creature[]> {
  try {
    const { data } = await api.get<Creature[]>(`/battle-pets/my-creatures?guest_id=${encodeURIComponent(guestId)}`);
    if (data.length > 0) {
      saveLocalCreatures(guestId, data);
      return data;
    }
    return loadLocalCreatures(guestId);
  } catch {
    return loadLocalCreatures(guestId);
  }
}

export async function fetchRealtimeTicket(
  guestId: string,
  roomId = "lobby"
): Promise<RealtimeTicketResponse> {
  try {
    const { data } = await api.post<RealtimeTicketResponse>("/anima-arena/pvp/ticket", {
      guest_id: guestId,
      room_id: roomId,
    });
    return data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, "Không thể lấy vé kết nối Realtime"));
  }
}

export async function fetchPvpLeaderboard(limit = 20): Promise<PvpLeaderboardResponse> {
  const { data } = await api.get<PvpLeaderboardResponse>("/anima-arena/pvp/leaderboard", {
    params: { limit },
  });
  return data;
}

export async function fetchPvpProfile(guestId: string): Promise<PvpProfileResponse> {
  const { data } = await api.get<PvpProfileResponse>("/anima-arena/pvp/profile", {
    params: { guest_id: guestId },
  });
  return data;
}

export async function fetchPvpMatches(
  guestId?: string,
  limit = 10
): Promise<PvpMatchHistoryEntry[]> {
  const { data } = await api.get<PvpMatchHistoryEntry[]>("/anima-arena/pvp/matches", {
    params: { ...(guestId ? { guest_id: guestId } : {}), limit },
  });
  return data;
}

export async function trainCreature(guestId: string, creatureId: string): Promise<Creature> {
  try {
    const { data } = await api.post<Creature>(
      `/battle-pets/train/${encodeURIComponent(creatureId)}?guest_id=${encodeURIComponent(guestId)}`
    );
    const current = loadLocalCreatures(guestId);
    saveLocalCreatures(
      guestId,
      current.map((c) => (c.id === data.id ? data : c))
    );
    return data;
  } catch {
    const current = loadLocalCreatures(guestId);
    const target = current.find((c) => c.id === creatureId);
    if (!target) {
      throw new Error("Không tìm thấy Linh thú để luyện tập");
    }
    const nextXp = target.xp + 35;
    const leveledUp = nextXp >= target.level * 60;
    const updated: Creature = {
      ...target,
      xp: nextXp,
      bond: Math.min(100, target.bond + 5),
      level: leveledUp ? target.level + 1 : target.level,
      max_hp: leveledUp ? target.max_hp + 45 : target.max_hp,
      current_hp: leveledUp ? target.max_hp + 45 : target.current_hp,
      attack: leveledUp ? target.attack + 8 : target.attack,
      defense: leveledUp ? target.defense + 6 : target.defense,
      speed: leveledUp ? target.speed + 3 : target.speed,
    };
    saveLocalCreatures(
      guestId,
      current.map((c) => (c.id === creatureId ? updated : c))
    );
    return updated;
  }
}
