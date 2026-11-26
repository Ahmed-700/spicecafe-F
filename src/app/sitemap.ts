import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";
import { getMenu } from "@/lib/menu";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const menu = await getMenu();
  const pages = ["", "/menu", "/deals", "/contact", "/track"].map((p) => ({
    url: `${SITE_URL}${p}`,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.8,
  }));
  const categories = menu.categories.map((c) => ({
    url: `${SITE_URL}/menu/${c.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));
  return [...pages, ...categories];
}
