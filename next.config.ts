import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabase = (() => {
  try {
    return supabaseUrl ? new URL(supabaseUrl) : null;
  } catch {
    return null;
  }
})();
const supabaseOrigin = supabase?.origin ?? "";
const supabaseWs = supabaseOrigin.replace(/^http/, "ws");

const isDev = process.env.NODE_ENV !== "production";

// Content Security Policy. Next.js injects inline bootstrap scripts, so
// 'unsafe-inline' is needed for scripts unless every page is rendered with a nonce.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${supabaseOrigin ? ` ${supabaseOrigin}` : ""}`,
  "font-src 'self' data:",
  `connect-src 'self'${supabaseOrigin ? ` ${supabaseOrigin} ${supabaseWs}` : ""}`,
  "manifest-src 'self'",
  "worker-src 'self'",
  "frame-src https://www.google.com https://maps.google.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  // don't advertise the framework in an "X-Powered-By" header
  poweredByHeader: false,
  // when this version of the site was built (sitemap "lastmod": tells Google the pages changed)
  env: { SITE_BUILT_AT: new Date().toISOString() },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: supabase
      ? [
          {
            protocol: supabase.protocol.replace(":", "") as "http" | "https",
            hostname: supabase.hostname,
            port: supabase.port,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
  },
  // the printable menu (/menu.pdf) reads its fonts from assets/fonts at runtime
  outputFileTracingIncludes: {
    "/menu.pdf": ["./assets/fonts/**/*", "./assets/brand/7-spices-cafe-final-logo/*.png"],
    "/opengraph-image": ["./public/brand/spices-cafe-logo.png"],
  },
  experimental: {
    serverActions: { bodySizeLimit: "6mb" }, // photo uploads (max 5 MB + form overhead)
  },
  // Online checkout and order tracking were removed (orders go through WhatsApp now).
  // Send old links to the menu instead of showing "page not found".
  async redirects() {
    return [
      // The old Vercel address served a full duplicate of the site. Send every
      // page on that exact host to the real domain (same path, permanent).
      // /api/ is left alone so the daily Supabase keep-alive (Vercel Cron) keeps
      // working; it refuses outside visitors anyway. Preview URLs, localhost and
      // www.spices.cafe never match because the host must be exactly this one.
      {
        source: "/:path((?!api(?:/|$)).*)",
        has: [{ type: "host", value: "spicecafe.vercel.app" }],
        destination: "https://www.spices.cafe/:path",
        permanent: true,
      },
      { source: "/checkout", destination: "/menu", permanent: false },
      { source: "/track", destination: "/menu", permanent: false },
      { source: "/order/:path*", destination: "/menu", permanent: false },
      { source: "/admin/orders/:path*", destination: "/admin/menu", permanent: false },
      { source: "/admin/users", destination: "/admin/menu", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // the service worker: browsers must always check for a new one
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
      },
    ];
  },
};

export default nextConfig;
