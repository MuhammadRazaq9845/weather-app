import type { NextRequest } from "next/server";

import {
  OpenWeatherError,
  WEATHER_REVALIDATE_SECONDS,
  getWeather,
  parseCoordinates,
  successHeaders,
  toErrorResponse,
} from "@/lib/openweather";
import type { NormalizedWeatherResponse, TemperatureUnit } from "@/types/weather";

function parseUnit(raw: string | null): TemperatureUnit {
  if (raw === null || raw.trim() === "") return "metric";
  if (raw === "metric" || raw === "imperial") return raw;
  throw new OpenWeatherError("BAD_REQUEST", "Parameter `units` harus `metric` atau `imperial`.");
}

/**
 * GET /api/weather?lat=<lat>&lon=<lon>&units=metric|imperial
 * Mengembalikan `NormalizedWeatherResponse` (identik untuk mode `free` & `onecall`).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  try {
    const { lat, lon } = parseCoordinates(searchParams);
    const unit = parseUnit(searchParams.get("units"));

    const body: NormalizedWeatherResponse = await getWeather({ lat, lon, unit });
    return Response.json(body, { headers: successHeaders(WEATHER_REVALIDATE_SECONDS) });
  } catch (error) {
    return toErrorResponse(error);
  }
}
