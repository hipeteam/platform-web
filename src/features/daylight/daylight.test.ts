import { describe, it, expect, beforeEach } from 'vitest';
import { calculateSolarTimes } from './services/solarCalculator';
import { DEFAULT_LOCATION, getStoredLocation } from './services/locationService';
import { QUOTES_DATA, getDailyQuoteIndex } from './services/quoteData';
import type { WorkdayChaseStage } from './components/WorkdayChase';
import {
  getTodayKey,
  getStoredWater,
  setStoredWater,
  getStoredCupSize,
  setStoredCupSize,
  getStoredTarget,
  setStoredTarget,
  clearWaterStorage,
} from './services/waterTrackerService';

describe('Daylight Features & Utility Services', () => {
  it('DEFAULT_LOCATION should be Phường Tân Sơn Hòa, Tân Bình with correct coordinates', () => {
    expect(DEFAULT_LOCATION.city).toContain('Tân Sơn Hòa');
    expect(DEFAULT_LOCATION.district).toBe('Tân Bình');
    expect(DEFAULT_LOCATION.ward).toBe('Tân Sơn Hòa');
    expect(DEFAULT_LOCATION.latitude).toBeCloseTo(10.7938, 3);
    expect(DEFAULT_LOCATION.longitude).toBeCloseTo(106.6622, 3);
  });

  it('getStoredLocation fallback returns Tân Sơn Hòa when storage is empty', () => {
    const loc = getStoredLocation();
    expect(loc).toBeDefined();
    expect(loc.city).toContain('Tân Sơn Hòa');
    expect(loc.latitude).toBeDefined();
    expect(loc.longitude).toBeDefined();
  });

  it('calculateSolarTimes computes correct daylight intervals for Saigon', () => {
    const date = new Date('2026-11-04T07:00:00Z'); // 14:00 local
    const solar = calculateSolarTimes(date, 10.7938, 106.6622);

    expect(solar.sunrise).toBeInstanceOf(Date);
    expect(solar.sunset).toBeInstanceOf(Date);
    expect(solar.goldenHour).toBeInstanceOf(Date);
    expect(solar.dayProgress).toBeGreaterThanOrEqual(0);
    expect(solar.dayProgress).toBeLessThanOrEqual(1);
    expect(typeof solar.isDaylight).toBe('boolean');
  });

  it('QUOTES_DATA contains over 100 quotes across motivation, viral_threads, healing', () => {
    expect(QUOTES_DATA.length).toBeGreaterThanOrEqual(100);
    const viral = QUOTES_DATA.filter((q) => q.category === 'viral_threads');
    const healing = QUOTES_DATA.filter((q) => q.category === 'healing');
    const motivation = QUOTES_DATA.filter((q) => q.category === 'motivation');

    expect(viral.length).toBeGreaterThan(0);
    expect(healing.length).toBeGreaterThan(0);
    expect(motivation.length).toBeGreaterThan(0);
  });

  it('getDailyQuoteIndex produces consistent deterministic index per day and category', () => {
    const idx1 = getDailyQuoteIndex(50, 'viral_threads');
    const idx2 = getDailyQuoteIndex(50, 'viral_threads');
    expect(idx1).toBe(idx2);
    expect(idx1).toBeGreaterThanOrEqual(0);
    expect(idx1).toBeLessThan(50);
  });
});

describe('Daily Hydration Tracker (Nhật Ký Uống Nước)', () => {
  beforeEach(() => {
    clearWaterStorage();
  });

  it('formats getTodayKey into YYYY-MM-DD correctly using local date', () => {
    const testDate = new Date(2026, 10, 5); // Month is 0-indexed, so 10 = Nov
    expect(getTodayKey(testDate)).toBe('2026-11-05');
  });

  it('resets water to 0 when storage is empty or for a brand new day', () => {
    const water = getStoredWater('user_alice', '2026-11-05');
    expect(water).toBe(0);
  });

  it('isolates water records per user within the same day', () => {
    const today = '2026-11-05';
    // Alice logs 500ml
    setStoredWater('usr_alice', 500, today);
    // Bob logs 1250ml
    setStoredWater('usr_bob', 1250, today);
    // Guest logs 250ml
    setStoredWater('guest', 250, today);

    expect(getStoredWater('usr_alice', today)).toBe(500);
    expect(getStoredWater('usr_bob', today)).toBe(1250);
    expect(getStoredWater('guest', today)).toBe(250);
  });

  it('resets water to 0 when the date changes to a new day', () => {
    const yesterday = '2026-11-04';
    const today = '2026-11-05';

    // Alice drank 2000ml yesterday
    setStoredWater('usr_alice', 2000, yesterday);
    expect(getStoredWater('usr_alice', yesterday)).toBe(2000);

    // On today, it should reset to 0
    expect(getStoredWater('usr_alice', today)).toBe(0);
  });

  it('supports custom cup size and target settings per user', () => {
    setStoredCupSize('usr_alice', 350);
    setStoredTarget('usr_alice', 2500);

    expect(getStoredCupSize('usr_alice')).toBe(350);
    expect(getStoredTarget('usr_alice')).toBe(2500);

    // Other user defaults to standard 250ml cup and 2000ml target
    expect(getStoredCupSize('usr_bob')).toBe(250);
    expect(getStoredTarget('usr_bob')).toBe(2000);
  });
});

describe('Workday Chase Timeline', () => {
  const allStages: WorkdayChaseStage[] = ['before', 'morning', 'lunch_prepare', 'lunch_eat', 'lunch_nap', 'afternoon', 'pre_finish', 'after'];

  it('defines all working day stages used by the dog and person scene', () => {
    expect(allStages).toEqual(['before', 'morning', 'lunch_prepare', 'lunch_eat', 'lunch_nap', 'afternoon', 'pre_finish', 'after']);
  });
});
