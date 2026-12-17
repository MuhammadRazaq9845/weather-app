import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Cuaca Real-Time — Prakiraan Cuaca & Kondisi Terkini",
  description:
    "Dashboard cuaca real-time yang cepat dan responsif dengan prakiraan per jam, prakiraan harian, deteksi lokasi GPS, serta tema dinamis mengikuti kondisi cuaca dan waktu lokal.",
  keywords: ["cuaca", "prakiraan cuaca", "weather dashboard", "suhu", "OpenWeatherMap"],
  openGraph: {
    title: "Cuaca Real-Time — Prakiraan Cuaca & Kondisi Terkini",
    description:
      "Pantau kondisi cuaca terkini, prakiraan 24 jam, dan prakiraan harian lengkap dengan tema dinamis siang/malam.",
    locale: "id_ID",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
