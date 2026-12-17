"use client";

import type { CSSProperties } from "react";

import type { WeatherCategory } from "@/lib/weather-theme";

interface WeatherBackdropProps {
  category: WeatherCategory;
  isDay: boolean;
}

/* Koordinat deterministik agar bebas hydration mismatch */
const STARS = [
  { x: 6, y: 8, size: 2, duration: "3.4s", delay: "0s" },
  { x: 14, y: 22, size: 1.5, duration: "4.6s", delay: "0.8s" },
  { x: 21, y: 12, size: 2.5, duration: "3.8s", delay: "1.4s" },
  { x: 29, y: 28, size: 1.5, duration: "5.2s", delay: "0.3s" },
  { x: 35, y: 7, size: 2, duration: "4.1s", delay: "2.1s" },
  { x: 43, y: 19, size: 1.5, duration: "3.6s", delay: "1.1s" },
  { x: 51, y: 11, size: 2.5, duration: "4.9s", delay: "0.5s" },
  { x: 58, y: 26, size: 1.5, duration: "3.3s", delay: "1.9s" },
  { x: 66, y: 9, size: 2, duration: "4.4s", delay: "0.2s" },
  { x: 74, y: 21, size: 2.5, duration: "5.0s", delay: "1.6s" },
  { x: 81, y: 13, size: 1.5, duration: "3.7s", delay: "0.9s" },
  { x: 88, y: 25, size: 2, duration: "4.2s", delay: "2.3s" },
  { x: 93, y: 8, size: 1.5, duration: "3.5s", delay: "1.2s" },
  { x: 11, y: 41, size: 1.5, duration: "4.8s", delay: "0.6s" },
  { x: 25, y: 46, size: 2, duration: "3.9s", delay: "1.7s" },
  { x: 48, y: 38, size: 1.5, duration: "5.1s", delay: "0.4s" },
  { x: 69, y: 44, size: 2, duration: "4.0s", delay: "2.0s" },
  { x: 85, y: 39, size: 1.5, duration: "3.6s", delay: "1.3s" },
  { x: 17, y: 62, size: 1.5, duration: "4.5s", delay: "0.7s" },
  { x: 62, y: 58, size: 1.5, duration: "4.3s", delay: "1.5s" },
  { x: 91, y: 55, size: 2, duration: "3.8s", delay: "2.4s" },
] as const;

const RAIN_DROPS = Array.from({ length: 34 }, (_, i) => ({
  left: ((i * 29 + 5) % 98) + 1,
  height: 36 + (i % 4) * 14,
  duration: `${0.75 + (i % 5) * 0.16}s`,
  delay: `${-((i * 0.23) % 1.9)}s`,
  opacity: 0.2 + (i % 3) * 0.12,
}));

const SNOW_FLAKES = Array.from({ length: 28 }, (_, i) => ({
  left: ((i * 37 + 3) % 96) + 2,
  size: 4 + (i % 4) * 2.5,
  duration: `${7 + (i % 5) * 2.2}s`,
  delay: `${-((i * 0.9) % 9)}s`,
  opacity: 0.35 + (i % 4) * 0.14,
}));

/**
 * Latar belakang atmosferik CSS/SVG ringan di belakang konten utama.
 * Berubah otomatis mengikuti kategori cuaca & status siang/malam.
 */
