import "server-only";

import { getLocalDateKey, getLocalHour } from "@/lib/formatters";
import type {
  AirQualityData,
  ApiErrorCode,
  ApiErrorResponse,
  AqiScore,
  DailyPoint,
  GeoLocation,
  HourlyPoint,
  NormalizedWeatherResponse,
  TemperatureUnit,
  WeatherMode,
} from "@/types/weather";

/* -------------------------------------------------------------------------- */
/*                                  Konstanta                                 */
/* -------------------------------------------------------------------------- */

const OPENWEATHER_BASE_URL = "https://api.openweathermap.org";
const NOMINATIM_BASE_URL = "https://nominatim.openstreetmap.org";
const NOMINATIM_USER_AGENT = "CakrawalaWeatherApp/1.0 (https://cakrawala-web.vercel.app)";
const NOMINATIM_TIMEOUT_MS = 6_000;

/** Cache data cuaca 5 menit (hemat kuota free tier 60 req/menit). */
export const WEATHER_REVALIDATE_SECONDS = 300;
/** Nama kota & koordinat jarang berubah → cache 1 hari. */
export const GEOCODE_REVALIDATE_SECONDS = 86_400;

const REQUEST_TIMEOUT_MS = 10_000;
const LANG = "id";

const FREE_HOURLY_SLOTS = 8; // 8 × 3 jam = 24 jam
const FREE_DAILY_DAYS = 5;
const ONECALL_HOURLY_SLOTS = 24;
const ONECALL_DAILY_DAYS = 7;

/* -------------------------------------------------------------------------- */
/*                                Error Handling                              */
/* -------------------------------------------------------------------------- */

const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  MISSING_API_KEY: 500,
  INVALID_API_KEY: 401,
  CITY_NOT_FOUND: 404,
  RATE_LIMITED: 429,
  BAD_REQUEST: 400,
  UPSTREAM_ERROR: 502,
  NETWORK_ERROR: 504,
};

const DEFAULT_MESSAGES: Record<ApiErrorCode, string> = {
  MISSING_API_KEY:
    "OPENWEATHER_API_KEY belum diatur. Salin .env.example menjadi .env.local, isi API key OpenWeatherMap, lalu restart server (npm run dev).",
  INVALID_API_KEY:
    "API key OpenWeatherMap tidak valid atau belum aktif. API key baru bisa memerlukan waktu hingga 2 jam untuk aktif setelah dibuat.",
  CITY_NOT_FOUND: "Lokasi tidak ditemukan. Coba kata kunci atau nama kota lain.",
  RATE_LIMITED:
    "Batas permintaan ke OpenWeatherMap terlampaui. Tunggu sebentar lalu coba lagi.",
  BAD_REQUEST: "Parameter permintaan tidak valid.",
  UPSTREAM_ERROR: "Layanan OpenWeatherMap sedang bermasalah. Coba lagi beberapa saat lagi.",
  NETWORK_ERROR:
    "Gagal terhubung ke OpenWeatherMap. Periksa koneksi internet server lalu coba lagi.",
};

export class OpenWeatherError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;

  constructor(code: ApiErrorCode, message?: string, options?: { cause?: unknown }) {
    super(message ?? DEFAULT_MESSAGES[code], options);
    this.name = "OpenWeatherError";
    this.code = code;
    this.status = STATUS_BY_CODE[code];
  }
}

/** Membuat JSON error terstruktur `{ error: { code, message } }`. */
export function errorResponse(code: ApiErrorCode, message?: string): Response {
  const body: ApiErrorResponse = { error: { code, message: message ?? DEFAULT_MESSAGES[code] } };
  return Response.json(body, {
    status: STATUS_BY_CODE[code],
    headers: { "Cache-Control": "no-store" },
  });
}

/** Mengubah error apa pun menjadi Response JSON terstruktur (tanpa membocorkan API key). */
export function toErrorResponse(error: unknown): Response {
  if (error instanceof OpenWeatherError) {
    if (error.status >= 500) console.error(`[openweather] ${error.code}: ${error.message}`);
    return errorResponse(error.code, error.message);
  }
  console.error("[openweather] Unexpected error:", error instanceof Error ? error.message : error);
  return errorResponse("UPSTREAM_ERROR", "Terjadi kesalahan tak terduga di server.");
}

