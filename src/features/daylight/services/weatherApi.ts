import { CurrentWeather, WeatherConditionCode, ShortForecast, CommuteForecast, HourlyForecastItem, DailyForecastItem } from '../types/daylight.types';

// Map WMO Weather Interpretation Codes (Open-Meteo)
export function mapWmoCodeToCondition(wmoCode: number): {
  code: WeatherConditionCode;
  text: { vi: string; en: string };
} {
  switch (wmoCode) {
    case 0:
      return { code: 'CLEAR', text: { vi: 'Trời quang đãng', en: 'Clear Sky' } };
    case 1:
    case 2:
      return { code: 'PARTLY_CLOUDY', text: { vi: 'Ít mây, nắng nhẹ', en: 'Partly Cloudy' } };
    case 3:
      return { code: 'CLOUDY', text: { vi: 'Trời nhiều mây', en: 'Overcast' } };
    case 45:
    case 48:
      return { code: 'FOG', text: { vi: 'Sương mù', en: 'Foggy' } };
    case 51:
    case 53:
    case 55:
    case 61:
    case 63:
      return { code: 'RAIN', text: { vi: 'Mưa rào nhẹ', en: 'Light Rain' } };
    case 65:
    case 80:
    case 81:
    case 82:
      return { code: 'HEAVY_RAIN', text: { vi: 'Mưa to nặng hạt', en: 'Heavy Rain' } };
    case 71:
    case 73:
    case 75:
    case 85:
      return { code: 'SNOW', text: { vi: 'Tuyết rơi', en: 'Snowfall' } };
    case 95:
    case 96:
    case 99:
      return { code: 'THUNDERSTORM', text: { vi: 'Giông sét & sấm chớp', en: 'Thunderstorm' } };
    default:
      return { code: 'PARTLY_CLOUDY', text: { vi: 'Thời tiết êm dịu', en: 'Mild Weather' } };
  }
}

/**
 * Fetch current real-time weather & short-term forecast from Open-Meteo API
 */
