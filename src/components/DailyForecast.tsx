"use client";

import { CalendarDays, Droplets } from "lucide-react";

import { WeatherIcon } from "@/components/WeatherIcon";
import {
  capitalizeWords,
  formatDayName,
  formatPop,
  formatShortDate,
  formatTemperature,
} from "@/lib/formatters";
import { THEME_TRANSITION, type WeatherTheme } from "@/lib/weather-theme";
import type { DailyPoint, TemperatureUnit } from "@/types/weather";

interface DailyForecastProps {
  daily: DailyPoint[];
  unit: TemperatureUnit;
  timezoneOffset: number;
  referenceUnix: number;
  theme: WeatherTheme;
}

export function DailyForecast({
  daily,
  unit,
  timezoneOffset,
  referenceUnix,
  theme,
}: DailyForecastProps) {
  if (daily.length === 0) return null;

  const globalMin = Math.min(...daily.map((d) => d.tempMin));
  const globalMax = Math.max(...daily.map((d) => d.tempMax));
  const totalSpan = Math.max(1, globalMax - globalMin);

  const trackBg = theme.isLightBackground ? "bg-slate-900/15" : "bg-white/15";
  const ringClass = theme.isLightBackground
    ? "ring-1 ring-inset ring-white/60 hover:ring-white/80"
    : "ring-1 ring-inset ring-white/15 hover:ring-white/25";
  const rowHover = theme.isLightBackground ? "hover:bg-white/35" : "hover:bg-white/5";

  return (
    <section
      aria-label={`Prakiraan ${daily.length} hari`}
      className={`flex h-full flex-col justify-between rounded-3xl p-5 sm:p-6 transition-all duration-300 ${THEME_TRANSITION} ${theme.card} ${ringClass}`}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className={`h-4 w-4 ${theme.accent}`} aria-hidden="true" />
          <h2 className={`text-base sm:text-lg font-semibold ${theme.textPrimary}`}>
            Prakiraan {daily.length} Hari
          </h2>
        </div>
        <span className={`text-xs ${theme.textSecondary}`}>Min — Maks</span>
      </div>

      <ul className={`divide-y ${theme.divider}`}>
        {daily.map((day, idx) => {
          const leftPct = ((day.tempMin - globalMin) / totalSpan) * 100;
          const rawWidthPct = ((day.tempMax - day.tempMin) / totalSpan) * 100;
          const widthPct = Math.min(100 - leftPct, Math.max(10, rawWidthPct));

          const dayLabel = formatDayName(day.dt, timezoneOffset, { referenceUnix });
          const dateLabel = formatShortDate(day.dt, timezoneOffset);

          return (
            <li
              key={`${day.dt}-${idx}`}
              className={`grid grid-cols-[minmax(84px,1fr)_auto_minmax(120px,1.4fr)] sm:grid-cols-[minmax(120px,1.1fr)_minmax(110px,1fr)_minmax(180px,1.5fr)] items-center gap-3 rounded-2xl px-2 -mx-2 py-3 transition-colors ${rowHover}`}
            >
              {/* Hari & tanggal */}
              <div className="min-w-0">
                <p className={`truncate text-sm font-semibold ${theme.textPrimary}`}>{dayLabel}</p>
                <p className={`text-xs ${theme.textSecondary}`}>{dateLabel}</p>
              </div>

              {/* Ikon, deskripsi (desktop), peluang hujan */}
              <div className="flex items-center gap-2.5 min-w-0">
                <WeatherIcon
                  conditionId={day.conditionId}
                  isDay
                  size={24}
                  isLightBackground={theme.isLightBackground}
                  className="shrink-0"
                />
                <div className="min-w-0">
                  <p className={`hidden sm:block truncate text-xs font-medium ${theme.textPrimary}`}>
                    {capitalizeWords(day.description)}
                  </p>
                  <span
                    className={`inline-flex items-center gap-0.5 text-xs font-medium tabular-nums ${
                      day.pop > 0
                        ? theme.isLightBackground
                          ? "text-sky-700"
                          : "text-cyan-300"
                        : theme.textSecondary
                    }`}
                  >
                    <Droplets className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {formatPop(day.pop)}
                  </span>
                </div>
              </div>

              {/* Min + Range Bar + Max */}
              <div className="flex items-center gap-2 sm:gap-3">
                <span className={`w-8 text-right text-xs sm:text-sm font-medium tabular-nums ${theme.textSecondary}`}>
                  {formatTemperature(day.tempMin, unit)}
                </span>
                <div
                  className={`relative h-2 flex-1 overflow-hidden rounded-full ${trackBg}`}
                  aria-hidden="true"
                >
                  <div
                    className="absolute inset-y-0 rounded-full bg-linear-to-r from-sky-400 via-amber-300 to-orange-400"
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                  />
                </div>
                <span className={`w-8 text-left text-xs sm:text-sm font-semibold tabular-nums ${theme.textPrimary}`}>
                  {formatTemperature(day.tempMax, unit)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
