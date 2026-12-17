import type { GeoLocation, TemperatureUnit } from "@/types/weather";

/**
 * Semua fungsi waktu di file ini bersifat deterministik (tidak bergantung pada
 * zona waktu/locale mesin) agar hasil render server & client selalu identik
 * (bebas hydration mismatch). Waktu lokal kota dihitung dari
 * `unix timestamp + timezoneOffset` lalu dibaca sebagai UTC.
 */

const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;
const DAY_NAMES_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"] as const;
const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;
const MONTH_NAMES_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

const WIND_DIRECTIONS = [
  { short: "U", long: "Utara" },
  { short: "TL", long: "Timur Laut" },
  { short: "T", long: "Timur" },
  { short: "TG", long: "Tenggara" },
  { short: "S", long: "Selatan" },
  { short: "BD", long: "Barat Daya" },
  { short: "B", long: "Barat" },
  { short: "BL", long: "Barat Laut" },
] as const;

const pad2 = (value: number): string => value.toString().padStart(2, "0");

/* -------------------------------------------------------------------------- */
/*                                  Waktu Lokal                               */
/* -------------------------------------------------------------------------- */

/** Mengembalikan objek Date yang komponen UTC-nya = waktu lokal kota. */
export function toCityDate(unixSeconds: number, timezoneOffset: number): Date {
  return new Date((unixSeconds + timezoneOffset) * 1000);
}

/** Jam lokal kota (0..23). */
export function getLocalHour(unixSeconds: number, timezoneOffset: number): number {
  return toCityDate(unixSeconds, timezoneOffset).getUTCHours();
}

