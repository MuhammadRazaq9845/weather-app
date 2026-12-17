"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, Clock, MapPin, Share2, Thermometer } from "lucide-react";

import { WeatherIcon } from "@/components/WeatherIcon";
import {
  capitalizeWords,
  formatLocalDate,
  formatLocalTime,
  formatLocationName,
  formatTemperature,
  formatUtcOffset,
} from "@/lib/formatters";
import { THEME_TRANSITION, type WeatherTheme } from "@/lib/weather-theme";
import type { AqiScore, NormalizedWeatherResponse } from "@/types/weather";

const AQI_LABELS: Record<AqiScore, string> = {
  1: "Baik",
  2: "Cukup",
  3: "Sedang",
  4: "Buruk",
  5: "Sangat Buruk",
};

interface CurrentWeatherCardProps {
  weather: NormalizedWeatherResponse;
  theme: WeatherTheme;
}

export function CurrentWeatherCard({ weather, theme }: CurrentWeatherCardProps) {
  const { location, current, unit, airQuality } = weather;
  const [liveUnix, setLiveUnix] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Sinkronkan jam lokal kota secara berkala di client (via callback agar bebas cascading render)
  useEffect(() => {
    const updateClock = () => setLiveUnix(Math.floor(Date.now() / 1000));
    const immediate = window.setTimeout(updateClock, 0);
    const interval = window.setInterval(updateClock, 30_000);
    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(interval);
    };
  }, [location.lat, location.lon]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const nowUnix = liveUnix ?? current.dt;
  const locationTitle = formatLocationName(location);
  const localTime = formatLocalTime(nowUnix, location.timezoneOffset);
  const localDate = formatLocalDate(nowUnix, location.timezoneOffset, { withYear: true });
  const utcLabel = formatUtcOffset(location.timezoneOffset);

  function showToast(msg: string) {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  }

  async function handleShare() {
    const aqiLine = airQuality
      ? `\nKualitas Udara (AQI): ${airQuality.aqi}/5 (${AQI_LABELS[airQuality.aqi]})`
      : "";
    const summary = [
      `Cuaca ${locationTitle}`,
      `Suhu: ${formatTemperature(current.temp, unit, { withUnit: true })} (Terasa ${formatTemperature(current.feelsLike, unit, { withUnit: true })})`,
      `Kondisi: ${capitalizeWords(current.description)}${aqiLine}`,
      `Waktu lokal: ${localTime} • ${localDate} (${utcLabel})`,
    ].join("\n");

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: `Cuaca ${location.name}`, text: summary });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        // Fallback ke clipboard jika navigator.share gagal
      }
    }

    try {
      await navigator.clipboard.writeText(summary);
      showToast("Ringkasan cuaca disalin!");
    } catch {
      showToast("Gagal menyalin ringkasan cuaca.");
    }
  }

  const ringClass = theme.isLightBackground
    ? "ring-1 ring-inset ring-white/60 hover:ring-white/80"
    : "ring-1 ring-inset ring-white/15 hover:ring-white/25";

  return (
    <section
      aria-label="Cuaca saat ini"
      className={`flex h-full flex-col justify-between rounded-3xl p-6 sm:p-8 transition-all duration-300 ${THEME_TRANSITION} ${theme.card} ${ringClass}`}
    >
      {/* Baris lokasi & waktu lokal kota */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <MapPin className={`h-5 w-5 shrink-0 ${theme.accent}`} aria-hidden="true" />
            <h1 className={`truncate text-2xl sm:text-3xl font-bold tracking-tight ${theme.textPrimary}`}>
              {location.name}
            </h1>
          </div>
          <p className={`mt-1 text-sm ${theme.textSecondary}`}>{locationTitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <div
            className={`inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl px-3.5 py-2 text-xs sm:text-sm border ${theme.divider} ${
              theme.isLightBackground ? "bg-white/45" : "bg-black/15"
            }`}
          >
            <span className={`inline-flex items-center gap-1.5 font-semibold tabular-nums ${theme.textPrimary}`}>
              <Clock className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
              {localTime}
            </span>
            <span className={theme.textSecondary}>•</span>
            <span className={theme.textSecondary}>{localDate}</span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${theme.textSecondary} ${
                theme.isLightBackground ? "bg-slate-900/10" : "bg-white/10"
              }`}
            >
              {utcLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Bagikan ringkasan cuaca"
            title="Bagikan atau salin ringkasan cuaca"
            className={`inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-medium backdrop-blur-xl transition cursor-pointer ${theme.surface}`}
          >
            {toastMessage ? (
              <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            ) : (
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Bagikan</span>
          </button>
        </div>
      </div>

      {/* Suhu utama ekstra besar & ikon kondisi */}
      <div className="mt-7 flex flex-col gap-6 sm:mt-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-5 sm:gap-6">
          <div className="relative flex shrink-0 items-center justify-center">
            <div
              aria-hidden="true"
              className={`absolute inset-0 scale-125 rounded-full blur-2xl ${
                theme.isLightBackground ? "bg-sky-400/25" : "bg-white/15"
              }`}
            />
            <WeatherIcon
              conditionId={current.conditionId}
              isDay={current.isDay}
              size={84}
              strokeWidth={1.5}
              isLightBackground={theme.isLightBackground}
              className="relative drop-shadow-lg"
            />
          </div>
          <div>
            <div
              className={`text-7xl sm:text-8xl font-light leading-none tracking-tighter tabular-nums ${theme.textPrimary}`}
            >
              {formatTemperature(current.temp, unit)}
            </div>
            <p className={`mt-2.5 text-base sm:text-lg font-medium tracking-tight ${theme.textPrimary}`}>
              {capitalizeWords(current.description)}
            </p>
          </div>
        </div>

        {/* Feels like & Min/Max hari ini */}
        <div className="flex flex-wrap items-center gap-2.5 sm:flex-col sm:items-end">
          <div
            className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-sm border ${theme.divider} ${
              theme.isLightBackground ? "bg-white/40" : "bg-white/5"
            }`}
          >
            <Thermometer className={`h-4 w-4 ${theme.accent}`} aria-hidden="true" />
            <span className={theme.textSecondary}>Terasa</span>
            <span className={`font-semibold tabular-nums ${theme.textPrimary}`}>
              {formatTemperature(current.feelsLike, unit, { withUnit: true })}
            </span>
          </div>

          <div
            className={`inline-flex items-center gap-3 rounded-2xl px-3.5 py-2 text-sm border ${theme.divider} ${
              theme.isLightBackground ? "bg-white/40" : "bg-white/5"
            }`}
          >
            <span className={`inline-flex items-center gap-1 font-semibold tabular-nums ${theme.textPrimary}`}>
              <ArrowUp className="h-3.5 w-3.5 text-orange-300" aria-hidden="true" />
              {formatTemperature(current.tempMax, unit)}
            </span>
            <span className={`inline-flex items-center gap-1 font-semibold tabular-nums ${theme.textSecondary}`}>
              <ArrowDown className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              {formatTemperature(current.tempMin, unit)}
            </span>
          </div>
        </div>
      </div>
      {/* Toast notifikasi salin ringkasan cuaca */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-slate-900/95 px-4 py-2.5 text-xs sm:text-sm font-medium text-white shadow-2xl backdrop-blur-xl"
        >
          <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}
    </section>
  );
}
