import type { MetadataRoute } from "next";
import { IS_PREVIEW_DEPLOY, SITE_URL } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  // Vercel preview / branch deployments: keep Google out completely.
  if (IS_PREVIEW_DEPLOY) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/cart"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
