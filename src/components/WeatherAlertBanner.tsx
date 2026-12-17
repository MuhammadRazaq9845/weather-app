"use client";

import {
  AlertTriangle,
  CloudLightning,
  CloudRain,
  Flame,
  ShieldAlert,
  Wind,
} from "lucide-react";

import type { WeatherTheme } from "@/lib/weather-theme";
import type { NormalizedWeatherResponse } from "@/types/weather";

interface WeatherAlertBannerProps {
  weather: NormalizedWeatherResponse;
  theme: WeatherTheme;
}

interface DetectedAlert {
  id: string;
  severity: "danger" | "warning";
  title: string;
  advice: string;
  icon: typeof AlertTriangle;
}

function detectExtremeAlerts(weather: NormalizedWeatherResponse): DetectedAlert[] {
  const { current, unit, airQuality } = weather;
  const alerts: DetectedAlert[] = [];

  const feelsLikeC =
    unit === "imperial" ? ((current.feelsLike - 32) * 5) / 9 : current.feelsLike;
  const windKmh =
    unit === "imperial" ? current.windSpeed * 1.60934 : current.windSpeed * 3.6;

  // 1. Badai Petir (200–232)
  if (current.conditionId >= 200 && current.conditionId <= 232) {
    alerts.push({
      id: "thunderstorm",
      severity: "danger",
      title: "Peringatan Badai Petir",
      advice:
        "Segera berlindung di dalam ruangan, hindari pohon tinggi, tiang listrik, dan area terbuka.",
      icon: CloudLightning,
    });
  }

  // 2. Hujan Lebat (502–504, 522)
  if (
    current.conditionId === 502 ||
    current.conditionId === 503 ||
    current.conditionId === 504 ||
    current.conditionId === 522
  ) {
    alerts.push({
      id: "heavy-rain",
      severity: "warning",
      title: "Waspada Hujan Lebat",
      advice:
        "Antisipasi genangan air dan jarak pandang terbatas. Kurangi kecepatan saat berkendara.",
      icon: CloudRain,
    });
  }

  // 3. Angin Kencang (> 35 km/jam)
  if (windKmh > 35) {
    alerts.push({
      id: "strong-wind",
      severity: "warning",
      title: `Peringatan Angin Kencang (${Math.round(windKmh)} km/jam)`,
      advice:
        "Waspadai dahan pohon atau baliho yang mudah roboh dan amankan benda ringan di luar rumah.",
      icon: Wind,
    });
  }

  // 4. Panas Ekstrem (feelsLike >= 38°C)
  if (feelsLikeC >= 38) {
    alerts.push({
      id: "extreme-heat",
      severity: "danger",
      title: `Peringatan Panas Ekstrem (Terasa ${Math.round(feelsLikeC)}°C)`,
      advice:
        "Hindari paparan matahari langsung terlalu lama, perbanyak minum air putih, dan istirahat di tempat teduh.",
      icon: Flame,
    });
  }

  // 5. Kualitas Udara Buruk (AQI >= 4)
  if (airQuality && airQuality.aqi >= 4) {
    alerts.push({
      id: "poor-aqi",
      severity: airQuality.aqi === 5 ? "danger" : "warning",
      title:
        airQuality.aqi === 5
          ? "Kualitas Udara Sangat Buruk (AQI 5/5)"
          : "Kualitas Udara Buruk (AQI 4/5)",
      advice:
        "Gunakan masker (N95/KF94) saat di luar ruangan, tutup jendela, dan kurangi aktivitas berat outdoor.",
      icon: ShieldAlert,
    });
  }

  return alerts;
}

/**
 * Banner peringatan otomatis bila terdeteksi kondisi cuaca ekstrem atau AQI buruk.
 */
export function WeatherAlertBanner({ weather, theme }: WeatherAlertBannerProps) {
  const alerts = detectExtremeAlerts(weather);
  if (alerts.length === 0) return null;

  const hasDanger = alerts.some((a) => a.severity === "danger");
  const primary = alerts[0];
  const PrimaryIcon = primary.icon;

  const containerStyle = hasDanger
    ? theme.isLightBackground
      ? "bg-rose-600/90 border-rose-700 text-white shadow-rose-900/20"
      : "bg-rose-500/25 border-rose-400/50 text-white shadow-rose-950/40"
    : theme.isLightBackground
      ? "bg-amber-500/90 border-amber-600 text-slate-950 shadow-amber-900/15"
      : "bg-amber-500/25 border-amber-300/50 text-white shadow-amber-950/40";

  const iconBg = hasDanger
    ? "bg-rose-400/25 border-rose-300/40 text-rose-100"
    : theme.isLightBackground
      ? "bg-amber-950/15 border-amber-950/20 text-slate-950"
      : "bg-amber-400/25 border-amber-300/40 text-amber-100";

  return (
    <section
      role="alert"
      aria-label="Peringatan cuaca ekstrem"
      className={`rounded-3xl border px-5 py-4 backdrop-blur-xl shadow-xl ring-1 ring-inset ring-white/20 ${containerStyle}`}
    >
      <div className="flex items-start gap-3.5">
        <div className={`mt-0.5 rounded-2xl border p-2.5 shrink-0 ${iconBg}`}>
          <PrimaryIcon className="h-5 w-5" aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              {alerts.length > 1 ? `${alerts.length} Peringatan Aktif` : "Peringatan Cuaca"}
            </span>
            <h2 className="text-sm sm:text-base font-bold tracking-tight">{primary.title}</h2>
          </div>

          <p className="text-xs sm:text-sm leading-relaxed opacity-95">{primary.advice}</p>

          {alerts.length > 1 && (
            <ul className="space-y-1.5 pt-2 border-t border-white/20">
              {alerts.slice(1).map((alert) => {
                const Icon = alert.icon;
                return (
                  <li key={alert.id} className="flex items-start gap-2 text-xs leading-relaxed">
                    <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden="true" />
                    <span>
                      <strong className="font-semibold">{alert.title}:</strong> {alert.advice}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
