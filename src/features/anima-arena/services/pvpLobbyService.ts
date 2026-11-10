export interface PvpLobbyPeer {
  sessionId: string;
  guestId: string;
  displayName: string;
  rating: number;
  petName: string;
  lastSeen: number;
  source: 'live' | 'directory';
}

export interface PvpChallengePet {
  petId: string;
  speciesId?: string;
  name: string;
  level?: number;
  stars?: number;
  bond?: number;
  isShiny?: boolean;
  equippedRune?: string;
  element: string;
  maxHp: number;
  currentHp: number;
  atk: number;
  def: number;
  spd: number;
  formationSlot?: number;
  skills?: Array<{ id: string; name: string; power?: number; energyCost?: number }>;
}

export interface PvpChallenge {
  id: string;
  fromGuestId: string;
  fromSessionId: string;
  fromName: string;
  fromRating: number;
  toGuestId: string;
  toSessionId: string;
  pet: PvpChallengePet;
  team: PvpChallengePet[];
  createdAt: number;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
}

export interface PvpCustomRoom {
  roomCode: string;
  hostSessionId: string;
  hostGuestId: string;
  hostName: string;
  hostRating: number;
  hostPet?: PvpChallengePet;
  hostTeam?: PvpChallengePet[];
  guestSessionId?: string | null;
  guestGuestId?: string | null;
  guestName?: string | null;
  guestRating?: number | null;
  guestPet?: PvpChallengePet | null;
  guestTeam?: PvpChallengePet[];
  status: 'waiting' | 'ready' | 'in_battle';
  createdAt: number;
}

const PRESENCE_KEY = 'anima_arena_pvp_lobby_v1';
const CHALLENGE_KEY = 'anima_arena_pvp_challenges_v1';
const ROOM_KEY = 'anima_arena_pvp_custom_rooms_v1';
const SESSION_KEY = 'anima_arena_pvp_session_id';
export const PRESENCE_TTL_MS = 45_000;
export const CHALLENGE_TTL_MS = 45_000;
export const ROOM_TTL_MS = 15 * 60_000;

const memoryStore = new Map<string, string>();
let memorySessionId = '';

function getStorage() {
  if (typeof window !== 'undefined' && window.localStorage && typeof window.localStorage.getItem === 'function') {
    return window.localStorage;
  }
  return {
    getItem: (k: string) => memoryStore.get(k) || null,
    setItem: (k: string, v: string) => {
      memoryStore.set(k, v);
    },
    removeItem: (k: string) => {
      memoryStore.delete(k);
    },
    clear: () => memoryStore.clear(),
  };
}

