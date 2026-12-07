import type { Metadata } from "next";

/** Town and region the cafe is in (used in titles, descriptions and Google business info). */
export const CAFE_TOWN = "Abdul Hakim";
export const CAFE_REGION = "Punjab";
/** The cafe's local area, shown above the home page headline ("Spices Cafe · Rehman Garh").
 *  Titles and Google business info keep CAFE_TOWN, since more people search for the town. */
export const CAFE_AREA = "Rehman Garh";

/* Page titles (~60 characters max) and descriptions (~140–160) for local search. */
export const HOME_TITLE = "Spices Cafe Abdul Hakim | Pizza, Burgers, Shawarma & Deals";
export const HOME_DESCRIPTION =
  "Spices Cafe on Abdul Hakim Road: pizzas, zinger burgers, shawarma, wings, pasta and family deals. Delivery, take away & dine-in. Order easily on WhatsApp.";
export const MENU_TITLE = "Menu & Prices · Spices Cafe Abdul Hakim";
export const MENU_DESCRIPTION =
  "The full Spices Cafe menu with prices: pizzas, burgers, shawarma, paratha rolls, wings, pasta and deals. Delivery, take away & dine-in in Abdul Hakim.";
export const DEALS_TITLE = "Deals & Family Deals · Spices Cafe Abdul Hakim";
export const DEALS_DESCRIPTION =
  "Spices Cafe deals in Abdul Hakim: happy hour, burger, pizza and family deals with prices and everything included. Delivery, take away & dine-in.";
export const CONTACT_TITLE = "Location, Hours & Phone · Spices Cafe Abdul Hakim";
export const CONTACT_DESCRIPTION =
  "Find Spices Cafe on Abdul Hakim Road, Rehman Garh: opening hours, phone numbers, WhatsApp and map. Delivery, take away & dine-in in Abdul Hakim.";

/** "Burgers in Abdul Hakim · Spices Cafe" */
export const categoryTitle = (name: string) => `${name} in ${CAFE_TOWN} · Spices Cafe`;

/** Category description from its dishes, kept under ~160 characters. */
export function categoryDescription(name: string, dishes: string[], fromPrice: number | null) {
  const head = `${name} at Spices Cafe, ${CAFE_TOWN}`;
  const tail = `${fromPrice ? ` From Rs ${fromPrice.toLocaleString("en-US")}.` : ""} Delivery, take away & dine-in.`;
  let list = "";
  for (const d of dishes) {
    const next = list ? `${list}, ${d}` : d;
    if (`${head}: ${next}.${tail}`.length > 160) break;
    list = next;
  }
  return list ? `${head}: ${list}.${tail}` : `${head}.${tail}`;
}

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
    ...(extra.title ? { title: { absolute: extra.title } } : {}),
    ...(extra.description ? { description: extra.description } : {}),
    alternates: { canonical: path },
    openGraph: { ...SHARED_OPEN_GRAPH, url: path, ...text },
    twitter: { card: "summary_large_image", images: [OG_IMAGE.url], ...text },
  };
}
