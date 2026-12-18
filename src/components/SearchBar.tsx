"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Loader2, LocateFixed, MapPin, Search, X } from "lucide-react";

import { getDisplayCityName } from "@/lib/formatters";
import type { WeatherTheme } from "@/lib/weather-theme";
import type { ApiErrorResponse, GeocodeSearchResponse, GeoLocation, TemperatureUnit } from "@/types/weather";

interface SearchBarProps {
  theme: WeatherTheme;
  unit: TemperatureUnit;
  onUnitChange: (unit: TemperatureUnit) => void;
  onSelectLocation: (location: GeoLocation) => void;
  onUseMyLocation: () => void;
  isLocating: boolean;
}

const DEBOUNCE_MS = 350;

export function SearchBar({
  theme,
  unit,
  onUnitChange,
  onSelectLocation,
  onUseMyLocation,
  isLocating,
}: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeoLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const trimmed = query.trim();

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Pencarian kota dengan debounce 350ms
  useEffect(() => {
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}&limit=5`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as GeocodeSearchResponse | ApiErrorResponse;
        if (!res.ok) {
          const message = "error" in data ? data.error.message : "Gagal mencari kota.";
          setResults([]);
          setSearchError(message);
        } else if ("results" in data) {
          setResults(data.results);
          setActiveIndex(data.results.length > 0 ? 0 : -1);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setResults([]);
        setSearchError("Tidak dapat terhubung saat mencari kota.");
      } finally {
        if (!controller.signal.aborted) setIsSearching(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed]);

  function handleQueryChange(nextValue: string) {
    setQuery(nextValue);
    setIsOpen(true);
    if (nextValue.trim().length < 2) {
      setResults([]);
      setSearchError(null);
      setIsSearching(false);
      setActiveIndex(-1);
    }
  }

  function selectCity(loc: GeoLocation) {
    onSelectLocation(loc);
    setQuery("");
    setResults([]);
    setIsOpen(false);
    setActiveIndex(-1);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!isOpen && event.key === "ArrowDown" && results.length > 0) {
      setIsOpen(true);
      return;
    }
    if (event.key === "Escape") {
      setIsOpen(false);
      return;
    }
    if (!isOpen || results.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (event.key === "Enter" && activeIndex >= 0 && results[activeIndex]) {
      event.preventDefault();
      selectCity(results[activeIndex]);
    }
  }

  const showDropdown = isOpen && trimmed.length >= 2;
  const dropdownBg = theme.isLightBackground
    ? "bg-white/95 border-slate-200 text-slate-900 shadow-slate-900/15"
    : "bg-slate-900/95 border-white/15 text-white shadow-black/40";
  const itemHover = theme.isLightBackground ? "hover:bg-slate-100" : "hover:bg-white/10";
  const itemActive = theme.isLightBackground ? "bg-slate-100" : "bg-white/15";
  const subText = theme.isLightBackground ? "text-slate-500" : "text-white/65";

  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
      {/* Input autocomplete */}
      <div ref={containerRef} className="relative flex-1 min-w-0">
        <div className="relative flex items-center">
          <Search
            className={`pointer-events-none absolute left-3.5 h-4 w-4 ${theme.textSecondary}`}
            aria-hidden="true"
          />
          <input
            type="text"
            role="combobox"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder="Cari kota, kecamatan, atau daerah (mis. Bojongsoang, Tokyo)..."
            aria-label="Cari nama kota, kecamatan, atau daerah"
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            aria-controls={listboxId}
            className={`w-full rounded-2xl py-2.5 pl-10 pr-10 text-sm outline-none backdrop-blur-xl transition focus:ring-2 focus:ring-white/40 ${theme.surface}`}
          />
          {isSearching ? (
            <Loader2
              className={`absolute right-3.5 h-4 w-4 animate-spin ${theme.textSecondary}`}
              aria-hidden="true"
            />
          ) : (
            query.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  handleQueryChange("");
                  setIsOpen(false);
                }}
                aria-label="Hapus pencarian"
                className={`absolute right-2.5 rounded-lg p-1 transition hover:opacity-100 cursor-pointer ${theme.textSecondary}`}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )
          )}
        </div>

        {/* Dropdown hasil autocomplete */}
        {showDropdown && (
          <div
            id={listboxId}
            role="listbox"
            className={`absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border backdrop-blur-xl shadow-2xl ${dropdownBg}`}
          >
            {isSearching && results.length === 0 ? (
              <div className={`flex items-center gap-2 px-4 py-3.5 text-sm ${subText}`}>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Mencari lokasi...
              </div>
            ) : searchError ? (
              <div className="px-4 py-3.5 text-sm text-rose-400">{searchError}</div>
            ) : results.length === 0 ? (
              <div className={`px-4 py-3.5 text-sm ${subText}`}>
                Lokasi &ldquo;{trimmed}&rdquo; tidak ditemukan.
              </div>
            ) : (
              <ul className="py-1">
                {results.map((loc, idx) => {
                  const displayName = getDisplayCityName(loc);
                  const subtitle = [loc.state, loc.country].filter(Boolean).join(", ");
                  return (
                    <li key={`${loc.lat}-${loc.lon}-${idx}`} role="option" aria-selected={idx === activeIndex}>
                      <button
                        type="button"
                        onClick={() => selectCity(loc)}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition cursor-pointer ${
                          idx === activeIndex ? itemActive : ""
                        } ${itemHover}`}
                      >
                        <MapPin className="h-4 w-4 shrink-0 opacity-70" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{displayName}</p>
                          {subtitle && <p className={`truncate text-xs ${subText}`}>{subtitle}</p>}
                        </div>
                        <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold uppercase ${subText}`}>
                          {loc.country}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Aksi: Lokasi Saya & Toggle °C/°F */}
      <div className="flex items-center justify-between gap-2.5 sm:justify-end">
        <button
          type="button"
          onClick={onUseMyLocation}
          disabled={isLocating}
          className={`inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-medium backdrop-blur-xl transition cursor-pointer disabled:opacity-60 disabled:cursor-wait ${theme.surface}`}
        >
          {isLocating ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
          )}
          <span>Lokasi Saya</span>
        </button>

        {/* Toggle °C / °F */}
        <div
          role="group"
          aria-label="Pilih satuan suhu"
          className={`inline-flex shrink-0 items-center rounded-2xl p-1 backdrop-blur-xl border ${
            theme.isLightBackground
              ? "bg-white/40 border-white/60"
              : "bg-white/10 border-white/15"
          }`}
        >
          {(["metric", "imperial"] as const).map((option) => {
            const active = unit === option;
            const activeClass = theme.isLightBackground
              ? "bg-slate-900 text-white shadow-sm"
              : "bg-white text-slate-900 shadow-sm";
            const inactiveClass = `${theme.textSecondary} hover:opacity-100`;

            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => onUnitChange(option)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active ? activeClass : inactiveClass
                }`}
              >
                {option === "metric" ? "°C" : "°F"}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
