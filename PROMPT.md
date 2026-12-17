# Blueprint Proyek: Real-Time Weather Dashboard

Dokumen ini adalah spesifikasi teknis dan panduan eksekusi bertahap untuk membangun **Real-Time Weather Web App** menggunakan **Next.js (App Router) + TypeScript + Tailwind CSS** dengan sumber data **OpenWeatherMap API**.

---

## 1. Tujuan & Ringkasan Fitur

Membangun aplikasi web cuaca real-time yang cepat, responsif (*mobile-first*), dan memiliki tampilan visual dinamis mengikuti kondisi cuaca serta waktu (siang/malam) di lokasi yang sedang dilihat.

### Fitur Utama
1. **Pencarian Kota & Deteksi Lokasi Otomatis (GPS):**
   - Pencarian kota dengan *autocomplete* (*debounced* 350ms) menampilkan nama kota, provinsi/negara bagian, dan kode negara.
   - Tombol **Lokasi Saya** menggunakan Browser Geolocation API (`navigator.geolocation`) untuk memuat cuaca berdasarkan koordinat pengguna.
   - Kota default otomatis (**Jakarta**) saat pertama kali dibuka atau jika izin GPS ditolak.
2. **Info Cuaca Saat Ini (*Current Weather*):**
   - Suhu aktual, *Feels Like* (terasa seperti), deskripsi kondisi cuaca (Bahasa Indonesia), suhu min/max hari ini, dan **waktu lokal kota yang dipilih**.
   - Grid metrik detail: Kelembapan (`%`), Kecepatan & arah angin (`km/jam` atau `mph`), Tekanan udara (`hPa`), Jarak pandang (`km`), serta waktu Matahari Terbit (*Sunrise*) & Terbenam (*Sunset*).
   - Toggle satuan suhu **°C / °F** (tersimpan di `localStorage` bersama kota terakhir yang dilihat).
3. **Prakiraan Per Jam (*Hourly*) & Harian (*Daily Forecast*):**
   - **Hourly Forecast:** Deretan kartu *horizontal scroll* untuk 24 jam ke depan menampilkan jam lokal, ikon cuaca, suhu, dan peluang hujan (`%`).
   - **Daily Forecast:** Daftar prakiraan harian menampilkan nama hari, ikon dominan, peluang hujan, suhu minimum/maksimum, dan *visual temperature range bar* proporsional.
4. **Tema UI Dinamis (*Dynamic Weather Theme*):**
   - Latar belakang (*gradient*) dan nuansa antarmuka berubah mulus (`transition-colors duration-700`) berdasarkan kode kondisi cuaca (`weather[0].id`) serta status siang/malam di lokasi tersebut.
   - Desain kartu modern bergaya *glassmorphism* dengan kontras teks tinggi agar tetap nyaman dibaca di semua tema.

---

## 2. Keputusan Arsitektur & Guardrails Penting

Agent eksekutor **WAJIB** mematuhi aturan arsitektur berikut:

### A. Keamanan API Key (Server-Side Proxy)
- Semua pemanggilan ke OpenWeatherMap **wajib** melalui Next.js Route Handlers (`/api/weather` dan `/api/geocode`).
- Variabel `OPENWEATHER_API_KEY` disimpan di `.env.local` **tanpa** prefix `NEXT_PUBLIC_` agar tidak pernah terekspos ke browser/client bundle.

### B. Penanganan Tier OpenWeatherMap (Anti-Error 401)
OpenWeatherMap memiliki dua jalur API untuk prakiraan cuaca:
- **Mode Default (`OPENWEATHER_MODE=free`):** Menggunakan API 2.5 gratis tanpa syarat kartu kredit:
  - Current Weather: `https://api.openweathermap.org/data/2.5/weather`
  - 5-Day / 3-Hour Forecast: `https://api.openweathermap.org/data/2.5/forecast`
  - Geocoding: `https://api.openweathermap.org/geo/1.0/direct` & `/geo/1.0/reverse`
  - Pada mode ini, `hourly` mengambil 8 slot pertama (24 jam per 3 jam) dan `daily` mengagregasi blok 3 jam menjadi ringkasan **5 hari** (min temp, max temp, max `pop`, dan ikon siang hari yang dominan).
