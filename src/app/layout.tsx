import type { Metadata, Viewport } from "next";
import { Shrikhand, DM_Sans, Open_Sans } from "next/font/google";
import "./globals.css";

const display = Shrikhand({ weight: "400", subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = DM_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap", axes: ["opsz"] });
const brand = Open_Sans({ subsets: ["latin"], variable: "--font-brand", weight: ["600", "700"], display: "swap" });

export const metadata: Metadata = {
  title: "Alumni Meet 2026 · Amrita Bengaluru",
  description: "Your pass for the Amrita Bengaluru Alumni Meet, 19 December 2026.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#C5552A",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${brand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
