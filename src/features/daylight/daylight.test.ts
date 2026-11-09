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
import { birthProfile, dayFortune, dayPillar, fortuneSeenKey, lunarDateLabel, readBirthYear, saveBirthYear } from './services/dayFortune';
import { commuteOutlookLine, isWeekendRest, remainingWorkLine, vietnamWeekday, workdayLead } from './services/remainingWorkLine';
import { clearCachedWeather, readCachedWeather, writeCachedWeather } from './services/weatherApi';
import type { CurrentWeather } from './types/daylight.types';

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

describe('remaining workday line', () => {
  it('keeps a playful line when about 1h20 remains until 18:00', () => {
    const line = remainingWorkLine('vi', 'working', 80 * 60);
    expect(line).toContain('1 giờ 20 phút');
    expect(line).toMatch(/não xếp balo/i);
    expect(line).not.toBe('Còn 1 giờ 20 phút nữa tan làm.');
  });

  it('switches to a last-hour joke under 60 minutes', () => {
    expect(remainingWorkLine('vi', 'working', 40 * 60)).toMatch(/đừng ai giao task/i);
  });

  it('celebrates after clock-out without going blunt', () => {
    expect(remainingWorkLine('vi', 'after', 0)).toMatch(/máy tắt/i);
  });

  it('folds the clock-out line into the evening greeting', () => {
    const lead = workdayLead('vi', 20 * 60 + 23, 'after', 0);
    expect(lead.title).toBe('Chào buổi tối');
    expect(lead.icon).toBe('🌆');
    expect(lead.detail).toMatch(/máy tắt, người về/i);
  });

  it('uses the lunch milestone instead of the evening line', () => {
    const lead = workdayLead('vi', 12 * 60 + 10, 'working', 5 * 3600 + 50 * 60);
    expect(lead.title).toBe('Chào buổi trưa');
    expect(lead.detail).toMatch(/đang ăn trưa/i);
  });

  it('treats Saturday and Sunday in Vietnam as rest days', () => {
    expect(vietnamWeekday(new Date('2026-11-07T03:00:00Z'))).toBe(6);
    expect(vietnamWeekday(new Date('2026-11-08T03:00:00Z'))).toBe(0);
    expect(vietnamWeekday(new Date('2026-11-06T03:00:00Z'))).toBe(5);
    expect(isWeekendRest(6)).toBe(true);
    expect(isWeekendRest(0)).toBe(true);
    expect(isWeekendRest(5)).toBe(false);
  });

  it('keeps the workday bar still on Saturday and Sunday', () => {
    const saturday = workdayLead('vi', 10 * 60 + 45, 'off', 0, 6);
    const sunday = workdayLead('vi', 15 * 60, 'off', 0, 0);
    expect(saturday.icon).toBe('☕');
    expect(saturday.detail).toMatch(/sáng thứ bảy/i);
    expect(saturday.detail).toMatch(/ngày nghỉ/i);
    expect(saturday.detail).not.toMatch(/tan làm|vào ca/i);
    expect(sunday.icon).toBe('🌿');
    expect(sunday.detail).toMatch(/chiều chủ nhật/i);
    expect(sunday.detail).toMatch(/mai mới vào ca/i);
  });

  it('keeps Saturday night on the day off and Sunday lunch unhurried', () => {
    expect(workdayLead('vi', 23 * 60, 'off', 0, 6).detail).toMatch(/mai vẫn là ngày nghỉ/i);
    expect(workdayLead('vi', 12 * 60 + 20, 'off', 0, 0).detail).toMatch(/chiều vẫn còn nghỉ/i);
  });

  it('points Sunday night toward Monday’s shift', () => {
    const lead = workdayLead('vi', 22 * 60 + 10, 'off', 0, 0);
    expect(lead.detail).toMatch(/mai lại vào ca/i);
  });

  it('stops telling you to leave once the 18:00 commute has passed', () => {
    const evening = commuteOutlookLine('vi', 20 * 60 + 17, 29, 50, true);
    expect(evening).toMatch(/dự báo lúc tan làm/i);
    expect(evening).not.toMatch(/nên mang/i);
    expect(commuteOutlookLine('vi', 10 * 60, 29, 50, true)).toMatch(/nên mang theo áo mưa/i);
    expect(commuteOutlookLine('vi', 10 * 60, 29, 50, true, true)).toMatch(/ra ngoài sáng nay/i);
    expect(commuteOutlookLine('vi', 16 * 60, 29, 50, true, true)).toMatch(/ra ngoài chiều nay/i);
    expect(commuteOutlookLine('vi', 10 * 60, 29, 50, true, true)).not.toMatch(/tan làm/i);
  });
});

