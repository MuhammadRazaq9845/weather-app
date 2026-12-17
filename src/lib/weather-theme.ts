/**
 * Sistem tema dinamis berbasis kode kondisi OpenWeatherMap (`weather[0].id`)
 * dan status siang/malam lokasi.
 *
 * Catatan Tailwind v4: semua class ditulis sebagai string literal utuh
 * (tidak dirangkai secara dinamis) agar terdeteksi oleh scanner Tailwind.
 */

export type WeatherCategory =
  | "clear"
  | "clouds"
  | "rain"
  | "thunderstorm"
  | "snow"
  | "atmosphere";

export interface WeatherTheme {
  category: WeatherCategory;
  /** Label kondisi dalam Bahasa Indonesia. */
  label: string;
  isDay: boolean;
  /** `true` jika tema memakai teks gelap (latar terang). */
  isLightBackground: boolean;
  /** Class gradien latar belakang halaman. */
  background: string;
  /** Warna teks utama (judul, suhu). */
  textPrimary: string;
  /** Warna teks sekunder (label, keterangan). */
  textSecondary: string;
  /** Gaya kartu glassmorphism. */
  card: string;
  /** Gaya elemen interaktif di dalam kartu (tombol, input, chip). */
  surface: string;
  /** Warna aksen (ikon, highlight). */
  accent: string;
  /** Warna garis pemisah. */
  divider: string;
}

/** Class transisi halus saat tema berganti. */
export const THEME_TRANSITION = "transition-colors duration-700 ease-in-out";

type ThemeTokens = Omit<WeatherTheme, "category" | "label" | "isDay">;

const DARK_TEXT_BASE = {
  isLightBackground: false,
  textPrimary: "text-white",
  textSecondary: "text-white/75",
  card: "bg-white/10 border border-white/20 backdrop-blur-xl shadow-xl shadow-black/10",
  surface: "bg-white/10 hover:bg-white/20 border border-white/20 text-white placeholder:text-white/60",
  divider: "border-white/15",
} as const;

const NIGHT_BASE = {
  ...DARK_TEXT_BASE,
  card: "bg-white/5 border border-white/10 backdrop-blur-xl shadow-xl shadow-black/30",
  surface: "bg-white/5 hover:bg-white/10 border border-white/10 text-white placeholder:text-white/50",
  divider: "border-white/10",
} as const;

const THEMES: Record<WeatherCategory, { label: string; day: ThemeTokens; night: ThemeTokens }> = {
  clear: {
    label: "Cerah",
    day: {
      ...DARK_TEXT_BASE,
      background: "bg-linear-to-br from-sky-400 via-blue-600 to-indigo-700",
      accent: "text-amber-300",
    },
    night: {
      ...NIGHT_BASE,
      background: "bg-linear-to-br from-slate-950 via-indigo-950 to-slate-900",
      accent: "text-indigo-200",
    },
  },
  clouds: {
    label: "Berawan",
    day: {
      ...DARK_TEXT_BASE,
      background: "bg-linear-to-br from-sky-500 via-slate-500 to-slate-700",
      accent: "text-sky-100",
    },
    night: {
      ...NIGHT_BASE,
      background: "bg-linear-to-br from-slate-900 via-slate-800 to-zinc-900",
      accent: "text-slate-300",
    },
  },
  rain: {
    label: "Hujan",
    day: {
      ...DARK_TEXT_BASE,
      background: "bg-linear-to-br from-slate-700 via-cyan-900 to-slate-900",
      accent: "text-cyan-300",
    },
    night: {
      ...NIGHT_BASE,
      background: "bg-linear-to-br from-slate-950 via-cyan-950 to-zinc-950",
      accent: "text-cyan-400",
    },
  },
  thunderstorm: {
    label: "Badai Petir",
    day: {
      ...DARK_TEXT_BASE,
      background: "bg-linear-to-br from-slate-800 via-purple-950 to-zinc-950",
      accent: "text-yellow-300",
    },
    night: {
      ...NIGHT_BASE,
      background: "bg-linear-to-br from-zinc-950 via-purple-950 to-slate-950",
      accent: "text-purple-300",
    },
  },
  snow: {
    label: "Salju",
    day: {
      isLightBackground: true,
      background: "bg-linear-to-br from-sky-200 via-blue-300 to-slate-400",
      textPrimary: "text-slate-900",
      textSecondary: "text-slate-700",
      card: "bg-white/40 border border-white/60 backdrop-blur-xl shadow-xl shadow-slate-900/10",
      surface:
        "bg-white/50 hover:bg-white/70 border border-white/70 text-slate-900 placeholder:text-slate-500",
      accent: "text-sky-700",
      divider: "border-slate-900/10",
    },
    night: {
      ...NIGHT_BASE,
      background: "bg-linear-to-br from-slate-800 via-sky-950 to-slate-950",
      accent: "text-sky-200",
    },
  },
  atmosphere: {
    label: "Berkabut",
    day: {
      ...DARK_TEXT_BASE,
      background: "bg-linear-to-br from-stone-500 via-slate-600 to-zinc-700",
      accent: "text-stone-200",
    },
    night: {
      ...NIGHT_BASE,
      background: "bg-linear-to-br from-zinc-900 via-stone-900 to-slate-950",
      accent: "text-stone-300",
    },
  },
};

/**
 * Memetakan kode kondisi OpenWeatherMap ke kategori tema.
 * - 200–232 : Badai petir
 * - 300–531 : Gerimis / hujan
 * - 600–622 : Salju
 * - 701–781 : Kabut / asap / debu
 * - 800     : Cerah
 * - 801–804 : Berawan
 * Kode tidak dikenal → `clear` (fallback aman).
 */
export function getWeatherCategory(conditionId: number): WeatherCategory {
  if (conditionId >= 200 && conditionId <= 232) return "thunderstorm";
  if (conditionId >= 300 && conditionId <= 531) return "rain";
  if (conditionId >= 600 && conditionId <= 622) return "snow";
  if (conditionId >= 701 && conditionId <= 781) return "atmosphere";
  if (conditionId >= 801 && conditionId <= 804) return "clouds";
  return "clear";
}

/** Mengembalikan seluruh class Tailwind untuk tema berdasarkan kondisi & siang/malam. */
export function getWeatherTheme(conditionId: number, isDay: boolean): WeatherTheme {
  const category = getWeatherCategory(conditionId);
  const entry = THEMES[category];
  return {
    category,
    label: entry.label,
    isDay,
    ...(isDay ? entry.day : entry.night),
  };
}
