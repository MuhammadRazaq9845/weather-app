"use client";

import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSun,
  Moon,
  Snowflake,
  Sun,
} from "lucide-react";

interface WeatherIconProps {
  conditionId: number;
  isDay?: boolean;
  size?: number;
  strokeWidth?: number;
  isLightBackground?: boolean;
  className?: string;
}

/**
 * Memetakan kode kondisi OpenWeatherMap (`weather[0].id`) + siang/malam
 * menjadi ikon Lucide berwarna dengan kontras yang terjaga.
 */
export function WeatherIcon({
  conditionId,
  isDay = true,
  size = 24,
  strokeWidth = 1.8,
  isLightBackground = false,
  className = "",
}: WeatherIconProps) {
  const shared = { size, strokeWidth, "aria-hidden": true as const };

  // Badai petir (200–232)
  if (conditionId >= 200 && conditionId <= 232) {
    return (
      <CloudLightning
        {...shared}
        className={`${isLightBackground ? "text-amber-600" : "text-amber-300"} ${className}`}
      />
    );
  }

  // Gerimis (300–321)
  if (conditionId >= 300 && conditionId <= 321) {
    return (
      <CloudDrizzle
        {...shared}
        className={`${isLightBackground ? "text-sky-600" : "text-sky-300"} ${className}`}
      />
    );
  }

  // Hujan (500–531)
  if (conditionId >= 500 && conditionId <= 531) {
    return (
      <CloudRain
        {...shared}
        className={`${isLightBackground ? "text-cyan-700" : "text-cyan-300"} ${className}`}
      />
    );
  }

  // Salju (600–622)
  if (conditionId >= 600 && conditionId <= 622) {
    return (
      <Snowflake
        {...shared}
        className={`${isLightBackground ? "text-sky-700" : "text-sky-100"} ${className}`}
      />
    );
  }

  // Kabut / asap / debu (701–781)
  if (conditionId >= 701 && conditionId <= 781) {
    return (
      <CloudFog
        {...shared}
        className={`${isLightBackground ? "text-slate-600" : "text-stone-200"} ${className}`}
      />
    );
  }

  // Cerah (800)
  if (conditionId === 800) {
    return isDay ? (
      <Sun
        {...shared}
        className={`${isLightBackground ? "text-amber-500" : "text-amber-300"} ${className}`}
      />
    ) : (
      <Moon
        {...shared}
        className={`${isLightBackground ? "text-indigo-700" : "text-indigo-200"} ${className}`}
      />
    );
  }

  // Sebagian berawan (801–802)
  if (conditionId === 801 || conditionId === 802) {
    return isDay ? (
      <CloudSun
        {...shared}
        className={`${isLightBackground ? "text-amber-600" : "text-amber-200"} ${className}`}
      />
    ) : (
      <CloudMoon
        {...shared}
        className={`${isLightBackground ? "text-indigo-700" : "text-slate-200"} ${className}`}
      />
    );
  }

  // Berawan / mendung (803–804) & fallback
  return (
    <Cloud
      {...shared}
      className={`${isLightBackground ? "text-slate-600" : "text-slate-200"} ${className}`}
    />
  );
}
