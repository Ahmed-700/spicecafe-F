// schema.org structured data (JSON-LD) for Google, built only from live data:
// the menu, prices and Cafe Settings. Nothing here is typed in by hand, so it
// can never disagree with what the page shows.
import { SITE_URL } from "./env";
import { DAYS } from "./hours";
import { MENU_PRICE_TYPE, unitPrice } from "./pricing";
import { CAFE_REGION, CAFE_TOWN } from "./seo";
import type { Category, Menu, MenuItem, Settings } from "./types";

export const RESTAURANT_ID = `${SITE_URL}/#restaurant`;
const abs = (path: string) => (path === "/" ? SITE_URL : `${SITE_URL}${path}`);

const SCHEMA_DAY: Record<string, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

/** JSON for a <script type="application/ld+json">, with "<" escaped so it can't close the tag. */
export function ldJson(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/* ------------------------------ Google Maps ------------------------------ */

/**
 * Just the Google Maps embed link. Owners often paste Google's whole
 * <iframe src="…" width="600" …> code; keep only the https://…/maps/embed?… part.
 */
export function cleanMapEmbedUrl(value: string | null | undefined): string | null {
  const m = (value ?? "").replace(/&amp;/g, "&").match(/https:\/\/(?:www\.)?google\.com\/maps\/embed\?[^"'\s<>]+/);
  return m ? m[0] : null;
}

/** Coordinates from a Google Maps embed link (…!2d<longitude>!3d<latitude>…). */
export function mapGeo(embed: string | null): { latitude: number; longitude: number } | null {
  const lng = embed?.match(/!2d(-?\d+(?:\.\d+)?)/)?.[1];
  const lat = embed?.match(/!3d(-?\d+(?:\.\d+)?)/)?.[1];
  if (!lat || !lng) return null;
  const latitude = Number(lat), longitude = Number(lng);
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  // ~1 m precision is plenty
  return { latitude: Math.round(latitude * 1e5) / 1e5, longitude: Math.round(longitude * 1e5) / 1e5 };
}

/**
 * Link that opens the cafe in Google Maps. The embed contains the place's id
 * (…!1s0x…:0x<cid>…); without it, fall back to a search for name + address.
 */
export function mapsLink(embed: string | null, settings: Pick<Settings, "cafe_name" | "address">) {
  const cidHex = embed?.match(/!1s0x[0-9a-f]+(?::|%3A)0x([0-9a-f]+)/i)?.[1];
  if (cidHex) return `https://maps.google.com/?cid=${BigInt(`0x${cidHex}`).toString()}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${settings.cafe_name} ${settings.address ?? CAFE_TOWN}`)}`;
}

/* --------------------------------- prices --------------------------------- */

/** "Rs 60 – Rs 4,200" from the cheapest and dearest size on the menu. */
export function priceRange(menu: Menu): string | null {
  const prices = menu.categories.flatMap((c) => c.items.flatMap((i) => i.variants.map((v) => unitPrice(v, MENU_PRICE_TYPE)))).filter((p) => p > 0);
  if (!prices.length) return null;
  const rs = (n: number) => `Rs ${n.toLocaleString("en-US")}`;
  const lo = Math.min(...prices), hi = Math.max(...prices);
  return lo === hi ? rs(lo) : `${rs(lo)} – ${rs(hi)}`;
}

/* ------------------------------ menu pieces ------------------------------ */

function menuItemLd(item: MenuItem) {
  return {
    "@type": "MenuItem",
    name: item.name,
    description: item.description ?? (item.includes.length ? item.includes.join(", ") : undefined),
    image: item.image_url ?? undefined,
    offers: item.variants.map((v) => ({
      "@type": "Offer",
      name: v.label,
      price: unitPrice(v, MENU_PRICE_TYPE),
      priceCurrency: "PKR",
      availability: item.is_available && v.is_available ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
    })),
  };
}

function menuSectionLd(category: Category, items: MenuItem[] = category.items, name = category.name) {
  return {
    "@type": "MenuSection",
    name,
    url: abs(`/menu/${category.slug}`),
    description: category.description ?? category.subtitle ?? undefined,
    image: category.image_url ?? undefined,
    hasMenuItem: items.map(menuItemLd),
  };
}

export function breadcrumbLd(crumbs: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: abs(c.path) })),
  };
}

/* ------------------------------- restaurant ------------------------------- */

/** Up to 3 real food photos for Google (home photo first, then menu photos). */
function foodPhotos(menu: Menu, settings: Settings) {
  const items = menu.categories.flatMap((c) => c.items);
  const ranked = [...items.filter((i) => i.is_featured || i.is_new), ...items];
  const urls = [settings.hero_image_url, ...ranked.map((i) => i.image_url), ...menu.categories.map((c) => c.image_url)].filter((u): u is string => Boolean(u));
  const photos = [...new Set(urls)].slice(0, 3);
  return photos.length ? photos : [abs("/opengraph-image")];
}

/** The full Restaurant (home page). */
export function restaurantLd(menu: Menu, settings: Settings) {
  const embed = cleanMapEmbedUrl(settings.map_embed_url);
  const geo = mapGeo(embed);
  const sameAs = Object.values(settings.social_links ?? {}).filter((u): u is string => Boolean(u));
  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    "@id": RESTAURANT_ID,
    name: settings.cafe_name,
    slogan: settings.tagline ?? undefined,
    url: SITE_URL,
    logo: abs("/brand/spices-cafe-logo.png"),
    image: foodPhotos(menu, settings),
    telephone: settings.phones.map((p) => `+92${p.replace(/\D/g, "").slice(1)}`),
    email: settings.email ?? undefined,
    address: settings.address
      ? {
          "@type": "PostalAddress",
          streetAddress: settings.address,
          addressLocality: CAFE_TOWN,
          addressRegion: CAFE_REGION,
          postalCode: settings.postal_code || undefined,
          addressCountry: "PK",
        }
      : undefined,
    geo: geo ? { "@type": "GeoCoordinates", ...geo } : undefined,
    hasMap: embed || settings.address ? mapsLink(embed, settings) : undefined,
    sameAs: sameAs.length ? sameAs : undefined,
    servesCuisine: ["Fast Food", "Pizza", "Burgers", "Pakistani"],
    priceRange: priceRange(menu) ?? undefined,
    acceptsReservations: false,
    paymentAccepted: "Cash",
    currenciesAccepted: "PKR",
    openingHoursSpecification: DAYS.filter((d) => settings.opening_hours[d]).map((d) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: SCHEMA_DAY[d],
      opens: settings.opening_hours[d]!.open,
      closes: settings.opening_hours[d]!.close,
    })),
    hasMenu: {
      "@type": "Menu",
      "@id": `${abs("/menu")}#menu`,
      name: `${settings.cafe_name} Menu`,
      url: abs("/menu"),
      hasMenuSection: menu.categories.map((c) => menuSectionLd(c)),
    },
  };
}