export async function fetchLiveWeather(
  latitude: number = 21.0285,
  longitude: number = 105.8542,
  locationLabel: string = 'Hà Nội'
): Promise<CurrentWeather> {
  // Using Open-Meteo with high-resolution seamless multi-model ensemble (best_match)
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&hourly=uv_index,temperature_2m,weather_code,precipitation_probability,precipitation&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&models=best_match`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Open-Meteo HTTP error: ${response.status}`);
    }
    const data = await response.json();
    const current = data.current;
    const condition = mapWmoCodeToCondition(current.weather_code);

    const now = new Date();
    const currentHour = now.getHours();

    // UV index of current hour
    const uvIndex = data.hourly?.uv_index?.[currentHour] ?? 4.2;

    // Build short-term forecast (Next 1-2 hours)
    const hourlyTimes: string[] = data.hourly?.time ?? [];
    const hourlyProbs: number[] = data.hourly?.precipitation_probability ?? [];
    const hourlyPrecip: number[] = data.hourly?.precipitation ?? [];
    const hourlyCodes: number[] = data.hourly?.weather_code ?? [];
    const hourlyTemps: number[] = data.hourly?.temperature_2m ?? [];

    const next1HourProb = hourlyProbs[currentHour + 1] ?? 0;
    const next2HoursProb = Math.max(next1HourProb, hourlyProbs[currentHour + 2] ?? 0);
    const nextHourPrecip = (hourlyPrecip[currentHour + 1] ?? 0) + (hourlyPrecip[currentHour + 2] ?? 0);
    const hasRainSoon = next2HoursProb >= 40 || nextHourPrecip > 0.5;

    let nextHourSummary: { vi: string; en: string };
    if (next2HoursProb >= 70 || nextHourPrecip >= 2.0) {
      nextHourSummary = {
        vi: `Khả năng cao có mưa rào trong 1-2 giờ tới (${next2HoursProb}%).`,
        en: `High chance of rain in the next 1-2 hours (${next2HoursProb}%).`,
      };
    } else if (next2HoursProb >= 40 || nextHourPrecip > 0.2) {
      nextHourSummary = {
        vi: `Có thể có mưa nhẹ rải rác trong 1-2 giờ tới (${next2HoursProb}%).`,
        en: `Scattered light rain possible in the next 1-2 hours (${next2HoursProb}%).`,
      };
    } else {
      nextHourSummary = {
        vi: 'Trời khô ráo, không có mưa trong 1-2 giờ tới.',
        en: 'Clear and dry conditions expected for the next 1-2 hours.',
      };
    }

    // Build commute forecast (specifically targeting 18:00 tan làm)
    // Find index for today's 18:00
    let commuteForecast: CommuteForecast | null = null;
    const commuteHour = 18;
    const commuteIndex = hourlyTimes.findIndex((t) => t.includes(`T${commuteHour}:00`));

    if (commuteIndex !== -1 && commuteIndex < hourlyTimes.length) {
      const commuteTemp = Math.round(hourlyTemps[commuteIndex] ?? 28);
      const commuteCode = hourlyCodes[commuteIndex] ?? 1;
      const commuteCondition = mapWmoCodeToCondition(commuteCode);
      const commuteRainProb = hourlyProbs[commuteIndex] ?? 10;
      const commutePrcp = hourlyPrecip[commuteIndex] ?? 0;

      let advice: { vi: string; en: string };
      if (commuteRainProb >= 50 || commuteCondition.code.includes('RAIN') || commuteCondition.code === 'THUNDERSTORM') {
        advice = {
          vi: `Khả năng mưa ${commuteRainProb}%. Bạn nên chuẩn bị sẵn áo mưa hoặc ô trước khi tan làm nhé! 🌧️`,
          en: `${commuteRainProb}% rain chance. Pack an umbrella or raincoat before heading home! 🌧️`,
        };
      } else if (commuteTemp >= 34) {
        advice = {
          vi: `Trời còn khá oi nóng (${commuteTemp}°C). Bạn nên mặc áo chống nắng và uống nước khi di chuyển. ☀️`,
          en: `Warm commute (${commuteTemp}°C). Stay hydrated and sun-protected on your way home. ☀️`,
        };
      } else {
        advice = {
          vi: `Thời tiết khô ráo thuận tiện, gió mát dễ chịu trên đường về! 🛵💨`,
          en: `Pleasant and dry weather for a smooth evening commute! 🛵💨`,
        };
      }

      commuteForecast = {
        timeLabel: '18:00',
        temperature: commuteTemp,
        conditionCode: commuteCondition.code,
        conditionText: commuteCondition.text,
        rainProbability: commuteRainProb,
        precipitation: commutePrcp,
        advice,
      };
    }

    // Next 24 hours of forecast
    const hourlyItems: HourlyForecastItem[] = [];
    for (let i = 0; i < 24; i++) {
      const idx = currentHour + i;
      if (idx < hourlyTimes.length) {
        const timeStr = hourlyTimes[idx];
        const dateObj = new Date(timeStr);
        const h = dateObj.getHours();
        const timeLabel = `${String(h).padStart(2, '0')}:00`;
        hourlyItems.push({
          timeLabel,
          hour: h,
          temp: Math.round(hourlyTemps[idx] ?? 25),
          rainProb: hourlyProbs[idx] ?? 0,
          precip: hourlyPrecip[idx] ?? 0,
          conditionCode: mapWmoCodeToCondition(hourlyCodes[idx] ?? 0).code,
        });
      }
    }

    // 7-day daily forecast
    const dailyTimes: string[] = data.daily?.time ?? [];
    const dailyCodes: number[] = data.daily?.weather_code ?? [];
    const dailyMax: number[] = data.daily?.temperature_2m_max ?? [];
    const dailyMin: number[] = data.daily?.temperature_2m_min ?? [];
    const dailyRainProb: number[] = data.daily?.precipitation_probability_max ?? [];
    const DAY_NAMES_VI = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

    const dailyItems: DailyForecastItem[] = [];
    for (let i = 0; i < dailyTimes.length; i++) {
      const dObj = new Date(dailyTimes[i]);
      const dayIdx = dObj.getDay();
      const dayLabel = i === 0 ? 'Hôm nay' : (DAY_NAMES_VI[dayIdx] || dailyTimes[i]);
      dailyItems.push({
        date: dailyTimes[i],
        dayLabel,
        tempMax: Math.round(dailyMax[i] ?? 30),
        tempMin: Math.round(dailyMin[i] ?? 24),
        rainProbMax: dailyRainProb[i] ?? 10,
        conditionCode: mapWmoCodeToCondition(dailyCodes[i] ?? 0).code,
      });
    }

    const forecast: ShortForecast = {
      nextHourSummary,
      hasRainSoon,
      rainProbabilityNextHour: next2HoursProb,
      commuteForecast,
      hourlyItems,
      dailyItems,
    };

    return {
      temperature: Math.round(current.temperature_2m),
      feelsLike: Math.round(current.apparent_temperature),
      conditionCode: condition.code,
      conditionText: condition.text,
      humidity: current.relative_humidity_2m,
      windSpeed: Math.round(current.wind_speed_10m),
      uvIndex: Math.round(uvIndex * 10) / 10,
      precipitation: current.precipitation ?? 0,
      isDay: current.is_day === 1,
      locationName: locationLabel,
      lastUpdated: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      forecast,
    };
  } catch (error) {
    console.warn('Weather API failed, fallback to calm default:', error);
    // Graceful reliable fallback
    return {
      temperature: 26,
      feelsLike: 27,
      conditionCode: 'CLEAR',
      conditionText: { vi: 'Trời quang đãng (Ngoại tuyến)', en: 'Clear Sky (Offline)' },
      humidity: 65,
      windSpeed: 12,
      uvIndex: 4.5,
      precipitation: 0,
      isDay: new Date().getHours() >= 6 && new Date().getHours() < 18,
      locationName: locationLabel,
      lastUpdated: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      forecast: {
        nextHourSummary: {
          vi: 'Trời ổn định, không có mưa đáng kể trong giờ tới.',
          en: 'Stable conditions, no significant rain in the next hour.',
        },
        hasRainSoon: false,
        rainProbabilityNextHour: 15,
        commuteForecast: {
          timeLabel: '18:00',
          temperature: 26,
          conditionCode: 'PARTLY_CLOUDY',
          conditionText: { vi: 'Ít mây, mát mẻ', en: 'Partly Cloudy' },
          rainProbability: 20,
          precipitation: 0,
          advice: {
            vi: 'Thời tiết chiều tối mát mẻ, thuận lợi tan làm về nhà.',
            en: 'Pleasant evening commute conditions.',
          },
        },
      },
    };
  }
}

