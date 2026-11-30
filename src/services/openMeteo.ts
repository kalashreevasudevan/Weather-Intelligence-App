import {
  DailyForecastItem,
  GeocodingLocation,
  HourlyPoint,
  WeatherForecastData,
} from '../types/weather';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

export class CityNotFoundError extends Error {
  constructor(query: string) {
    super(`No matching city found for "${query}". Check the spelling or try a nearby major city.`);
    this.name = 'CityNotFoundError';
  }
}

interface OpenMeteoGeoResponse {
  results?: Array<{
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
  }>;
}

interface OpenMeteoForecastResponse {
  latitude: number;
  longitude: number;
  utc_offset_seconds: number;
  timezone: string;
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    weather_code: number;
    precipitation: number;
    cloud_cover: number;
    pressure_msl: number;
    is_day: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    apparent_temperature: number[];
    precipitation_probability: number[];
    weather_code: number[];
    wind_speed_10m: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    apparent_temperature_max: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    wind_speed_10m_max: number[];
    uv_index_max: number[];
    sunrise: string[];
    sunset: string[];
  };
}

export async function geocodeCity(
  cityName: string,
  signal?: AbortSignal
): Promise<GeocodingLocation[]> {
  const trimmed = cityName.trim();
  if (!trimmed) {
    throw new Error('Please enter a city name to search.');
  }

  const params = new URLSearchParams({
    name: trimmed,
    count: '5',
    language: 'en',
    format: 'json',
  });

  const response = await fetch(`${GEOCODING_URL}?${params.toString()}`, { signal });
  if (!response.ok) {
    throw new Error(`Geocoding service unavailable (HTTP ${response.status}).`);
  }

  const data = (await response.json()) as OpenMeteoGeoResponse;
  if (!data.results || data.results.length === 0) {
    throw new CityNotFoundError(trimmed);
  }

  return data.results.map((item) => ({
    id: item.id,
    name: item.name,
    latitude: item.latitude,
    longitude: item.longitude,
    elevation: item.elevation,
    country: item.country,
    country_code: item.country_code,
    admin1: item.admin1,
    timezone: item.timezone,
    population: item.population,
  }));
}

export async function fetchWeatherForLocation(
  location: GeocodingLocation,
  signal?: AbortSignal
): Promise<WeatherForecastData> {
  const params = new URLSearchParams({
    latitude: location.latitude.toString(),
    longitude: location.longitude.toString(),
    timezone: 'auto',
    forecast_days: '7',
    current: [
      'temperature_2m',
      'apparent_temperature',
      'relative_humidity_2m',
      'wind_speed_10m',
      'wind_direction_10m',
      'weather_code',
      'precipitation',
      'cloud_cover',
      'pressure_msl',
      'is_day',
    ].join(','),
    hourly: [
      'temperature_2m',
      'apparent_temperature',
      'precipitation_probability',
      'weather_code',
      'wind_speed_10m',
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'apparent_temperature_max',
      'precipitation_sum',
      'precipitation_probability_max',
      'wind_speed_10m_max',
      'uv_index_max',
      'sunrise',
      'sunset',
    ].join(','),
  });

  const response = await fetch(`${FORECAST_URL}?${params.toString()}`, { signal });
  if (!response.ok) {
    throw new Error(`Weather forecast service unavailable (HTTP ${response.status}).`);
  }

  const raw = (await response.json()) as OpenMeteoForecastResponse;

  // Slice hourly points starting from current local hour for the next 24 hours
  const currentTimePrefix = raw.current.time.slice(0, 13); // YYYY-MM-DDTHH
  let startIndex = raw.hourly.time.findIndex((t) => t.startsWith(currentTimePrefix));
  if (startIndex < 0) startIndex = 0;

  const hourly: HourlyPoint[] = [];
  const endIndex = Math.min(startIndex + 24, raw.hourly.time.length);
  for (let i = startIndex; i < endIndex; i++) {
    hourly.push({
      time: raw.hourly.time[i],
      temperature: raw.hourly.temperature_2m[i],
      apparentTemperature: raw.hourly.apparent_temperature[i],
      precipitationProbability: raw.hourly.precipitation_probability[i] ?? 0,
      weatherCode: raw.hourly.weather_code[i] ?? 0,
      windSpeed: raw.hourly.wind_speed_10m[i] ?? 0,
    });
  }

  const daily: DailyForecastItem[] = raw.daily.time.map((date, idx) => ({
    date,
    weatherCode: raw.daily.weather_code[idx] ?? 0,
    tempMax: raw.daily.temperature_2m_max[idx],
    tempMin: raw.daily.temperature_2m_min[idx],
    apparentTempMax: raw.daily.apparent_temperature_max[idx],
    precipitationSum: raw.daily.precipitation_sum[idx] ?? 0,
    precipitationProbabilityMax: raw.daily.precipitation_probability_max[idx] ?? 0,
    windSpeedMax: raw.daily.wind_speed_10m_max[idx] ?? 0,
    uvIndexMax: raw.daily.uv_index_max[idx] ?? 0,
    sunrise: raw.daily.sunrise[idx] ?? '',
    sunset: raw.daily.sunset[idx] ?? '',
  }));

  return {
    location,
    timezone: raw.timezone,
    utcOffsetSeconds: raw.utc_offset_seconds,
    current: {
      time: raw.current.time,
      temperature: raw.current.temperature_2m,
      apparentTemperature: raw.current.apparent_temperature,
      relativeHumidity: raw.current.relative_humidity_2m,
      windSpeed: raw.current.wind_speed_10m,
      windDirection: raw.current.wind_direction_10m,
      weatherCode: raw.current.weather_code,
      precipitation: raw.current.precipitation,
      cloudCover: raw.current.cloud_cover,
      pressureMsl: raw.current.pressure_msl,
      isDay: raw.current.is_day === 1,
    },
    hourly,
    daily,
  };
}