export function WeatherBackdrop({ category, isDay }: WeatherBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* 1. Cerah Siang: cahaya matahari hangat lembut + sinar berputar pelan */}
      {category === "clear" && isDay && (
        <>
          <div
            className="animate-weather-sun-pulse absolute -right-24 -top-24 h-112 w-112 rounded-full blur-3xl sm:h-144 sm:w-144"
            style={{
              background:
                "radial-gradient(circle, rgba(254, 240, 138, 0.52) 0%, rgba(251, 191, 36, 0.22) 45%, rgba(251, 191, 36, 0) 75%)",
            }}
          />
          <svg
            viewBox="0 0 400 400"
            className="animate-weather-sun-spin absolute -right-28 -top-28 h-96 w-96 opacity-25 sm:h-128 sm:w-128"
          >
            <defs>
              <radialGradient id="sunCore" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.9" />
                <stop offset="55%" stopColor="#fde047" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="200" cy="200" r="145" fill="url(#sunCore)" />
            {Array.from({ length: 12 }, (_, idx) => (
              <line
                key={idx}
                x1="200"
                y1="26"
                x2="200"
                y2="68"
                stroke="#fef08a"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeOpacity="0.45"
                transform={`rotate(${idx * 30} 200 200)`}
              />
            ))}
          </svg>
          <div
            className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full blur-3xl opacity-30"
            style={{
              background:
                "radial-gradient(circle, rgba(125, 211, 252, 0.45) 0%, rgba(56, 189, 248, 0) 70%)",
            }}
          />
        </>
      )}

      {/* 2. Cerah Malam: bintang berkelip halus + pendar bulan lembut */}
      {category === "clear" && !isDay && (
        <>
          <div
            className="absolute -right-20 -top-20 h-96 w-96 rounded-full blur-3xl opacity-35"
            style={{
              background:
                "radial-gradient(circle, rgba(165, 180, 252, 0.4) 0%, rgba(99, 102, 241, 0.12) 45%, rgba(99, 102, 241, 0) 75%)",
            }}
          />
          {STARS.map((star, idx) => (
            <span
              key={idx}
              className="animate-weather-twinkle absolute rounded-full bg-indigo-100 shadow-[0_0_8px_rgba(224,231,255,0.85)]"
              style={
                {
                  left: `${star.x}%`,
                  top: `${star.y}%`,
                  width: `${star.size}px`,
                  height: `${star.size}px`,
                  animationDelay: star.delay,
                  "--twinkle-duration": star.duration,
                } as CSSProperties
              }
            />
          ))}
        </>
      )}

      {/* 3. Berawan / Kabut: lapisan awan & kabut lembut melayang pelan */}
      {(category === "clouds" || category === "atmosphere") && (
        <>
          <div
            className="animate-weather-cloud-drift absolute -left-24 top-8 h-64 w-128 rounded-full blur-3xl"
            style={
              {
                background: isDay
                  ? "radial-gradient(ellipse at center, rgba(255,255,255,0.24) 0%, rgba(255,255,255,0) 70%)"
                  : "radial-gradient(ellipse at center, rgba(203,213,225,0.14) 0%, rgba(148,163,184,0) 70%)",
                "--cloud-duration": "30s",
              } as CSSProperties
            }
          />
          <div
            className="animate-weather-cloud-drift absolute right-0 top-1/4 h-72 w-144 rounded-full blur-3xl"
            style={
              {
                background: isDay
                  ? "radial-gradient(ellipse at center, rgba(241,245,249,0.22) 0%, rgba(241,245,249,0) 72%)"
                  : "radial-gradient(ellipse at center, rgba(148,163,184,0.13) 0%, rgba(148,163,184,0) 72%)",
                animationDelay: "-12s",
                "--cloud-duration": "38s",
              } as CSSProperties
            }
          />
          <div
            className="animate-weather-cloud-drift absolute bottom-6 left-1/4 h-60 w-136 rounded-full blur-3xl"
            style={
              {
                background:
                  category === "atmosphere"
                    ? "radial-gradient(ellipse at center, rgba(231,229,228,0.22) 0%, rgba(231,229,228,0) 72%)"
                    : "radial-gradient(ellipse at center, rgba(226,232,240,0.16) 0%, rgba(226,232,240,0) 72%)",
                animationDelay: "-6s",
                "--cloud-duration": "34s",
              } as CSSProperties
            }
          />
        </>
      )}

      {/* 4. Hujan / Badai Petir: rintik hujan animasi halus + kilat tipis untuk badai */}
      {(category === "rain" || category === "thunderstorm") && (
        <>
          <div
            className="absolute inset-x-0 top-0 h-64 blur-3xl opacity-35"
            style={{
              background:
                category === "thunderstorm"
                  ? "radial-gradient(ellipse at top, rgba(168, 85, 247, 0.28) 0%, rgba(15, 23, 42, 0) 70%)"
                  : "radial-gradient(ellipse at top, rgba(34, 211, 238, 0.22) 0%, rgba(15, 23, 42, 0) 70%)",
            }}
          />
          {RAIN_DROPS.map((drop, idx) => (
            <span
              key={idx}
              className="animate-weather-rain absolute top-0 w-px rounded-full bg-linear-to-b from-transparent via-cyan-100/75 to-sky-200/90"
              style={
                {
                  left: `${drop.left}%`,
                  height: `${drop.height}px`,
                  opacity: drop.opacity,
                  animationDelay: drop.delay,
                  "--rain-duration": drop.duration,
                } as CSSProperties
              }
            />
          ))}
          {category === "thunderstorm" && (
            <div className="animate-weather-lightning absolute inset-0 bg-purple-200/80 mix-blend-screen" />
          )}
        </>
      )}

      {/* 5. Salju: serpihan salju lembut melayang */}
      {category === "snow" && (
        <>
          <div
            className="absolute -top-24 left-1/3 h-80 w-128 rounded-full blur-3xl opacity-35"
            style={{
              background: isDay
                ? "radial-gradient(circle, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0) 72%)"
                : "radial-gradient(circle, rgba(186,230,253,0.22) 0%, rgba(186,230,253,0) 72%)",
            }}
          />
          {SNOW_FLAKES.map((flake, idx) => (
            <span
              key={idx}
              className={`animate-weather-snow absolute top-0 rounded-full blur-[0.5px] ${
                isDay ? "bg-white/90 shadow-xs" : "bg-sky-100/85"
              }`}
              style={
                {
                  left: `${flake.left}%`,
                  width: `${flake.size}px`,
                  height: `${flake.size}px`,
                  opacity: flake.opacity,
                  animationDelay: flake.delay,
                  "--snow-duration": flake.duration,
                } as CSSProperties
              }
            />
          ))}
        </>
      )}
    </div>
  );
}
