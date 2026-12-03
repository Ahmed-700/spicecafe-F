import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";
import { getMenu, getMenuLastUpdated } from "@/lib/menu";

// Public pages only: never /admin, /api, /cart or order pages.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [menu, lastModified] = await Promise.all([getMenu(), getMenuLastUpdated()]);
  const when = lastModified ? { lastModified } : {};
  const pages = [
    { path: "", priority: 1 },
    { path: "/menu", priority: 0.9 },
    { path: "/deals", priority: 0.8 },
    { path: "/contact", priority: 0.7 },
  ].map((p) => ({ url: `${SITE_URL}${p.path}`, changeFrequency: "weekly" as const, priority: p.priority, ...(p.path === "/contact" ? {} : when) }));
  const categories = menu.categories.map((c) => ({
    url: `${SITE_URL}/menu/${c.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.7,
    ...when,
  }));
  return [...pages, ...categories];
}
