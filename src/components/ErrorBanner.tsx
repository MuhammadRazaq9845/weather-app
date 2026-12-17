"use client";

import { AlertTriangle, KeyRound, MapPinOff, RefreshCw, WifiOff, X } from "lucide-react";

import type { WeatherTheme } from "@/lib/weather-theme";
import type { ApiErrorCode } from "@/types/weather";

export type BannerErrorCode = ApiErrorCode | "GEOLOCATION_ERROR";

interface ErrorBannerProps {
  code: BannerErrorCode;
  message: string;
  theme: WeatherTheme;
  onRetry?: () => void;
  onDismiss?: () => void;
  compact?: boolean;
}

const TITLES: Record<BannerErrorCode, string> = {
  MISSING_API_KEY: "API Key OpenWeatherMap Belum Diatur",
  INVALID_API_KEY: "API Key OpenWeatherMap Tidak Valid",
  CITY_NOT_FOUND: "Lokasi Tidak Ditemukan",
  RATE_LIMITED: "Batas Permintaan Tercapai",
  BAD_REQUEST: "Permintaan Tidak Valid",
  UPSTREAM_ERROR: "Layanan Cuaca Sedang Bermasalah",
  NETWORK_ERROR: "Koneksi Terputus",
  GEOLOCATION_ERROR: "Akses Lokasi Tidak Tersedia",
};

function ErrorIcon({ code }: { code: BannerErrorCode }) {
  if (code === "MISSING_API_KEY" || code === "INVALID_API_KEY") {
    return <KeyRound className="h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />;
  }
  if (code === "NETWORK_ERROR") {
    return <WifiOff className="h-5 w-5 shrink-0 text-rose-300" aria-hidden="true" />;
  }
  if (code === "GEOLOCATION_ERROR") {
    return <MapPinOff className="h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />;
  }
  return <AlertTriangle className="h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />;
}

export function ErrorBanner({
  code,
  message,
  theme,
  onRetry,
  onDismiss,
  compact = false,
}: ErrorBannerProps) {
  const isApiKeyError = code === "MISSING_API_KEY" || code === "INVALID_API_KEY";

  if (compact) {
    return (
      <div
        role="alert"
        className={`flex items-start justify-between gap-3 rounded-2xl px-4 py-3 ${theme.card}`}
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <ErrorIcon code={code} />
          <div className="min-w-0 text-sm">
            <p className={`font-semibold ${theme.textPrimary}`}>{TITLES[code]}</p>
            <p className={`mt-0.5 leading-relaxed ${theme.textSecondary}`}>{message}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer ${theme.surface}`}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Coba Lagi
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Tutup pesan"
              className={`rounded-xl p-1.5 transition cursor-pointer ${theme.surface}`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <section
      role="alert"
      className={`rounded-3xl p-6 sm:p-8 ${theme.card}`}
    >
      <div className="flex items-start gap-3.5">
        <div className="rounded-2xl bg-amber-400/15 p-3 border border-amber-300/25">
          <ErrorIcon code={code} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className={`text-lg sm:text-xl font-semibold ${theme.textPrimary}`}>
            {TITLES[code]}
          </h2>
          <p className={`mt-1.5 text-sm sm:text-base leading-relaxed ${theme.textSecondary}`}>
            {message}
          </p>

          {isApiKeyError && (
            <div className={`mt-5 rounded-2xl p-4 text-sm space-y-2.5 border ${theme.divider} bg-black/20`}>
              <p className={`font-semibold ${theme.textPrimary}`}>
                Cara mengatur API Key OpenWeatherMap:
              </p>
              <ol className={`list-decimal list-inside space-y-1.5 ${theme.textSecondary}`}>
                <li>
                  Buat atau salin API key gratis dari{" "}
                  <a
                    href="https://home.openweathermap.org/api_keys"
                    target="_blank"
                    rel="noreferrer"
                    className="underline decoration-dotted underline-offset-4 hover:opacity-100 font-medium text-amber-200"
                  >
                    home.openweathermap.org/api_keys
                  </a>
                  .
                </li>
                <li>
                  Salin file <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-xs">.env.example</code>{" "}
                  menjadi <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-xs">.env.local</code> di root proyek.
                </li>
                <li>
                  Isi variabel berikut (tanpa prefix <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-xs">NEXT_PUBLIC_</code>):
                  <pre className="mt-2 overflow-x-auto rounded-xl bg-black/40 p-3 font-mono text-xs text-emerald-200">
{`OPENWEATHER_API_KEY=masukkan_api_key_kamu_di_sini
OPENWEATHER_MODE=free`}
                  </pre>
                </li>
                <li>
                  Restart server Next.js (<code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-xs">npm run dev</code>), lalu muat ulang halaman ini.
                </li>
              </ol>
            </div>
          )}

          {onRetry && (
            <div className="mt-5">
              <button
                type="button"
                onClick={onRetry}
                className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-medium transition cursor-pointer ${theme.surface}`}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Coba Lagi
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