/** Header sukses: CDN boleh cache 5 menit, browser selalu revalidasi. */
export function successHeaders(sMaxAge: number): HeadersInit {
  return {
    "Cache-Control": `public, max-age=0, s-maxage=${sMaxAge}, stale-while-revalidate=60`,
  };
}

/* -------------------------------------------------------------------------- */
/*                                 Konfigurasi                                */
/* -------------------------------------------------------------------------- */

function getApiKey(): string {
  const key = process.env.OPENWEATHER_API_KEY?.trim();
  if (!key) throw new OpenWeatherError("MISSING_API_KEY");
  return key;
}

/** Mode API dari env `OPENWEATHER_MODE` (default `free`). */
export function getWeatherMode(): WeatherMode {
  return process.env.OPENWEATHER_MODE?.trim().toLowerCase() === "onecall" ? "onecall" : "free";
}

/* -------------------------------------------------------------------------- */
/*                                Fetch Wrapper                               */
/* -------------------------------------------------------------------------- */

type QueryParams = Record<string, string | number | undefined>;

async function mapUpstreamError(res: Response, path: string): Promise<OpenWeatherError> {
  let upstreamMessage = "";
  try {
    const body = (await res.json()) as { message?: unknown };
    if (typeof body.message === "string") upstreamMessage = body.message;
  } catch {
    // body bukan JSON — abaikan
  }

  switch (res.status) {
    case 401:
      return new OpenWeatherError(
        "INVALID_API_KEY",
        path.startsWith("/data/3.0/")
          ? "API key ditolak untuk One Call API 3.0. Pastikan langganan \"One Call by Call\" sudah aktif, atau ubah OPENWEATHER_MODE=free di .env.local."
          : undefined,
      );
    case 404:
      return new OpenWeatherError("CITY_NOT_FOUND");
    case 429:
      return new OpenWeatherError("RATE_LIMITED");
    case 400:
      return new OpenWeatherError(
        "BAD_REQUEST",
        upstreamMessage ? `Permintaan ditolak OpenWeatherMap: ${upstreamMessage}` : undefined,
      );
    default:
      return new OpenWeatherError(
        "UPSTREAM_ERROR",
        `OpenWeatherMap merespons dengan status ${res.status}${upstreamMessage ? ` (${upstreamMessage})` : ""}.`,
      );
  }
}

/**
 * Fetch ke OpenWeatherMap dengan caching server-side Next.js
 * (`next.revalidate`). Hanya respons 200 yang disimpan di cache,
 * sehingga error sementara (429, 5xx) tidak ikut ter-cache.
 */
async function owFetch<T>(path: string, params: QueryParams, revalidate: number): Promise<T> {
  const url = new URL(path, OPENWEATHER_BASE_URL);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  url.searchParams.set("appid", getApiKey());

  let res: Response;
  try {
    res = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
      next: { revalidate },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === "TimeoutError";
    throw new OpenWeatherError(
      "NETWORK_ERROR",
      isTimeout ? "Permintaan ke OpenWeatherMap melebihi batas waktu. Coba lagi." : undefined,
      { cause: error },
    );
  }

  if (!res.ok) throw await mapUpstreamError(res, path);

  try {
    return (await res.json()) as T;
  } catch (error) {
    throw new OpenWeatherError("UPSTREAM_ERROR", "Respons OpenWeatherMap tidak dapat dibaca.", {
      cause: error,
    });
  }
}

/* -------------------------------------------------------------------------- */
/*                         Tipe Respons Mentah OpenWeather                     */
/* -------------------------------------------------------------------------- */

interface OwmCondition {
  id: number;
  main: string;
  description: string;
  icon: string;
}

interface OwmGeoItem {
  name: string;
  local_names?: Record<string, string>;
  lat: number;
  lon: number;
  country: string;
  state?: string;
}