function readMap<T>(key: string): Record<string, T> {
  const raw = getStorage().getItem(key);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, T>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeMap<T>(key: string, value: Record<string, T>): void {
  getStorage().setItem(key, JSON.stringify(value));
}

export function getOrCreatePvpSessionId(): string {
  if (typeof window !== 'undefined' && window.sessionStorage) {
    let id = window.sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = `pvp_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-3)}`;
      window.sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  }
  if (!memorySessionId) {
    memorySessionId = `pvp_mem_${Math.random().toString(36).slice(2, 10)}`;
  }
  return memorySessionId;
}

export function clearPvpLobbyStore(): void {
  const storage = getStorage();
  storage.removeItem(PRESENCE_KEY);
  storage.removeItem(CHALLENGE_KEY);
  storage.removeItem(ROOM_KEY);
  memoryStore.delete(PRESENCE_KEY);
  memoryStore.delete(CHALLENGE_KEY);
  memoryStore.delete(ROOM_KEY);
  memorySessionId = '';
}

export function upsertPresence(peer: Omit<PvpLobbyPeer, 'source'>): void {
  const map = readMap<PvpLobbyPeer>(PRESENCE_KEY);
  const key = peer.sessionId || peer.guestId;
  map[key] = { ...peer, source: 'live' };
  writeMap(PRESENCE_KEY, map);
}

export function removePresence(sessionId: string): void {
  const map = readMap<PvpLobbyPeer>(PRESENCE_KEY);
  delete map[sessionId];
  writeMap(PRESENCE_KEY, map);
}

export function listLivePeers(
  now = Date.now(),
  excludeSessionId?: string,
  excludeGuestId?: string,
): PvpLobbyPeer[] {
  const map = readMap<PvpLobbyPeer>(PRESENCE_KEY);
  const next: Record<string, PvpLobbyPeer> = {};
  const live: PvpLobbyPeer[] = [];
  for (const peer of Object.values(map)) {
    if (!peer?.sessionId && !peer?.guestId) continue;
    if (now - peer.lastSeen > PRESENCE_TTL_MS) continue;
    const key = peer.sessionId || peer.guestId;
    const normalized = { ...peer, sessionId: key, source: 'live' as const };
    next[key] = normalized;
    if (key !== excludeSessionId && (!excludeGuestId || normalized.guestId !== excludeGuestId)) {
      live.push(normalized);
    }
  }
  writeMap(PRESENCE_KEY, next);
  return live.sort((a, b) => b.rating - a.rating);
}

export function mergeDirectoryPeers(live: PvpLobbyPeer[], directory: PvpLobbyPeer[]): PvpLobbyPeer[] {
  const byGuest = new Map<string, PvpLobbyPeer>();
  for (const peer of directory) {
    byGuest.set(peer.guestId, { ...peer, sessionId: peer.sessionId || peer.guestId, source: 'directory' });
  }
  for (const peer of live) {
    const existing = byGuest.get(peer.guestId);
    byGuest.set(peer.guestId, {
      ...existing,
      ...peer,
      displayName: peer.displayName || existing?.displayName || peer.guestId,
      source: 'live',
    });
  }
  return Array.from(byGuest.values()).sort((a, b) => {
    if (a.source !== b.source) return a.source === 'live' ? -1 : 1;
    return b.rating - a.rating;
  });
}

export function resolveInviteTarget(
  code: string,
  live: PvpLobbyPeer[],
  mySessionId: string,
  myGuestId?: string,
): PvpLobbyPeer | null {
  const needle = code.trim().toLowerCase();
  if (!needle) return null;
  return (
    live.find((peer) => {
      if (peer.sessionId === mySessionId || (myGuestId && peer.guestId === myGuestId)) return false;
      return (
        peer.sessionId.toLowerCase() === needle ||
        peer.guestId.toLowerCase() === needle ||
        peer.displayName.trim().toLowerCase() === needle
      );
    }) || null
  );
}

export function saveChallenge(challenge: PvpChallenge): void {
  const map = readMap<PvpChallenge>(CHALLENGE_KEY);
  map[challenge.id] = challenge;
  writeMap(CHALLENGE_KEY, map);
}

export function updateChallengeStatus(id: string, status: PvpChallenge['status']): PvpChallenge | null {
  const map = readMap<PvpChallenge>(CHALLENGE_KEY);
  const current = map[id];
  if (!current) return null;
  const next = { ...current, status };
  map[id] = next;
  writeMap(CHALLENGE_KEY, map);
  return next;
}

export function listPendingChallengesFor(sessionId: string, now = Date.now()): PvpChallenge[] {
  const map = readMap<PvpChallenge>(CHALLENGE_KEY);
  const next: Record<string, PvpChallenge> = {};
  const pending: PvpChallenge[] = [];
  for (const challenge of Object.values(map)) {
    if (!challenge?.id) continue;
    const expired = now - challenge.createdAt > CHALLENGE_TTL_MS;
    if (expired && challenge.status === 'pending') continue;
    if (challenge.status !== 'pending' && now - challenge.createdAt > CHALLENGE_TTL_MS * 2) continue;
    next[challenge.id] = challenge;
    if (challenge.status === 'pending' && challenge.toSessionId === sessionId) pending.push(challenge);
  }
  writeMap(CHALLENGE_KEY, next);
  return pending.sort((a, b) => b.createdAt - a.createdAt);
}

export function findOutgoingChallenge(fromSessionId: string, now = Date.now()): PvpChallenge | null {
  const map = readMap<PvpChallenge>(CHALLENGE_KEY);
  let latest: PvpChallenge | null = null;
  for (const challenge of Object.values(map)) {
    if (challenge.fromSessionId !== fromSessionId || challenge.status !== 'pending') continue;
    if (now - challenge.createdAt > CHALLENGE_TTL_MS) continue;
    if (!latest || challenge.createdAt > latest.createdAt) latest = challenge;
  }
  return latest;
}

export function createChallengeId(): string {
  return `ch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

// ----------------------------------------------------------------------------
// Custom Room Service
// ----------------------------------------------------------------------------

export function createRoomCode(): string {
  // Mã phòng 5 ký tự (chuẩn 4 - 6 ký tự như các game Among Us / Jackbox)
  // Loại trừ các ký tự dễ gây nhầm lẫn: 0, O, 1, I, L
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 5; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return rand;
}

export function saveCustomRoom(room: PvpCustomRoom): void {
  const map = readMap<PvpCustomRoom>(ROOM_KEY);
  map[room.roomCode.toUpperCase()] = room;
  writeMap(ROOM_KEY, map);
}

export function getCustomRoom(code: string, now = Date.now()): PvpCustomRoom | null {
  const map = readMap<PvpCustomRoom>(ROOM_KEY);
  const room = map[code.trim().toUpperCase()];
  if (!room) return null;
  if (now - room.createdAt > ROOM_TTL_MS) {
    delete map[code.trim().toUpperCase()];
    writeMap(ROOM_KEY, map);
    return null;
  }
  return room;
}

export function removeCustomRoom(code: string): void {
  const map = readMap<PvpCustomRoom>(ROOM_KEY);
  delete map[code.trim().toUpperCase()];
  writeMap(ROOM_KEY, map);
}

export function listCustomRooms(now = Date.now()): PvpCustomRoom[] {
  const map = readMap<PvpCustomRoom>(ROOM_KEY);
  const next: Record<string, PvpCustomRoom> = {};
  const active: PvpCustomRoom[] = [];
  for (const room of Object.values(map)) {
    if (!room?.roomCode) continue;
    if (now - room.createdAt > ROOM_TTL_MS) continue;
    next[room.roomCode.toUpperCase()] = room;
    active.push(room);
  }
  writeMap(ROOM_KEY, next);
  return active.sort((a, b) => b.createdAt - a.createdAt);
}