- **Mode Opsional (`OPENWEATHER_MODE=onecall`):** Menggunakan `https://api.openweathermap.org/data/3.0/onecall` (memerlukan aktivasi One Call 3.0) untuk prakiraan **per 1 jam (24 jam)** dan **7 hari penuh**.
- **Kontrak Tunggal:** Kedua mode wajib dinormalisasi ke satu interface `NormalizedWeatherResponse` di `src/lib/openweather.ts` agar komponen UI bekerja identik di kedua mode.

### C. Caching & Rate Limit
- Terapkan caching server-side Next.js (`fetch(url, { next: { revalidate: 300 } })` — 5 menit) pada endpoint cuaca untuk menghindari batas *rate limit* free tier (60 request/menit) dan mempercepat respon.
- Gunakan `lang=id` saat meminta data ke OpenWeatherMap agar deskripsi cuaca otomatis berbahasa Indonesia.

### D. Penanganan Error Ramah Pengguna
- Jika `OPENWEATHER_API_KEY` kosong atau OpenWeatherMap mengembalikan `401 Unauthorized`, route handler harus mengembalikan JSON error terstruktur (`code: "MISSING_API_KEY"` atau `"INVALID_API_KEY"`) sehingga UI menampilkan instruksi jelas cara mengisi `.env.local`, bukan crash atau layar kosong.
- Tangani juga error: kota tidak ditemukan (`CITY_NOT_FOUND`), rate limit (`RATE_LIMITED`), koneksi terputus, dan izin GPS ditolak.

---

## 3. Tech Stack & Dependencies

- **Framework:** Next.js (App Router, TypeScript strict mode)
- **Styling:** Tailwind CSS
- **Ikon:** `lucide-react`
- **State Management:** React hooks (`useState`, `useEffect`, `useCallback`) — tidak perlu library state eksternal berat.
- **Font:** `Inter` atau `Plus Jakarta Sans` via `next/font/google`.

---

## 4. Struktur Folder Target

```text
.
├── .env.example
├── .env.local                    # Tidak di-commit ke git (.gitignore)
├── README.md
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── geocode/
    │   │   │   └── route.ts      # GET ?q=<kota> atau ?lat=<lat>&lon=<lon>
    │   │   └── weather/
    │   │       └── route.ts      # GET ?lat=<lat>&lon=<lon>&units=metric|imperial
    │   ├── globals.css
    │   ├── layout.tsx
    │   └── page.tsx
    ├── components/
    │   ├── WeatherDashboard.tsx  # Container utama (client component)
    │   ├── SearchBar.tsx         # Input autocomplete + tombol GPS + toggle °C/°F
    │   ├── CurrentWeatherCard.tsx# Hero card suhu utama & waktu lokal
    │   ├── WeatherMetricsGrid.tsx# Grid 6 metrik (kelembapan, angin, tekanan, visibilitas, sunrise, sunset)
    │   ├── HourlyForecast.tsx    # Scroll horizontal prakiraan per jam / 3 jam
    │   ├── DailyForecast.tsx     # Daftar prakiraan 5/7 hari + range bar suhu
    │   ├── WeatherIcon.tsx       # Pemetaan kondisi cuaca -> ikon Lucide berwarna
    │   ├── WeatherSkeleton.tsx   # Loading skeleton state
    │   └── ErrorBanner.tsx       # Tampilan error informatif + tombol coba lagi
    ├── lib/
    │   ├── openweather.ts        # Fetcher, error mapper, normalizer (free 2.5 & onecall 3.0)
    │   ├── weather-theme.ts      # Pemetaan conditionId + isDay -> Tailwind gradient & tone
    │   └── formatters.ts         # Format suhu, angin, jam lokal sesuai timezoneOffset kota
    └── types/
        └── weather.ts            # Kontrak TypeScript (NormalizedWeatherResponse, GeoLocation, dll.)
```

