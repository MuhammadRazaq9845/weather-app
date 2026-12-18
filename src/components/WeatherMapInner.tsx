"use client";

import "leaflet/dist/leaflet.css";

import { useEffect, useRef } from "react";
import L from "leaflet";

export type WeatherMapLayer =
  | "precipitation_new"
  | "clouds_new"
  | "temp_new"
  | "wind_new"
  | "none";

export interface WeatherMapInnerProps {
  lat: number;
  lon: number;
  cityName: string;
  layer: WeatherMapLayer;
  isLightBackground: boolean;
  onPickCoordinates: (lat: number, lon: number) => void;
}

const OSM_BASEMAP_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const BASEMAP_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

function createCityMarkerIcon(): L.DivIcon {
  return L.divIcon({
    className: "weather-map-marker",
    html: `<div style="position:relative;width:18px;height:18px;display:flex;align-items:center;justify-content:center;">
      <span style="position:absolute;inset:-6px;border-radius:9999px;background:rgba(56,189,248,0.35);"></span>
      <span style="width:12px;height:12px;border-radius:9999px;background:#38bdf8;border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.45);"></span>
    </div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

export function WeatherMapInner({
  lat,
  lon,
  cityName,
  layer,
  isLightBackground,
  onPickCoordinates,
}: WeatherMapInnerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const basemapRef = useRef<L.TileLayer | null>(null);
  const overlayRef = useRef<L.TileLayer | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const initialCoordsRef = useRef({ lat, lon });
  const hasMountedCoordsRef = useRef(false);
  const onPickRef = useRef(onPickCoordinates);

  useEffect(() => {
    onPickRef.current = onPickCoordinates;
  }, [onPickCoordinates]);

  // Inisialisasi instance Leaflet sekali saat mount
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const { lat: initLat, lon: initLon } = initialCoordsRef.current;
    const map = L.map(container, {
      center: [initLat, initLon],
      zoom: 10,
      minZoom: 2,
      maxZoom: 16,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    map.on("click", (event: L.LeafletMouseEvent) => {
      const clickedLat = Number(event.latlng.lat.toFixed(4));
      // Normalisasi longitude agar selalu dalam rentang -180..180
      const wrappedLng = ((((event.latlng.lng + 180) % 360) + 360) % 360) - 180;
      const clickedLon = Number(wrappedLng.toFixed(4));
      onPickRef.current(clickedLat, clickedLon);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      basemapRef.current = null;
      overlayRef.current = null;
      markerRef.current = null;
      hasMountedCoordsRef.current = false;
    };
  }, []);

  // Sinkronkan basemap gelap/terang sesuai tema
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (basemapRef.current) {
      map.removeLayer(basemapRef.current);
    }

    const basemap = L.tileLayer(OSM_BASEMAP_URL, {
      attribution: BASEMAP_ATTRIBUTION,
      maxZoom: 19,
      className: isLightBackground ? "" : "weather-basemap-dark",
    });
    basemap.addTo(map);
    basemap.bringToBack();
    basemapRef.current = basemap;
  }, [isLightBackground]);

  // Sinkronkan overlay tile cuaca melalui proxy server /api/map-tile/...
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (overlayRef.current) {
      map.removeLayer(overlayRef.current);
      overlayRef.current = null;
    }

    if (layer === "none") return;

    const overlay = L.tileLayer(`/api/map-tile/${layer}/{z}/{x}/{y}`, {
      opacity: 0.75,
      maxZoom: 16,
      maxNativeZoom: 12,
      attribution: "OpenWeatherMap",
    });
    overlay.addTo(map);
    overlay.bringToFront();
    overlayRef.current = overlay;
  }, [layer]);

  // Sinkronkan marker lokasi aktif & animasi flyTo saat kota berubah
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!markerRef.current) {
      const marker = L.marker([lat, lon], { icon: createCityMarkerIcon() }).addTo(map);
      marker.bindTooltip(cityName, { direction: "top", offset: [0, -10] });
      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng([lat, lon]);
      markerRef.current.setTooltipContent(cityName);
    }

    if (hasMountedCoordsRef.current) {
      const targetZoom = Math.max(map.getZoom(), 10);
      map.flyTo([lat, lon], targetZoom, { duration: 1.0 });
    } else {
      hasMountedCoordsRef.current = true;
    }
  }, [lat, lon, cityName]);

  return (
    <div
      ref={containerRef}
      className="h-72 w-full sm:h-96 cursor-crosshair"
      aria-label={`Peta cuaca interaktif di sekitar ${cityName}`}
    />
  );
}
