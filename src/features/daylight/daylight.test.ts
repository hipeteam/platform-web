import { describe, it, expect } from 'vitest';
import { calculateSolarTimes } from './services/solarCalculator';
import { DEFAULT_LOCATION, getStoredLocation } from './services/locationService';
import { QUOTES_DATA, getDailyQuoteIndex } from './services/quoteData';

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
