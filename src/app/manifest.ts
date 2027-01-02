import type { MetadataRoute } from "next";
import { PRODUCTION_SITE_URL } from "@/lib/env";
import { THEME_COLOR } from "@/lib/theme";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Spices Cafe",
    short_name: "Spices Cafe",
    description: "Order from Spices Cafe: Dine-in, Take Away & Delivery.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    // lets the website ask the browser "is this app already installed?" (src/lib/install.ts)
    related_applications: [{ platform: "webapp", url: `${PRODUCTION_SITE_URL}/manifest.webmanifest` }],
    // the site opens in light mode by default
    background_color: THEME_COLOR.light,
    theme_color: THEME_COLOR.light,
    icons: [
      // the cafe's logo on cream (made by scripts/gen-app-icons.mjs)
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
