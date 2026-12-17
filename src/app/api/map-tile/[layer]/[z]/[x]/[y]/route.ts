import type { NextRequest } from "next/server";

const ALLOWED_LAYERS = new Set([
  "precipitation_new",
  "clouds_new",
  "temp_new",
  "wind_new",
]);

const MAX_ZOOM = 18;
const TILE_REVALIDATE_SECONDS = 600;
const REQUEST_TIMEOUT_MS = 10_000;

interface TileRouteParams {
  layer: string;
  z: string;
  x: string;
  y: string;
}

function parseTileInt(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const num = Number(raw);
  return Number.isSafeInteger(num) ? num : null;
}

/**
 * GET /api/map-tile/[layer]/[z]/[x]/[y]
 * Proxy tile PNG OpenWeatherMap di sisi server agar OPENWEATHER_API_KEY tidak terekspos ke browser.
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<TileRouteParams> },
) {
  const { layer, z: rawZ, x: rawX, y: rawY } = await context.params;

  if (!ALLOWED_LAYERS.has(layer)) {
    return Response.json(
      {
        error: {
          code: "BAD_REQUEST",
          message:
            "Layer peta tidak valid. Gunakan precipitation_new, clouds_new, temp_new, atau wind_new.",
        },
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const z = parseTileInt(rawZ);
  const x = parseTileInt(rawX);
  const y = parseTileInt(rawY);

  if (z === null || x === null || y === null || z < 0 || z > MAX_ZOOM) {
    return Response.json(
      { error: { code: "BAD_REQUEST", message: "Koordinat tile (z/x/y) tidak valid." } },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const maxCoord = 1 << z;
  if (x < 0 || x >= maxCoord || y < 0 || y >= maxCoord) {
    return Response.json(
      { error: { code: "BAD_REQUEST", message: "Koordinat tile di luar jangkauan zoom." } },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const apiKey = process.env.OPENWEATHER_API_KEY?.trim();
  if (!apiKey) {
    return Response.json(
      { error: { code: "MISSING_API_KEY", message: "OPENWEATHER_API_KEY belum diatur di server." } },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  const upstreamUrl = `https://tile.openweathermap.org/map/${layer}/${z}/${x}/${y}.png?appid=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(upstreamUrl, {
      next: { revalidate: TILE_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!res.ok) {
      return new Response(null, {
        status: res.status === 401 ? 401 : 502,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const buffer = await res.arrayBuffer();
    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": `public, max-age=${TILE_REVALIDATE_SECONDS}`,
      },
    });
  } catch {
    return new Response(null, {
      status: 504,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