/* ------------------------------- other pages ------------------------------ */

/** One category page: that section's menu + Home → Menu → Category. */
export function categoryPageLd(category: Category, cafeName: string) {
  const url = abs(`/menu/${category.slug}`);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Menu",
        "@id": `${url}#menu`,
        name: `${category.name} · ${cafeName} ${CAFE_TOWN}`,
        url,
        hasMenuSection: [menuSectionLd(category)],
      },
      { "@type": "Restaurant", "@id": RESTAURANT_ID, name: cafeName, url: SITE_URL, hasMenu: { "@id": `${url}#menu` } },
      breadcrumbLd([
        { name: "Home", path: "/" },
        { name: "Menu", path: "/menu" },
        { name: category.name, path: `/menu/${category.slug}` },
      ]),
    ],
  };
}

/** Deals page: each deal group as a menu section + Home → Deals. */
export function dealsPageLd(groups: { category: Category; items: MenuItem[]; title: string }[], cafeName: string) {
  const url = abs("/deals");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Menu",
        "@id": `${url}#menu`,
        name: `Deals · ${cafeName} ${CAFE_TOWN}`,
        url,
        hasMenuSection: groups.map((g) => menuSectionLd(g.category, g.items, g.title)),
      },
      { "@type": "Restaurant", "@id": RESTAURANT_ID, name: cafeName, url: SITE_URL, hasMenu: { "@id": `${url}#menu` } },
      breadcrumbLd([
        { name: "Home", path: "/" },
        { name: "Deals", path: "/deals" },
      ]),
    ],
  };
}

/** Contact page: about the restaurant + Home → Hours & Contact. */
export function contactPageLd(cafeName: string) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "ContactPage", "@id": `${abs("/contact")}#page`, url: abs("/contact"), name: `Location, Hours & Phone · ${cafeName}`, about: { "@id": RESTAURANT_ID } },
      { "@type": "Restaurant", "@id": RESTAURANT_ID, name: cafeName, url: SITE_URL },
      breadcrumbLd([
        { name: "Home", path: "/" },
        { name: "Hours & Contact", path: "/contact" },
      ]),
    ],
  };
}

/** Full menu page: points at the restaurant's menu (listed in full on the home page) + Home → Menu. */
export function menuPageLd(cafeName: string) {
  const url = abs("/menu");
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Menu", "@id": `${url}#menu`, name: `${cafeName} Menu`, url },
      { "@type": "Restaurant", "@id": RESTAURANT_ID, name: cafeName, url: SITE_URL, hasMenu: { "@id": `${url}#menu` } },
      breadcrumbLd([
        { name: "Home", path: "/" },
        { name: "Menu", path: "/menu" },
      ]),
    ],
  };
}