/** Kunci tanggal lokal kota `YYYY-MM-DD` (berguna untuk agregasi harian). */
export function getLocalDateKey(unixSeconds: number, timezoneOffset: number): string {
  const d = toCityDate(unixSeconds, timezoneOffset);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

/** Format jam lokal kota `HH:mm` (24 jam), mis. `14:05`. */
export function formatLocalTime(unixSeconds: number, timezoneOffset: number): string {
  const d = toCityDate(unixSeconds, timezoneOffset);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

/** Format jam saja untuk kartu prakiraan per jam, mis. `14:00`. */
export function formatHourLabel(unixSeconds: number, timezoneOffset: number): string {
  return `${pad2(getLocalHour(unixSeconds, timezoneOffset))}:00`;
}

/** Format tanggal lengkap, mis. `Rabu, 16 Desember 2026`. */
export function formatLocalDate(
  unixSeconds: number,
  timezoneOffset: number,
  options: { withYear?: boolean } = {},
): string {
  const d = toCityDate(unixSeconds, timezoneOffset);
  const base = `${DAY_NAMES[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()]}`;
  return options.withYear ? `${base} ${d.getUTCFullYear()}` : base;
}

/** Format tanggal singkat, mis. `16 Des`. */
export function formatShortDate(unixSeconds: number, timezoneOffset: number): string {
  const d = toCityDate(unixSeconds, timezoneOffset);
  return `${d.getUTCDate()} ${MONTH_NAMES_SHORT[d.getUTCMonth()]}`;
}

/**
 * Nama hari relatif untuk daftar prakiraan harian:
 * `Hari ini`, `Besok`, atau nama hari (`Senin`, dst.).
 * `referenceUnix` = waktu acuan "sekarang" (default: waktu saat ini).
 */
export function formatDayName(
  unixSeconds: number,
  timezoneOffset: number,
  options: { referenceUnix?: number; short?: boolean } = {},
): string {
  const reference = options.referenceUnix ?? Math.floor(Date.now() / 1000);
  const targetKey = getLocalDateKey(unixSeconds, timezoneOffset);

  if (targetKey === getLocalDateKey(reference, timezoneOffset)) return "Hari ini";
  if (targetKey === getLocalDateKey(reference + 86_400, timezoneOffset)) return "Besok";

  const day = toCityDate(unixSeconds, timezoneOffset).getUTCDay();
  return options.short ? DAY_NAMES_SHORT[day] : DAY_NAMES[day];
}

/** Label zona waktu kota dari offset, mis. `UTC+7` atau `UTC-3:30`. */
export function formatUtcOffset(timezoneOffset: number): string {
  const sign = timezoneOffset >= 0 ? "+" : "-";
  const abs = Math.abs(timezoneOffset);
  const hours = Math.floor(abs / 3600);
  const minutes = Math.floor((abs % 3600) / 60);
  return minutes ? `UTC${sign}${hours}:${pad2(minutes)}` : `UTC${sign}${hours}`;
}

/** Menentukan siang/malam berdasarkan waktu sunrise & sunset. */
export function isDaytime(unixSeconds: number, sunrise: number, sunset: number): boolean {
  return unixSeconds >= sunrise && unixSeconds < sunset;
}

/* -------------------------------------------------------------------------- */
/*                                 Suhu & Metrik                              */
/* -------------------------------------------------------------------------- */

/** Simbol satuan suhu: `°C` atau `°F`. */
export function getTemperatureSymbol(unit: TemperatureUnit): "°C" | "°F" {
  return unit === "imperial" ? "°F" : "°C";
}

/** Format suhu dibulatkan, mis. `28°` atau `28°C` jika `withUnit: true`. */
export function formatTemperature(
  temp: number,
  unit: TemperatureUnit,
  options: { withUnit?: boolean } = {},
): string {
  if (!Number.isFinite(temp)) return "--";
  // `|| 0` mengubah -0 menjadi 0 agar tidak muncul "-0°"
  const rounded = Math.round(temp) || 0;
  return options.withUnit ? `${rounded}${getTemperatureSymbol(unit)}` : `${rounded}°`;
}

/** Satuan kecepatan angin sesuai unit: `km/jam` atau `mph`. */
export function getWindSpeedUnit(unit: TemperatureUnit): "km/jam" | "mph" {
  return unit === "imperial" ? "mph" : "km/jam";
}

/**
 * Konversi kecepatan angin dari nilai mentah OpenWeatherMap.
 * - `metric`  : API mengirim m/s  → dikonversi ke km/jam (× 3.6)
 * - `imperial`: API mengirim mph  → dipakai apa adanya
 */
export function convertWindSpeed(speed: number, unit: TemperatureUnit): number {
  return unit === "imperial" ? speed : speed * 3.6;
}

/** Format kecepatan angin, mis. `12 km/jam` atau `7 mph`. */
export function formatWindSpeed(speed: number, unit: TemperatureUnit): string {
  if (!Number.isFinite(speed)) return "--";
  return `${Math.round(convertWindSpeed(speed, unit))} ${getWindSpeedUnit(unit)}`;
}

/** Arah mata angin dari derajat, mis. `TL` / `Timur Laut`. */
export function getWindDirection(
  degrees: number,
  options: { long?: boolean } = {},
): string {
  if (!Number.isFinite(degrees)) return "-";
  const normalized = ((degrees % 360) + 360) % 360;
  const index = Math.round(normalized / 45) % 8;
  const dir = WIND_DIRECTIONS[index];
  return options.long ? dir.long : dir.short;
}

/** Format tekanan udara, mis. `1012 hPa`. */
export function formatPressure(hPa: number): string {
  if (!Number.isFinite(hPa)) return "--";
  return `${Math.round(hPa)} hPa`;
}

/** Format kelembapan, mis. `78%`. */
export function formatHumidity(humidity: number): string {
  if (!Number.isFinite(humidity)) return "--";
  return `${Math.round(humidity)}%`;
}

/** Format peluang hujan (0..100), mis. `40%`. */
export function formatPop(pop: number): string {
  if (!Number.isFinite(pop)) return "0%";
  return `${Math.round(Math.min(100, Math.max(0, pop)))}%`;
}

/** Format jarak pandang dari meter ke km, mis. `10 km` atau `2,5 km`. */
export function formatVisibility(meters: number): string {
  if (!Number.isFinite(meters)) return "--";
  const km = meters / 1000;
  const value = km >= 10 ? Math.round(km).toString() : (Math.round(km * 10) / 10).toString();
  return `${value.replace(".", ",")} km`;
}

/* -------------------------------------------------------------------------- */
/*                                    Lokasi                                  */
/* -------------------------------------------------------------------------- */

type LocationLike = Pick<GeoLocation, "name" | "country"> &
  Partial<Pick<GeoLocation, "localName" | "state">>;

/** Nama tampilan kota, memprioritaskan nama lokal (Bahasa Indonesia) bila ada. */
export function getDisplayCityName(location: LocationLike): string {
  return location.localName?.trim() || location.name;
}

/** Format lokasi lengkap, mis. `Bandung, Jawa Barat, ID`. */
export function formatLocationName(location: LocationLike): string {
  return [getDisplayCityName(location), location.state, location.country]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(", ");
}

/** Kapitalisasi huruf awal setiap kata, mis. `hujan ringan` → `Hujan Ringan`. */
export function capitalizeWords(text: string): string {
  return text.replace(/(^|\s)(\S)/g, (_, space: string, char: string) => space + char.toUpperCase());
}
