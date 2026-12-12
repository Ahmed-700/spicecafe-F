import "server-only";
import { renderToBuffer } from "@react-pdf/renderer";
import { cacheLife, cacheTag } from "next/cache";
import { SITE_URL } from "@/lib/env";
import { getMenu, getSettings, MENU_TAG, SETTINGS_TAG } from "@/lib/menu";
import { CAFE_TOWN } from "@/lib/seo";
import type { Menu, Settings } from "@/lib/types";
import { buildPages2 } from "./design-2/content";
import { MenuPdf2, PhotoPlan } from "./design-2/MenuPdf2";
import { buildAddOns, buildSections, hoursLine, packPages } from "./layout";
import { MenuPdf, type MenuPdfInfo } from "./MenuPdf";
import { type Fetcher, PhotoSet } from "./photos";

/** "7/9-R Rehman Garh, 6KM Kacha Khuh, Abdul Hakim Road" -> two balanced lines. */
function addressLines(address: string | null) {
  if (!address) return [];
  if (address.length <= 38) return [address];
  const mid = address.length / 2;
  const commas = [...address.matchAll(/,\s*/g)].map((m) => m.index!);
  if (!commas.length) return [address];
  const at = commas.reduce((best, i) => (Math.abs(i - mid) < Math.abs(best - mid) ? i : best));
  return [address.slice(0, at + 1).trim(), address.slice(at + 1).trim()];
}

function whatsappDisplay(s: Settings) {
  const digits = (s.whatsapp_number ?? "").replace(/\D/g, "");
  if (!digits) return null;
  const match = s.phones.find((p) => p.replace(/\D/g, "").slice(-9) === digits.slice(-9));
  return match ?? `0${digits.slice(2)}`;
}

function info(settings: Settings): MenuPdfInfo {
  const month = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: settings.timezone || "Asia/Karachi" }).format(new Date());
  return {
    cafeName: settings.cafe_name,
    subtitle: `Dine-in · Take Away · Delivery — ${CAFE_TOWN}`,
    edition: `Menu · ${month}`,
    addressLines: addressLines(settings.address),
    hours: hoursLine(settings.opening_hours),
    phones: settings.phones,
    whatsapp: whatsappDisplay(settings),
    website: new URL(SITE_URL).host,
    orderUrl: `${SITE_URL}/menu`,
  };
}

export type MenuDesign = 1 | 2;

/**
 * Design 2 ("Classic", the cafe's printed menu style, one styled page per section), not cached: also used by tests.
 * Laid out once to find which photos are needed at which size, then drawn with them.
 */
export async function renderMenuPdf2(menu: Menu, settings: Settings, fetcher?: Fetcher): Promise<Buffer> {
  const pages = buildPages2(menu);
  const set = new PhotoSet();
  const plan = new PhotoPlan(set);
  const doc = <MenuPdf2 pages={pages} info={info(settings)} photos={plan} />;
  await renderToBuffer(doc);
  await set.load(fetcher);
  plan.recording = false;
  return renderToBuffer(<MenuPdf2 pages={pages} info={info(settings)} photos={plan} />);
}

/**
 * The printable menu as a base64 PDF (Design 1 or 2). Cached: made once, then reused until the
 * menu or settings change (admin edits clear it) or the day changes (so the
 * "Menu · Month Year" stays current).
 */
export async function getMenuPdfBase64(design: MenuDesign = 1): Promise<string> {
  "use cache";
  cacheTag(MENU_TAG, SETTINGS_TAG);
  cacheLife("days");

  const [menu, settings] = await Promise.all([getMenu(), getSettings()]);
  if (design === 2) return (await renderMenuPdf2(menu, settings)).toString("base64");
  const pages = packPages(buildSections(menu), buildAddOns(menu.addOnGroups));
  const pdf = await renderToBuffer(<MenuPdf pages={pages} info={info(settings)} />);
  return Buffer.from(pdf).toString("base64");
}
