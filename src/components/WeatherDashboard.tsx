"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { ArrowLeftRight, CloudSun, RefreshCw } from "lucide-react";

import { AirQualityCard } from "@/components/AirQualityCard";
import { CompareCitiesModal } from "@/components/CompareCitiesModal";
import { CurrentWeatherCard } from "@/components/CurrentWeatherCard";
import { DailyForecast } from "@/components/DailyForecast";
import { ErrorBanner } from "@/components/ErrorBanner";
import { HourlyForecast } from "@/components/HourlyForecast";
import { LifestyleAdviceCard } from "@/components/LifestyleAdviceCard";
import { getCityKey, SavedCitiesBar } from "@/components/SavedCitiesBar";
import { SearchBar } from "@/components/SearchBar";
import { SunPathCard } from "@/components/SunPathCard";
import { WeatherAlertBanner } from "@/components/WeatherAlertBanner";
import { WeatherBackdrop } from "@/components/WeatherBackdrop";
import { WeatherMap } from "@/components/WeatherMap";
import { WeatherMetricsGrid } from "@/components/WeatherMetricsGrid";
import { WeatherSkeleton } from "@/components/WeatherSkeleton";
import { getWeatherTheme, THEME_TRANSITION } from "@/lib/weather-theme";
import type {
  ApiErrorCode,
  ApiErrorResponse,
  GeoLocation,
  NormalizedWeatherResponse,
  ReverseGeocodeResponse,
  TemperatureUnit,
} from "@/types/weather";

const DEFAULT_LOCATION: GeoLocation = {
  name: "Jakarta",
  state: "DKI Jakarta",
  country: "ID",
  lat: -6.2088,
  lon: 106.8456,
};

const STORAGE_UNIT_KEY = "weather-app:unit";
const STORAGE_LOCATION_KEY = "weather-app:location";
const STORAGE_SAVED_CITIES_KEY = "weather-app:saved-cities";
const MAX_SAVED_CITIES = 8;
const PREFS_EVENT = "weather-app:prefs-change";

/* -------------------------------------------------------------------------- */
/*                  Hydration-safe localStorage Preferences                   */
/* -------------------------------------------------------------------------- */

function subscribePrefs(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(PREFS_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(PREFS_EVENT, onStoreChange);
  };
}

function getUnitSnapshot(): TemperatureUnit {
  try {
    return window.localStorage.getItem(STORAGE_UNIT_KEY) === "imperial" ? "imperial" : "metric";
  } catch {
    return "metric";
  }
}

function getServerUnitSnapshot(): TemperatureUnit {
  return "metric";
}

const DEFAULT_LOCATION_JSON = JSON.stringify(DEFAULT_LOCATION);

function getLocationJsonSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_LOCATION_KEY) ?? DEFAULT_LOCATION_JSON;
  } catch {
    return DEFAULT_LOCATION_JSON;
  }
}

function getServerLocationJsonSnapshot(): string {
  return DEFAULT_LOCATION_JSON;
}

function parseLocationJson(raw: string): GeoLocation {
  try {
    const parsed = JSON.parse(raw) as Partial<GeoLocation>;
    if (
      typeof parsed.name === "string" &&
      typeof parsed.country === "string" &&
      typeof parsed.lat === "number" &&
      typeof parsed.lon === "number" &&
      Number.isFinite(parsed.lat) &&
      Number.isFinite(parsed.lon)
    ) {
      return {
        name: parsed.name,
        ...(typeof parsed.localName === "string" ? { localName: parsed.localName } : {}),
        ...(typeof parsed.state === "string" ? { state: parsed.state } : {}),
        country: parsed.country,
        lat: parsed.lat,
        lon: parsed.lon,
      };
    }
  } catch {
    // Fallback ke Jakarta
  }
  return DEFAULT_LOCATION;
}

function writeStoredUnit(next: TemperatureUnit) {
  try {
    window.localStorage.setItem(STORAGE_UNIT_KEY, next);
    window.dispatchEvent(new Event(PREFS_EVENT));
  } catch {
    // Abaikan jika localStorage diblokir
  }
}

function writeStoredLocation(next: GeoLocation) {
  try {
    window.localStorage.setItem(STORAGE_LOCATION_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(PREFS_EVENT));
  } catch {
    // Abaikan jika localStorage diblokir
  }
}

const EMPTY_SAVED_JSON = "[]";

function getSavedCitiesJsonSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_SAVED_CITIES_KEY) ?? EMPTY_SAVED_JSON;
  } catch {
    return EMPTY_SAVED_JSON;
  }
}

function getServerSavedCitiesJsonSnapshot(): string {
  return EMPTY_SAVED_JSON;
}

