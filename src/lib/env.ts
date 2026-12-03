// Public (browser-safe) Supabase settings. Accepts the new "publishable" key
// name or the legacy "anon" key name.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** The one public address of the website. */
export const PRODUCTION_SITE_URL = "https://www.spices.cafe";

/** Vercel tells the build which kind of deployment this is (unset when running locally). */
export const VERCEL_ENV = process.env.VERCEL_ENV;
/** A Vercel preview / branch deployment: must never be indexed by Google. */
export const IS_PREVIEW_DEPLOY = Boolean(VERCEL_ENV) && VERCEL_ENV !== "production";

/**
 * Base for every absolute URL the site outputs (canonical tags, sitemap,
 * robots.txt, structured data, link previews).
 * - Live site: NEXT_PUBLIC_SITE_URL, but never a *.vercel.app address; if it's
 *   missing or points at Vercel, the real domain is used instead.
 * - Locally: NEXT_PUBLIC_SITE_URL or http://localhost:3000.
 * Never derived from VERCEL_URL (that's the per-deployment Vercel address).
 */
function resolveSiteUrl() {
  const fromEnv = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  if (VERCEL_ENV === "production") {
    try {
      if (fromEnv && !new URL(fromEnv).hostname.endsWith(".vercel.app")) return fromEnv;
    } catch {
      /* invalid value: use the real domain */
    }
    return PRODUCTION_SITE_URL;
  }
  return fromEnv || "http://localhost:3000";
}
export const SITE_URL = resolveSiteUrl();

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
}
