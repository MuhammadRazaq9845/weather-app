"use client";

import type { WeatherTheme } from "@/lib/weather-theme";

interface WeatherSkeletonProps {
  theme: WeatherTheme;
}

export function WeatherSkeleton({ theme }: WeatherSkeletonProps) {
  const pulse = theme.isLightBackground ? "bg-slate-900/15" : "bg-white/15";
  const ring = theme.isLightBackground
    ? "ring-1 ring-inset ring-white/50"
    : "ring-1 ring-inset ring-white/15";

  return (
    <div className="space-y-4 sm:space-y-5 animate-pulse" aria-label="Memuat data cuaca" role="status">
      {/* Row 1 Bento: Hero (7) + SunPath (5) */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        <div className={`rounded-3xl p-6 sm:p-8 lg:col-span-7 ${theme.card} ${ring}`}>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-3">
              <div className={`h-7 w-48 rounded-xl ${pulse}`} />
              <div className={`h-4 w-64 rounded-lg ${pulse}`} />
              <div className="pt-3 flex items-center gap-4">
                <div className={`h-20 w-36 rounded-2xl ${pulse}`} />
                <div className="space-y-2">
                  <div className={`h-5 w-36 rounded-lg ${pulse}`} />
                  <div className={`h-4 w-28 rounded-lg ${pulse}`} />
                </div>
              </div>
            </div>
            <div className={`h-24 w-24 rounded-full self-start sm:self-center ${pulse}`} />
          </div>
        </div>

        <div className={`rounded-3xl p-5 sm:p-6 lg:col-span-5 flex flex-col justify-between gap-4 ${theme.card} ${ring}`}>
          <div className="flex items-center justify-between">
            <div className={`h-5 w-36 rounded-lg ${pulse}`} />
            <div className={`h-5 w-28 rounded-full ${pulse}`} />
          </div>
          <div className={`mx-auto h-28 w-56 rounded-t-full ${pulse}`} />
          <div className="grid grid-cols-3 gap-2 pt-2">
            <div className={`h-8 rounded-lg ${pulse}`} />
            <div className={`h-8 rounded-lg ${pulse}`} />
            <div className={`h-8 rounded-lg ${pulse}`} />
          </div>
        </div>
      </div>

      {/* Row 2: Hourly forecast skeleton */}
      <div className={`rounded-3xl p-5 sm:p-6 space-y-4 ${theme.card} ${ring}`}>
        <div className={`h-5 w-44 rounded-lg ${pulse}`} />
        <div className="flex gap-3 overflow-hidden">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className={`h-32 w-24 shrink-0 rounded-2xl p-3 flex flex-col items-center justify-between border ${theme.divider}`}
            >
              <div className={`h-3.5 w-11 rounded ${pulse}`} />
              <div className={`h-8 w-8 rounded-full ${pulse}`} />
              <div className={`h-4 w-10 rounded ${pulse}`} />
            </div>
          ))}
        </div>
      </div>

      {/* Row 3 Bento: Daily (7) + Metrics 2x3 (5) */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        <div className={`rounded-3xl p-5 sm:p-6 space-y-4 lg:col-span-7 ${theme.card} ${ring}`}>
          <div className={`h-5 w-40 rounded-lg ${pulse}`} />
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 py-1.5">
                <div className={`h-4 w-24 rounded ${pulse}`} />
                <div className={`h-6 w-6 rounded-full ${pulse}`} />
                <div className={`h-2.5 flex-1 max-w-44 rounded-full ${pulse}`} />
                <div className={`h-4 w-16 rounded ${pulse}`} />
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 lg:col-span-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className={`rounded-2xl p-4 space-y-3 ${theme.card} ${ring}`}>
              <div className={`h-3.5 w-20 rounded ${pulse}`} />
              <div className={`h-7 w-16 rounded-lg ${pulse}`} />
              <div className={`h-3 w-24 rounded ${pulse}`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
