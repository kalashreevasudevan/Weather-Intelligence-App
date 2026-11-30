export type TemperatureUnit = 'C' | 'F';

export interface GeocodingLocation {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  country?: string;
  country_code?: string;
  admin1?: string;
  timezone?: string;
  population?: number;
}

export interface CurrentConditions {
  time: string;
  temperature: number; // °C
  apparentTemperature: number; // °C
  relativeHumidity: number; // %
  windSpeed: number; // km/h
  windDirection: number; // degrees
  weatherCode: number;
  precipitation: number; // mm
  cloudCover: number; // %
  pressureMsl: number; // hPa
  isDay: boolean;
}

export interface HourlyPoint {
  time: string;
  temperature: number; // °C
  apparentTemperature: number; // °C
  precipitationProbability: number; // %
  weatherCode: number;
  windSpeed: number; // km/h
}

export interface DailyForecastItem {
  date: string;
  weatherCode: number;
  tempMax: number; // °C
  tempMin: number; // °C
  apparentTempMax: number; // °C
  precipitationSum: number; // mm
  precipitationProbabilityMax: number; // %
  windSpeedMax: number; // km/h
  uvIndexMax: number;
  sunrise: string;
  sunset: string;
}

export interface WeatherForecastData {
  location: GeocodingLocation;
  timezone: string;
  utcOffsetSeconds: number;
  current: CurrentConditions;
  hourly: HourlyPoint[];
  daily: DailyForecastItem[];
}

export type RecommendationTone = 'nominal' | 'advisory' | 'alert';

export interface PlanningRecommendation {
  id: 'umbrella' | 'outdoor' | 'heat';
  title: string;
  verdict: string;
  statusLabel: string;
  tone: RecommendationTone;
  summary: string;
  supportingMetric: string;
}
