import {
  AlertCircle,
  Droplets,
  Gauge,
  MapPin,
  RefreshCw,
  Search,
  Wind,
  X,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ForecastCards } from './components/ForecastCards';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { PlanningPanel } from './components/PlanningPanel';
import { TemperatureChart } from './components/TemperatureChart';
import { WeatherIcon } from './components/WeatherIcon';
import {
  CityNotFoundError,
  fetchWeatherForLocation,
  geocodeCity,
} from './services/openMeteo';
import {
  GeocodingLocation,
  TemperatureUnit,
  WeatherForecastData,
} from './types/weather';
import {
  computePlanningRecommendations,
  formatClockTime,
  formatCoordinates,
  formatTemp,
  formatWindSpeed,
  getWeatherConditionMeta,
  getWindCompassDirection,
} from './utils/weatherCodes';

const PRESET_CITIES = ['San Francisco', 'Tokyo', 'London', 'Phoenix', 'Reykjavik'];
const RECENT_STORAGE_KEY = 'strata_weather_recent_cities_v1';

function loadRecentCities(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string').slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecentCity(cityName: string, prev: string[]): string[] {
  const normalized = cityName.trim();
  const next = [
    normalized,
    ...prev.filter((item) => item.toLowerCase() !== normalized.toLowerCase()),
  ].slice(0, 5);
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors in restricted environments
  }
  return next;
}

