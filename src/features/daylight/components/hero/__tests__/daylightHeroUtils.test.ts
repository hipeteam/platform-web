import { describe, it, expect } from 'vitest';
import {
  VIRAL_STATUS_PHRASES,
  WORKDAY_MARKS,
  resolveDaylightStage,
  pickViralStatusPhrase,
  compactNearRainLine,
} from '../daylightHeroUtils';

describe('daylightHeroUtils', () => {
  it('maps minutesPastMidnight to the expected workday stage slots', () => {
    expect(resolveDaylightStage(7 * 60 + 30)).toBe('before');
    expect(resolveDaylightStage(8 * 60 + 30)).toBe('preparation');
    expect(resolveDaylightStage(10 * 60)).toBe('morning');
    expect(resolveDaylightStage(11 * 60 + 50)).toBe('lunch_prepare');
    expect(resolveDaylightStage(12 * 60 + 15)).toBe('lunch_eat');
    expect(resolveDaylightStage(12 * 60 + 45)).toBe('lunch_nap');
    expect(resolveDaylightStage(15 * 60)).toBe('afternoon');
    expect(resolveDaylightStage(17 * 60 + 20)).toBe('pre_finish');
    expect(resolveDaylightStage(19 * 60)).toBe('after');
  });

  it('preserves non-empty VIRAL_STATUS_PHRASES in both vi and en across all keys', () => {
    const keys = Object.keys(VIRAL_STATUS_PHRASES) as Array<keyof typeof VIRAL_STATUS_PHRASES>;
    expect(keys.length).toBeGreaterThanOrEqual(8);
    for (const key of keys) {
      expect(VIRAL_STATUS_PHRASES[key].vi.length).toBeGreaterThan(0);
      expect(VIRAL_STATUS_PHRASES[key].en.length).toBeGreaterThan(0);
    }
  });

  it('picks deterministic and bounded viral status phrases for vi and en', () => {
    const viPhrase = pickViralStatusPhrase('morning', 'vi', 0);
    const enPhrase = pickViralStatusPhrase('morning', 'en', 0);
    expect(viPhrase).toBe(VIRAL_STATUS_PHRASES.morning.vi[0]);
    expect(enPhrase).toBe(VIRAL_STATUS_PHRASES.morning.en[0]);

    // Wraps negative or large seeds safely within bounds
    const wrapped = pickViralStatusPhrase('afternoon', 'en', 999);
    expect(VIRAL_STATUS_PHRASES.afternoon.en).toContain(wrapped);
    const negativeSeed = pickViralStatusPhrase('after', 'vi', -3);
    expect(VIRAL_STATUS_PHRASES.after.vi).toContain(negativeSeed);
  });

  it('formats compactNearRainLine accurately by rain probability and language', () => {
    expect(compactNearRainLine('vi', 80, true)).toContain('80%');
    expect(compactNearRainLine('vi', 45, false)).toContain('45%');
    expect(compactNearRainLine('vi', 10, false)).toMatch(/khô/i);
    expect(compactNearRainLine('en', 75, true)).toContain('75%');
    expect(compactNearRainLine('en', 10, false)).toMatch(/dry/i);
  });

  it('defines ordered WORKDAY_MARKS from 0% to 100%', () => {
    expect(WORKDAY_MARKS[0].at).toBe(0);
    expect(WORKDAY_MARKS[WORKDAY_MARKS.length - 1].at).toBe(100);
  });
});
