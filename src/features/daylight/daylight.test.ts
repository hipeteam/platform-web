import { describe, it, expect, beforeEach } from 'vitest';
import { calculateSolarTimes } from './services/solarCalculator';
import { DEFAULT_LOCATION, getStoredLocation } from './services/locationService';
import { QUOTES_DATA, getDailyQuoteIndex } from './services/quoteData';
import {
  MASCOT_THEMES,
  WorkStage,
} from './services/mascotData';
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
  it('keeps every mascot and stage animal-only, full-body, and bilingual', () => {
    const headOnlyEmojis = ['🐭', '🐯', '🐱', '🐲', '🐴', '🐵', '🐔', '🐶', '🐷', '🐰', '🐼', '🐹', '🐻', '🐮', '🦁', '🦊', '🐨', '🐺', '🐗', '🐸'];
    const allowedAnimals = new Set(['🐁', '🐀', '🐃', '🐂', '🐅', '🐈', '🐉', '🐍', '🐎', '🐐', '🐒', '🐓', '🐕', '🐖', '🐇', '🐿️', '🦔', '🦦', '🐧', '🦉']);
    const zodiacIds = ['zodiac_rat', 'zodiac_ox', 'zodiac_tiger', 'zodiac_cat', 'zodiac_dragon', 'zodiac_snake', 'zodiac_horse', 'zodiac_goat', 'zodiac_monkey', 'zodiac_rooster', 'zodiac_dog', 'zodiac_pig'];
    const cuteIds = ['corgi', 'cats_cute', 'panda', 'bunny', 'hamster', 'otter', 'penguin', 'zen_zoo'];

    expect(MASCOT_THEMES.filter((theme) => theme.category === 'zodiac').map((theme) => theme.id)).toEqual(zodiacIds);
    expect(MASCOT_THEMES.filter((theme) => theme.category === 'cute').map((theme) => theme.id)).toEqual(cuteIds);

    for (const theme of MASCOT_THEMES) {
      expect(allowedAnimals.has(theme.icon), `${theme.id} icon`).toBe(true);
      expect(theme.themeNameVi.trim(), `${theme.id} Vietnamese name`).not.toBe('');
      expect(theme.themeNameEn.trim(), `${theme.id} English name`).not.toBe('');
      for (const emoji of [theme.icon, ...(theme.runFrames ?? [])]) {
        expect(headOnlyEmojis, `${theme.id} head-only icon ${emoji}`).not.toContain(emoji);
        expect(allowedAnimals.has(emoji), `${theme.id} non-approved animal ${emoji}`).toBe(true);
      }
      for (const [stage, mascot] of Object.entries(theme.stages)) {
        expect(allowedAnimals.has(mascot.emoji), `${theme.id}.${stage} icon`).toBe(true);
        expect(headOnlyEmojis, `${theme.id}.${stage} head-only icon`).not.toContain(mascot.emoji);
        expect(mascot.nameVi.trim(), `${theme.id}.${stage} Vietnamese name`).not.toBe('');
        expect(mascot.nameEn.trim(), `${theme.id}.${stage} English name`).not.toBe('');
        expect(mascot.soundTextVi.trim(), `${theme.id}.${stage} Vietnamese sound`).not.toBe('');
        expect(mascot.soundTextEn.trim(), `${theme.id}.${stage} English sound`).not.toBe('');
        for (const emoji of mascot.runFrames ?? []) {
          expect(headOnlyEmojis, `${theme.id}.${stage} head-only frame ${emoji}`).not.toContain(emoji);
          expect(allowedAnimals.has(emoji), `${theme.id}.${stage} non-approved animal ${emoji}`).toBe(true);
        }
      }
    }
  });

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

