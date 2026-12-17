"use client";

import { Sparkles, Wind } from "lucide-react";

import { THEME_TRANSITION, type WeatherTheme } from "@/lib/weather-theme";
import type {
  AirQualityData,
  AqiScore,
  NormalizedWeatherResponse,
} from "@/types/weather";

interface AirQualityCardProps {
  weather: NormalizedWeatherResponse;
  theme: WeatherTheme;
}

const AQI_META: Record<
  AqiScore,
  { label: string; badgeDark: string; badgeLight: string; desc: string }
> = {
  1: {
    label: "Baik",
    badgeDark: "bg-emerald-400/20 text-emerald-200 border-emerald-300/35",
    badgeLight: "bg-emerald-500/20 text-emerald-900 border-emerald-600/30",
    desc: "Udara bersih dan sangat aman untuk aktivitas luar ruangan.",
  },
  2: {
    label: "Cukup",
    badgeDark: "bg-lime-400/20 text-lime-200 border-lime-300/35",
    badgeLight: "bg-lime-500/20 text-lime-900 border-lime-600/30",
    desc: "Kualitas udara dapat diterima untuk sebagian besar aktivitas.",
  },
  3: {
    label: "Sedang",
    badgeDark: "bg-amber-400/20 text-amber-200 border-amber-300/35",
    badgeLight: "bg-amber-500/20 text-amber-900 border-amber-600/30",
    desc: "Kelompok sensitif sebaiknya membatasi aktivitas berat di luar.",
  },
  4: {
    label: "Buruk",
    badgeDark: "bg-orange-500/25 text-orange-200 border-orange-400/40",
    badgeLight: "bg-orange-500/20 text-orange-950 border-orange-600/35",
    desc: "Disarankan memakai masker saat beraktivitas di luar ruangan.",
  },
  5: {
    label: "Sangat Buruk",
    badgeDark: "bg-rose-500/25 text-rose-200 border-rose-400/40",
    badgeLight: "bg-rose-500/20 text-rose-950 border-rose-600/35",
    desc: "Hindari aktivitas luar ruangan dan jaga sirkulasi udara dalam ruangan.",
  },
};

/**
 * Menghasilkan 1 baris Rekomendasi Cerdas berdasarkan kondisi cuaca, peluang hujan, dan AQI.
 */
function getSmartRecommendation(weather: NormalizedWeatherResponse): string {
  const { current, hourly, unit, airQuality } = weather;
  const tempC = unit === "imperial" ? ((current.temp - 32) * 5) / 9 : current.temp;
  const maxPop = hourly.reduce((max, h) => Math.max(max, h.pop), 0);
  const id = current.conditionId;

  if (airQuality && airQuality.aqi >= 4) {
    return "Kualitas udara kurang sehat — gunakan masker saat keluar dan batasi olahraga outdoor.";
  }
  if (id >= 200 && id <= 232) {
    return "Waspada badai petir — tunda aktivitas luar ruangan dan hindari area terbuka.";
  }
  if ((id >= 300 && id <= 531) || maxPop >= 60) {
    return "Berpotensi hujan hari ini — siapkan payung atau jas hujan sebelum bepergian.";
  }
  if (id >= 600 && id <= 622) {
    return "Salju turun — kenakan jaket tebal, sarung tangan, dan alas kaki antiselip.";
  }
  if (tempC >= 33) {
    return "Cuaca cukup terik — perbanyak minum air putih dan gunakan tabir surya di luar ruangan.";
  }
  if (tempC <= 15) {
    return "Udara cukup dingin — gunakan pakaian hangat atau jaket saat keluar rumah.";
  }
  if (airQuality && airQuality.aqi === 3) {
    return "Udara sedang — aktivitas luar ruangan masih aman, namun pertimbangkan masker bila sensitif.";
  }
  if (current.isDay) {
    return "Cuaca dan kualitas udara mendukung — cocok untuk olahraga outdoor atau jalan santai.";
  }
  return "Cuaca malam cukup bersahabat — nyaman untuk bersantai atau perjalanan malam.";
}

function getMarkerPercent(aqi: AirQualityData["aqi"]): number {
  // Posisi tengah tiap segmen (10%, 30%, 50%, 70%, 90%)
  return (aqi - 1) * 20 + 10;
}

