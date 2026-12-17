# Cuaca Real-Time — Weather Dashboard

Aplikasi web dashboard cuaca real-time yang cepat, responsif (*mobile-first*), dan dilengkapi tema UI dinamis yang berubah mengikuti kondisi cuaca serta waktu (siang/malam) di kota yang dipilih. Dibangun dengan **Next.js (App Router) + TypeScript + Tailwind CSS** dan data dari **OpenWeatherMap API**.

## Fitur Utama

- **Pencarian Kota (*Autocomplete*):** Pencarian nama kota dengan *debounce* 350ms dan navigasi keyboard.
- **Deteksi Lokasi Otomatis (GPS):** Tombol **Lokasi Saya** menggunakan Browser Geolocation API (otomatis kembali ke **Jakarta** jika izin ditolak atau pertama kali dibuka).
- **Cuaca Saat Ini & Waktu Lokal Kota:** Menampilkan suhu aktual, *Feels Like*, suhu min/max hari ini, deskripsi cuaca Bahasa Indonesia, dan jam lokal sesuai zona waktu kota.
- **Grid Metrik Detail:** Kelembapan (`%`), kecepatan & arah angin (`km/jam` atau `mph`), tekanan udara (`hPa`), jarak pandang (`km`), serta waktu Matahari Terbit & Terbenam.
- **Prakiraan Per Jam & Harian:**
  - *Hourly Forecast* (scroll horizontal 24 jam ke depan + peluang hujan).
  - *Daily Forecast* (5 hari pada mode gratis / 7 hari pada mode One Call 3.0) dengan *temperature range bar* proporsional.
- **Tema Dinamis & Glassmorphism:** Gradien latar belakang dan kontras teks menyesuaikan kondisi cuaca (cerah, berawan, hujan, badai petir, salju, kabut) dan siang/malam.
- **Preferensi Tersimpan & Refresh Manual:** Satuan suhu (**°C / °F**) dan kota terakhir tersimpan di `localStorage` tanpa *hydration error*, dilengkapi tombol refresh manual dengan waktu pembaruan terakhir.
- **Keamanan API Key:** Semua panggilan ke OpenWeatherMap melewati Next.js Route Handlers (`/api/weather` dan `/api/geocode`) dengan caching server-side 5 menit.

## Prasyarat

- **Node.js** versi 20 atau lebih baru
- **npm** (bawaan Node.js)
- Akun gratis **OpenWeatherMap** untuk mendapatkan API key

## Cara Mendapatkan API Key OpenWeatherMap (Gratis)

1. Buka [openweathermap.org](https://openweathermap.org/) lalu daftar/masuk ke akun kamu.
2. Masuk ke halaman **API Keys** di [home.openweathermap.org/api_keys](https://home.openweathermap.org/api_keys).
3. Salin API key bawaan (*Default*) atau buat key baru.
   > **Catatan:** API key yang baru dibuat bisa memerlukan waktu hingga **2 jam** untuk aktif di server OpenWeatherMap.

## Setup Lingkungan (`.env.local`)

1. Salin file `.env.example` menjadi `.env.local` di root proyek:
   ```bash
   cp .env.example .env.local
   ```
   *(Di Windows PowerShell: `Copy-Item .env.example .env.local`)*

2. Buka `.env.local` dan isi API key kamu:
   ```env
   OPENWEATHER_API_KEY=masukkan_api_key_kamu_di_sini
   OPENWEATHER_MODE=free
   ```

   - **Penting:** Jangan tambahkan prefix `NEXT_PUBLIC_` agar API key tetap aman di sisi server.
   - `OPENWEATHER_MODE=free` *(default)* menggunakan API 2.5 gratis (tanpa kartu kredit): prakiraan 24 jam per 3 jam & ringkasan harian 5 hari.
   - `OPENWEATHER_MODE=onecall` *(opsional)* menggunakan One Call API 3.0 (perlu aktivasi *One Call by Call*): prakiraan per 1 jam (24 jam) & 7 hari penuh.

## Menjalankan Proyek

1. Install dependensi:
   ```bash
   npm install
   ```

2. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000) di browser.

3. Build produksi & verifikasi:
   ```bash
   npm run build
   npm start
   ```

## Struktur Proyek

```text
src/
├── app/
│   ├── api/
│   │   ├── geocode/route.ts    # Proxy pencarian kota & reverse geocode
│   │   └── weather/route.ts    # Proxy cuaca + caching 5 menit
│   ├── globals.css
│   ├── layout.tsx              # Font Plus Jakarta Sans & metadata SEO
│   └── page.tsx
├── components/                 # Komponen UI dashboard & tema dinamis
├── lib/
│   ├── formatters.ts           # Format suhu, angin, waktu lokal deterministik
│   ├── openweather.ts          # Client, normalizer (free & onecall), error mapper
│   └── weather-theme.ts        # Sistem tema dinamis berbasis kondisi & siang/malam
└── types/
    └── weather.ts              # Kontrak tipe TypeScript
```