export default function App() {
  const [query, setQuery] = useState('San Francisco');
  const [unit, setUnit] = useState<TemperatureUnit>('C');
  const [forecast, setForecast] = useState<WeatherForecastData | null>(null);
  const [candidates, setCandidates] = useState<GeocodingLocation[]>([]);
  const [recentCities, setRecentCities] = useState<string[]>(() => loadRecentCities());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const loadLocationForecast = useCallback(
    async (location: GeocodingLocation, allMatches: GeocodingLocation[]) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setErrorMessage(null);
      setValidationError(null);

      try {
        const data = await fetchWeatherForLocation(location, controller.signal);
        setForecast(data);
        setCandidates(allMatches);
        setRecentCities((prev) => saveRecentCity(location.name, prev));
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to retrieve forecast data right now. Please try again.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  const searchAndLoadCity = useCallback(
    async (cityInput: string) => {
      const trimmed = cityInput.trim();
      if (!trimmed) {
        setValidationError('Enter a city name (for example, Tokyo, London, or Phoenix).');
        searchInputRef.current?.focus();
        return;
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setErrorMessage(null);
      setValidationError(null);

      try {
        const matches = await geocodeCity(trimmed, controller.signal);
        const primaryMatch = matches[0];
        const data = await fetchWeatherForLocation(primaryMatch, controller.signal);
        setForecast(data);
        setCandidates(matches);
        setQuery(primaryMatch.name);
        setRecentCities((prev) => saveRecentCity(primaryMatch.name, prev));
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (err instanceof CityNotFoundError) {
          setErrorMessage(err.message);
          setCandidates([]);
        } else {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Network error while looking up city coordinates.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    void searchAndLoadCity('San Francisco');
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [searchAndLoadCity]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void searchAndLoadCity(query);
  };

  const handleQuickCity = (city: string) => {
    setQuery(city);
    void searchAndLoadCity(city);
  };

  const handleFocusSearch = () => {
    searchInputRef.current?.focus();
    searchInputRef.current?.select();
  };

  const recommendations = useMemo(() => {
    if (!forecast) return [];
    return computePlanningRecommendations(forecast, unit);
  }, [forecast, unit]);

  const currentMeta = useMemo(() => {
    if (!forecast) return null;
    return getWeatherConditionMeta(forecast.current.weatherCode);
  }, [forecast]);

  const todaySummary = forecast?.daily[0];
  const quickCities = useMemo(() => {
    const merged = [...recentCities];
    for (const preset of PRESET_CITIES) {
      if (!merged.some((c) => c.toLowerCase() === preset.toLowerCase())) {
        merged.push(preset);
      }
    }
    return merged.slice(0, 6);
  }, [recentCities]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
          >
            Strata Weather
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#current-conditions"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Current
            </a>
            <a
              href="#planning-guidance"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Planning
            </a>
            <a
              href="#temperature-trend"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Trend
            </a>
            <a
              href="#seven-day-forecast"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              7-Day Forecast
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleFocusSearch}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Search City
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Search & Workspace Toolbar */}
        <section
          aria-label="City lookup and display units"
          className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <form onSubmit={handleSubmit} className="flex-1 flex flex-col sm:flex-row gap-2.5" noValidate>
              <div className="relative flex-1">
                <label htmlFor="city-search-input" className="sr-only">
                  City name
                </label>
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="city-search-input"
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="Enter a city name (e.g., Tokyo, Paris, Austin, Reykjavik)..."
                  className="w-full h-11 pl-10 pr-9 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-colors"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setValidationError(null);
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear city input"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="h-11 px-5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                {isLoading ? 'Loading...' : 'Get Forecast'}
              </button>
            </form>

            {/* Segmented Temperature Unit Switch */}
            <div
              role="group"
              aria-label="Temperature unit"
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start md:self-auto shrink-0"
            >
              <button
                type="button"
                onClick={() => setUnit('C')}
                aria-pressed={unit === 'C'}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  unit === 'C'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                °C Metric
              </button>
              <button
                type="button"
                onClick={() => setUnit('F')}
                aria-pressed={unit === 'F'}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  unit === 'F'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                °F Imperial
              </button>
            </div>
          </div>

          {validationError && (
            <p role="alert" className="text-xs font-medium text-rose-600">
              {validationError}
            </p>
          )}

          {/* Quick-Pick Cities & Multiple Geocoding Disambiguation */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-1 border-t border-slate-100 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-slate-500 mr-1">Locations:</span>
              {quickCities.map((city) => {
                const isActive =
                  forecast?.location.name.toLowerCase() === city.toLowerCase() && !errorMessage;
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => handleQuickCity(city)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                    }`}
                  >
                    {city}
                  </button>
                );
              })}
            </div>

            {candidates.length > 1 && !errorMessage && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-slate-500">Other matches:</span>
                {candidates.slice(1, 4).map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => {
                      setQuery(loc.name);
                      void loadLocationForecast(loc, candidates);
                    }}
                    className="px-2 py-1 rounded-md border border-slate-200 bg-white text-slate-700 hover:border-blue-600 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {[loc.name, loc.admin1, loc.country_code].filter(Boolean).join(', ')}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Error State */}
        {errorMessage && (
          <section
            role="alert"
            aria-live="assertive"
            className="bg-white border border-rose-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  City Forecast Unavailable
                </h2>
                <p className="text-sm text-slate-600 mt-1">{errorMessage}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => void searchAndLoadCity(query || 'San Francisco')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Retry
              </button>
              <button
                type="button"
                onClick={() => handleQuickCity('San Francisco')}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                Load San Francisco
              </button>
            </div>
          </section>
        )}

        {/* Loading State */}
        {isLoading && <LoadingSkeleton />}

        {/* Populated Weather Intelligence Dashboard */}
        {!isLoading && !errorMessage && forecast && currentMeta && (
          <div className="space-y-6">
            {/* Current Conditions Hero Card */}
            <section
              id="current-conditions"
              aria-labelledby="current-city-heading"
              className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7"
            >
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                {/* Left: Location Identity + Primary Temperature & Condition */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <MapPin className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                      {[forecast.location.admin1, forecast.location.country]
                        .filter(Boolean)
                        .join(', ') || 'Resolved Location'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatCoordinates(
                        forecast.location.latitude,
                        forecast.location.longitude
                      )}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{forecast.timezone}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Updated {formatClockTime(forecast.current.time)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-5">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                        <WeatherIcon
                          code={forecast.current.weatherCode}
                          isDay={forecast.current.isDay}
                          className="w-9 h-9"
                        />
                      </div>
                      <div>
                        <h1
                          id="current-city-heading"
                          className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance"
                        >
                          {forecast.location.name}
                        </h1>
                        <p className="text-sm font-medium text-slate-600 mt-0.5">
                          {currentMeta.label}
                        </p>
                      </div>
                    </div>

                    <div className="sm:pl-5 sm:border-l sm:border-slate-200">
                      <div className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                        {formatTemp(forecast.current.temperature, unit)}
                      </div>
                      <div className="text-xs font-mono tabular-nums text-slate-500 mt-1">
                        Feels like {formatTemp(forecast.current.apparentTemperature, unit)}
                        {todaySummary && (
                          <>
                            {' '}
                            · H {formatTemp(todaySummary.tempMax, unit)} / L{' '}
                            {formatTemp(todaySummary.tempMin, unit)}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: 4-Card Atmospheric Telemetry Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-3 lg:w-[440px] xl:w-[560px]">
                  <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-4">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Wind className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      <span>Wind Speed</span>
                    </div>
                    <div className="text-lg font-semibold text-slate-900 font-mono tabular-nums mt-2">
                      {formatWindSpeed(forecast.current.windSpeed, unit)}
                    </div>
                    <div className="text-xs text-slate-500 font-mono mt-0.5">
                      Direction {getWindCompassDirection(forecast.current.windDirection)} (
                      {Math.round(forecast.current.windDirection)}°)
                    </div>
                  </div>

                  <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-4">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Droplets className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      <span>Humidity</span>
                    </div>
                    <div className="text-lg font-semibold text-slate-900 font-mono tabular-nums mt-2">
                      {Math.round(forecast.current.relativeHumidity)}%
                    </div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                      Cloud cover {Math.round(forecast.current.cloudCover)}%
                    </div>
                  </div>

                  <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-4">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Droplets className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      <span>Precipitation</span>
                    </div>
                    <div className="text-lg font-semibold text-slate-900 font-mono tabular-nums mt-2">
                      {forecast.current.precipitation.toFixed(1)} mm
                    </div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                      Today max {todaySummary?.precipitationProbabilityMax ?? 0}%
                    </div>
                  </div>

                  <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-4">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Gauge className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      <span>Pressure</span>
                    </div>
                    <div className="text-lg font-semibold text-slate-900 font-mono tabular-nums mt-2">
                      {Math.round(forecast.current.pressureMsl)} hPa
                    </div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                      UV max {todaySummary ? todaySummary.uvIndexMax.toFixed(1) : '—'}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Planning Recommendations */}
            <PlanningPanel recommendations={recommendations} />

            {/* Temperature Trend Line Chart */}
            <TemperatureChart
              daily={forecast.daily}
              hourly={forecast.hourly}
              unit={unit}
            />

            {/* 7-Day Forecast Weather Cards */}
            <ForecastCards daily={forecast.daily} unit={unit} />
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
          <span>Strata Weather · Live meteorological &amp; geocoding data via Open-Meteo</span>
          <span>Temperatures in °{unit} · Coordinates in WGS84</span>
        </div>
      </footer>
    </div>
  );
}