export function AirQualityCard({ weather, theme }: AirQualityCardProps) {
  const airQuality = weather.airQuality;
  const recommendation = getSmartRecommendation(weather);

  const ringClass = theme.isLightBackground
    ? "ring-1 ring-inset ring-white/60 hover:ring-white/80"
    : "ring-1 ring-inset ring-white/15 hover:ring-white/25";
  const pillBg = theme.isLightBackground ? "bg-white/40" : "bg-white/5";

  const meta = airQuality ? AQI_META[airQuality.aqi] : null;
  const badgeClass = meta
    ? theme.isLightBackground
      ? meta.badgeLight
      : meta.badgeDark
    : "";

  return (
    <section
      aria-label="Kualitas udara dan rekomendasi aktivitas"
      className={`rounded-3xl p-5 sm:p-6 transition-all duration-300 ${THEME_TRANSITION} ${theme.card} ${ringClass}`}
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
        {/* Bagian Kiri: Skor AQI, Spektrum Bar, PM2.5 & PM10 */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wind className={`h-4 w-4 ${theme.accent}`} aria-hidden="true" />
              <h2 className={`text-base sm:text-lg font-semibold ${theme.textPrimary}`}>
                Kualitas Udara (AQI)
              </h2>
            </div>

            {airQuality && meta ? (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${badgeClass}`}
              >
                <span className="tabular-nums">Skor {airQuality.aqi}/5</span>
                <span>•</span>
                <span>{meta.label}</span>
              </span>
            ) : (
              <span className={`text-xs ${theme.textSecondary}`}>Data AQI tidak tersedia</span>
            )}
          </div>

          {airQuality && meta ? (
            <>
              {/* Color bar spektrum 1–5 */}
              <div>
                <div className="relative h-2.5 w-full rounded-full bg-linear-to-r from-emerald-400 via-amber-300 to-rose-500">
                  <div
                    className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-900 bg-white shadow-md"
                    style={{ left: `${getMarkerPercent(airQuality.aqi)}%` }}
                    aria-hidden="true"
                  />
                </div>
                <div className={`mt-1.5 flex justify-between text-[11px] ${theme.textSecondary}`}>
                  <span>1 • Baik</span>
                  <span>3 • Sedang</span>
                  <span>5 • Sangat Buruk</span>
                </div>
              </div>

              {/* PM2.5 & PM10 */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className={`rounded-2xl border px-3.5 py-2 ${theme.divider} ${pillBg}`}>
                  <span className={`text-[11px] font-medium ${theme.textSecondary}`}>PM2.5</span>
                  <p className={`text-sm sm:text-base font-bold tabular-nums ${theme.textPrimary}`}>
                    {airQuality.pm2_5}{" "}
                    <span className={`text-xs font-normal ${theme.textSecondary}`}>µg/m³</span>
                  </p>
                </div>

                <div className={`rounded-2xl border px-3.5 py-2 ${theme.divider} ${pillBg}`}>
                  <span className={`text-[11px] font-medium ${theme.textSecondary}`}>PM10</span>
                  <p className={`text-sm sm:text-base font-bold tabular-nums ${theme.textPrimary}`}>
                    {airQuality.pm10}{" "}
                    <span className={`text-xs font-normal ${theme.textSecondary}`}>µg/m³</span>
                  </p>
                </div>

                {typeof airQuality.o3 === "number" && (
                  <div className={`rounded-2xl border px-3.5 py-2 ${theme.divider} ${pillBg}`}>
                    <span className={`text-[11px] font-medium ${theme.textSecondary}`}>Ozon (O₃)</span>
                    <p className={`text-sm sm:text-base font-bold tabular-nums ${theme.textPrimary}`}>
                      {airQuality.o3}{" "}
                      <span className={`text-xs font-normal ${theme.textSecondary}`}>µg/m³</span>
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <p className={`text-sm ${theme.textSecondary}`}>
              Indeks polusi udara belum tersedia untuk koordinat ini, namun rekomendasi aktivitas tetap aktif berdasarkan cuaca terkini.
            </p>
          )}
        </div>

        {/* Bagian Kanan: Rekomendasi Aktivitas Cerdas */}
        <div
          className={`rounded-2xl border p-4 sm:p-5 lg:col-span-5 ${theme.divider} ${
            theme.isLightBackground ? "bg-white/45" : "bg-black/15"
          }`}
        >
          <div className="flex items-center gap-2">
            <Sparkles className={`h-4 w-4 shrink-0 ${theme.accent}`} aria-hidden="true" />
            <p className={`text-xs font-semibold uppercase tracking-wider ${theme.textSecondary}`}>
              Rekomendasi Cerdas
            </p>
          </div>
          <p className={`mt-2 text-sm sm:text-base font-medium leading-relaxed ${theme.textPrimary}`}>
            {recommendation}
          </p>
          {meta && (
            <p className={`mt-2 text-xs leading-relaxed ${theme.textSecondary}`}>{meta.desc}</p>
          )}
        </div>
      </div>
    </section>
  );
}
