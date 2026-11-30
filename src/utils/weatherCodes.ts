import {
  DailyForecastItem,
  HourlyPoint,
  PlanningRecommendation,
  TemperatureUnit,
  WeatherForecastData,
} from '../types/weather';

export type WeatherIconKind =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'thunderstorm';

export interface WeatherConditionMeta {
  label: string;
  shortLabel: string;
  icon: WeatherIconKind;
  isWet: boolean;
  isSevere: boolean;
}

export function getWeatherConditionMeta(code: number): WeatherConditionMeta {
  if (code === 0) {
    return {
      label: 'Clear Sky',
      shortLabel: 'Clear',
      icon: 'clear',
      isWet: false,
      isSevere: false,
    };
  }
  if (code === 1) {
    return {
      label: 'Mainly Clear',
      shortLabel: 'Mainly Clear',
      icon: 'partly-cloudy',
      isWet: false,
      isSevere: false,
    };
  }
  if (code === 2) {
    return {
      label: 'Partly Cloudy',
      shortLabel: 'Partly Cloudy',
      icon: 'partly-cloudy',
      isWet: false,
      isSevere: false,
    };
  }
  if (code === 3) {
    return {
      label: 'Overcast',
      shortLabel: 'Overcast',
      icon: 'cloudy',
      isWet: false,
      isSevere: false,
    };
  }
  if (code === 45 || code === 48) {
    return {
      label: code === 48 ? 'Depositing Rime Fog' : 'Foggy',
      shortLabel: 'Fog',
      icon: 'fog',
      isWet: false,
      isSevere: false,
    };
  }
  if (code >= 51 && code <= 57) {
    const isFreezing = code === 56 || code === 57;
    return {
      label: isFreezing ? 'Freezing Drizzle' : 'Light Drizzle',
      shortLabel: 'Drizzle',
      icon: 'drizzle',
      isWet: true,
      isSevere: isFreezing,
    };
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    const isHeavy = code === 65 || code === 67 || code === 82;
    const isFreezing = code === 66 || code === 67;
    return {
      label: isFreezing
        ? 'Freezing Rain'
        : isHeavy
          ? 'Heavy Rain'
          : code >= 80
            ? 'Rain Showers'
            : 'Rain',
      shortLabel: isHeavy ? 'Heavy Rain' : 'Rain',
      icon: 'rain',
      isWet: true,
      isSevere: isHeavy || isFreezing,
    };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    const isHeavy = code === 75 || code === 86;
    return {
      label: isHeavy ? 'Heavy Snow' : 'Snowfall',
      shortLabel: 'Snow',
      icon: 'snow',
      isWet: true,
      isSevere: isHeavy,
    };
  }
  if (code >= 95 && code <= 99) {
    return {
      label: code >= 96 ? 'Thunderstorm with Hail' : 'Thunderstorm',
      shortLabel: 'Thunderstorm',
      icon: 'thunderstorm',
      isWet: true,
      isSevere: true,
    };
  }
  return {
    label: 'Variable Conditions',
    shortLabel: 'Variable',
    icon: 'cloudy',
    isWet: false,
    isSevere: false,
  };
}

export function convertTemp(tempC: number, unit: TemperatureUnit): number {
  if (unit === 'F') {
    return (tempC * 9) / 5 + 32;
  }
  return tempC;
}

export function formatTempValue(tempC: number, unit: TemperatureUnit, decimals = 0): string {
  const val = convertTemp(tempC, unit);
  return decimals > 0 ? val.toFixed(decimals) : Math.round(val).toString();
}

export function formatTemp(tempC: number, unit: TemperatureUnit, decimals = 0): string {
  return `${formatTempValue(tempC, unit, decimals)}°${unit}`;
}

export function formatWindSpeed(kmh: number, unit: TemperatureUnit): string {
  if (unit === 'F') {
    const mph = kmh * 0.621371;
    return `${Math.round(mph)} mph`;
  }
  return `${Math.round(kmh)} km/h`;
}

