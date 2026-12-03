import { ldJson, restaurantLd } from "@/lib/structured-data";
import type { Menu, Settings } from "@/lib/types";

/** <script type="application/ld+json"> with safely escaped JSON. */
export function LdScript({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(data) }} />;
}

/** Home page: schema.org Restaurant with the full menu and prices (all from live data). */
export function JsonLd({ menu, settings }: { menu: Menu; settings: Settings }) {
  return <LdScript data={restaurantLd(menu, settings)} />;
}
