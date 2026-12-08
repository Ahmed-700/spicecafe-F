import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Spices Cafe",
    short_name: "Spices Cafe",
    description: "Order from Spices Cafe: Dine-in, Take Away & Delivery.",
    start_url: "/",
    display: "standalone",
    background_color: "#111317",
    theme_color: "#111317",
    icons: [
      // the cafe's logo (src/app/icon.png, apple-icon.png; made from assets/brand/7-spices-cafe-final-logo)
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
