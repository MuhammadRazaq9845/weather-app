"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Cloud, CloudRain, Compass, Layers, Map as MapIcon, Thermometer, Wind } from "lucide-react";

import type { WeatherMapLayer } from "@/components/WeatherMapInner";
import { THEME_TRANSITION, type WeatherTheme } from "@/lib/weather-theme";

const DynamicWeatherMap = dynamic(
  () => import("@/components/WeatherMapInner").then((mod) => mod.WeatherMapInner),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-72 w-full items-center justify-center bg-black/15 text-sm opacity-75 sm:h-96">
        Memuat peta cuaca interaktif...
      </div>
    ),
  },
);

interface WeatherMapProps {
  lat: number;
  lon: number;
  cityName: string;
  theme: WeatherTheme;
  onPickCoordinates: (lat: number, lon: number) => void;
}

const LAYERS: Array<{
  id: WeatherMapLayer;
  label: string;
  icon: typeof CloudRain;
  legendGradient: string;
  legendLabels: [string, string, string];
  legendTitle: string;
}> = [
  {
    id: "precipitation_new",
    label: "Hujan",
    icon: CloudRain,
    legendTitle: "Intensitas Curah Hujan",
    legendGradient: "from-sky-300/60 via-blue-500 to-purple-600",
    legendLabels: ["Ringan", "Sedang", "Lebat"],
  },
  {
    id: "clouds_new",
    label: "Awan",
    icon: Cloud,
    legendTitle: "Tutupan Awan",
    legendGradient: "from-white/15 via-slate-200/70 to-white",
    legendLabels: ["0%", "50%", "100%"],
  },
  {
    id: "temp_new",
    label: "Suhu",
    icon: Thermometer,
    legendTitle: "Distribusi Suhu",
    legendGradient: "from-indigo-500 via-emerald-400 via-60% to-rose-500",
    legendLabels: ["Dingin", "Hangat", "Panas"],
  },
  {
    id: "wind_new",
    label: "Angin",
    icon: Wind,
    legendTitle: "Kecepatan Angin",
    legendGradient: "from-cyan-300/60 via-violet-400 to-fuchsia-600",
    legendLabels: ["Tenang", "Sedang", "Kencang"],
  },
  {
    id: "none",
    label: "Normal",
    icon: Layers,
    legendTitle: "Peta Dasar",
    legendGradient: "",
    legendLabels: ["", "", ""],
  },
];

export function WeatherMap({
  lat,
  lon,
  cityName,
  theme,
  onPickCoordinates,
}: WeatherMapProps) {
  const [layer, setLayer] = useState<WeatherMapLayer>("precipitation_new");

  const activeLayer = LAYERS.find((item) => item.id === layer) ?? LAYERS[0];

  const ringClass = theme.isLightBackground
    ? "ring-1 ring-inset ring-white/60 hover:ring-white/80"
    : "ring-1 ring-inset ring-white/15 hover:ring-white/25";

  const activeBtn = theme.isLightBackground
    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
    : "bg-white text-slate-900 border-white shadow-sm";

  const inactiveBtn = theme.isLightBackground
    ? "bg-white/40 hover:bg-white/70 border-white/60 text-slate-800"
    : "bg-white/10 hover:bg-white/20 border-white/15 text-white";

  return (
    <section
      aria-label="Peta cuaca interaktif"
      className={`rounded-3xl p-5 sm:p-6 transition-all duration-300 ${THEME_TRANSITION} ${theme.card} ${ringClass}`}
    >
      {/* Header & Pemilih Layer */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <MapIcon className={`h-4 w-4 ${theme.accent}`} aria-hidden="true" />
            <h2 className={`text-base sm:text-lg font-semibold ${theme.textPrimary}`}>
              Peta Cuaca Interaktif
            </h2>
          </div>
          <p className={`mt-0.5 text-xs ${theme.textSecondary}`}>
            Klik titik mana pun di peta untuk melihat cuaca di lokasi tersebut
          </p>
        </div>

        <div
          role="group"
          aria-label="Pilih layer peta cuaca"
          className="flex flex-wrap items-center gap-1.5"
        >
          {LAYERS.map((item) => {
            const Icon = item.icon;
            const selected = item.id === layer;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setLayer(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  selected ? activeBtn : inactiveBtn
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Kanvas Peta (isolated stacking context agar tidak menutupi dropdown SearchBar) */}
      <div
        className={`relative isolate overflow-hidden rounded-2xl border ${theme.divider}`}
      >
        <DynamicWeatherMap
          lat={lat}
          lon={lon}
          cityName={cityName}
          layer={layer}
          isLightBackground={theme.isLightBackground}
          onPickCoordinates={onPickCoordinates}
        />
      </div>

      {/* Footer Legenda Warna & Koordinat Aktif */}
      <div className="mt-3.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        {activeLayer.id !== "none" ? (
          <div className="flex items-center gap-3">
            <span className={`text-xs font-medium shrink-0 ${theme.textSecondary}`}>
              {activeLayer.legendTitle}
            </span>
            <div className="flex items-center gap-2">
              <span className={`text-[11px] ${theme.textSecondary}`}>
                {activeLayer.legendLabels[0]}
              </span>
              <div
                className={`h-2 w-28 sm:w-36 rounded-full bg-linear-to-r ${activeLayer.legendGradient} border ${theme.divider}`}
                aria-hidden="true"
              />
              <span className={`text-[11px] ${theme.textSecondary}`}>
                {activeLayer.legendLabels[2]}
              </span>
            </div>
          </div>
        ) : (
          <span className={`text-xs ${theme.textSecondary}`}>
            Menampilkan peta dasar tanpa lapisan overlay cuaca
          </span>
        )}

        <div className={`inline-flex items-center gap-1.5 text-xs tabular-nums ${theme.textSecondary}`}>
          <Compass className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
          <span>
            {lat.toFixed(3)}°, {lon.toFixed(3)}°
          </span>
        </div>
      </div>
    </section>
  );
}
