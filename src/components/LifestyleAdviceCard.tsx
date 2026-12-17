"use client";

import { Activity, Car, Compass, Shirt, SunMedium } from "lucide-react";

import { THEME_TRANSITION, type WeatherTheme } from "@/lib/weather-theme";
import type { NormalizedWeatherResponse } from "@/types/weather";

interface LifestyleAdviceCardProps {
  weather: NormalizedWeatherResponse;
  theme: WeatherTheme;
}

type StatusTone = "good" | "caution" | "avoid";

interface AdviceItem {
  id: string;
  title: string;
  status: string;
  tone: StatusTone;
  detail: string;
  icon: typeof Shirt;
}

function buildLifestyleAdvice(weather: NormalizedWeatherResponse): AdviceItem[] {
  const { current, hourly, unit, airQuality } = weather;
  const tempC = unit === "imperial" ? ((current.temp - 32) * 5) / 9 : current.temp;
  const windKmh =
    unit === "imperial" ? current.windSpeed * 1.60934 : current.windSpeed * 3.6;
  const maxPopNext12h = hourly.slice(0, 4).reduce((max, h) => Math.max(max, h.pop), 0);

  const id = current.conditionId;
  const isStorm = id >= 200 && id <= 232;
  const isRain = id >= 300 && id <= 531;
  const isSnow = id >= 600 && id <= 622;
  const isFog = id >= 701 && id <= 781;
  const aqi = airQuality?.aqi ?? 1;

  // 1. Pakaian
  let clothingStatus = "Nyaman & Kasual";
  let clothingTone: StatusTone = "good";
  let clothingDetail = "Pakaian kasual ringan cocok untuk cuaca hari ini.";

  if (isStorm || isRain || maxPopNext12h >= 60) {
    clothingStatus = "Bawa Payung & Jaket Anti-Air";
    clothingTone = "caution";
    clothingDetail = "Siapkan payung, jas hujan, atau alas kaki tahan air.";
  } else if (isSnow || tempC <= 14) {
    clothingStatus = "Jaket Tebal & Berlapis";
    clothingTone = "caution";
    clothingDetail = "Udara dingin — gunakan sweater, jaket hangat, atau syal.";
  } else if (tempC >= 31 && current.isDay) {
    clothingStatus = "Kaos Ringan & Kacamata Hitam";
    clothingTone = "good";
    clothingDetail = "Pilih bahan katun tipis yang sejuk serta tabir surya.";
  } else if (tempC <= 21) {
    clothingStatus = "Lengan Panjang / Jaket Ringan";
    clothingTone = "good";
    clothingDetail = "Suhu sejuk, nyaman dengan luaran tipis.";
  }

  // 2. Olahraga Outdoor
  let sportStatus = "Cocok";
  let sportTone: StatusTone = "good";
  let sportDetail = "Kondisi mendukung untuk lari, bersepeda, atau jalan santai.";

  if (isStorm || aqi >= 4 || tempC >= 36 || windKmh > 35) {
    sportStatus = "Hindari";
    sportTone = "avoid";
    sportDetail =
      aqi >= 4
        ? "Kualitas udara buruk — pindahkan latihan ke dalam ruangan."
        : isStorm
          ? "Risiko petir tinggi — tunda aktivitas di ruang terbuka."
          : "Suhu/angin terlalu ekstrem untuk olahraga luar ruangan.";
  } else if (isRain || isSnow || maxPopNext12h >= 55 || aqi === 3 || tempC >= 32) {
    sportStatus = "Hati-hati";
    sportTone = "caution";
    sportDetail =
      isRain || maxPopNext12h >= 55
        ? "Berpotensi hujan & licin, pilih durasi singkat atau area teduh."
        : "Jaga hidrasi dan kurangi intensitas bila terasa kurang nyaman.";
  }

  // 3. Jemur Pakaian
  let laundryStatus = "Cepat Kering";
  let laundryTone: StatusTone = "good";
  let laundryDetail = "Sinar matahari dan sirkulasi udara sangat mendukung.";

  if (isStorm || isRain || isSnow || maxPopNext12h >= 65) {
    laundryStatus = "Tidak Disarankan";
    laundryTone = "avoid";
    laundryDetail = "Hujan aktif atau peluang hujan tinggi — jemur di dalam ruangan.";
  } else if (!current.isDay || current.humidity >= 80 || maxPopNext12h >= 35 || id >= 803) {
    laundryStatus = "Waspada Hujan";
    laundryTone = "caution";
    laundryDetail = "Kelembapan tinggi/berawan — jemur di area beratap dan pantau langit.";
  }

  // 4. Berkendara
  let drivingStatus = "Aman";
  let drivingTone: StatusTone = "good";
  let drivingDetail = "Jalan kering dan jarak pandang sangat baik.";

  if (isFog || current.visibility < 3000) {
    drivingStatus = "Jarak Pandang Rendah";
    drivingTone = "avoid";
    drivingDetail = "Nyalakan lampu kabut, kurangi kecepatan, dan jaga jarak aman.";
  } else if (isStorm || isRain || isSnow || windKmh > 35) {
    drivingStatus = "Jalan Licin";
    drivingTone = "caution";
    drivingDetail = "Waspadai permukaan licin, genangan, dan hembusan angin samping.";
  }

  return [
    {
      id: "clothing",
      title: "Pakaian",
      status: clothingStatus,
      tone: clothingTone,
      detail: clothingDetail,
      icon: Shirt,
    },
    {
      id: "sport",
      title: "Olahraga Outdoor",
      status: sportStatus,
      tone: sportTone,
      detail: sportDetail,
      icon: Activity,
    },
    {
      id: "laundry",
      title: "Jemur Pakaian",
      status: laundryStatus,
      tone: laundryTone,
      detail: laundryDetail,
      icon: SunMedium,
    },
    {
      id: "driving",
      title: "Berkendara",
      status: drivingStatus,
      tone: drivingTone,
      detail: drivingDetail,
      icon: Car,
    },
  ];
}