export function getWindCompassDirection(degrees: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((degrees % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

export function formatCoordinates(lat: number, lon: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lonDir = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}°${latDir}, ${Math.abs(lon).toFixed(2)}°${lonDir}`;
}

export function formatDayName(isoDate: string, index: number): string {
  if (index === 0) return 'Today';
  if (index === 1) return 'Tomorrow';
  const [year, month, day] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
}

export function formatShortDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function formatHourLabel(isoDateTime: string): string {
  const timePart = isoDateTime.split('T')[1] ?? '00:00';
  const [hh] = timePart.split(':').map(Number);
  if (Number.isNaN(hh)) return timePart;
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour12}${suffix}`;
}

export function formatClockTime(isoDateTime: string): string {
  const timePart = isoDateTime.split('T')[1] ?? '';
  if (!timePart) return '—';
  const [hh, mm] = timePart.split(':').map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return timePart;
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour12}:${mm.toString().padStart(2, '0')} ${suffix}`;
}

export function computePlanningRecommendations(
  data: WeatherForecastData,
  unit: TemperatureUnit
): PlanningRecommendation[] {
  const { current, hourly, daily } = data;
  const today: DailyForecastItem | undefined = daily[0];
  const next24Hours: HourlyPoint[] = hourly.slice(0, 24);
  const currentMeta = getWeatherConditionMeta(current.weatherCode);

  const maxHourlyRainProb = next24Hours.reduce(
    (max, h) => Math.max(max, h.precipitationProbability),
    0
  );
  const todayRainProb = today?.precipitationProbabilityMax ?? maxHourlyRainProb;
  const peakRainProb = Math.max(todayRainProb, maxHourlyRainProb);
  const todayRainSum = today?.precipitationSum ?? current.precipitation;
  const anyWetHour = next24Hours.some((h) => getWeatherConditionMeta(h.weatherCode).isWet);

  // 1. Carry Umbrella
  let umbrella: PlanningRecommendation;
  if (current.precipitation >= 0.4 || currentMeta.isWet || peakRainProb >= 55 || todayRainSum >= 2.5) {
    umbrella = {
      id: 'umbrella',
      title: 'Carry Umbrella',
      verdict: 'Carry an umbrella',
      statusLabel: 'Action Advised',
      tone: 'alert',
      summary:
        current.precipitation > 0
          ? `Active precipitation (${current.precipitation.toFixed(1)} mm) with ${peakRainProb}% peak chance over the next 24 hours.`
          : `Peak ${peakRainProb}% precipitation probability and ${todayRainSum.toFixed(1)} mm expected today.`,
      supportingMetric: `${peakRainProb}% peak rain chance · ${todayRainSum.toFixed(1)} mm`,
    };
  } else if (peakRainProb >= 25 || todayRainSum >= 0.5 || anyWetHour) {
    umbrella = {
      id: 'umbrella',
      title: 'Carry Umbrella',
      verdict: 'Pack a compact umbrella',
      statusLabel: 'Advisory',
      tone: 'advisory',
      summary: `Light or passing showers remain possible (${peakRainProb}% peak probability) during the next 24 hours.`,
      supportingMetric: `${peakRainProb}% peak rain chance · ${todayRainSum.toFixed(1)} mm`,
    };
  } else {
    umbrella = {
      id: 'umbrella',
      title: 'Carry Umbrella',
      verdict: 'No umbrella needed',
      statusLabel: 'Clear',
      tone: 'nominal',
      summary: `Dry atmospheric conditions ahead with minimal rainfall risk (${peakRainProb}% peak chance).`,
      supportingMetric: `${peakRainProb}% peak rain chance · ${todayRainSum.toFixed(1)} mm`,
    };
  }

  // 2. Good for Outdoor Activities
  const tempC = current.temperature;
  const windKmh = current.windSpeed;
  const uvMax = today?.uvIndexMax ?? 0;

  let outdoor: PlanningRecommendation;
  const severeOutdoor =
    currentMeta.isSevere ||
    peakRainProb >= 65 ||
    windKmh >= 42 ||
    tempC >= 36 ||
    tempC <= -5;
  const moderateOutdoor =
    !severeOutdoor &&
    (currentMeta.isWet ||
      peakRainProb >= 35 ||
      windKmh >= 28 ||
      tempC < 8 ||
      tempC > 30 ||
      uvMax >= 8);

  if (severeOutdoor) {
    const reason = currentMeta.isSevere
      ? `${currentMeta.label} makes extended outdoor exposure unsafe.`
      : windKmh >= 42
        ? `Strong sustained winds (${formatWindSpeed(windKmh, unit)}) limit outdoor comfort.`
        : tempC >= 36
          ? `Extreme heat (${formatTemp(tempC, unit)}) creates high exertion stress.`
          : tempC <= -5
            ? `Sub-freezing conditions (${formatTemp(tempC, unit)}) require cold-weather gear.`
            : `High rain likelihood (${peakRainProb}%) disrupts outdoor schedules.`;

    outdoor = {
      id: 'outdoor',
      title: 'Good for Outdoor Activities',
      verdict: 'Limit outdoor exposure',
      statusLabel: 'Unfavorable',
      tone: 'alert',
      summary: reason,
      supportingMetric: `${formatTemp(tempC, unit)} · Wind ${formatWindSpeed(windKmh, unit)}`,
    };
  } else if (moderateOutdoor) {
    outdoor = {
      id: 'outdoor',
      title: 'Good for Outdoor Activities',
      verdict: 'Fair with minor adjustments',
      statusLabel: 'Moderate',
      tone: 'advisory',
      summary:
        uvMax >= 8
          ? `High UV index (${uvMax.toFixed(1)})—schedule outdoor exercise before 10 AM or after 4 PM.`
          : windKmh >= 28
            ? `Breezy conditions (${formatWindSpeed(windKmh, unit)}); choose sheltered routes.`
            : tempC < 8
              ? `Crisp ${formatTemp(tempC, unit)} air—layer appropriately for outdoor activity.`
              : `Watch intermittent clouds or brief rain windows (${peakRainProb}% max probability).`,
      supportingMetric: `UV ${uvMax.toFixed(1)} · Wind ${formatWindSpeed(windKmh, unit)}`,
    };
  } else {
    outdoor = {
      id: 'outdoor',
      title: 'Good for Outdoor Activities',
      verdict: 'Ideal for outdoor plans',
      statusLabel: 'Favorable',
      tone: 'nominal',
      summary: `Comfortable ${formatTemp(tempC, unit)} temperatures, manageable wind (${formatWindSpeed(windKmh, unit)}), and low rain risk.`,
      supportingMetric: `${formatTemp(tempC, unit)} · UV ${uvMax.toFixed(1)} · Low rain risk`,
    };
  }

  // 3. High Temperature Alert
  let peakWeekDay = daily[0];
  for (const day of daily) {
    if (!peakWeekDay || day.tempMax > peakWeekDay.tempMax) {
      peakWeekDay = day;
    }
  }

  const effectivePeakC = Math.max(
    current.temperature,
    current.apparentTemperature,
    today?.tempMax ?? current.temperature,
    peakWeekDay?.tempMax ?? current.temperature
  );

  let heat: PlanningRecommendation;
  if (effectivePeakC >= 35) {
    const isToday =
      Math.max(current.temperature, today?.tempMax ?? -99) >= 35;
    heat = {
      id: 'heat',
      title: 'High Temperature Alert',
      verdict: 'Heat warning active',
      statusLabel: 'High Heat Alert',
      tone: 'alert',
      summary: isToday
        ? `Temperatures reach ${formatTemp(Math.max(current.temperature, today?.tempMax ?? current.temperature), unit)} today. Hydrate frequently and avoid peak midday sun.`
        : `7-day forecast peaks at ${formatTemp(peakWeekDay.tempMax, unit)} on ${formatShortDate(peakWeekDay.date)}. Plan cooling breaks ahead.`,
      supportingMetric: `Peak ${formatTemp(effectivePeakC, unit)} · Feels ${formatTemp(current.apparentTemperature, unit)}`,
    };
  } else if (effectivePeakC >= 30) {
    heat = {
      id: 'heat',
      title: 'High Temperature Alert',
      verdict: 'Elevated warmth advisory',
      statusLabel: 'Heat Advisory',
      tone: 'advisory',
      summary: `Peak daytime temperatures approach ${formatTemp(effectivePeakC, unit)} across the 7-day window. Carry water during afternoon hours.`,
      supportingMetric: `7-day peak ${formatTemp(effectivePeakC, unit)}`,
    };
  } else {
    heat = {
      id: 'heat',
      title: 'High Temperature Alert',
      verdict: 'No high temperature alert',
      statusLabel: 'Normal Range',
      tone: 'nominal',
      summary: `7-day highs stay at or below ${formatTemp(peakWeekDay?.tempMax ?? current.temperature, unit)}, well within comfortable thermal thresholds.`,
      supportingMetric: `7-day peak ${formatTemp(peakWeekDay?.tempMax ?? current.temperature, unit)}`,
    };
  }

  return [umbrella, outdoor, heat];
}
