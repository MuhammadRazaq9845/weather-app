"use client";

import { useId, useState } from "react";
import { Droplets } from "lucide-react";

import {
  capitalizeWords,
  formatHourLabel,
  formatPop,
  formatTemperature,
} from "@/lib/formatters";
import type { WeatherTheme } from "@/lib/weather-theme";
import type { HourlyPoint, TemperatureUnit } from "@/types/weather";

interface TemperatureChartProps {
  hourly: HourlyPoint[];
  unit: TemperatureUnit;
  timezoneOffset: number;
  theme: WeatherTheme;
}

interface ChartPoint {
  x: number;
  y: number;
  data: HourlyPoint;
}

/**
 * Membangun kurva Cubic Bézier halus (Catmull-Rom → Bézier) melalui semua titik suhu.
 */
function buildSmoothLinePath(points: ChartPoint[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return path;
}

/**
 * Smooth SVG Area Chart untuk tren suhu 24 jam tanpa library eksternal.
 */
export function TemperatureChart({
  hourly,
  unit,
  timezoneOffset,
  theme,
}: TemperatureChartProps) {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const gradId = useId();

  if (hourly.length < 2) return null;

  const safeActive = Math.min(activeIndex, hourly.length - 1);
  const activePoint = hourly[safeActive];

  // Dimensi SVG dinamis agar nyaman dibaca baik 8 titik (free) maupun 24 titik (onecall)
  const stepX = hourly.length > 10 ? 58 : 88;
  const padX = 36;
  const padTop = 34;
  const padBottom = 30;
  const chartHeight = 148;
  const width = Math.max(560, padX * 2 + (hourly.length - 1) * stepX);
  const baselineY = chartHeight - padBottom;

  const temps = hourly.map((p) => p.temp);
  const minTemp = Math.min(...temps);
  const maxTemp = Math.max(...temps);
  const span = Math.max(2, maxTemp - minTemp);

  const usableHeight = baselineY - padTop;
  const points: ChartPoint[] = hourly.map((data, idx) => {
    const x = padX + (idx / (hourly.length - 1)) * (width - padX * 2);
    const normalized = (data.temp - minTemp) / span;
    const y = baselineY - normalized * usableHeight;
    return { x, y, data };
  });

  const linePath = buildSmoothLinePath(points);
  const first = points[0];
  const last = points[points.length - 1];
  const areaPath = `${linePath} L ${last.x.toFixed(1)} ${baselineY} L ${first.x.toFixed(1)} ${baselineY} Z`;

  const strokeColor = theme.isLightBackground ? "#0284c7" : "#fbbf24";
  const areaTopColor = theme.isLightBackground ? "#0284c7" : "#fde047";
  const labelFill = theme.isLightBackground ? "#0f172a" : "#ffffff";
  const subFill = theme.isLightBackground ? "#475569" : "rgba(255,255,255,0.68)";
  const guideStroke = theme.isLightBackground ? "rgba(15,23,42,0.14)" : "rgba(255,255,255,0.22)";

  return (
    <div className="mb-4">
      {/* Baris detail titik yang disorot (hover/klik) */}
      <div
        className={`mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2 text-xs border ${theme.divider} ${
          theme.isLightBackground ? "bg-white/40" : "bg-black/15"
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className={`font-semibold tabular-nums ${theme.textPrimary}`}>
            Pukul {formatHourLabel(activePoint.dt, timezoneOffset)}
          </span>
          <span className={theme.textSecondary}>•</span>
          <span className={`font-bold tabular-nums ${theme.textPrimary}`}>
            {formatTemperature(activePoint.temp, unit, { withUnit: true })}
          </span>
          <span className={theme.textSecondary}>•</span>
          <span className={theme.textSecondary}>{capitalizeWords(activePoint.description)}</span>
        </div>

        <span
          className={`inline-flex items-center gap-1 font-medium tabular-nums ${
            activePoint.pop > 0
              ? theme.isLightBackground
                ? "text-sky-700"
                : "text-cyan-300"
              : theme.textSecondary
          }`}
        >
          <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
          Peluang hujan {formatPop(activePoint.pop)}
        </span>
      </div>

      {/* Smooth SVG Area Chart */}
      <div className="overflow-x-auto pb-1 scrollbar-thin">
        <svg
          viewBox={`0 0 ${width} ${chartHeight}`}
          className="h-37 w-full min-w-136 select-none"
          role="img"
          aria-label="Grafik tren suhu 24 jam ke depan"
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={areaTopColor} stopOpacity="0.34" />
              <stop offset="100%" stopColor={areaTopColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Garis bantu horizontal tipis */}
          <line
            x1={padX}
            y1={baselineY}
            x2={width - padX}
            y2={baselineY}
            stroke={guideStroke}
            strokeWidth="1"
          />

          {/* Area gradien di bawah kurva */}
          <path d={areaPath} fill={`url(#${gradId})`} />

          {/* Kurva suhu halus */}
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Garis vertikal pada titik aktif */}
          <line
            x1={points[safeActive].x}
            y1={points[safeActive].y}
            x2={points[safeActive].x}
            y2={baselineY}
            stroke={strokeColor}
            strokeOpacity="0.45"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />

          {/* Titik interaktif, label suhu, & label jam */}
          {points.map((pt, idx) => {
            const isSelected = idx === safeActive;
            // Untuk 24 titik, tampilkan label suhu tiap 2 titik kecuali saat aktif agar tidak bertumpuk
            const showTempLabel = hourly.length <= 12 || idx % 2 === 0 || isSelected;
            const showHourLabel = hourly.length <= 12 || idx % 2 === 0 || isSelected;

            return (
              <g
                key={`${pt.data.dt}-${idx}`}
                className="cursor-pointer"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
              >
                {/* Area sentuh lebar agar mudah di-hover / diklik */}
                <rect
                  x={pt.x - stepX / 2}
                  y={0}
                  width={stepX}
                  height={chartHeight}
                  fill="transparent"
                />

                {isSelected && (
                  <circle cx={pt.x} cy={pt.y} r="9" fill={strokeColor} fillOpacity="0.22" />
                )}

                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? "4.8" : "3.2"}
                  fill={isSelected ? strokeColor : labelFill}
                  stroke={isSelected ? labelFill : strokeColor}
                  strokeWidth="1.8"
                />

                {showTempLabel && (
                  <text
                    x={pt.x}
                    y={pt.y - 12}
                    textAnchor="middle"
                    fill={labelFill}
                    fontSize={isSelected ? "12.5" : "11"}
                    fontWeight={isSelected ? "700" : "500"}
                    opacity={isSelected ? 1 : 0.88}
                  >
                    {formatTemperature(pt.data.temp, unit)}
                  </text>
                )}

                {showHourLabel && (
                  <text
                    x={pt.x}
                    y={chartHeight - 8}
                    textAnchor="middle"
                    fill={isSelected ? labelFill : subFill}
                    fontSize="10.5"
                    fontWeight={isSelected ? "600" : "400"}
                  >
                    {formatHourLabel(pt.data.dt, timezoneOffset)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
