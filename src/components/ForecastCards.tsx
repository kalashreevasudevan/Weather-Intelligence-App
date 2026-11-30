import { useState } from 'react';
import { DailyForecastItem, TemperatureUnit } from '../types/weather';
import {
  formatClockTime,
  formatDayName,
  formatShortDate,
  formatTemp,
  formatTempValue,
  formatWindSpeed,
  getWeatherConditionMeta,
} from '../utils/weatherCodes';
import { WeatherIcon } from './WeatherIcon';

interface ForecastCardsProps {
  daily: DailyForecastItem[];
  unit: TemperatureUnit;
}

export function ForecastCards({ daily, unit }: ForecastCardsProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const safeIndex = selectedIndex < daily.length ? selectedIndex : 0;
  const selectedDay = daily[safeIndex];
  const selectedMeta = selectedDay ? getWeatherConditionMeta(selectedDay.weatherCode) : null;

  return (
    <section
      id="seven-day-forecast"
      aria-labelledby="forecast-heading"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h2 id="forecast-heading" className="text-lg font-semibold text-slate-900 tracking-tight">
            7-Day Forecast
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Select any day card to inspect precipitation totals, wind peaks, and daylight hours
          </p>
        </div>
        <span className="text-xs font-mono text-slate-400 tabular-nums">
          {daily.length}-day window
        </span>
      </div>

      {/* 7-Day Weather Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-4">
        {daily.map((day, idx) => {
          const meta = getWeatherConditionMeta(day.weatherCode);
          const isSelected = idx === safeIndex;

          return (
            <button
              key={day.date}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              aria-pressed={isSelected}
              className={`group flex flex-col justify-between text-left p-3.5 rounded-xl border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                isSelected
                  ? 'border-blue-600 bg-blue-50/40'
                  : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <div>
                <div className="flex items-baseline justify-between gap-1">
                  <span
                    className={`text-sm font-semibold ${
                      isSelected ? 'text-blue-700' : 'text-slate-900'
                    }`}
                  >
                    {formatDayName(day.date, idx)}
                  </span>
                  <span className="text-xs text-slate-400 font-mono tabular-nums">
                    {formatShortDate(day.date)}
                  </span>
                </div>

                <div className="my-3.5 flex items-center gap-2.5">
                  <WeatherIcon code={day.weatherCode} isDay className="w-7 h-7 shrink-0" />
                  <span className="text-xs font-medium text-slate-600 leading-snug line-clamp-2">
                    {meta.shortLabel}
                  </span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-200/70 space-y-1">
                <div className="flex items-baseline justify-between font-mono tabular-nums">
                  <span className="text-base font-semibold text-slate-900">
                    {formatTempValue(day.tempMax, unit)}°
                  </span>
                  <span className="text-xs text-slate-500">
                    {formatTempValue(day.tempMin, unit)}°
                  </span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500 truncate">
                  Rain {day.precipitationProbabilityMax}% · {formatWindSpeed(day.windSpeedMax, unit)}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Day Detailed Telemetry Strip (whitespace + hairline divider, no nested card) */}
      {selectedDay && selectedMeta && (
        <div className="mt-5 pt-5 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="text-sm font-medium text-slate-900">
              {formatDayName(selectedDay.date, safeIndex)} · {formatShortDate(selectedDay.date)} —{' '}
              <span className="text-slate-600 font-normal">{selectedMeta.label}</span>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500">
              High {formatTemp(selectedDay.tempMax, unit)} / Low{' '}
              {formatTemp(selectedDay.tempMin, unit)}
            </div>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-6 gap-y-3">
            <div>
              <dt className="text-xs text-slate-500">Feels Like Max</dt>
              <dd className="text-sm font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                {formatTemp(selectedDay.apparentTempMax, unit)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Precipitation Sum</dt>
              <dd className="text-sm font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                {selectedDay.precipitationSum.toFixed(1)} mm ({selectedDay.precipitationProbabilityMax}%)
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Peak Wind</dt>
              <dd className="text-sm font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                {formatWindSpeed(selectedDay.windSpeedMax, unit)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">UV Index Max</dt>
              <dd className="text-sm font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                {selectedDay.uvIndexMax.toFixed(1)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Sunrise</dt>
              <dd className="text-sm font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                {formatClockTime(selectedDay.sunrise)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Sunset</dt>
              <dd className="text-sm font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                {formatClockTime(selectedDay.sunset)}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </section>
  );
}
