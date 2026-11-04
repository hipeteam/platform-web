export type Language = 'vi' | 'en';

export interface LocalizedQuote {
  id: string;
  category: 'wisdom' | 'life' | 'mindfulness' | 'creativity' | 'success';
  author: string;
  text: {
    vi: string;
    en: string;
  };
  source?: string;
}

export type WeatherConditionCode =
  | 'CLEAR'
  | 'PARTLY_CLOUDY'
  | 'CLOUDY'
  | 'RAIN'
  | 'HEAVY_RAIN'
  | 'THUNDERSTORM'
  | 'SNOW'
  | 'FOG';

export interface CommuteForecast {
  timeLabel: string; // "18:00"
  temperature: number;
  conditionCode: WeatherConditionCode;
  conditionText: {
    vi: string;
    en: string;
  };
  rainProbability: number;
  precipitation: number;
  advice: {
    vi: string;
    en: string;
  };
}

export interface ShortForecast {
  nextHourSummary: {
    vi: string;
    en: string;
  };
  hasRainSoon: boolean;
  rainProbabilityNextHour: number;
  commuteForecast: CommuteForecast | null;
}

export interface CurrentWeather {
  temperature: number;
  feelsLike: number;
  conditionCode: WeatherConditionCode;
  conditionText: {
    vi: string;
    en: string;
  };
  humidity: number;
  windSpeed: number;
  uvIndex: number;
  precipitation: number;
  isDay: boolean;
  locationName: string;
  lastUpdated: string;
  forecast?: ShortForecast;
}

export interface SolarTimes {
  sunrise: Date;
  sunset: Date;
  solarNoon: Date;
  goldenHour: Date;
  dayProgress: number; // 0 to 1
  isDaylight: boolean;
  remainingDaylightMinutes: number;
  sunElevationAngle: number; // in degrees
}

export interface MoonInfo {
  phaseName: {
    vi: string;
    en: string;
  };
  illumination: number; // 0 to 100%
  phaseIcon: string;
}

export interface DailyReflectionPrompt {
  id: string;
  question: {
    vi: string;
    en: string;
  };
}
