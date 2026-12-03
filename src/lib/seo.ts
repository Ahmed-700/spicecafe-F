import type { Metadata } from "next";

/** The link-preview picture (app/opengraph-image.tsx, 1200×630). */
const OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "Spices Cafe · Premium Dining Experience · Dine-in, Take Away & Delivery",
};

/**
 * Link-preview settings shared by every page. Next.js REPLACES (doesn't merge)
 * a parent's `openGraph` when a page sets its own, and then also drops the
 * automatic opengraph-image, so the image is listed here explicitly.
 */
export const SHARED_OPEN_GRAPH: NonNullable<Metadata["openGraph"]> = {
  type: "website",
  siteName: "Spices Cafe",
  locale: "en_PK",
  images: [OG_IMAGE],
};

/**
 * Canonical + og:url (+ the preview image and large Twitter/X card) for an
 * indexable page. `path` is relative ("/menu"); Next.js makes it absolute with
 * metadataBase (the real domain).
 */
export function pageSeo(path: string, extra: { title?: string; description?: string } = {}): Metadata {
  const text = { ...(extra.title ? { title: extra.title } : {}), ...(extra.description ? { description: extra.description } : {}) };
  return {
    ...text,
    alternates: { canonical: path },
    openGraph: { ...SHARED_OPEN_GRAPH, url: path, ...text },
    twitter: { card: "summary_large_image", images: [OG_IMAGE.url], ...text },
  };
}
