import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "مصحف ممكن — Momken Quran",
  description:
    "Arabic-first reader for the Hafs Madinah Mushaf, powered by the QVP vector engine and verified v0.9.0 page data.",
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
        {children}
      </body>
    </html>
  );
}
