import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";
import { getMenu, getMenuLastUpdated, getSettings } from "@/lib/menu";

/** The newest of the given dates (ignores missing or invalid ones). */
function newest(...dates: (Date | string | null | undefined)[]): Date | undefined {
  const times = dates
    .filter((d): d is Date | string => Boolean(d))
    .map((d) => new Date(d).getTime())
    .filter((t) => Number.isFinite(t));
  return times.length ? new Date(Math.max(...times)) : undefined;
}

// Public pages only: never /admin, /api, /cart or order pages.
// "lastmod" is the newest of: the site's last deploy (wording, titles, design),
// the last menu change (dishes, prices, categories) and, for pages that show the
// cafe's details, the last Cafe Settings change (address, phones, hours).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [menu, menuUpdated, settings] = await Promise.all([getMenu(), getMenuLastUpdated(), getSettings()]);
  const built = process.env.SITE_BUILT_AT;
  const menuDate = newest(built, menuUpdated);
  const allDate = newest(built, menuUpdated, settings.updated_at);
  const settingsDate = newest(built, settings.updated_at);
  const entry = (path: string, priority: number, lastModified: Date | undefined): MetadataRoute.Sitemap[number] => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "weekly",
    priority,
    ...(lastModified ? { lastModified } : {}),
  });
  return [
    entry("", 1, allDate),
    entry("/menu", 0.9, menuDate),
    entry("/deals", 0.8, menuDate),
    entry("/contact", 0.7, settingsDate),
    ...menu.categories.map((c) => entry(`/menu/${c.slug}`, 0.7, menuDate)),
  ];
}
