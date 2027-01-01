import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import MotionProvider from "@/components/MotionProvider";
import PwaServiceWorkerRegister from "@/components/PwaServiceWorkerRegister";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#176B45",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "مصحف ممكن — Momken Quran",
  description:
    "Arabic-first reader for the Hafs Madinah Mushaf, powered by the QVP vector engine and verified v0.9.0 page data.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "مصحف ممكن",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/pwa-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "مصحف ممكن — Momken Quran",
    description:
      "Arabic-first reader for the Hafs Madinah Mushaf, powered by the QVP vector engine and verified v0.9.0 page data.",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className="h-full">
      <body className="h-full antialiased selection:bg-emerald-700/20">
        <MotionProvider>
          {children}
          <PwaServiceWorkerRegister />
        </MotionProvider>
      </body>
    </html>
  );
}