interface OwmCurrentResponse {
  dt: number;
  name: string;
  timezone: number;
  visibility?: number;
  weather: OwmCondition[];
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    pressure: number;
    humidity: number;
  };
  wind?: { speed?: number; deg?: number };
  sys: { country?: string; sunrise: number; sunset: number };
  coord: { lat: number; lon: number };
}

interface OwmForecastItem {
  dt: number;
  main: { temp: number; temp_min: number; temp_max: number };
  weather: OwmCondition[];
  pop?: number;
  sys?: { pod?: "d" | "n" };
}

interface OwmForecastResponse {
  list: OwmForecastItem[];
  city: { name: string; country: string; timezone: number; sunrise: number; sunset: number };
}

interface OwmAirPollutionResponse {
  list?: Array<{
    main?: { aqi?: number };
    components?: {
      pm2_5?: number;
      pm10?: number;
      o3?: number;
      no2?: number;
    };
  }>;
}

interface OwmOneCallResponse {
  lat: number;
  lon: number;
  timezone: string;
  timezone_offset: number;
  current: {
    dt: number;
    sunrise?: number;
    sunset?: number;
    temp: number;
    feels_like: number;
    pressure: number;
    humidity: number;
    visibility?: number;
    wind_speed?: number;
    wind_deg?: number;
    weather: OwmCondition[];
  };
  hourly?: Array<{ dt: number; temp: number; weather: OwmCondition[]; pop?: number }>;
  daily?: Array<{
    dt: number;
    temp: { min: number; max: number };
    weather: OwmCondition[];
    pop?: number;
  }>;
}

/* -------------------------------------------------------------------------- */
/*                               Helper Normalisasi                           */
/* -------------------------------------------------------------------------- */

const FALLBACK_CONDITION: OwmCondition = {
  id: 800,
  main: "Clear",
  description: "cerah",
  icon: "01d",
};

const primaryCondition = (weather: OwmCondition[] | undefined): OwmCondition =>
  weather?.[0] ?? FALLBACK_CONDITION;

/** Ikon OpenWeather berakhiran `d` (siang) atau `n` (malam). */
const isDayIcon = (icon: string): boolean => !icon.endsWith("n");

/** `pop` OpenWeather 0..1 → persentase 0..100. */
const toPercent = (pop: number | undefined): number =>
  Math.round(Math.min(1, Math.max(0, pop ?? 0)) * 100);

function toGeoLocation(item: OwmGeoItem): GeoLocation {
  const localName = item.local_names?.[LANG];
  return {
    name: item.name,
    ...(localName && localName !== item.name ? { localName } : {}),
    ...(item.state ? { state: item.state } : {}),
    country: item.country,
    lat: item.lat,
    lon: item.lon,
  };
}