const WEATHER_CACHE_KEY = 'daylight_weather_cache_v1';
const WEATHER_CACHE_MAX_AGE_MS = 12 * 60 * 60 * 1000;
const weatherMemoryStore = new Map<string, string>();

function getWeatherStorage() {
  if (
    typeof window !== 'undefined' &&
    typeof window.localStorage !== 'undefined' &&
    typeof window.localStorage.getItem === 'function'
  ) {
    return window.localStorage;
  }
  return {
    getItem: (key: string) => weatherMemoryStore.get(key) ?? null,
    setItem: (key: string, value: string) => {
      weatherMemoryStore.set(key, value);
    },
    removeItem: (key: string) => {
      weatherMemoryStore.delete(key);
    },
  };
}

interface CachedWeatherEntry {
  lat: number;
  lon: number;
  savedAt: number;
  weather: CurrentWeather;
}

function coordsMatch(aLat: number, aLon: number, bLat: number, bLon: number): boolean {
  return Math.abs(aLat - bLat) < 0.01 && Math.abs(aLon - bLon) < 0.01;
}

export function readCachedWeather(latitude: number, longitude: number): CurrentWeather | undefined {
  try {
    const raw = getWeatherStorage().getItem(WEATHER_CACHE_KEY);
    if (!raw) return undefined;
    const entry = JSON.parse(raw) as CachedWeatherEntry;
    if (!entry?.weather || typeof entry.savedAt !== 'number') return undefined;
    if (!coordsMatch(entry.lat, entry.lon, latitude, longitude)) return undefined;
    if (Date.now() - entry.savedAt > WEATHER_CACHE_MAX_AGE_MS) return undefined;
    return entry.weather;
  } catch {
    return undefined;
  }
}

export function clearCachedWeather(): void {
  try {
    getWeatherStorage().removeItem(WEATHER_CACHE_KEY);
  } catch {
    // ignore
  }
}

export function writeCachedWeather(
  latitude: number,
  longitude: number,
  weather: CurrentWeather
): void {
  try {
    const entry: CachedWeatherEntry = {
      lat: latitude,
      lon: longitude,
      savedAt: Date.now(),
      weather,
    };
    getWeatherStorage().setItem(WEATHER_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // ignore quota / private mode
  }
}
