import { useMemo, useState } from 'react';
import { DailyForecastItem, HourlyPoint, TemperatureUnit } from '../types/weather';
import {
  convertTemp,
  formatDayName,
  formatHourLabel,
  formatShortDate,
} from '../utils/weatherCodes';

interface TemperatureChartProps {
  daily: DailyForecastItem[];
  hourly: HourlyPoint[];
  unit: TemperatureUnit;
}

type ChartMode = '7d' | '24h';

interface ChartPoint {
  label: string;
  sublabel: string;
  primary: number; // °C (High or Temp)
  secondary: number; // °C (Low or Apparent)
  rainProb: number;
}

function buildSmoothPath(coords: Array<{ x: number; y: number }>): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;

  let path = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = (p0.x + p1.x) / 2;
    path += ` C ${cx.toFixed(2)} ${p0.y.toFixed(2)}, ${cx.toFixed(2)} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  }
  return path;
}

export function TemperatureChart({ daily, hourly, unit }: TemperatureChartProps) {
  const [mode, setMode] = useState<ChartMode>('7d');
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const points: ChartPoint[] = useMemo(() => {
    if (mode === '7d') {
      return daily.map((d, idx) => ({
        label: formatDayName(d.date, idx),
        sublabel: formatShortDate(d.date),
        primary: d.tempMax,
        secondary: d.tempMin,
        rainProb: d.precipitationProbabilityMax,
      }));
    }
    return hourly.map((h) => ({
      label: formatHourLabel(h.time),
      sublabel: h.time.slice(0, 10),
      primary: h.temperature,
      secondary: h.apparentTemperature,
      rainProb: h.precipitationProbability,
    }));
  }, [mode, daily, hourly]);

  const width = 840;
  const height = 270;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 38;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const { minVal, maxVal, ticks, primaryCoords, secondaryCoords } = useMemo(() => {
    if (points.length === 0) {
      return {
        minVal: 0,
        maxVal: 30,
        ticks: [0, 10, 20, 30],
        primaryCoords: [],
        secondaryCoords: [],
      };
    }

    const convertedAll = points.flatMap((p) => [
      convertTemp(p.primary, unit),
      convertTemp(p.secondary, unit),
    ]);
    const rawMin = Math.min(...convertedAll);
    const rawMax = Math.max(...convertedAll);
    const span = Math.max(rawMax - rawMin, 4);
    const padding = Math.max(Math.ceil(span * 0.16), 2);
    const minDomain = Math.floor(rawMin - padding);
    const maxDomain = Math.ceil(rawMax + padding);
    const domainSpan = Math.max(maxDomain - minDomain, 4);

    const tickCount = 4;
    const step = domainSpan / tickCount;
    const yTicks = Array.from({ length: tickCount + 1 }, (_, i) =>
      Math.round(minDomain + step * i)
    );

    const toX = (idx: number) =>
      points.length === 1
        ? padLeft + plotWidth / 2
        : padLeft + (idx / (points.length - 1)) * plotWidth;

    const toY = (val: number) =>
      padTop + plotHeight - ((val - minDomain) / domainSpan) * plotHeight;

    return {
      minVal: minDomain,
      maxVal: maxDomain,
      ticks: yTicks,
      primaryCoords: points.map((p, idx) => ({
        x: toX(idx),
        y: toY(convertTemp(p.primary, unit)),
      })),
      secondaryCoords: points.map((p, idx) => ({
        x: toX(idx),
        y: toY(convertTemp(p.secondary, unit)),
      })),
    };
  }, [points, unit, plotWidth, plotHeight]);

  const primaryPath = useMemo(() => buildSmoothPath(primaryCoords), [primaryCoords]);
  const secondaryPath = useMemo(() => buildSmoothPath(secondaryCoords), [secondaryCoords]);

  const areaPath = useMemo(() => {
    if (primaryCoords.length === 0) return '';
    const baselineY = padTop + plotHeight;
    const first = primaryCoords[0];
    const last = primaryCoords[primaryCoords.length - 1];
    return `${primaryPath} L ${last.x.toFixed(2)} ${baselineY} L ${first.x.toFixed(2)} ${baselineY} Z`;
  }, [primaryPath, primaryCoords, plotHeight]);

  const activeIdx =
    hoverIndex !== null && hoverIndex >= 0 && hoverIndex < points.length
      ? hoverIndex
      : null;
  const activePoint = activeIdx !== null ? points[activeIdx] : null;
  const activeCoord = activeIdx !== null ? primaryCoords[activeIdx] : null;

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (points.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clampedX = Math.max(padLeft, Math.min(width - padRight, relX));
    const ratio = (clampedX - padLeft) / plotWidth;
    const nearest = Math.round(ratio * (points.length - 1));
    setHoverIndex(Math.max(0, Math.min(points.length - 1, nearest)));
  };

  return (
    <section
      id="temperature-trend"
      aria-labelledby="temperature-trend-heading"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2
            id="temperature-trend-heading"
            className="text-lg font-semibold text-slate-900 tracking-tight"
          >
            Temperature Trend
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {mode === '7d'
              ? 'Daily peak highs and overnight lows across the next 7 days'
              : 'Hour-by-hour temperature and apparent feels-like curve for the next 24 hours'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => {
              setMode('7d');
              setHoverIndex(null);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === '7d'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            7-Day High / Low
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('24h');
              setHoverIndex(null);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === '24h'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            24-Hour Curve
          </button>
        </div>
      </div>

      {/* Legend + Live Hover Readout Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
        <div className="flex items-center gap-5 text-slate-600">
          <div className="flex items-center gap-2">
            <span className="inline-block w-4 h-0.5 bg-blue-600 rounded-full" aria-hidden="true" />
            <span>{mode === '7d' ? 'Daily High' : 'Air Temperature'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="inline-block w-4 h-0.5 border-t-2 border-dashed border-slate-400"
              aria-hidden="true"
            />
            <span>{mode === '7d' ? 'Daily Low' : 'Feels Like'}</span>
          </div>
        </div>

        <div className="font-mono tabular-nums text-slate-700 min-h-[1.25rem]">
          {activePoint ? (
            <span>
              {activePoint.label} ({activePoint.sublabel}) ·{' '}
              <strong className="text-blue-700 font-semibold">
                {Math.round(convertTemp(activePoint.primary, unit))}°{unit}
              </strong>{' '}
              / {Math.round(convertTemp(activePoint.secondary, unit))}°{unit} · Rain{' '}
              {activePoint.rainProb}%
            </span>
          ) : (
            <span className="text-slate-400">Hover or tap chart to inspect values</span>
          )}
        </div>
      </div>

      {/* Responsive SVG Line Chart */}
      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={
            mode === '7d'
              ? '7-day high and low temperature trend line chart'
              : '24-hour temperature trend line chart'
          }
          className="w-full h-auto max-h-[300px] select-none cursor-crosshair touch-pan-y"
          onPointerMove={handleSvgPointerMove}
          onPointerLeave={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines & Y-Axis Ticks */}
          {ticks.map((tick) => {
            const y =
              padTop +
              plotHeight -
              ((tick - minVal) / Math.max(maxVal - minVal, 1)) * plotHeight;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  x2={width - padRight}
                  y1={y}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[11px] font-mono tabular-nums"
                >
                  {tick}°
                </text>
              </g>
            );
          })}

          {/* Subtle Area Fill Under Primary Line */}
          {areaPath && <path d={areaPath} fill="url(#tempAreaGrad)" />}

          {/* Secondary Dashed Curve (Daily Low / Feels Like) */}
          {secondaryPath && (
            <path
              d={secondaryPath}
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2"
              strokeDasharray="5 4"
              strokeLinecap="round"
            />
          )}

          {/* Primary Temperature Curve */}
          {primaryPath && (
            <path
              d={primaryPath}
              fill="none"
              stroke="#2563eb"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}

          {/* Hover Hairline Crosshair */}
          {activeCoord && activeIdx !== null && (
            <line
              x1={activeCoord.x}
              x2={activeCoord.x}
              y1={padTop}
              y2={padTop + plotHeight}
              stroke="#cbd5e1"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          )}

          {/* Data Point Markers */}
          {primaryCoords.map((pt, idx) => {
            const isHovered = activeIdx === idx;
            const showStaticMarker = mode === '7d' || idx % 3 === 0 || isHovered;
            const secPt = secondaryCoords[idx];
            return (
              <g key={idx}>
                {showStaticMarker && secPt && (
                  <circle
                    cx={secPt.x}
                    cy={secPt.y}
                    r={isHovered ? 4 : 2.5}
                    fill="#ffffff"
                    stroke="#64748b"
                    strokeWidth="1.75"
                  />
                )}
                {showStaticMarker && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 5 : 3.25}
                    fill={isHovered ? '#2563eb' : '#ffffff'}
                    stroke="#2563eb"
                    strokeWidth="2"
                  />
                )}
                {/* Value labels directly above 7-day peaks for instant legibility */}
                {mode === '7d' && (
                  <text
                    x={pt.x}
                    y={pt.y - 10}
                    textAnchor="middle"
                    className={`text-[11px] font-mono tabular-nums ${
                      isHovered ? 'fill-blue-700 font-semibold' : 'fill-slate-600'
                    }`}
                  >
                    {Math.round(convertTemp(points[idx].primary, unit))}°
                  </text>
                )}
              </g>
            );
          })}

          {/* X-Axis Labels */}
          {points.map((pt, idx) => {
            const coord = primaryCoords[idx];
            if (!coord) return null;
            if (mode === '24h' && idx % 3 !== 0 && idx !== points.length - 1) return null;
            const isHovered = activeIdx === idx;
            return (
              <text
                key={`${pt.label}-${idx}`}
                x={coord.x}
                y={height - 12}
                textAnchor="middle"
                className={`text-[11px] font-mono ${
                  isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                }`}
              >
                {pt.label}
              </text>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
