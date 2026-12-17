"use client";

import { Droplets, Eye, Gauge, Sunrise, Sunset, Wind } from "lucide-react";

import {
  formatHumidity,
  formatLocalTime,
  formatPressure,
  formatVisibility,
  formatWindSpeed,
  getWindDirection,
} from "@/lib/formatters";
import { THEME_TRANSITION, type WeatherTheme } from "@/lib/weather-theme";
import type { NormalizedWeatherResponse } from "@/types/weather";

interface WeatherMetricsGridProps {
  weather: NormalizedWeatherResponse;
  theme: WeatherTheme;
}

export function WeatherMetricsGrid({ weather, theme }: WeatherMetricsGridProps) {
  const { current, location, unit } = weather;

  const metrics = [
    {
      label: "Kelembapan",
      value: formatHumidity(current.humidity),
      sub: current.humidity >= 80 ? "Lembap tinggi" : current.humidity <= 35 ? "Udara kering" : "Nyaman",
      icon: Droplets,
    },
    {
      label: "Angin",
      value: formatWindSpeed(current.windSpeed, unit),
      sub: `${getWindDirection(current.windDeg, { long: true })} (${Math.round(current.windDeg)}°)`,
      icon: Wind,
    },
    {
      label: "Tekanan Udara",
      value: formatPressure(current.pressure),
      sub: current.pressure >= 1013 ? "Normal tinggi" : "Normal rendah",
      icon: Gauge,
    },
    {
      label: "Jarak Pandang",
      value: formatVisibility(current.visibility),
      sub: current.visibility >= 8000 ? "Sangat jelas" : current.visibility >= 4000 ? "Cukup jelas" : "Terbatas",
      icon: Eye,
    },
    {
      label: "Matahari Terbit",
      value: current.sunrise ? formatLocalTime(current.sunrise, location.timezoneOffset) : "--:--",
      sub: "Waktu lokal kota",
      icon: Sunrise,
    },
    {
      label: "Matahari Terbenam",
      value: current.sunset ? formatLocalTime(current.sunset, location.timezoneOffset) : "--:--",
      sub: "Waktu lokal kota",
      icon: Sunset,
    },
  ];

  const tilePolish = theme.isLightBackground
    ? "ring-1 ring-inset ring-white/60 hover:ring-white/85 hover:bg-white/55"
    : "ring-1 ring-inset ring-white/15 hover:ring-white/30 hover:bg-white/15";

  return (
    <section
      aria-label="Metrik detail cuaca"
      className="grid h-full grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2"
    >
      {metrics.map((metric) => {
        const Icon = metric.icon;
        return (
          <div
            key={metric.label}
            className={`group rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 transition-all duration-300 hover:-translate-y-0.5 ${THEME_TRANSITION} ${theme.card} ${tilePolish}`}
          >
            <div className={`flex items-center gap-1.5 text-xs font-medium ${theme.textSecondary}`}>
              <Icon
                className={`h-3.5 w-3.5 shrink-0 transition-transform duration-300 group-hover:scale-110 ${theme.accent}`}
                aria-hidden="true"
              />
              <span className="truncate">{metric.label}</span>
            </div>
            <div>
              <p className={`text-xl sm:text-2xl font-semibold tracking-tight tabular-nums ${theme.textPrimary}`}>
                {metric.value}
              </p>
              <p className={`mt-1 truncate text-xs ${theme.textSecondary}`}>{metric.sub}</p>
            </div>
          </div>
        );
      })}
    </section>
  );
}
