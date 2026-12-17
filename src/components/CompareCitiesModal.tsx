"use client";

import { useEffect, useState } from "react";
import { ArrowLeftRight, Loader2, MapPin, Search, X } from "lucide-react";

import { getCityKey } from "@/components/SavedCitiesBar";
import { WeatherIcon } from "@/components/WeatherIcon";
import {
  capitalizeWords,
  formatHumidity,
  formatPop,
  formatTemperature,
  formatWindSpeed,
  getDisplayCityName,
} from "@/lib/formatters";
import type { WeatherTheme } from "@/lib/weather-theme";
import type {
  ApiErrorResponse,
  AqiScore,
  GeocodeSearchResponse,
  GeoLocation,
  NormalizedWeatherResponse,
  TemperatureUnit,
} from "@/types/weather";

interface CompareCitiesModalProps {
  isOpen: boolean;
  onClose: () => void;
  baseWeather: NormalizedWeatherResponse;
  savedCities: GeoLocation[];
  unit: TemperatureUnit;
  theme: WeatherTheme;
}

const AQI_LABELS: Record<AqiScore, string> = {
  1: "Baik",
  2: "Cukup",
  3: "Sedang",
  4: "Buruk",
  5: "Sangat Buruk",
};

function getMaxPop(weather: NormalizedWeatherResponse): number {
  return weather.hourly.reduce((max, pt) => Math.max(max, pt.pop), 0);
}

function formatAqiText(weather: NormalizedWeatherResponse): string {
  if (!weather.airQuality) return "—";
  return `${weather.airQuality.aqi}/5 (${AQI_LABELS[weather.airQuality.aqi]})`;
}