/** Menghapus hasil geocoding duplikat (OpenWeather kadang mengembalikan kota yang sama berulang). */
function dedupeLocations(locations: GeoLocation[]): GeoLocation[] {
  const seen = new Set<string>();
  return locations.filter((loc) => {
    const key = `${loc.name}|${loc.state ?? ""}|${loc.country}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Agregasi blok 3 jam (API 2.5 /forecast) menjadi ringkasan harian
 * berdasarkan tanggal lokal kota:
 * - tempMin / tempMax : min/max dari seluruh blok hari itu
 * - pop               : peluang hujan tertinggi
 * - kondisi & ikon    : kondisi siang hari yang paling sering muncul
 *                       (seri → blok terdekat jam 12:00), ikon dipaksa varian siang.
 */
function aggregateDaily(list: OwmForecastItem[], timezoneOffset: number): Array<DailyPoint & { key: string }> {
  const groups = new Map<string, OwmForecastItem[]>();
  for (const item of list) {
    const key = getLocalDateKey(item.dt, timezoneOffset);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }

  return Array.from(groups, ([key, items]) => {
    const dayItems = items.filter((item) => item.sys?.pod === "d");
    const candidates = dayItems.length > 0 ? dayItems : items;

    const frequency = new Map<number, number>();
    for (const item of candidates) {
      const id = primaryCondition(item.weather).id;
      frequency.set(id, (frequency.get(id) ?? 0) + 1);
    }

    const distanceFromNoon = (item: OwmForecastItem) =>
      Math.abs(getLocalHour(item.dt, timezoneOffset) - 12);

    const representative = candidates.reduce((best, item) => {
      const bestCount = frequency.get(primaryCondition(best.weather).id) ?? 0;
      const itemCount = frequency.get(primaryCondition(item.weather).id) ?? 0;
      if (itemCount !== bestCount) return itemCount > bestCount ? item : best;
      return distanceFromNoon(item) < distanceFromNoon(best) ? item : best;
    });
    const condition = primaryCondition(representative.weather);

    return {
      key,
      dt: representative.dt,
      tempMin: Math.min(...items.map((item) => item.main.temp_min)),
      tempMax: Math.max(...items.map((item) => item.main.temp_max)),
      conditionId: condition.id,
      description: condition.description,
      icon: condition.icon.replace(/n$/, "d"),
      pop: Math.max(...items.map((item) => toPercent(item.pop))),
    };
  });
}

function normalizeFree(
  current: OwmCurrentResponse,
  forecast: OwmForecastResponse,
  unit: TemperatureUnit,
  geo: GeoLocation | null,
  coords: { lat: number; lon: number },
): NormalizedWeatherResponse {
  const timezoneOffset = current.timezone ?? forecast.city.timezone;
  const condition = primaryCondition(current.weather);
  const todayKey = getLocalDateKey(current.dt, timezoneOffset);

  const hourly: HourlyPoint[] = forecast.list.slice(0, FREE_HOURLY_SLOTS).map((item) => {
    const c = primaryCondition(item.weather);
    return {
      dt: item.dt,
      temp: item.main.temp,
      conditionId: c.id,
      description: c.description,
      icon: c.icon,
      isDay: item.sys?.pod ? item.sys.pod === "d" : isDayIcon(c.icon),
      pop: toPercent(item.pop),
    };
  });

  const aggregated = aggregateDaily(forecast.list, timezoneOffset);
  const todayMin = Math.min(current.main.temp, current.main.temp_min);
  const todayMax = Math.max(current.main.temp, current.main.temp_max);

  if (aggregated[0]?.key === todayKey) {
    // Gabungkan suhu saat ini ke ringkasan hari ini (forecast mulai dari slot 3 jam berikutnya).
    aggregated[0].tempMin = Math.min(aggregated[0].tempMin, todayMin);
    aggregated[0].tempMax = Math.max(aggregated[0].tempMax, todayMax);
  } else {
    // Menjelang tengah malam, forecast sudah dimulai dari hari esok → buat entri hari ini dari data current.
    aggregated.unshift({
      key: todayKey,
      dt: current.dt,
      tempMin: todayMin,
      tempMax: todayMax,
      conditionId: condition.id,
      description: condition.description,
      icon: condition.icon.replace(/n$/, "d"),
      pop: hourly[0]?.pop ?? 0,
    });
  }

  const daily: DailyPoint[] = aggregated.slice(0, FREE_DAILY_DAYS).map((day) => ({
    dt: day.dt,
    tempMin: day.tempMin,
    tempMax: day.tempMax,
    conditionId: day.conditionId,
    description: day.description,
    icon: day.icon,
    pop: day.pop,
  }));

  return {
    mode: "free",
    unit,
    location: {
      name: geo?.localName ?? geo?.name ?? (current.name || forecast.city.name),
      ...(geo?.state ? { state: geo.state } : {}),
      country: geo?.country ?? current.sys.country ?? forecast.city.country,
      lat: coords.lat,
      lon: coords.lon,
      timezoneOffset,
    },
    current: {
      dt: current.dt,
      temp: current.main.temp,
      feelsLike: current.main.feels_like,
      tempMin: daily[0]?.tempMin ?? todayMin,
      tempMax: daily[0]?.tempMax ?? todayMax,
      humidity: current.main.humidity,
      pressure: current.main.pressure,
      visibility: current.visibility ?? 10_000,
      windSpeed: current.wind?.speed ?? 0,
      windDeg: current.wind?.deg ?? 0,
      sunrise: current.sys.sunrise,
      sunset: current.sys.sunset,
      conditionId: condition.id,
      main: condition.main,
      description: condition.description,
      icon: condition.icon,
      isDay: isDayIcon(condition.icon),
    },
    hourly,
    daily,
    fetchedAt: Date.now(),
  };
}

function normalizeOneCall(
  data: OwmOneCallResponse,
  unit: TemperatureUnit,
  geo: GeoLocation | null,
  coords: { lat: number; lon: number },
): NormalizedWeatherResponse {
  const condition = primaryCondition(data.current.weather);

  const hourly: HourlyPoint[] = (data.hourly ?? []).slice(0, ONECALL_HOURLY_SLOTS).map((item) => {
    const c = primaryCondition(item.weather);
    return {
      dt: item.dt,
      temp: item.temp,
      conditionId: c.id,
      description: c.description,
      icon: c.icon,
      isDay: isDayIcon(c.icon),
      pop: toPercent(item.pop),
    };
  });

  const daily: DailyPoint[] = (data.daily ?? []).slice(0, ONECALL_DAILY_DAYS).map((item) => {
    const c = primaryCondition(item.weather);
    return {
      dt: item.dt,
      tempMin: item.temp.min,
      tempMax: item.temp.max,
      conditionId: c.id,
      description: c.description,
      icon: c.icon.replace(/n$/, "d"),
      pop: toPercent(item.pop),
    };
  });

  // One Call tidak menyertakan nama kota → pakai hasil reverse geocode, fallback ke nama zona waktu.
  const fallbackName = data.timezone.split("/").pop()?.replace(/_/g, " ") ?? "Lokasi";

  return {
    mode: "onecall",
    unit,
    location: {
      name: geo?.localName ?? geo?.name ?? fallbackName,
      ...(geo?.state ? { state: geo.state } : {}),
      country: geo?.country ?? "",
      lat: coords.lat,
      lon: coords.lon,
      timezoneOffset: data.timezone_offset,
    },
    current: {
      dt: data.current.dt,
      temp: data.current.temp,
      feelsLike: data.current.feels_like,
      tempMin: daily[0]?.tempMin ?? data.current.temp,
      tempMax: daily[0]?.tempMax ?? data.current.temp,
      humidity: data.current.humidity,
      pressure: data.current.pressure,
      visibility: data.current.visibility ?? 10_000,
      windSpeed: data.current.wind_speed ?? 0,
      windDeg: data.current.wind_deg ?? 0,
      sunrise: data.current.sunrise ?? 0,
      sunset: data.current.sunset ?? 0,
      conditionId: condition.id,
      main: condition.main,
      description: condition.description,
      icon: condition.icon,
      isDay: isDayIcon(condition.icon),
    },
    hourly,
    daily,
    fetchedAt: Date.now(),
  };
}

/* -------------------------------------------------------------------------- */
/*                                  Public API                                */
/* -------------------------------------------------------------------------- */

interface NominatimAddress {
  village?: string;
  hamlet?: string;
  neighbourhood?: string;
  suburb?: string;
  quarter?: string;
  city_district?: string;
  district?: string;
  municipality?: string;
  town?: string;
  city?: string;
  county?: string;
  state_district?: string;
  state?: string;
  region?: string;
  country_code?: string;
}

interface NominatimItem {
  lat: string;
  lon: string;
  name?: string;
  display_name?: string;
  address?: NominatimAddress;
  error?: string;
}

function nominatimToGeoLocation(item: NominatimItem, exactCoords?: { lat: number; lon: number }): GeoLocation | null {
  const lat = exactCoords ? exactCoords.lat : Number(item.lat);
  const lon = exactCoords ? exactCoords.lon : Number(item.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const addr = item.address ?? {};
  // Prioritaskan nama spesifik (kelurahan/desa/kecamatan/suburb) sebelum kota besar
  const primaryName =
    item.name?.trim() ||
    addr.village ||
    addr.suburb ||
    addr.city_district ||
    addr.district ||
    addr.municipality ||
    addr.town ||
    addr.city ||
    addr.county ||
    addr.state ||
    item.display_name?.split(",")[0]?.trim();

  if (!primaryName) return null;

  // Bangun konteks wilayah (mis. "Kabupaten Bandung, Jawa Barat") tanpa duplikasi nama utama
  const contextCandidates = [
    addr.suburb,
    addr.city_district,
    addr.district,
    addr.municipality,
    addr.city ?? addr.town ?? addr.county,
    addr.state,
  ];
  const contextParts: string[] = [];
  const lowerPrimary = primaryName.toLowerCase();
  for (const part of contextCandidates) {
    const clean = part?.trim();
    if (!clean) continue;
    const lower = clean.toLowerCase();
    if (lower === lowerPrimary) continue;
    if (contextParts.some((existing) => existing.toLowerCase() === lower)) continue;
    contextParts.push(clean);
    if (contextParts.length >= 2) break;
  }

  const country = addr.country_code ? addr.country_code.toUpperCase() : "";
  const state = contextParts.length > 0 ? contextParts.join(", ") : undefined;

  return {
    name: primaryName,
    ...(state ? { state } : {}),
    country,
    lat,
    lon,
  };
}

async function nominatimFetch<T>(path: string, params: QueryParams): Promise<T | null> {
  const url = new URL(path, NOMINATIM_BASE_URL);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), NOMINATIM_TIMEOUT_MS);

  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        "User-Agent": NOMINATIM_USER_AGENT,
        "Accept-Language": "id,en;q=0.8",
        Accept: "application/json",
      },
      next: { revalidate: GEOCODE_REVALIDATE_SECONDS },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Pencarian lokasi spesifik (kota, kecamatan, kelurahan, daerah) menggunakan
 * OpenStreetMap Nominatim (gratis, tanpa API key) dengan fallback ke OpenWeatherMap.
 */
export async function searchCities(query: string, limit = 5): Promise<GeoLocation[]> {
  const nominatimItems = await nominatimFetch<NominatimItem[]>("/search", {
    q: query,
    format: "jsonv2",
    addressdetails: 1,
    limit: Math.min(limit + 3, 10),
  });

  if (Array.isArray(nominatimItems) && nominatimItems.length > 0) {
    const mapped = nominatimItems
      .map((item) => nominatimToGeoLocation(item))
      .filter((loc): loc is GeoLocation => loc !== null);
    const deduped = dedupeLocations(mapped).slice(0, limit);
    if (deduped.length > 0) return deduped;
  }

  // Fallback ke OpenWeatherMap Geocoding jika Nominatim tidak mengembalikan hasil
  const items = await owFetch<OwmGeoItem[]>(
    "/geo/1.0/direct",
    { q: query, limit },
    GEOCODE_REVALIDATE_SECONDS,
  );
  return dedupeLocations(items.map(toGeoLocation));
}

/**
 * Reverse geocoding presisi tinggi (hingga tingkat kecamatan/kelurahan) menggunakan
 * OpenStreetMap Nominatim (`zoom=14`) dengan fallback ke OpenWeatherMap.
 */
export async function reverseGeocode(lat: number, lon: number): Promise<GeoLocation | null> {
  const nominatimItem = await nominatimFetch<NominatimItem>("/reverse", {
    lat,
    lon,
    format: "jsonv2",
    addressdetails: 1,
    zoom: 14,
  });

  if (nominatimItem && !nominatimItem.error) {
    const loc = nominatimToGeoLocation(nominatimItem, { lat, lon });
    if (loc) return loc;
  }

  const items = await owFetch<OwmGeoItem[]>(
    "/geo/1.0/reverse",
    { lat, lon, limit: 1 },
    GEOCODE_REVALIDATE_SECONDS,
  );
  return items[0] ? toGeoLocation(items[0]) : null;
}

/** Reverse geocode yang tidak pernah melempar error (nama lokasi bersifat pelengkap). */
async function safeReverseGeocode(lat: number, lon: number): Promise<GeoLocation | null> {
  try {
    return await reverseGeocode(lat, lon);
  } catch {
    return null;
  }
}

/** Mengambil data kualitas udara secara opsional (tidak pernah menggagalkan request cuaca utama). */
async function safeAirPollution(lat: number, lon: number): Promise<AirQualityData | null> {
  try {
    const res = await owFetch<OwmAirPollutionResponse>(
      "/data/2.5/air_pollution",
      { lat, lon },
      WEATHER_REVALIDATE_SECONDS,
    );
    const entry = res.list?.[0];
    const rawAqi = entry?.main?.aqi;
    if (!entry || typeof rawAqi !== "number" || rawAqi < 1 || rawAqi > 5) return null;

    const aqi = Math.round(rawAqi) as AqiScore;
    return {
      aqi,
      pm2_5: Number((entry.components?.pm2_5 ?? 0).toFixed(1)),
      pm10: Number((entry.components?.pm10 ?? 0).toFixed(1)),
      ...(typeof entry.components?.o3 === "number"
        ? { o3: Number(entry.components.o3.toFixed(1)) }
        : {}),
      ...(typeof entry.components?.no2 === "number"
        ? { no2: Number(entry.components.no2.toFixed(1)) }
        : {}),
    };
  } catch {
    return null;
  }
}

/**
 * Mengambil cuaca lengkap untuk koordinat tertentu dan menormalkannya ke
 * `NormalizedWeatherResponse`, terlepas dari mode API yang dipakai.
 */
export async function getWeather(params: {
  lat: number;
  lon: number;
  unit: TemperatureUnit;
}): Promise<NormalizedWeatherResponse> {
  const { lat, lon, unit } = params;
  const common = { lat, lon, units: unit, lang: LANG };
  const coords = { lat, lon };

  // Validasi API key lebih awal agar tidak memicu request paralel yang pasti gagal.
  getApiKey();

  if (getWeatherMode() === "onecall") {
    const [data, geo, airQuality] = await Promise.all([
      owFetch<OwmOneCallResponse>(
        "/data/3.0/onecall",
        { ...common, exclude: "minutely,alerts" },
        WEATHER_REVALIDATE_SECONDS,
      ),
      safeReverseGeocode(lat, lon),
      safeAirPollution(lat, lon),
    ]);
    return { ...normalizeOneCall(data, unit, geo, coords), airQuality };
  }

  const [current, forecast, geo, airQuality] = await Promise.all([
    owFetch<OwmCurrentResponse>("/data/2.5/weather", common, WEATHER_REVALIDATE_SECONDS),
    owFetch<OwmForecastResponse>("/data/2.5/forecast", common, WEATHER_REVALIDATE_SECONDS),
    safeReverseGeocode(lat, lon),
    safeAirPollution(lat, lon),
  ]);
  return { ...normalizeFree(current, forecast, unit, geo, coords), airQuality };
}

/* -------------------------------------------------------------------------- */
/*                         Validasi Parameter Route Handler                   */
/* -------------------------------------------------------------------------- */

/**
 * Parse & validasi `lat`/`lon` dari query string. Koordinat dibulatkan ke
 * 4 desimal (~11 m) agar cache key lebih sering cocok.
 */
export function parseCoordinates(searchParams: URLSearchParams): { lat: number; lon: number } {
  const rawLat = searchParams.get("lat");
  const rawLon = searchParams.get("lon");

  if (rawLat === null || rawLon === null || rawLat.trim() === "" || rawLon.trim() === "") {
    throw new OpenWeatherError("BAD_REQUEST", "Parameter `lat` dan `lon` wajib diisi.");
  }

  const lat = Number(rawLat);
  const lon = Number(rawLon);

  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new OpenWeatherError("BAD_REQUEST", "Parameter `lat` harus berupa angka antara -90 dan 90.");
  }
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    throw new OpenWeatherError("BAD_REQUEST", "Parameter `lon` harus berupa angka antara -180 dan 180.");
  }

  const round4 = (value: number) => Math.round(value * 10_000) / 10_000;
  return { lat: round4(lat), lon: round4(lon) };
}