describe('playful day fortune', () => {
  it('reads 1 January 1900 as Giáp Tuất', () => {
    expect(dayPillar({ year: 1900, month: 1, day: 1 })).toMatchObject({ stem: 'Giáp', branch: 'Tuất' });
  });

  it('maps a birth year to its animal and nạp âm', () => {
    expect(birthProfile(1984)).toMatchObject({ animal: 'Tý', element: 'Kim', napAm: 'Hải Trung Kim' });
    expect(birthProfile(1991)).toMatchObject({ animal: 'Mùi', element: 'Thổ', napAm: 'Lộ Bàng Thổ' });
    expect(birthProfile(1800)).toBeNull();
  });

  it('personalizes the weekend line for a signed-in birth year', () => {
    const fortune = dayFortune({
      lang: 'vi',
      date: new Date('2026-11-07T03:00:00Z'),
      displayName: 'Tên',
      birthYear: 1991,
    });
    expect(fortune.title).toMatch(/gieo quẻ hôm nay/i);
    expect(fortune.detail).toMatch(/29 tháng 9/);
    expect(fortune.detail).toMatch(/tuổi Mùi/);
    expect(fortune.detail).not.toMatch(/1991|Tên/);
    expect(fortune.detail).toMatch(/ngày hơi lệch/i);
    expect(fortune.detail).not.toMatch(/lộ bàng/i);
    expect(fortune.accent).toBe('#34d399');
    expect(fortune.detail).not.toMatch(/ất dậu/i);
    expect(fortune.note).toBe('');
    expect(`${fortune.title} ${fortune.detail} ${fortune.note}`).not.toMatch(/cho vui/i);
  });

  it('speaks the Vietnam lunar date instead of the stem-branch name', () => {
    expect(lunarDateLabel(new Date('2026-11-07T03:00:00Z')).vi).toBe('29 tháng 9');
    expect(lunarDateLabel(new Date('2026-02-17T03:00:00Z')).vi).toBe('mùng 1 tháng 1');
    expect(lunarDateLabel(new Date('2025-07-25T04:00:00Z')).vi).toBe('mùng 1 tháng 6 nhuận');
  });

  it('keys the welcome popup to the Vietnam calendar day', () => {
    expect(fortuneSeenKey(new Date('2026-11-07T03:00:00Z'))).toBe('daylight_fortune_seen_2026-11-07');
  });

  it('provides a complete practical lot and action tips even without a birth year', () => {
    const fortune = dayFortune({ lang: 'vi', date: new Date('2026-11-07T03:00:00Z') });
    expect(fortune.title).toMatch(/gieo quẻ hôm nay/i);
    expect(fortune.detail).toMatch(/29 tháng 9/);
    expect(fortune.detail).toMatch(/màu hợp ngày: xanh lá/i);
    expect(fortune.lotNumber).toBeGreaterThan(0);
    expect(fortune.lotName.vi.length).toBeGreaterThan(3);
    expect(fortune.actionTips.work.vi.length).toBeGreaterThan(10);
    expect(fortune.actionTips.mindset.vi.length).toBeGreaterThan(10);
    expect(fortune.actionTips.wellness.vi.length).toBeGreaterThan(10);
    expect(fortune.detail).not.toMatch(/ất dậu/i);
    expect(fortune.note).toMatch(/nhập năm sinh/i);
  });

  it('draws a new lot when castOffset increments and supports guest birth year storage', () => {
    const first = dayFortune({ lang: 'vi', date: new Date('2026-11-07T03:00:00Z'), castOffset: 0 });
    const second = dayFortune({ lang: 'vi', date: new Date('2026-11-07T03:00:00Z'), castOffset: 1 });
    expect(second.lotNumber).not.toBe(first.lotNumber);
    expect(second.lotName.vi).not.toBe(first.lotName.vi);

    saveBirthYear(undefined, 1996);
    expect(readBirthYear(undefined)).toBe(1996);
    saveBirthYear(undefined, null);
  });
});

describe('Weather snapshot cache', () => {
  const sample: CurrentWeather = {
    temperature: 31,
    feelsLike: 34,
    conditionCode: 'PARTLY_CLOUDY',
    conditionText: { vi: 'Ít mây', en: 'Partly Cloudy' },
    humidity: 70,
    windSpeed: 8,
    uvIndex: 6,
    precipitation: 0,
    isDay: true,
    locationName: 'Tân Sơn Hòa',
    lastUpdated: '17:00',
  };

  beforeEach(() => {
    clearCachedWeather();
  });

  it('returns the last snapshot for the same coordinates after reload', () => {
    writeCachedWeather(10.7938, 106.6622, sample);
    expect(readCachedWeather(10.7938, 106.6622)?.temperature).toBe(31);
  });

  it('ignores a snapshot from a different location', () => {
    writeCachedWeather(10.7938, 106.6622, sample);
    expect(readCachedWeather(21.0285, 105.8542)).toBeUndefined();
  });
});

describe('Workday Chase Timeline', () => {
  const allStages: WorkdayChaseStage[] = ['before', 'morning', 'lunch_prepare', 'lunch_eat', 'lunch_nap', 'afternoon', 'pre_finish', 'after'];

  it('defines all working day stages used by the dog and person scene', () => {
    expect(allStages).toEqual(['before', 'morning', 'lunch_prepare', 'lunch_eat', 'lunch_nap', 'afternoon', 'pre_finish', 'after']);
  });
});
