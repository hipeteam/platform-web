import { describe, it, expect, beforeEach } from 'vitest';
import {
  beastInventoryService,
  createStarterBeast,
  isFairOpeningRoster,
  rollFairStarterSpecies,
  STORAGE_KEY_FULL_DEPLOY_RESET_V2,
  STORAGE_KEY_FULL_DEPLOY_RESET_V3,
  STORAGE_KEY_FULL_DEPLOY_RESET_V4,
  STORAGE_KEY_FULL_DEPLOY_RESET_V5,
  STORAGE_KEY_FULL_DEPLOY_RESET_V6,
  CURRENT_SAVE_SEASON,
  isCurrentSaveSeason,
} from './beastInventoryService';

describe('Safe Full Season Wipe & Starter Reset for New Deploy', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => { store.set(key, value); },
      removeItem: (key: string) => { store.delete(key); },
      clear: () => { store.clear(); },
      key: (index: number) => [...store.keys()][index] ?? null,
      get length() { return store.size; },
    };
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: mockStorage });
    beastInventoryService.resetForTests();
  });

  it('safely wipes all legacy beasts, levels, and progress for existing users and awards starter season package', () => {
    // 1. Simulate an old account with high-level beasts and progressed state
    const oldBeast1 = createStarterBeast('ember_lizard', 'Hỏa Thần Cũ');
    oldBeast1.level = 65;
    oldBeast1.xp = 4000;
    oldBeast1.stars = 4;

    const oldBeast2 = createStarterBeast('aberrant_wolf', 'Sói Dị Biến');
    oldBeast2.level = 50;
    oldBeast2.stars = 3;

    const oldBeast3 = createStarterBeast('void_emperor', 'Hư Không Đế');
    oldBeast3.level = 60;
    oldBeast3.stars = 5;

    beastInventoryService.saveBeasts([oldBeast1, oldBeast2, oldBeast3]);
    beastInventoryService.saveActiveTeam([oldBeast1.instanceId, oldBeast2.instanceId, oldBeast3.instanceId]);
    beastInventoryService.markStageCleared(0);
    beastInventoryService.unlockBiome('volcano');

    expect(beastInventoryService.getBeasts().length).toBe(3);
    expect(beastInventoryService.getBeasts()[0].level).toBe(65);

    // 2. Execute the Safe Full Deploy Reset
    const wipeResult = beastInventoryService.checkAndApplyFullDeployReset();

    expect(wipeResult.migrated).toBe(true);
    expect(wipeResult.previousBeastsCount).toBe(3);
    expect(wipeResult.starterBeasts.length).toBe(4);
    expect(wipeResult.resources.gems).toBe(400);
    expect(wipeResult.resources.gold).toBe(2500);
    expect(wipeResult.resources.shards).toBe(24);
    expect(wipeResult.resources.stamina).toBe(10);

    // 3. Verify beasts are completely fresh starters at Level 1, 0 XP, 1 Star
    const currentBeasts = beastInventoryService.getBeasts();
    expect(currentBeasts.length).toBe(4);
    expect(currentBeasts.every((b) => b.level === 1)).toBe(true);
    expect(currentBeasts.every((b) => b.xp === 0)).toBe(true);
    expect(currentBeasts.every((b) => b.stars === 1)).toBe(true);
    expect(isFairOpeningRoster(currentBeasts.map((b) => b.speciesId))).toBe(true);

    // 4. Verify Active Team is bound to the new starter beasts
    const team = beastInventoryService.getActiveTeam();
    expect(team.length).toBe(4);
    expect(team.every((b) => b.level === 1)).toBe(true);
    expect(isFairOpeningRoster(team.map((b) => b.speciesId))).toBe(true);

    // 5. Verify Campaign Progress & Biomes are reset safely
    expect(beastInventoryService.getUnlockedStageIdx()).toBe(0); // Ải 1
    expect(beastInventoryService.getClearedStageIds()).toEqual([]);
    expect(beastInventoryService.getUnlockedBiomes()).toEqual(['forest']);
  });

  it('strictly runs ONCE: subsequent calls or app reloads preserve ongoing gameplay and level-ups', () => {
    // Simulate legacy user reset
    const oldBeast = createStarterBeast('ember_lizard', 'Old Beast');
    oldBeast.level = 45;
    beastInventoryService.saveBeasts([oldBeast]);

    const firstRun = beastInventoryService.checkAndApplyFullDeployReset();
    expect(firstRun.migrated).toBe(true);

    // Player now levels up their new starter beast to Level 12 and gains EXP
    const starters = beastInventoryService.getBeasts();
    starters[0].level = 12;
    starters[0].xp = 500;
    beastInventoryService.saveBeasts(starters);

    // Player gains resources from playing
    const res = beastInventoryService.getResources();
    res.gems = 1500;
    res.gold = 10000;
    beastInventoryService.saveResources(res);

    // Subsequent call (e.g. page refresh or reopening app)
    const secondRun = beastInventoryService.checkAndApplyFullDeployReset();
    expect(secondRun.migrated).toBe(false);

    // Player's new level 12 and new resources MUST NOT be wiped!
    const recheckedBeasts = beastInventoryService.getBeasts();
    expect(recheckedBeasts[0].level).toBe(12);
    expect(recheckedBeasts[0].xp).toBe(500);

    const recheckedRes = beastInventoryService.getResources();
    expect(recheckedRes.gems).toBe(1500);
    expect(recheckedRes.gold).toBe(10000);
  });

  it('wipes previous-beta accounts even if they already received the V2 reset', () => {
    const oldBeast = createStarterBeast('void_emperor', 'Beta Boss');
    oldBeast.level = 40;
    oldBeast.stars = 4;
    beastInventoryService.saveBeasts([oldBeast]);
    localStorage.setItem(STORAGE_KEY_FULL_DEPLOY_RESET_V2, 'true');
    localStorage.setItem('anima_pvp_elo_profile_v1_guest', JSON.stringify({ rating: 1800 }));
    localStorage.setItem('slither_career_stats_v1', JSON.stringify({ wins: 9 }));

    const wipeResult = beastInventoryService.checkAndApplyFullDeployReset();
    expect(wipeResult.migrated).toBe(true);
    expect(beastInventoryService.getBeasts().every((beast) => beast.level === 1)).toBe(true);
    expect(isFairOpeningRoster(beastInventoryService.getBeasts().map((beast) => beast.speciesId))).toBe(true);
    expect(localStorage.getItem(STORAGE_KEY_FULL_DEPLOY_RESET_V3)).toBe('true');
    expect(localStorage.getItem(STORAGE_KEY_FULL_DEPLOY_RESET_V4)).toBe('true');
    expect(localStorage.getItem(STORAGE_KEY_FULL_DEPLOY_RESET_V5)).toBe('true');
    expect(localStorage.getItem('anima_pvp_elo_profile_v1_guest')).toBeNull();
    expect(localStorage.getItem('slither_career_stats_v1')).toBeNull();
  });

  it('wipes V3 season accounts so gems, beasts, and levels match a new player', () => {
    const oldBeast = createStarterBeast('phoenix_solar', 'Chu Tước Cũ');
    oldBeast.level = 28;
    oldBeast.stars = 3;
    beastInventoryService.saveBeasts([oldBeast]);
    const rich = beastInventoryService.getResources();
    rich.gems = 9000;
    rich.gold = 80000;
    rich.shards = 400;
    beastInventoryService.saveResources(rich);
    localStorage.setItem(STORAGE_KEY_FULL_DEPLOY_RESET_V3, 'true');
    localStorage.setItem(STORAGE_KEY_FULL_DEPLOY_RESET_V2, 'true');

    const wipeResult = beastInventoryService.checkAndApplyFullDeployReset();
    expect(wipeResult.migrated).toBe(true);
    expect(wipeResult.resources.gems).toBe(400);
    expect(wipeResult.resources.gold).toBe(2500);
    expect(wipeResult.resources.shards).toBe(24);
    expect(isFairOpeningRoster(beastInventoryService.getBeasts().map((beast) => beast.speciesId))).toBe(true);
    expect(beastInventoryService.getBeasts().every((beast) => beast.level === 1 && beast.stars === 1)).toBe(true);
    expect(localStorage.getItem(STORAGE_KEY_FULL_DEPLOY_RESET_V4)).toBe('true');
    expect(localStorage.getItem(STORAGE_KEY_FULL_DEPLOY_RESET_V5)).toBe('true');
    expect(beastInventoryService.exportSnapshot().season).toBe(CURRENT_SAVE_SEASON);
  });

  it('wipes accounts that already received the November newbie reset', () => {
    const veteran = createStarterBeast('ember_lizard', 'Đã chơi');
    veteran.level = 9;
    beastInventoryService.saveBeasts([veteran]);
    localStorage.setItem(STORAGE_KEY_FULL_DEPLOY_RESET_V4, 'true');

    const wipeResult = beastInventoryService.checkAndApplyFullDeployReset();
    expect(wipeResult.migrated).toBe(true);
    expect(isCurrentSaveSeason({ season: 'newbie-2026-11' })).toBe(false);
    expect(isFairOpeningRoster(beastInventoryService.getBeasts().map((beast) => beast.speciesId))).toBe(true);
    expect(beastInventoryService.exportSnapshot().season).toBe(CURRENT_SAVE_SEASON);
  });

  it('resets each account slot independently and never wipes another account slot', () => {
    const firstAccountBeast = createStarterBeast('ember_lizard', 'Tài khoản một');
    firstAccountBeast.level = 14;
    beastInventoryService.switchSlot('user:one');
    beastInventoryService.saveBeasts([firstAccountBeast]);

    const secondAccountBeast = createStarterBeast('gale_falcon', 'Tài khoản hai');
    secondAccountBeast.level = 21;
    beastInventoryService.switchSlot('user:two');
    beastInventoryService.saveBeasts([secondAccountBeast]);

    // A previous release's global V5 flag must not suppress this season's per-account reset.
    localStorage.setItem(STORAGE_KEY_FULL_DEPLOY_RESET_V5, 'true');
    beastInventoryService.switchSlot('user:one');
    const firstReset = beastInventoryService.checkAndApplyFullDeployReset();
    expect(firstReset.migrated).toBe(true);
    expect(beastInventoryService.getActiveSlot()).toBe('user:one');
    expect(beastInventoryService.getBeasts()).toHaveLength(4);
    expect(localStorage.getItem(`${STORAGE_KEY_FULL_DEPLOY_RESET_V6}::user:one`)).toBe('true');

    beastInventoryService.switchSlot('user:two');
    expect(beastInventoryService.getBeasts()[0]?.nickname).toBe('Tài khoản hai');
    const secondReset = beastInventoryService.checkAndApplyFullDeployReset();
    expect(secondReset.migrated).toBe(true);
    expect(beastInventoryService.getBeasts()).toHaveLength(4);
    expect(localStorage.getItem(`${STORAGE_KEY_FULL_DEPLOY_RESET_V6}::user:two`)).toBe('true');

    beastInventoryService.switchSlot('user:one');
    expect(beastInventoryService.checkAndApplyFullDeployReset().migrated).toBe(false);
  });

  it('initializes cleanly for brand new accounts without false positive migration dialog', () => {
    // Brand new device with zero existing data
    const result = beastInventoryService.checkAndApplyFullDeployReset();
    expect(result.migrated).toBe(false);
    expect(result.previousBeastsCount).toBe(0);

    // Brand new user still gets standard starter team
    const beasts = beastInventoryService.getBeasts();
    expect(beasts.length).toBe(4);
    expect(beasts.every((b) => b.level === 1)).toBe(true);
    expect(isFairOpeningRoster(beasts.map((beast) => beast.speciesId))).toBe(true);
  });

  it('rolls one fair common per 4v4 role and keeps the low end of the random range deterministic', () => {
    expect(rollFairStarterSpecies(() => 0)).toEqual(['ember_lizard', 'aqua_turtle', 'rabbit_moon', 'fox_spirit']);
    expect(rollFairStarterSpecies(() => 0.999)).toEqual(['rift_wolf', 'bone_sentinel', 'spore_mushnub', 'static_finch']);
    for (let i = 0; i < 40; i += 1) {
      expect(isFairOpeningRoster(rollFairStarterSpecies())).toBe(true);
    }
  });

  it('shows starter summon modal for brand new users and marks claimed once redeemed', () => {
    localStorage.clear();
    beastInventoryService.switchSlot('guest');
    beastInventoryService.checkAndApplyFullDeployReset();
    expect(beastInventoryService.hasClaimedStarterBeasts()).toBe(false);

    const starters = beastInventoryService.claimStarterBeasts();
    expect(starters).toHaveLength(4);
    expect(beastInventoryService.hasClaimedStarterBeasts()).toBe(true);
  });

  it('recognizes legacy players with gameplay progress as already claimed without bothering them', () => {
    localStorage.clear();
    beastInventoryService.switchSlot('guest');
    const veteran = createStarterBeast('ember_lizard', 'Cựu Binh');
    veteran.level = 5;
    beastInventoryService.saveBeasts([veteran]);
    expect(beastInventoryService.hasClaimedStarterBeasts()).toBe(true);
  });
});