---

## 5. Kontrak Data (`src/types/weather.ts`)

```ts
export type TemperatureUnit = "metric" | "imperial";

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

export interface NormalizedWeatherResponse {
  mode: "free" | "onecall";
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
  fetchedAt: number;
}
```

---

## 6. Spesifikasi Sistem Tema Dinamis (`src/lib/weather-theme.ts`)

Buat fungsi `getWeatherTheme(conditionId: number, isDay: boolean)` yang mengembalikan class Tailwind untuk background gradien, warna teks utama, warna teks sekunder, serta gaya kartu:

| Kondisi | Kode OpenWeather | Siang (`isDay: true`) | Malam (`isDay: false`) |
| :--- | :--- | :--- | :--- |
| **Cerah** | `800` | Gradien sky-400 → blue-600 → indigo-700 | Gradien slate-950 → indigo-950 → slate-900 |
| **Sebagian / Berawan** | `801–804` | Gradien sky-500 → slate-500 → slate-700 | Gradien slate-900 → slate-800 → zinc-900 |
| **Gerimis / Hujan** | `300–531` | Gradien slate-700 → cyan-900 → slate-900 | Gradien slate-950 → cyan-950 → zinc-950 |
| **Badai Petir** | `200–232` | Gradien slate-800 → purple-950 → zinc-950 | Gradien zinc-950 → purple-950 → slate-950 |
| **Salju** | `600–622` | Gradien sky-200 → blue-300 → slate-400 *(teks gelap)* | Gradien slate-800 → sky-950 → slate-950 |
| **Kabut / Asap / Debu** | `701–781` | Gradien stone-500 → slate-600 → zinc-700 | Gradien zinc-900 → stone-900 → slate-950 |

---

## 7. Rencana Eksekusi Bertahap (Untuk Agent VS Code)

Jalankan secara berurutan dari **Fase 1** hingga **Fase 4**. Pastikan tidak ada error TypeScript di akhir setiap fase.

### Fase 1 — Setup Proyek & Fondasi
- Inisialisasi proyek Next.js (App Router, TypeScript, Tailwind CSS, `src/` directory) di direktori saat ini jika belum ada.
- Install `lucide-react`.
- Buat `.env.example` dengan `OPENWEATHER_API_KEY=` dan `OPENWEATHER_MODE=free`.
- Buat `src/types/weather.ts`, `src/lib/formatters.ts`, dan `src/lib/weather-theme.ts`.
- **Verifikasi:** `npx tsc --noEmit` lulus tanpa error.

### Fase 2 — Backend API Proxy & Normalizer
- Implementasikan `src/lib/openweather.ts` lengkap dengan dukungan `free` (API 2.5 + agregasi 5 hari dari interval 3 jam) dan `onecall` (API 3.0), caching 5 menit, serta error mapping yang jelas (`MISSING_API_KEY`, `INVALID_API_KEY`, `RATE_LIMITED`, `UPSTREAM_ERROR`).
- Buat `src/app/api/geocode/route.ts` (mendukung pencarian nama kota `?q=...` dan reverse geocode `?lat=...&lon=...`).
- Buat `src/app/api/weather/route.ts` (menerima `?lat=...&lon=...&units=...`, validasi parameter, dan kembalikan `NormalizedWeatherResponse`).
- **Verifikasi:** `npx tsc --noEmit` lulus tanpa error.

### Fase 3 — Komponen UI & Tema Dinamis
- Buat seluruh komponen UI di `src/components/`:
  - `WeatherIcon.tsx`, `SearchBar.tsx`, `CurrentWeatherCard.tsx`, `WeatherMetricsGrid.tsx`, `HourlyForecast.tsx`, `DailyForecast.tsx`, `WeatherSkeleton.tsx`, `ErrorBanner.tsx`, dan `WeatherDashboard.tsx`.
