import type { Metadata, Viewport } from "next";
import { Inter, Outfit, Plus_Jakarta_Sans } from "next/font/google";
import { SITE_URL } from "@/lib/env";
import "./globals.css";

// Fonts from the Stitch design, self-hosted at build time by next/font.
const outfit = Outfit({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-outfit", display: "swap" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Spices Cafe · Premium Dining Experience | Abdul Hakim",
    template: "%s · Spices Cafe",
  },
  description:
    "Order burgers, pizzas, shawarma, wings, pasta and family deals from Spices Cafe, Abdul Hakim Road. Dine-in, Take Away & Delivery. Order on WhatsApp.",
  applicationName: "Spices Cafe",
  openGraph: {
    type: "website",
    siteName: "Spices Cafe",
    locale: "en_PK",
  },
};

export const viewport: Viewport = {
  themeColor: "#111317",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${outfit.variable} ${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
