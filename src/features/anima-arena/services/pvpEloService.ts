export interface PvpEloProfile {
  guestId: string;
  rating: number;
  wins: number;
  losses: number;
  streak: number;
  rankTier: string;
  rankTierIcon: string;
}

const STORAGE_KEY = 'anima_pvp_elo_profile_v1';
const memoryStore = new Map<string, string>();

function getStorage() {
  if (typeof window !== 'undefined' && window.localStorage && typeof window.localStorage.getItem === 'function') {
    return window.localStorage;
  }
  return {
    getItem: (k: string) => memoryStore.get(k) || null,
    setItem: (k: string, v: string) => { memoryStore.set(k, v); },
    removeItem: (k: string) => { memoryStore.delete(k); },
    clear: () => { memoryStore.clear(); },
  };
}

export function clearEloStore(): void {
  const storage = getStorage();
  storage.clear();
}

export function getRankTierInfo(rating: number): { label: string; icon: string; color: string } {
  if (rating >= 2200) return { label: 'Thách Đấu', icon: '🏆', color: '#f59e0b' };
  if (rating >= 1900) return { label: 'Kim Cương', icon: '👑', color: '#06b6d4' };
  if (rating >= 1600) return { label: 'Bạch Kim', icon: '💎', color: '#3b82f6' };
  if (rating >= 1300) return { label: 'Vàng', icon: '🥇', color: '#eab308' };
  if (rating >= 1100) return { label: 'Bạc', icon: '🥈', color: '#94a3b8' };
  return { label: 'Đồng', icon: '🥉', color: '#d97706' };
}

export const pvpEloService = {
  syncFromServer(guestId: string, source: { rating: number; wins: number; losses: number; streak: number }): PvpEloProfile {
    const rating = Math.max(800, Math.min(5000, Math.trunc(source.rating || 1000)));
    const tier = getRankTierInfo(rating);
    const profile: PvpEloProfile = {
      guestId,
      rating,
      wins: Math.max(0, Math.trunc(source.wins || 0)),
      losses: Math.max(0, Math.trunc(source.losses || 0)),
      streak: Math.max(0, Math.trunc(source.streak || 0)),
      rankTier: tier.label,
      rankTierIcon: tier.icon,
    };
    try {
      getStorage().setItem(`${STORAGE_KEY}_${guestId}`, JSON.stringify(profile));
    } catch {
      // Server state remains authoritative when local storage is unavailable.
    }
    return profile;
  },

  getProfile(guestId: string): PvpEloProfile {
    try {
      const storage = getStorage();
      const raw = storage.getItem(`${STORAGE_KEY}_${guestId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        const tier = getRankTierInfo(parsed.rating || 1000);
        return {
          guestId,
          rating: parsed.rating || 1000,
          wins: parsed.wins || 0,
          losses: parsed.losses || 0,
          streak: parsed.streak || 0,
          rankTier: tier.label,
          rankTierIcon: tier.icon,
        };
      }
    } catch {
      // fallback
    }
    const defaultTier = getRankTierInfo(1000);
    return {
      guestId,
      rating: 1000,
      wins: 0,
      losses: 0,
      streak: 0,
      rankTier: defaultTier.label,
      rankTierIcon: defaultTier.icon,
    };
  },

  recordMatch(guestId: string, won: boolean, opponentRating = 1000): {
    newRating: number;
    delta: number;
    profile: PvpEloProfile;
  } {
    const current = this.getProfile(guestId);
    // Standard Elo calculation: expected = 1 / (1 + 10^((opp - me)/400))
    const expected = 1 / (1 + Math.pow(10, (opponentRating - current.rating) / 400));
    const kFactor = 32;
    const score = won ? 1 : 0;
    const delta = Math.round(kFactor * (score - expected));
    const newRating = Math.max(800, current.rating + (delta === 0 ? (won ? 8 : -8) : delta));

    const updated: PvpEloProfile = {
      guestId,
      rating: newRating,
      wins: won ? current.wins + 1 : current.wins,
      losses: won ? current.losses : current.losses + 1,
      streak: won ? Math.max(1, current.streak + 1) : 0,
      rankTier: getRankTierInfo(newRating).label,
      rankTierIcon: getRankTierInfo(newRating).icon,
    };

    try {
      const storage = getStorage();
      storage.setItem(`${STORAGE_KEY}_${guestId}`, JSON.stringify(updated));
    } catch {
      // ignore
    }

    return {
      newRating,
      delta: newRating - current.rating,
      profile: updated,
    };
  },
};
