import { CurrentWeather, WeatherConditionCode } from '../types/daylight.types';

// Map WMO Weather Interpretation Codes (Open-Meteo)
function mapWmoCodeToCondition(wmoCode: number): {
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
 * Fetch current real-time weather from Open-Meteo API
 */
export async function fetchLiveWeather(
  latitude: number = 21.0285,
  longitude: number = 105.8542,
  locationLabel: string = 'Hà Nội'
): Promise<CurrentWeather> {
  // Using Open-Meteo with high-resolution seamless multi-model ensemble (best_match)
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&hourly=uv_index&timezone=auto&models=best_match`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Open-Meteo HTTP error: ${response.status}`);
    }
    const data = await response.json();
    const current = data.current;
    const condition = mapWmoCodeToCondition(current.weather_code);

    // Get current hour's UV index if available
    const hourIndex = new Date().getHours();
    const uvIndex = data.hourly?.uv_index?.[hourIndex] ?? 4.2;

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
    };
  }
}
