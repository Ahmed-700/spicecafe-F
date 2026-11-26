import { SITE_URL } from "@/lib/env";
import { DAYS } from "@/lib/hours";
import type { Menu, Settings } from "@/lib/types";

const SCHEMA_DAY: Record<string, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

/** schema.org Restaurant + Menu structured data (prices from the live menu). */
export function JsonLd({ menu, settings }: { menu: Menu; settings: Settings }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: settings.cafe_name,
    slogan: settings.tagline ?? undefined,
    url: SITE_URL,
    telephone: settings.phones.map((p) => `+92${p.replace(/\D/g, "").slice(1)}`),
    address: settings.address
      ? { "@type": "PostalAddress", streetAddress: settings.address, addressLocality: "Abdul Hakim", addressCountry: "PK" }
      : undefined,
    servesCuisine: ["Fast Food", "Pizza", "Pakistani"],
    priceRange: "Rs",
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
      name: "Spices Cafe Menu",
      url: `${SITE_URL}/menu`,
      hasMenuSection: menu.categories.map((c) => ({
        "@type": "MenuSection",
        name: c.name,
        url: `${SITE_URL}/menu/${c.slug}`,
        hasMenuItem: c.items.map((i) => ({
          "@type": "MenuItem",
          name: i.name,
          description: i.description ?? (i.includes.length ? i.includes.join(", ") : undefined),
          offers: i.variants.map((v) => ({
            "@type": "Offer",
            name: v.label,
            price: v.price,
            priceCurrency: "PKR",
          })),
        })),
      })),
    },
  };
  return (
    <script
      type="application/ld+json"
      // JSON is escaped so it can't break out of the script tag
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