function parseSavedCitiesJson(raw: string): GeoLocation[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Partial<GeoLocation> => Boolean(item && typeof item === "object"))
      .filter(
        (item): item is GeoLocation =>
          typeof item.name === "string" &&
          typeof item.country === "string" &&
          typeof item.lat === "number" &&
          typeof item.lon === "number" &&
          Number.isFinite(item.lat) &&
          Number.isFinite(item.lon),
      )
      .slice(0, MAX_SAVED_CITIES);
  } catch {
    return [];
  }
}

function writeSavedCities(cities: GeoLocation[]) {
  try {
    window.localStorage.setItem(
      STORAGE_SAVED_CITIES_KEY,
      JSON.stringify(cities.slice(0, MAX_SAVED_CITIES)),
    );
    window.dispatchEvent(new Event(PREFS_EVENT));
  } catch {
    // Abaikan jika localStorage diblokir
  }
}

/* -------------------------------------------------------------------------- */
/*                                  Component                                 */
/* -------------------------------------------------------------------------- */

export function WeatherDashboard() {
  const unit = useSyncExternalStore(subscribePrefs, getUnitSnapshot, getServerUnitSnapshot);
  const locationJson = useSyncExternalStore(
    subscribePrefs,
    getLocationJsonSnapshot,
    getServerLocationJsonSnapshot,
  );
  const location = parseLocationJson(locationJson);

  const savedCitiesJson = useSyncExternalStore(
    subscribePrefs,
    getSavedCitiesJsonSnapshot,
    getServerSavedCitiesJsonSnapshot,
  );
  const savedCities = parseSavedCitiesJson(savedCitiesJson);
  const currentKey = getCityKey(location);
  const isCurrentSaved = savedCities.some((city) => getCityKey(city) === currentKey);

  const [weather, setWeather] = useState<NormalizedWeatherResponse | null>(null);
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState<string | null>(null);
  const [error, setError] = useState<{ code: ApiErrorCode; message: string } | null>(null);
  const [settledKey, setSettledKey] = useState<string>("");
  const [geoNotice, setGeoNotice] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const requestKey = `${location.lat},${location.lon},${unit},${reloadTick}`;
  const isLoading = settledKey !== requestKey;

  // Fetch data cuaca setiap kali lokasi, unit, atau reloadTick berubah
  useEffect(() => {
    const controller = new AbortController();

    async function loadWeather() {
      try {
        const res = await fetch(
          `/api/weather?lat=${location.lat}&lon=${location.lon}&units=${unit}`,
          {
            signal: controller.signal,
            cache: reloadTick > 0 ? "no-store" : "default",
          },
        );
        const data = (await res.json()) as NormalizedWeatherResponse | ApiErrorResponse;

        if (!res.ok) {
          const err =
            "error" in data
              ? data.error
              : { code: "UPSTREAM_ERROR" as ApiErrorCode, message: "Gagal memuat data cuaca." };
          setError(err);
          return;
        }

        if ("current" in data) {
          // Pertahankan nama kota pilihan user bila tersedia
          const merged: NormalizedWeatherResponse = {
            ...data,
            location: {
              ...data.location,
              name: location.localName ?? location.name ?? data.location.name,
              state: location.state ?? data.location.state,
              country: location.country || data.location.country,
            },
          };
          setWeather(merged);
          const updated = new Date(merged.fetchedAt);
          const hh = updated.getHours().toString().padStart(2, "0");
          const mm = updated.getMinutes().toString().padStart(2, "0");
          setLastUpdatedLabel(`${hh}:${mm}`);
          setError(null);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError({
          code: "NETWORK_ERROR",
          message: "Tidak dapat terhubung ke server. Periksa koneksi internet kamu lalu coba lagi.",
        });
      } finally {
        if (!controller.signal.aborted) setSettledKey(requestKey);
      }
    }

    loadWeather();
    return () => controller.abort();
  }, [
    location.lat,
    location.lon,
    location.name,
    location.localName,
    location.state,
    location.country,
    unit,
    reloadTick,
    requestKey,
  ]);

  const handleUnitChange = useCallback((nextUnit: TemperatureUnit) => {
    writeStoredUnit(nextUnit);
  }, []);

  const handleSelectLocation = useCallback((next: GeoLocation) => {
    setGeoNotice(null);
    writeStoredLocation(next);
  }, []);

  const handleUseMyLocation = useCallback(() => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setGeoNotice("Browser kamu tidak mendukung deteksi lokasi otomatis (GPS). Menampilkan kota aktif.");
      return;
    }

    setIsLocating(true);
    setGeoNotice(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude: lat, longitude: lon } = position.coords;
        try {
          const res = await fetch(`/api/geocode?lat=${lat}&lon=${lon}`);
          if (res.ok) {
            const data = (await res.json()) as ReverseGeocodeResponse;
            if (data.location) {
              writeStoredLocation(data.location);
              setIsLocating(false);
              return;
            }
          }
        } catch {
          // Fallback ke koordinat langsung di bawah
        }

        writeStoredLocation({
          name: "Lokasi Saya",
          country: "",
          lat,
          lon,
        });
        setIsLocating(false);
      },
      (geoError) => {
        setIsLocating(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setGeoNotice(
            "Izin lokasi ditolak. Aktifkan izin lokasi di browser atau cari kota secara manual. Menampilkan kota default/terakhir.",
          );
        } else if (geoError.code === geoError.TIMEOUT) {
          setGeoNotice("Deteksi lokasi melebihi batas waktu. Coba lagi atau cari kota secara manual.");
        } else {
          setGeoNotice("Lokasi tidak dapat dideteksi saat ini. Coba lagi atau pilih kota secara manual.");
        }
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }, []);

  const handleRetry = useCallback(() => {
    setReloadTick((tick) => tick + 1);
  }, []);

  const handleToggleSaveCurrent = useCallback(() => {
    const current = parseSavedCitiesJson(getSavedCitiesJsonSnapshot());
    const key = getCityKey(location);
    const exists = current.some((city) => getCityKey(city) === key);
    if (exists) {
      writeSavedCities(current.filter((city) => getCityKey(city) !== key));
    } else {
      const nextCity: GeoLocation = weather
        ? {
            name: location.localName ?? location.name ?? weather.location.name,
            ...(location.state ?? weather.location.state
              ? { state: location.state ?? weather.location.state }
              : {}),
            country: location.country || weather.location.country,
            lat: location.lat,
            lon: location.lon,
          }
        : location;
      writeSavedCities([nextCity, ...current]);
    }
  }, [location, weather]);

  const handleRemoveSavedCity = useCallback((target: GeoLocation) => {
    const current = parseSavedCitiesJson(getSavedCitiesJsonSnapshot());
    const key = getCityKey(target);
    writeSavedCities(current.filter((city) => getCityKey(city) !== key));
  }, []);

  const handlePickMapCoordinates = useCallback(async (lat: number, lon: number) => {
    setGeoNotice(null);
    try {
      const res = await fetch(`/api/geocode?lat=${lat}&lon=${lon}`);
      if (res.ok) {
        const data = (await res.json()) as ReverseGeocodeResponse;
        if (data.location) {
          writeStoredLocation({ ...data.location, lat, lon });
          return;
        }
      }
    } catch {
      // Fallback ke label koordinat di bawah
    }

    writeStoredLocation({
      name: `Titik Peta (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
      country: "",
      lat,
      lon,
    });
  }, []);

  // Tema dinamis berdasarkan kondisi cuaca & siang/malam lokasi
  const theme = weather
    ? getWeatherTheme(weather.current.conditionId, weather.current.isDay)
    : getWeatherTheme(800, true);

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-clip ${theme.background} ${theme.textPrimary} ${THEME_TRANSITION}`}
    >
      {/* Latar belakang atmosferik animasi ringan sesuai cuaca & siang/malam */}
      <WeatherBackdrop category={theme.category} isDay={theme.isDay} />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-6 sm:px-6 sm:py-8">
        {/* Header & Search */}
        <header className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-2xl border ${theme.divider} ${
                  theme.isLightBackground ? "bg-white/50" : "bg-white/10"
                }`}
              >
                <CloudSun className={`h-5 w-5 ${theme.accent}`} aria-hidden="true" />
              </div>
              <div>
                <p className={`text-sm font-bold tracking-tight ${theme.textPrimary}`}>
                  Cuaca Real-Time
                </p>
                <p className={`text-xs ${theme.textSecondary}`}>
                  Prakiraan lokal &amp; kondisi terkini
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {weather && (
                <span
                  className={`hidden lg:inline-flex items-center rounded-full px-3 py-1.5 text-xs font-medium border ${theme.divider} ${
                    theme.isLightBackground ? "bg-white/40" : "bg-white/10"
                  } ${theme.textSecondary}`}
                >
                  {theme.label} • {weather.current.isDay ? "Siang" : "Malam"}
                </span>
              )}

              {weather && (
                <button
                  type="button"
                  onClick={() => setIsCompareOpen(true)}
                  className={`inline-flex items-center gap-1.5 rounded-2xl px-3 py-1.5 text-xs font-medium backdrop-blur-xl transition cursor-pointer ${theme.surface}`}
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Bandingkan Kota</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleRetry}
                disabled={isLoading}
                aria-label="Perbarui data cuaca"
                title="Perbarui data cuaca"
                className={`inline-flex items-center gap-1.5 rounded-2xl px-3 py-1.5 text-xs font-medium backdrop-blur-xl transition cursor-pointer disabled:opacity-60 disabled:cursor-wait ${theme.surface}`}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span className="tabular-nums">
                  {isLoading
                    ? "Memperbarui..."
                    : lastUpdatedLabel
                      ? `Diperbarui pukul ${lastUpdatedLabel}`
                      : "Perbarui"}
                </span>
              </button>
            </div>
          </div>

          <SearchBar
            theme={theme}
            unit={unit}
            onUnitChange={handleUnitChange}
            onSelectLocation={handleSelectLocation}
            onUseMyLocation={handleUseMyLocation}
            isLocating={isLocating}
          />

          <SavedCitiesBar
            currentLocation={location}
            savedCities={savedCities}
            isCurrentSaved={isCurrentSaved}
            onToggleSaveCurrent={handleToggleSaveCurrent}
            onSelectCity={handleSelectLocation}
            onRemoveCity={handleRemoveSavedCity}
            theme={theme}
          />
        </header>

        {/* Konten Utama */}
        <main className="mt-6 flex-1 space-y-5">
          {geoNotice && (
            <ErrorBanner
              code="GEOLOCATION_ERROR"
              message={geoNotice}
              theme={theme}
              compact
              onDismiss={() => setGeoNotice(null)}
            />
          )}

          {error && !weather && (
            <ErrorBanner
              code={error.code}
              message={error.message}
              theme={theme}
              onRetry={handleRetry}
            />
          )}

          {error && weather && (
            <ErrorBanner
              code={error.code}
              message={error.message}
              theme={theme}
              compact
              onRetry={handleRetry}
              onDismiss={() => setError(null)}
            />
          )}

          {isLoading && !weather ? (
            <WeatherSkeleton theme={theme} />
          ) : weather ? (
            <div
              className={`space-y-4 sm:space-y-5 transition-opacity duration-300 ${
                isLoading ? "opacity-70" : "opacity-100"
              }`}
            >
              {/* Peringatan Cuaca Ekstrem Otomatis (muncul jika terdeteksi kondisi penting) */}
              <WeatherAlertBanner weather={weather} theme={theme} />

              {/* Bento Row 1: Hero Cuaca Saat Ini (7) + Busur Matahari (5) */}
              <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <CurrentWeatherCard weather={weather} theme={theme} />
                </div>
                <div className="lg:col-span-5">
                  <SunPathCard
                    sunrise={weather.current.sunrise}
                    sunset={weather.current.sunset}
                    currentDt={weather.current.dt}
                    timezoneOffset={weather.location.timezoneOffset}
                    theme={theme}
                  />
                </div>
              </div>

              {/* Bento Row 2: Prakiraan Per Jam + Grafik Tren Suhu 24 Jam */}
              <HourlyForecast
                hourly={weather.hourly}
                unit={weather.unit}
                timezoneOffset={weather.location.timezoneOffset}
                mode={weather.mode}
                theme={theme}
              />

              {/* Bento Row 3: Prakiraan Harian (7) + Grid Metrik 2x3 (5) */}
              <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <DailyForecast
                    daily={weather.daily}
                    unit={weather.unit}
                    timezoneOffset={weather.location.timezoneOffset}
                    referenceUnix={weather.current.dt}
                    theme={theme}
                  />
                </div>
                <div className="lg:col-span-5">
                  <WeatherMetricsGrid weather={weather} theme={theme} />
                </div>
              </div>

              {/* Bento Row 4: Indeks Aktivitas & Panduan Pakaian */}
              <LifestyleAdviceCard weather={weather} theme={theme} />

              {/* Bento Row 5: Kualitas Udara (AQI) & Rekomendasi Aktivitas Cerdas */}
              <AirQualityCard weather={weather} theme={theme} />

              {/* Bento Row 6: Peta Cuaca Interaktif */}
              <WeatherMap
                lat={weather.location.lat}
                lon={weather.location.lon}
                cityName={weather.location.name}
                theme={theme}
                onPickCoordinates={handlePickMapCoordinates}
              />
            </div>
          ) : null}
        </main>

        {/* Modal Bandingkan 2 Kota */}
        {weather && (
          <CompareCitiesModal
            isOpen={isCompareOpen}
            onClose={() => setIsCompareOpen(false)}
            baseWeather={weather}
            savedCities={savedCities}
            unit={unit}
            theme={theme}
          />
        )}

        {/* Footer */}
        <footer className={`mt-8 pt-4 border-t text-center text-xs ${theme.divider} ${theme.textSecondary}`}>
          Data cuaca disediakan oleh OpenWeatherMap • Pembaruan otomatis setiap 5 menit
        </footer>
      </div>
    </div>
  );
}