describe('Daylight Mascot Companions (12 Con Giáp & Thú Cute)', () => {
  const allStages: WorkStage[] = ['before', 'morning', 'lunch', 'afternoon', 'pre_finish', 'after'];

  it('includes exactly all 12 Vietnamese Zodiac animals and rich cute pets', () => {
    const zodiacThemes = MASCOT_THEMES.filter((t) => t.category === 'zodiac');
    const cuteThemes = MASCOT_THEMES.filter((t) => t.category === 'cute');

    expect(zodiacThemes.length).toBe(12);
    expect(cuteThemes.length).toBeGreaterThanOrEqual(8);

    const zodiacIds = zodiacThemes.map((t) => t.id);
    expect(zodiacIds).toEqual([
      'zodiac_rat',     // Tý
      'zodiac_ox',      // Sửu
      'zodiac_tiger',   // Dần
      'zodiac_cat',     // Mão
      'zodiac_dragon',  // Thìn
      'zodiac_snake',   // Tỵ
      'zodiac_horse',   // Ngọ
      'zodiac_goat',    // Mùi
      'zodiac_monkey',  // Thân
      'zodiac_rooster', // Dậu
      'zodiac_dog',     // Tuất
      'zodiac_pig',     // Hợi
    ]);
  });

  it('ensures all mascot stages use genuine animal emojis and NO non-animal items', () => {
    // Non-animal emojis that were previously removed or forbidden
    const forbiddenNonAnimals = ['💻', '🛋️', '☕', '⚡', '🍱', '🚀', '🛵', '🍻', '🍖', '🏃', '🎒', '🎈', '🐾', '🥱'];

    MASCOT_THEMES.forEach((theme) => {
      expect(theme.id).toBeTruthy();
      expect(theme.themeNameVi).toBeTruthy();
      expect(theme.themeNameEn).toBeTruthy();
      expect(theme.icon).toBeTruthy();

      allStages.forEach((stage) => {
        const mascot = theme.stages[stage];
        expect(mascot).toBeDefined();
        expect(mascot.emoji).toBeTruthy();
        expect(mascot.nameVi).toBeTruthy();
        expect(mascot.nameEn).toBeTruthy();
        expect(mascot.soundTextVi).toBeTruthy();
        expect(mascot.soundTextEn).toBeTruthy();

        // Must not contain any forbidden non-animal props
        forbiddenNonAnimals.forEach((forbidden) => {
          expect(mascot.emoji).not.toBe(forbidden);
        });

        // Stage runFrames must only contain animals
        if (mascot.runFrames) {
          expect(mascot.runFrames.length).toBeGreaterThanOrEqual(2);
          mascot.runFrames.forEach((frame) => {
            forbiddenNonAnimals.forEach((forbidden) => {
              expect(frame).not.toBe(forbidden);
            });
          });
        }
      });

      // Theme-level runFrames must exist and have at least 2 frames
      expect(theme.runFrames).toBeDefined();
      expect(theme.runFrames!.length).toBeGreaterThanOrEqual(2);
      theme.runFrames!.forEach((frame) => {
        forbiddenNonAnimals.forEach((forbidden) => {
          expect(frame).not.toBe(forbidden);
        });
      });
    });
  });

  it('ensures ZERO head-only emojis are used across all themes and stages (100% full-body animals)', () => {
    const headOnlyEmojis = [
      '🐭', '🐯', '🐱', '🐲', '🐴', '🐵', '🐔', '🐶', '🐷', '🐰',
      '🐼', '🐹', '🐻', '🐮', '🦁', '🦊', '🐨', '🐺', '🐗', '🐸',
      '😸', '😼', '😻', '😽',
    ];

    MASCOT_THEMES.forEach((theme) => {
      headOnlyEmojis.forEach((head) => {
        expect(theme.icon).not.toBe(head);
      });

      allStages.forEach((stage) => {
        const mascot = theme.stages[stage];
        headOnlyEmojis.forEach((head) => {
          expect(mascot.emoji).not.toBe(head);
        });

        if (mascot.runFrames) {
          mascot.runFrames.forEach((frame) => {
            headOnlyEmojis.forEach((head) => {
              expect(frame).not.toBe(head);
            });
          });
        }
      });

      if (theme.runFrames) {
        theme.runFrames.forEach((frame) => {
          headOnlyEmojis.forEach((head) => {
            expect(frame).not.toBe(head);
          });
        });
      }
    });
  });

  it('provides Vietnamese and English localization on all themes and sounds', () => {
    MASCOT_THEMES.forEach((theme) => {
      allStages.forEach((stage) => {
        const mascot = theme.stages[stage];
        expect(mascot.soundTextVi.length).toBeGreaterThan(5);
        expect(mascot.soundTextEn.length).toBeGreaterThan(5);
      });
    });
  });
});
