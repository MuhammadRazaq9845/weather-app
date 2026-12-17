import type { NextRequest } from "next/server";

import {
  GEOCODE_REVALIDATE_SECONDS,
  OpenWeatherError,
  parseCoordinates,
  reverseGeocode,
  searchCities,
  successHeaders,
  toErrorResponse,
} from "@/lib/openweather";
import type { GeocodeSearchResponse, ReverseGeocodeResponse } from "@/types/weather";

const MIN_QUERY_LENGTH = 2;
const MAX_QUERY_LENGTH = 100;
const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 10;

function parseLimit(raw: string | null): number {
  if (raw === null || raw.trim() === "") return DEFAULT_LIMIT;
  const limit = Number(raw);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw new OpenWeatherError("BAD_REQUEST", `Parameter \`limit\` harus bilangan bulat 1–${MAX_LIMIT}.`);
  }
  return limit;
}

/**
 * GET /api/geocode?q=<kota>[&limit=5]  → pencarian kota (autocomplete)
 * GET /api/geocode?lat=<lat>&lon=<lon> → reverse geocode koordinat
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  try {
    const query = searchParams.get("q");

    if (query !== null) {
      const q = query.trim().replace(/\s+/g, " ");
      if (q.length < MIN_QUERY_LENGTH || q.length > MAX_QUERY_LENGTH) {
        throw new OpenWeatherError(
          "BAD_REQUEST",
          `Parameter \`q\` harus terdiri dari ${MIN_QUERY_LENGTH}–${MAX_QUERY_LENGTH} karakter.`,
        );
      }

      const results = await searchCities(q, parseLimit(searchParams.get("limit")));
      // Hasil kosong bukan error untuk autocomplete — UI menampilkan "kota tidak ditemukan".
      const body: GeocodeSearchResponse = { results };
      return Response.json(body, { headers: successHeaders(GEOCODE_REVALIDATE_SECONDS) });
    }

    if (searchParams.has("lat") || searchParams.has("lon")) {
      const { lat, lon } = parseCoordinates(searchParams);
      const location = await reverseGeocode(lat, lon);
      if (!location) throw new OpenWeatherError("CITY_NOT_FOUND", "Tidak ada kota yang ditemukan di koordinat tersebut.");

      const body: ReverseGeocodeResponse = { location };
      return Response.json(body, { headers: successHeaders(GEOCODE_REVALIDATE_SECONDS) });
    }

    throw new OpenWeatherError(
      "BAD_REQUEST",
      "Sertakan parameter `q` (nama kota) atau `lat` & `lon` (koordinat).",
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}