function getToneBadge(tone: StatusTone, isLight: boolean): string {
  if (tone === "good") {
    return isLight
      ? "bg-emerald-500/20 text-emerald-900 border-emerald-600/30"
      : "bg-emerald-400/20 text-emerald-200 border-emerald-300/35";
  }
  if (tone === "caution") {
    return isLight
      ? "bg-amber-500/20 text-amber-950 border-amber-600/35"
      : "bg-amber-400/20 text-amber-200 border-amber-300/35";
  }
  return isLight
    ? "bg-rose-500/20 text-rose-950 border-rose-600/35"
    : "bg-rose-500/25 text-rose-200 border-rose-400/40";
}

export function LifestyleAdviceCard({ weather, theme }: LifestyleAdviceCardProps) {
  const items = buildLifestyleAdvice(weather);

  const ringClass = theme.isLightBackground
    ? "ring-1 ring-inset ring-white/60 hover:ring-white/80"
    : "ring-1 ring-inset ring-white/15 hover:ring-white/25";
  const tileBg = theme.isLightBackground
    ? "bg-white/40 hover:bg-white/60"
    : "bg-white/5 hover:bg-white/10";

  return (
    <section
      aria-label="Indeks aktivitas dan panduan pakaian"
      className={`rounded-3xl p-5 sm:p-6 transition-all duration-300 ${THEME_TRANSITION} ${theme.card} ${ringClass}`}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass className={`h-4 w-4 ${theme.accent}`} aria-hidden="true" />
          <h2 className={`text-base sm:text-lg font-semibold ${theme.textPrimary}`}>
            Indeks Aktivitas &amp; Panduan Pakaian
          </h2>
        </div>
        <span className={`text-xs ${theme.textSecondary}`}>Rekomendasi harian otomatis</span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 ${theme.divider} ${tileBg}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Icon className={`h-4 w-4 shrink-0 ${theme.accent}`} aria-hidden="true" />
                  <h3 className={`text-sm font-semibold ${theme.textPrimary}`}>{item.title}</h3>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getToneBadge(
                    item.tone,
                    theme.isLightBackground,
                  )}`}
                >
                  {item.status}
                </span>
              </div>
              <p className={`mt-2 text-xs leading-relaxed ${theme.textSecondary}`}>{item.detail}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
