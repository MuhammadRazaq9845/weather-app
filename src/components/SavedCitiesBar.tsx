"use client";

import { Star, X } from "lucide-react";

import { getDisplayCityName } from "@/lib/formatters";
import type { WeatherTheme } from "@/lib/weather-theme";
import type { GeoLocation } from "@/types/weather";

interface SavedCitiesBarProps {
  currentLocation: GeoLocation;
  savedCities: GeoLocation[];
  isCurrentSaved: boolean;
  onToggleSaveCurrent: () => void;
  onSelectCity: (city: GeoLocation) => void;
  onRemoveCity: (city: GeoLocation) => void;
  theme: WeatherTheme;
}

/** Kunci identitas kota untuk mencocokkan lokasi aktif & favorit. */
export function getCityKey(loc: Pick<GeoLocation, "lat" | "lon">): string {
  return `${loc.lat.toFixed(3)},${loc.lon.toFixed(3)}`;
}

/**
 * Baris tombol simpan favorit untuk kota aktif + chip cepat kota favorit.
 */
export function SavedCitiesBar({
  currentLocation,
  savedCities,
  isCurrentSaved,
  onToggleSaveCurrent,
  onSelectCity,
  onRemoveCity,
  theme,
}: SavedCitiesBarProps) {
  const currentKey = getCityKey(currentLocation);
  const currentLabel = getDisplayCityName(currentLocation);

  const chipActive = theme.isLightBackground
    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
    : "bg-white text-slate-900 border-white shadow-sm";
  const chipInactive = theme.isLightBackground
    ? "bg-white/40 hover:bg-white/65 border-white/60 text-slate-900"
    : "bg-white/10 hover:bg-white/18 border-white/15 text-white";

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Kota favorit">
      {/* Tombol simpan / hapus kota aktif */}
      <button
        type="button"
        onClick={onToggleSaveCurrent}
        aria-pressed={isCurrentSaved}
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium backdrop-blur-xl transition cursor-pointer border ${
          isCurrentSaved
            ? theme.isLightBackground
              ? "bg-amber-400/30 border-amber-600/40 text-slate-900"
              : "bg-amber-400/20 border-amber-300/40 text-amber-100"
            : chipInactive
        }`}
      >
        <Star
          className={`h-3.5 w-3.5 transition-transform ${
            isCurrentSaved
              ? theme.isLightBackground
                ? "fill-amber-500 text-amber-600 scale-110"
                : "fill-amber-300 text-amber-300 scale-110"
              : ""
          }`}
          aria-hidden="true"
        />
        <span>{isCurrentSaved ? `Tersimpan: ${currentLabel}` : `Simpan ${currentLabel}`}</span>
      </button>

      {/* Chip cepat kota favorit */}
      {savedCities.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {savedCities.map((city) => {
            const key = getCityKey(city);
            const active = key === currentKey;
            const label = getDisplayCityName(city);

            return (
              <div
                key={key}
                className={`inline-flex items-center rounded-full border text-xs font-medium backdrop-blur-xl transition ${
                  active ? chipActive : chipInactive
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectCity(city)}
                  className="inline-flex items-center gap-1.5 py-1.5 pl-3 pr-1.5 cursor-pointer"
                >
                  <span>{label}</span>
                  {city.country && (
                    <span className="text-[10px] opacity-65 uppercase">{city.country}</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveCity(city)}
                  aria-label={`Hapus ${label} dari favorit`}
                  className="rounded-full p-1 mr-1 opacity-65 hover:opacity-100 transition cursor-pointer"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
