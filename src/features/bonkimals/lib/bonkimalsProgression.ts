export const BATTLE_PASS_MAX_TIER = 100;
export const XP_PER_TIER = 1000;
export const EMOTE_WHEEL_SLOTS = 12;

export type CosmeticSlot = 'head' | 'eyes' | 'neck' | 'back' | 'body';
export type CosmeticRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface CosmeticShopItem {
  id: string;
  nameVi: string;
  nameEn: string;
  slot: CosmeticSlot;
  rarity: CosmeticRarity;
  priceCookies: number;
  icon: string;
}

export interface DailyChallenge {
  id: string;
  titleVi: string;
  titleEn: string;
  progress: number;
  target: number;
  xpReward: number;
  cookieReward: number;
  claimed: boolean;
}

export interface BonkimalsProgressionState {
  seasonId: string;
  xp: number;
  premiumUnlocked: boolean;
  claimedFreeTiers: number[];
  claimedPremiumTiers: number[];
  cookies: number;
  nemoBucks: number;
  ownedCosmetics: string[];
  challenges: DailyChallenge[];
}

export const COSMETIC_SHOP_CATALOG: CosmeticShopItem[] = [
  { id: 'crown_gold', nameVi: 'Vương miện Vàng', nameEn: 'Golden Crown', slot: 'head', rarity: 'legendary', priceCookies: 1200, icon: '👑' },
  { id: 'shades_neon', nameVi: 'Kính râm Neon', nameEn: 'Neon Shades', slot: 'eyes', rarity: 'epic', priceCookies: 650, icon: '🕶️' },
  { id: 'scarf_cozy', nameVi: 'Khăn len Ấm', nameEn: 'Cozy Scarf', slot: 'neck', rarity: 'rare', priceCookies: 400, icon: '🧣' },
  { id: 'jetpack_toy', nameVi: 'Ba lô Tên lửa', nameEn: 'Toy Jetpack', slot: 'back', rarity: 'epic', priceCookies: 800, icon: '🚀' },
  { id: 'bowtie_party', nameVi: 'Nơ Tiệc tùng', nameEn: 'Party Bowtie', slot: 'neck', rarity: 'common', priceCookies: 200, icon: '🎀' },
  { id: 'cape_hero', nameVi: 'Áo choàng Siêu nhân', nameEn: 'Hero Cape', slot: 'back', rarity: 'legendary', priceCookies: 1500, icon: '🦸' },
];

export const DEFAULT_CHALLENGES: DailyChallenge[] = [
  {
    id: 'daily_ko_3',
    titleVi: 'Hạ gục 3 đối thủ trong Arena',
    titleEn: 'KO 3 opponents in Arena',
    progress: 3,
    target: 3,
    xpReward: 400,
    cookieReward: 150,
    claimed: false,
  },
  {
    id: 'daily_matches_2',
    titleVi: 'Chơi 2 trận Bonkimals',
    titleEn: 'Play 2 Bonkimals matches',
    progress: 1,
    target: 2,
    xpReward: 300,
    cookieReward: 100,
    claimed: false,
  },
  {
    id: 'weekly_throw_5',
    titleVi: 'Ném vũ khí trúng 5 lần',
    titleEn: 'Land 5 weapon throws',
    progress: 2,
    target: 5,
    xpReward: 800,
    cookieReward: 350,
    claimed: false,
  },
];

const STORAGE_KEY = 'bonkimals_progression_v1';

export function tierForXp(xp: number): number {
  if (!Number.isFinite(xp) || xp <= 0) return 0;
  return Math.min(BATTLE_PASS_MAX_TIER, Math.floor(xp / XP_PER_TIER));
}

export function createDefaultProgression(): BonkimalsProgressionState {
  return {
    seasonId: 'season-1-plushie-party',
    xp: 1250,
    premiumUnlocked: false,
    claimedFreeTiers: [],
    claimedPremiumTiers: [],
    cookies: 500,
    nemoBucks: 120,
    ownedCosmetics: ['bowtie_party'],
    challenges: DEFAULT_CHALLENGES.map((c) => ({ ...c })),
  };
}

export function addProgressionXp(
  state: BonkimalsProgressionState,
  deltaXp: number,
): BonkimalsProgressionState {
  const maxTotalXp = BATTLE_PASS_MAX_TIER * XP_PER_TIER;
  return {
    ...state,
    xp: Math.min(maxTotalXp, Math.max(0, state.xp + Math.max(0, Math.round(deltaXp)))),
  };
}

export function claimChallengeReward(
  state: BonkimalsProgressionState,
  challengeId: string,
): BonkimalsProgressionState {
  const target = state.challenges.find((c) => c.id === challengeId);
  if (!target || target.claimed || target.progress < target.target) {
    return state;
  }
  const withXp = addProgressionXp(state, target.xpReward);
  return {
    ...withXp,
    cookies: withXp.cookies + target.cookieReward,
    challenges: withXp.challenges.map((c) =>
      c.id === challengeId ? { ...c, claimed: true } : c,
    ),
  };
}

export function purchaseCosmetic(
  state: BonkimalsProgressionState,
  itemId: string,
): BonkimalsProgressionState {
  const item = COSMETIC_SHOP_CATALOG.find((c) => c.id === itemId);
  if (!item || state.ownedCosmetics.includes(itemId) || state.cookies < item.priceCookies) {
    return state;
  }
  return {
    ...state,
    cookies: state.cookies - item.priceCookies,
    ownedCosmetics: [...state.ownedCosmetics, itemId],
  };
}

export function loadBonkimalsProgression(): BonkimalsProgressionState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgression();
    const parsed = JSON.parse(raw) as Partial<BonkimalsProgressionState>;
    return { ...createDefaultProgression(), ...parsed };
  } catch {
    return createDefaultProgression();
  }
}

export function saveBonkimalsProgression(state: BonkimalsProgressionState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