export function CompareCitiesModal({
  isOpen,
  onClose,
  baseWeather,
  savedCities,
  unit,
  theme,
}: CompareCitiesModalProps) {
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GeoLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [targetCity, setTargetCity] = useState<GeoLocation | null>(null);
  const [compareWeather, setCompareWeather] = useState<NormalizedWeatherResponse | null>(null);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [settledTargetKey, setSettledTargetKey] = useState<string>("");

  const trimmed = query.trim();
  const baseKey = getCityKey(baseWeather.location);
  const otherSavedCities = savedCities.filter((c) => getCityKey(c) !== baseKey);

  const targetKey = targetCity ? `${targetCity.lat},${targetCity.lon},${unit}` : "";
  const isLoadingCompare = Boolean(targetCity) && settledTargetKey !== targetKey;

  // Tutup dengan tombol Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  // Debounced pencarian kota pembanding
  useEffect(() => {
    if (!isOpen || trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}&limit=5`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as GeocodeSearchResponse | ApiErrorResponse;
        if (res.ok && "results" in data) {
          setSearchResults(data.results);
        } else {
          setSearchResults([]);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setSearchResults([]);
      } finally {
        if (!controller.signal.aborted) setIsSearching(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, trimmed]);

  // Fetch cuaca untuk kota pembanding
  useEffect(() => {
    if (!isOpen || !targetCity) return;

    const controller = new AbortController();
    async function loadCompare() {
      if (!targetCity) return;
      try {
        const res = await fetch(
          `/api/weather?lat=${targetCity.lat}&lon=${targetCity.lon}&units=${unit}`,
          { signal: controller.signal },
        );
        const data = (await res.json()) as NormalizedWeatherResponse | ApiErrorResponse;
        if (!res.ok) {
          setCompareError("error" in data ? data.error.message : "Gagal memuat cuaca kota pembanding.");
          setCompareWeather(null);
          return;
        }
        if ("current" in data) {
          setCompareWeather({
            ...data,
            location: {
              ...data.location,
              name: targetCity.localName ?? targetCity.name ?? data.location.name,
              state: targetCity.state ?? data.location.state,
              country: targetCity.country || data.location.country,
            },
          });
          setCompareError(null);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setCompareError("Koneksi terputus saat memuat kota pembanding.");
        setCompareWeather(null);
      } finally {
        if (!controller.signal.aborted) setSettledTargetKey(targetKey);
      }
    }

    loadCompare();
    return () => controller.abort();
  }, [isOpen, targetCity, unit, targetKey]);

  if (!isOpen) return null;

  function handleQueryChange(val: string) {
    setQuery(val);
    if (val.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
    }
  }

  function handleSelectCompareCity(city: GeoLocation) {
    setTargetCity(city);
    setCompareError(null);
    setQuery("");
    setSearchResults([]);
  }

  const tempDiff =
    compareWeather !== null
      ? Math.round(compareWeather.current.temp) - Math.round(baseWeather.current.temp)
      : null;

  const diffLabel =
    tempDiff === null
      ? null
      : tempDiff === 0
        ? "Suhu sama"
        : tempDiff > 0
          ? `+${tempDiff}° lebih hangat`
          : `${tempDiff}° lebih sejuk`;

  const comparisonRows = compareWeather
    ? [
        {
          label: "Terasa Seperti",
          left: formatTemperature(baseWeather.current.feelsLike, unit, { withUnit: true }),
          right: formatTemperature(compareWeather.current.feelsLike, unit, { withUnit: true }),
        },
        {
          label: "Kelembapan",
          left: formatHumidity(baseWeather.current.humidity),
          right: formatHumidity(compareWeather.current.humidity),
        },
        {
          label: "Kecepatan Angin",
          left: formatWindSpeed(baseWeather.current.windSpeed, unit),
          right: formatWindSpeed(compareWeather.current.windSpeed, unit),
        },
        {
          label: "Peluang Hujan (24j)",
          left: formatPop(getMaxPop(baseWeather)),
          right: formatPop(getMaxPop(compareWeather)),
        },
        {
          label: "Kualitas Udara (AQI)",
          left: formatAqiText(baseWeather),
          right: formatAqiText(compareWeather),
        },
      ]
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Bandingkan cuaca 2 kota"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-slate-900/95 p-5 sm:p-6 text-white shadow-2xl ring-1 ring-inset ring-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-sky-400/15 border border-sky-300/30 text-sky-300">
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">Bandingkan 2 Kota</h2>
              <p className="text-xs text-white/65">
                Bandingkan {baseWeather.location.name} dengan kota lain secara langsung
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup perbandingan kota"
            className="rounded-xl border border-white/15 bg-white/5 p-2 text-white/80 hover:bg-white/15 hover:text-white transition cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Pemilih Kota Pembanding */}
        <div className="mt-4 space-y-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Cari kota pembanding (mis. Surabaya, Tokyo, Seoul)..."
              aria-label="Cari kota pembanding"
              className="w-full rounded-2xl border border-white/15 bg-white/5 py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-white/50 outline-none focus:border-sky-400/60 focus:ring-2 focus:ring-sky-400/25"
            />
            {isSearching && (
              <Loader2
                className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-white/60"
                aria-hidden="true"
              />
            )}

            {trimmed.length >= 2 && searchResults.length > 0 && (
              <ul className="mt-1.5 overflow-hidden rounded-2xl border border-white/15 bg-slate-950/95 py-1 shadow-xl">
                {searchResults.map((city, idx) => {
                  const label = getDisplayCityName(city);
                  const sub = [city.state, city.country].filter(Boolean).join(", ");
                  return (
                    <li key={`${city.lat}-${city.lon}-${idx}`}>
                      <button
                        type="button"
                        onClick={() => handleSelectCompareCity(city)}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm hover:bg-white/10 transition cursor-pointer"
                      >
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-sky-300" aria-hidden="true" />
                        <span className="truncate font-medium">{label}</span>
                        {sub && <span className="truncate text-xs text-white/55">{sub}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {otherSavedCities.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-white/55 mr-1">Dari Favorit:</span>
              {otherSavedCities.map((city) => {
                const key = getCityKey(city);
                const selected = targetCity ? getCityKey(targetCity) === key : false;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectCompareCity(city)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                      selected
                        ? "bg-white text-slate-900 border-white"
                        : "bg-white/10 hover:bg-white/20 border-white/15 text-white"
                    }`}
                  >
                    {getDisplayCityName(city)}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Hasil Perbandingan */}
        <div className="mt-5">
          {!targetCity ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 px-4 py-8 text-center text-sm text-white/65">
              Pilih salah satu kota favorit di atas atau ketik nama kota untuk melihat perbandingan cuaca berdampingan.
            </div>
          ) : isLoadingCompare ? (
            <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-white/10 bg-white/5 py-10 text-sm text-white/75">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Memuat data cuaca {getDisplayCityName(targetCity)}...
            </div>
          ) : compareError ? (
            <div className="rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-4 text-sm text-rose-200">
              {compareError}
            </div>
          ) : compareWeather ? (
            <div className="space-y-4">
              {/* Header 2 Kartu Suhu + Selisih */}
              <div className="grid grid-cols-2 gap-3">
                {/* Kota Aktif */}
                <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-sky-300">
                    Kota Aktif
                  </span>
                  <p className="mt-1 truncate text-base font-bold">{baseWeather.location.name}</p>
                  <div className="mt-3 flex items-center gap-2.5">
                    <WeatherIcon
                      conditionId={baseWeather.current.conditionId}
                      isDay={baseWeather.current.isDay}
                      size={36}
                    />
                    <span className="text-3xl sm:text-4xl font-light tracking-tighter tabular-nums">
                      {formatTemperature(baseWeather.current.temp, unit)}
                    </span>
                  </div>
                  <p className="mt-1.5 truncate text-xs text-white/70">
                    {capitalizeWords(baseWeather.current.description)}
                  </p>
                </div>

                {/* Kota Pembanding */}
                <div className="rounded-2xl border border-sky-400/30 bg-sky-400/10 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-amber-300">
                      Pembanding
                    </span>
                    {diffLabel && (
                      <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-white">
                        {diffLabel}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-base font-bold">{compareWeather.location.name}</p>
                  <div className="mt-3 flex items-center gap-2.5">
                    <WeatherIcon
                      conditionId={compareWeather.current.conditionId}
                      isDay={compareWeather.current.isDay}
                      size={36}
                    />
                    <span className="text-3xl sm:text-4xl font-light tracking-tighter tabular-nums">
                      {formatTemperature(compareWeather.current.temp, unit)}
                    </span>
                  </div>
                  <p className="mt-1.5 truncate text-xs text-white/70">
                    {capitalizeWords(compareWeather.current.description)}
                  </p>
                </div>
              </div>

              {/* Tabel Perbandingan Metrik */}
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/5 divide-y divide-white/10">
                {comparisonRows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-3 items-center gap-2 px-4 py-2.5 text-xs sm:text-sm"
                  >
                    <span className="font-semibold tabular-nums text-left">{row.left}</span>
                    <span className="text-center text-[11px] sm:text-xs text-white/60">
                      {row.label}
                    </span>
                    <span className="font-semibold tabular-nums text-right text-sky-200">
                      {row.right}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer info tema */}
        <p className="mt-4 text-center text-[11px] text-white/45">
          Satuan mengikuti pilihan aktif ({unit === "imperial" ? "°F • mph" : "°C • km/jam"}) • Tema {theme.label}
        </p>
      </div>
    </div>
  );
}
