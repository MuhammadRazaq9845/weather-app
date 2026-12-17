export type TemperatureUnit = "metric" | "imperial";

export type WeatherMode = "free" | "onecall";

export interface GeoLocation {
  name: string;
  localName?: string;
  state?: string;
  country: string;
  lat: number;
  lon: number;
}

export interface HourlyPoint {
  dt: number; // Unix timestamp (seconds)
  temp: number;
  conditionId: number;
  description: string;
  icon: string;
  isDay: boolean;
  pop: number; // 0..100 (persentase peluang hujan)
}

export interface DailyPoint {
  dt: number; // Unix timestamp (seconds)
  tempMin: number;
  tempMax: number;
  conditionId: number;
  description: string;
  icon: string;
  pop: number; // 0..100
}

export type AqiScore = 1 | 2 | 3 | 4 | 5;

export interface AirQualityData {
  aqi: AqiScore; // 1 = Baik, 2 = Cukup, 3 = Sedang, 4 = Buruk, 5 = Sangat Buruk
  pm2_5: number; // µg/m³
  pm10: number; // µg/m³
  o3?: number;
  no2?: number;
}

export interface NormalizedWeatherResponse {
  mode: WeatherMode;
  unit: TemperatureUnit;
  location: {
    name: string;
    state?: string;
    country: string;
    lat: number;
    lon: number;
    timezoneOffset: number; // detik dari UTC
  };
  current: {
    dt: number;
    temp: number;
    feelsLike: number;
    tempMin: number;
    tempMax: number;
    humidity: number;
    pressure: number;
    visibility: number; // meter
    windSpeed: number;
    windDeg: number;
    sunrise: number;
    sunset: number;
    conditionId: number;
    main: string;
    description: string;
    icon: string;
    isDay: boolean;
  };
  hourly: HourlyPoint[];
  daily: DailyPoint[];
  airQuality?: AirQualityData | null;
  fetchedAt: number;
}

/** Kode error terstruktur yang dikembalikan oleh route handler `/api/*`. */
export type ApiErrorCode =
  | "MISSING_API_KEY"
  | "INVALID_API_KEY"
  | "CITY_NOT_FOUND"
  | "RATE_LIMITED"
  | "BAD_REQUEST"
  | "UPSTREAM_ERROR"
  | "NETWORK_ERROR";

export interface ApiErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
  };
}

/** Respons `GET /api/geocode?q=...` (daftar kosong jika tidak ada hasil). */
export interface GeocodeSearchResponse {
  results: GeoLocation[];
}

/** Respons `GET /api/geocode?lat=...&lon=...`. */
export interface ReverseGeocodeResponse {
  location: GeoLocation;
}
