"use client";

import { useEffect, useState } from "react";
import { Sun, Sunrise, Sunset } from "lucide-react";

import { formatLocalTime } from "@/lib/formatters";
import { THEME_TRANSITION, type WeatherTheme } from "@/lib/weather-theme";

interface SunPathCardProps {
  sunrise: number;
  sunset: number;
  currentDt: number;
  timezoneOffset: number;
  theme: WeatherTheme;
}

const CX = 140;
const CY = 128;
const R = 104;
const ARC_LENGTH = Math.PI * R;

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  if (hours === 0) return `${minutes}m`;
  return `${hours}j ${minutes}m`;
}

/**
 * Visualisasi Busur Matahari (Sun Arc) setengah lingkaran yang menampilkan
 * posisi matahari saat ini secara akurat di antara Sunrise dan Sunset.
 */
export function SunPathCard({
  sunrise,
  sunset,
  currentDt,
  timezoneOffset,
  theme,
}: SunPathCardProps) {
  const [liveUnix, setLiveUnix] = useState<number | null>(null);

  useEffect(() => {
    const sync = () => setLiveUnix(Math.floor(Date.now() / 1000));
    const immediate = window.setTimeout(sync, 0);
    const interval = window.setInterval(sync, 30_000);
    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(interval);
    };
  }, [sunrise, sunset]);

  const nowUnix = liveUnix ?? currentDt;
  const hasSunData = sunrise > 0 && sunset > sunrise;
  const daylightSeconds = hasSunData ? sunset - sunrise : 0;

  // Hitung progres posisi matahari 0..1 pada busur setengah lingkaran
  const rawProgress = hasSunData ? (nowUnix - sunrise) / daylightSeconds : 0;
  const progress = Math.min(1, Math.max(0, rawProgress));
  const isSunUp = hasSunData && nowUnix >= sunrise && nowUnix <= sunset;

  // Sudut dari kiri (PI = sunrise) ke kanan (0 = sunset)
  const theta = Math.PI * (1 - progress);
  const sunX = CX + R * Math.cos(theta);
  const sunY = CY - R * Math.sin(theta);

  const dashOffset = ARC_LENGTH * (1 - progress);

  const sunriseLabel = hasSunData ? formatLocalTime(sunrise, timezoneOffset) : "--:--";
  const sunsetLabel = hasSunData ? formatLocalTime(sunset, timezoneOffset) : "--:--";
  const daylightLabel = hasSunData ? formatDuration(daylightSeconds) : "--";

  let statusText = "Data matahari tidak tersedia";
  if (hasSunData) {
    if (isSunUp) {
      statusText = `Terbenam dalam ${formatDuration(sunset - nowUnix)}`;
    } else if (nowUnix < sunrise) {
      statusText = `Terbit dalam ${formatDuration(sunrise - nowUnix)}`;
    } else {
      statusText = `Malam hari • Terbit ${sunriseLabel}`;
    }
  }

  const ringClass = theme.isLightBackground
    ? "ring-1 ring-inset ring-white/60 hover:ring-white/80"
    : "ring-1 ring-inset ring-white/15 hover:ring-white/25";
  const trackStroke = theme.isLightBackground ? "rgba(15, 23, 42, 0.16)" : "rgba(255, 255, 255, 0.2)";
  const horizonStroke = theme.isLightBackground
    ? "rgba(15, 23, 42, 0.12)"
    : "rgba(255, 255, 255, 0.15)";

  return (
    <section
      aria-label="Lintasan matahari"
      className={`flex h-full flex-col justify-between rounded-3xl p-5 sm:p-6 transition-all duration-300 ${THEME_TRANSITION} ${theme.card} ${ringClass}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sun className={`h-4 w-4 ${theme.accent}`} aria-hidden="true" />
          <h2 className={`text-sm sm:text-base font-semibold ${theme.textPrimary}`}>
            Lintasan Matahari
          </h2>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-medium tabular-nums border ${theme.divider} ${
            theme.isLightBackground ? "bg-white/40" : "bg-black/15"
          } ${theme.textSecondary}`}
        >
          {statusText}
        </span>
      </div>

      {/* SVG Busur Setengah Lingkaran */}
      <div className="my-2 flex items-center justify-center">
        <svg
          viewBox="0 0 280 150"
          className="w-full max-w-72 overflow-visible"
          role="img"
          aria-label={`Posisi matahari ${Math.round(progress * 100)}% antara terbit ${sunriseLabel} dan terbenam ${sunsetLabel}`}
        >
          <defs>
            <linearGradient id="sunArcGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#fbbf24" />
              <stop offset="50%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#fb923c" />
            </linearGradient>
            <radialGradient id="sunHaloGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#fbbf24" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="daylightFill" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop
                offset="0%"
                stopColor={theme.isLightBackground ? "#f59e0b" : "#fde047"}
                stopOpacity={isSunUp ? "0.18" : "0.06"}
              />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Isi area kubah halus */}
          <path
            d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY} Z`}
            fill="url(#daylightFill)"
          />

          {/* Garis cakrawala (horizon) */}
          <line
            x1="16"
            y1={CY}
            x2="264"
            y2={CY}
            stroke={horizonStroke}
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Jalur busur dasar (putus-putus) */}
          <path
            d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`}
            fill="none"
            stroke={trackStroke}
            strokeWidth="2.5"
            strokeDasharray="5 5"
            strokeLinecap="round"
          />

          {/* Busur progres cahaya matahari */}
          {hasSunData && progress > 0 && (
            <path
              d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`}
              fill="none"
              stroke="url(#sunArcGrad)"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeDasharray={ARC_LENGTH}
              strokeDashoffset={dashOffset}
            />
          )}

          {/* Titik jangkar terbit & terbenam */}
          <circle
            cx={CX - R}
            cy={CY}
            r="3.5"
            fill={theme.isLightBackground ? "#d97706" : "#fcd34d"}
          />
          <circle
            cx={CX + R}
            cy={CY}
            r="3.5"
            fill={theme.isLightBackground ? "#ea580c" : "#fb923c"}
          />

          {/* Penanda posisi matahari saat ini */}
          {hasSunData && (
            <g transform={`translate(${sunX}, ${sunY})`}>
              {isSunUp && <circle r="18" fill="url(#sunHaloGrad)" />}
              <circle
                r={isSunUp ? "7" : "5"}
                fill={isSunUp ? "#fef08a" : theme.isLightBackground ? "#64748b" : "#94a3b8"}
                stroke={isSunUp ? "#f59e0b" : "rgba(255,255,255,0.4)"}
                strokeWidth="2"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Ringkasan Sunrise • Durasi Siang • Sunset */}
      <div className={`grid grid-cols-3 gap-2 pt-3 border-t text-xs ${theme.divider}`}>
        <div className="flex flex-col gap-0.5">
          <span className={`inline-flex items-center gap-1 ${theme.textSecondary}`}>
            <Sunrise className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            Terbit
          </span>
          <span className={`text-sm font-semibold tabular-nums ${theme.textPrimary}`}>
            {sunriseLabel}
          </span>
        </div>

        <div className="flex flex-col items-center gap-0.5 text-center">
          <span className={theme.textSecondary}>Durasi Siang</span>
          <span className={`text-sm font-semibold tabular-nums ${theme.textPrimary}`}>
            {daylightLabel}
          </span>
        </div>

        <div className="flex flex-col items-end gap-0.5 text-right">
          <span className={`inline-flex items-center gap-1 ${theme.textSecondary}`}>
            Terbenam
            <Sunset className="h-3.5 w-3.5 text-orange-300" aria-hidden="true" />
          </span>
          <span className={`text-sm font-semibold tabular-nums ${theme.textPrimary}`}>
            {sunsetLabel}
          </span>
        </div>
      </div>
    </section>
  );
}
