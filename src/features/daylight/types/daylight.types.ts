export type Language = 'vi' | 'en';

export type QuoteCategory =
  | 'wisdom'
  | 'life'
  | 'mindfulness'
  | 'creativity'
  | 'success'
  | 'viral_threads'
  | 'motivation'
  | 'healing'
  | 'work_tech';

export interface LocalizedQuote {
  id: string;
  category: QuoteCategory;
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

export interface HourlyForecastItem {
  timeLabel: string;
  hour: number;
  temp: number;
  rainProb: number;
  precip: number;
  conditionCode: WeatherConditionCode;
}

export interface DailyForecastItem {
  date: string;
  dayLabel: string;
  tempMax: number;
  tempMin: number;
  rainProbMax: number;
  conditionCode: WeatherConditionCode;
}

export interface ShortForecast {
  nextHourSummary: {
    vi: string;
    en: string;
  };
  hasRainSoon: boolean;
  rainProbabilityNextHour: number;
  commuteForecast: CommuteForecast | null;
  hourlyItems?: HourlyForecastItem[];
  dailyItems?: DailyForecastItem[];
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