- Sambungkan `WeatherDashboard` ke `src/app/page.tsx` dan rapikan `src/app/layout.tsx` (metadata SEO Bahasa Indonesia + Google Font `Plus Jakarta Sans`).
- Pastikan semua tampilan responsif dari layar HP (`360px`) hingga desktop (`1440px`) dan transisi tema berjalan halus.
- **Verifikasi:** `npm run lint` dan `npx tsc --noEmit` lulus.

### Fase 4 — Verifikasi Akhir & Dokumentasi
- Tambahkan tombol refresh manual (dengan timestamp "Diperbarui pukul HH:mm") dan pastikan penyimpanan `localStorage` untuk unit & kota terakhir aman dari *hydration mismatch*.
- Buat `README.md` singkat dalam Bahasa Indonesia yang menjelaskan cara mendapatkan API key gratis di OpenWeatherMap, mengisi `.env.local`, dan menjalankan `npm run dev`.
- **Verifikasi:** Jalankan `npm run build` dan pastikan build produksi sukses 100% tanpa error.

---

## 8. Prompt Eksekusi Siap Pakai (Copy-Paste ke Agent VS Code)

Kamu bisa mengirim prompt di bawah ini satu per satu ke agent di VS Code agar hasilnya rapi dan mudah dicek per tahap:

### Prompt Fase 1
> Baca file `PROMPT.md` di root proyek ini dengan saksama. Kita akan membangun proyek ini secara bertahap. Mulai kerjakan **Fase 1 (Setup Proyek & Fondasi)** saja dulu: inisialisasi Next.js App Router (TypeScript + Tailwind CSS + `src/`), install `lucide-react`, buat `.env.example`, serta buat `src/types/weather.ts`, `src/lib/formatters.ts`, dan `src/lib/weather-theme.ts` sesuai spesifikasi di `PROMPT.md`. Setelah selesai, jalankan `npx tsc --noEmit` untuk verifikasi dan laporkan hasilnya.

### Prompt Fase 2
> Lanjutkan ke **Fase 2 (Backend API Proxy & Normalizer)** sesuai `PROMPT.md`. Implementasikan `src/lib/openweather.ts` (mendukung mode `free` API 2.5 sebagai default dengan agregasi harian 5 hari, serta mode opsional `onecall` 3.0), lalu buat `src/app/api/geocode/route.ts` dan `src/app/api/weather/route.ts` lengkap dengan caching 5 menit dan error handling terstruktur (`MISSING_API_KEY`, `INVALID_API_KEY`, `RATE_LIMITED`). Verifikasi dengan `npx tsc --noEmit`.

### Prompt Fase 3
> Lanjutkan ke **Fase 3 (Komponen UI & Tema Dinamis)** sesuai `PROMPT.md`. Bangun semua komponen di `src/components/` (`WeatherIcon`, `SearchBar`, `CurrentWeatherCard`, `WeatherMetricsGrid`, `HourlyForecast`, `DailyForecast`, `WeatherSkeleton`, `ErrorBanner`, `WeatherDashboard`), integrasikan ke `src/app/page.tsx` dan `src/app/layout.tsx`. Pastikan desain modern bergaya glassmorphism, tema dinamis siang/malam & kondisi cuaca bekerja mulus, waktu lokal sesuai kota yang dipilih, dan responsif di mobile maupun desktop. Verifikasi dengan `npx tsc --noEmit` dan `npm run lint`.

### Prompt Fase 4
> Lanjutkan ke **Fase 4 (Verifikasi Akhir & Dokumentasi)** sesuai `PROMPT.md`. Pastikan penyimpanan `localStorage` (unit °C/°F dan kota terakhir) bebas hydration error, tambahkan tombol refresh manual + waktu pembaruan terakhir, tulis `README.md` berbahasa Indonesia yang menjelaskan setup API key OpenWeatherMap & cara jalanin proyek, lalu jalankan `npm run build` hingga sukses tanpa error.
