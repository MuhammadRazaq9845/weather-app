"use client";

import { Clock, Droplets } from "lucide-react";

import { TemperatureChart } from "@/components/TemperatureChart";
import { WeatherIcon } from "@/components/WeatherIcon";
import { formatHourLabel, formatPop, formatTemperature } from "@/lib/formatters";
import { THEME_TRANSITION, type WeatherTheme } from "@/lib/weather-theme";
import type { HourlyPoint, TemperatureUnit, WeatherMode } from "@/types/weather";

interface HourlyForecastProps {
  hourly: HourlyPoint[];
  unit: TemperatureUnit;
  timezoneOffset: number;
  mode: WeatherMode;
  theme: WeatherTheme;
}

export function HourlyForecast({
  hourly,
  unit,
  timezoneOffset,
  mode,
  theme,
}: HourlyForecastProps) {
  if (hourly.length === 0) return null;

  const intervalLabel = mode === "onecall" ? "24 jam ke depan • per 1 jam" : "24 jam ke depan • per 3 jam";
  const ringClass = theme.isLightBackground
    ? "ring-1 ring-inset ring-white/60 hover:ring-white/80"
    : "ring-1 ring-inset ring-white/15 hover:ring-white/25";
  const itemHover = theme.isLightBackground
    ? "bg-white/35 hover:bg-white/55"
    : "bg-white/5 hover:bg-white/12";

  return (
    <section
      aria-label="Prakiraan per jam"
      className={`rounded-3xl p-5 sm:p-6 transition-all duration-300 ${THEME_TRANSITION} ${theme.card} ${ringClass}`}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className={`h-4 w-4 ${theme.accent}`} aria-hidden="true" />
          <h2 className={`text-base sm:text-lg font-semibold ${theme.textPrimary}`}>
            Prakiraan Per Jam
          </h2>
        </div>
        <span className={`text-xs ${theme.textSecondary}`}>{intervalLabel}</span>
      </div>

      <TemperatureChart
        hourly={hourly}
        unit={unit}
        timezoneOffset={timezoneOffset}
        theme={theme}
      />

      <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-thin">
        {hourly.map((point, idx) => (
          <div
            key={`${point.dt}-${idx}`}
            className={`snap-start shrink-0 w-22 sm:w-24 rounded-2xl px-3 py-3.5 flex flex-col items-center justify-between gap-2.5 border transition-all duration-200 hover:-translate-y-0.5 ${theme.divider} ${itemHover}`}
          >
            <span className={`text-xs font-medium tabular-nums ${theme.textSecondary}`}>
              {formatHourLabel(point.dt, timezoneOffset)}
            </span>

            <WeatherIcon
              conditionId={point.conditionId}
              isDay={point.isDay}
              size={28}
              isLightBackground={theme.isLightBackground}
            />

            <div className="flex flex-col items-center gap-0.5">
              <span className={`text-base font-bold tabular-nums ${theme.textPrimary}`}>
                {formatTemperature(point.temp, unit)}
              </span>
              <span
                className={`inline-flex items-center gap-0.5 text-[11px] font-medium tabular-nums ${
                  point.pop > 0
                    ? theme.isLightBackground
                      ? "text-sky-700"
                      : "text-cyan-300"
                    : theme.textSecondary
                }`}
              >
                <Droplets className="h-3 w-3" aria-hidden="true" />
                {formatPop(point.pop)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
