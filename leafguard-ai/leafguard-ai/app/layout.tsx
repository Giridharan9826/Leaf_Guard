import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import "./globals.css";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const display = Sora({ subsets: ["latin"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  title: "LeafGuard AI – AI-Powered Plant Disease Detection",
  description:
    "Upload a photo of a plant leaf and get an AI-powered diagnosis with symptoms, causes, treatment and prevention guidance.",
};

export const viewport: Viewport = {
  themeColor: "#030f09",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body className="min-h-screen bg-forest-950 antialiased">{children}</body>
    </html>
  );
}
