// Design 3 ("Classic 18-page") of the printable menu: the cafe's own printed
// menu style, one themed page per category. This file turns the live menu into
// pages; MenuPdf3.tsx draws them.
//
// Each category gets the page style the owner's printed menu uses for it
// (burgundy boxes for appetizers, the pasta hero, gold-framed lists for rolls
// and burgers, the teal & brass rolls page, deal cards, launch posters…).
// A category added later gets a sensible style from its content. A few small
// categories share a page with a bigger one, as in the printed menu.
import { dealWindow, describeWindow } from "../../deal-time";
import type { AddOnGroup, Category, Menu, MenuItem } from "../../types";
import { shorten } from "../layout";

export type D3Theme =
  | "launch" // new-launch poster (one page per item)
  | "burgundy" // burgundy title bars, numbered boxes (appetizers, fries)
  | "pasta" // big photo + name/price list (pasta)
  | "ornate" // gold-framed list with round price badges (rolls, shawarma, burgers, extras)
  | "rolls" // teal & brass framed photo cards (special rolls)
  | "sandwich" // 2 × 2 photo cards (sandwiches)
  | "platters" // photo rows with gold price pills (platters)
  | "pizzaTrad" // arched photo + centred names with size grid (traditional pizzas)
  | "pizzaSig" // red & gold double frame, names with a price line (signature pizzas)
  | "dealsGrid" // deal cards two per row, last odd one wide (burger / crunchy deals)
  | "dealsStack" // one wide deal card per row (pizza deals, happy hour)
  | "family"; // family deal cards with price pill (family deals)

export type D3Price = { label: string | null; value: number; dineIn: number | null };

export type D3Item = {
  name: string;
  tagline: string | null;
  desc: string | null;
  includes: string[];
  /** e.g. "4 pcs + dip sauce" */
  serving: string | null;
  prices: D3Price[];
  spicy: boolean;
  isNew: boolean;
  isDeal: boolean;
  /** timed deal hours, e.g. "11 AM – 4 PM" */
  hours: string | null;
  photo: string | null;
};

export type D3Group = { title: string | null; items: D3Item[] };

/** One category as drawn on a page. */
export type D3Block = {
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  photo: string | null;
  items: D3Item[];
  /** sub-groups from the items' "section" (e.g. "Chicken Nuggets", "Curated Wings Selection") */
  groups: D3Group[];
};

/** An add-on shown in a badge or row, e.g. "Cheese Slice" Rs 60, or toppings by size. */
export type D3AddOn = { name: string; prices: D3Price[] };

export type D3Page = {
  key: string;
  theme: D3Theme;
  main: D3Block;
  /** smaller categories drawn under the main one (e.g. Crust Pizza under Signature Pizzas) */
  guests: D3Block[];
  /** add-ons that apply to this page's category (e.g. "Cheese Slice add-on" on burgers) */
  addOns: D3AddOn[];
  /** launch posters alternate between the cream and the fire style */
  variant: number;
};

/* ------------------------------ page styles ------------------------------ */

const THEMES: Record<string, D3Theme> = {
  "new-launches": "launch",
  "happy-hour-deals": "dealsStack",
  appetizers: "burgundy",
  fries: "burgundy",
  pasta: "pasta",
  "paratha-rolls": "ornate",
  shawarma: "ornate",
  burgers: "ornate",
  "spices-special-rolls": "rolls",
  sandwiches: "sandwich",
  "special-platters": "platters",
  "traditional-pizzas": "pizzaTrad",
  "signature-pizzas": "pizzaSig",
  "crust-pizza": "pizzaSig",
  "burger-deals": "dealsGrid",
  "crunchy-deals": "dealsGrid",
  "pizza-deals": "dealsStack",
  "family-deals": "family",
  extras: "ornate",
  beverages: "pasta",
};

/** small categories that share a page with another one (guest -> host), as in the printed menu */
const GUESTS: Record<string, string> = {
  "crust-pizza": "signature-pizzas",
  "prime-chicken-broast": "crunchy-deals",
  beverages: "extras",
};

/** Page style for a category the printed menu doesn't have (added later in the admin panel). */
export function themeFor(category: Category): D3Theme {
  const known = THEMES[category.slug];
  if (known) return known;
  const items = category.items;
  if (items.every((i) => i.type === "DEAL")) return items.length <= 3 ? "dealsStack" : "dealsGrid";
  if (items.some((i) => i.section)) return "burgundy";
  const multiSize = items.filter((i) => i.variants.length > 1).length;
  if (multiSize >= Math.max(2, items.length / 2) && items.every((i) => !i.description)) return "pizzaSig";
  return "ornate";
}

/* --------------------------------- items --------------------------------- */

const HIDDEN_LABELS = new Set(["regular", "deal"]);
const httpsOnly = (url: string | null) => (url && /^https:\/\//.test(url) ? url : null);

export const rs = (n: number) => `RS ${n.toLocaleString("en-US")}`;

function pricesFor(item: MenuItem): D3Price[] {
  return item.variants.map((v) => ({
    label: item.variants.length === 1 && HIDDEN_LABELS.has(v.label.trim().toLowerCase()) ? null : v.label,
    value: v.price,
    dineIn: v.price_dine_in != null && v.price_dine_in !== v.price ? v.price_dine_in : null,
  }));
}

function itemFor(item: MenuItem): D3Item {
  const w = dealWindow(item);
  return {
    name: item.name,
    tagline: item.tagline,
    desc: item.description ? shorten(item.description, 170) : null,
    includes: item.includes,
    serving: item.serving_note,
    prices: pricesFor(item),
    spicy: item.is_spicy,
    isNew: item.is_new,
    isDeal: item.type === "DEAL",
    hours: w ? describeWindow(w) : null,
    photo: httpsOnly(item.image_url),
  };
}

/** Items grouped by their "section" name, in menu order (items without one form their own group). */
export function groupsFor(items: MenuItem[]): D3Group[] {
  const groups: D3Group[] = [];
  for (const item of items) {
    const title = item.section?.trim() || null;
    const last = groups[groups.length - 1];
    if (title && last && last.title === title) last.items.push(itemFor(item));
    else groups.push({ title: title ?? item.name, items: [itemFor(item)] });
  }
  return groups;
}

function blockFor(category: Category): D3Block {
  return {
    slug: category.slug,
    title: category.name,
    subtitle: category.subtitle,
    description: category.description,
    photo: httpsOnly(category.image_url) ?? httpsOnly(category.items.find((i) => i.image_url)?.image_url ?? null),
    items: category.items.map(itemFor),
    groups: groupsFor(category.items),
  };
}

/* -------------------------------- add-ons -------------------------------- */

/** Words shared by every name, dropped to make a short list: ["Extra Chicken Topping", "Extra Cheese Topping"] -> "Chicken / Cheese". */
function shortNames(names: string[]) {
  const words = names.map((n) => n.split(/\s+/));
  const common = words[0].filter((w) => words.every((ws) => ws.includes(w)));
  const short = words.map((ws) => ws.filter((w) => !common.includes(w)).join(" ")).filter(Boolean);
  return short.length === names.length ? short.join(" / ") : names.join(" / ");
}

/**
 * Add-on lines for a page: groups that apply to the category (or to one of its
 * items). Add-ons sharing the same sized prices become one line
 * ("Extra Toppings (Chicken / Cheese)"). Names already on the page as menu
 * items are left out (e.g. "Cheese Slice" in Extras).
 */
export function addOnsFor(groups: AddOnGroup[], category: Category, skipNames: string[] = []): D3AddOn[] {
  const itemIds = new Set(category.items.map((i) => i.id));
  const skip = new Set(skipNames.map((n) => n.trim().toLowerCase()));
  const out: D3AddOn[] = [];
  for (const g of groups) {
    if (!g.is_active || !(g.category_ids.includes(category.id) || g.item_ids.some((id) => itemIds.has(id)))) continue;
    const addOns = g.add_ons.filter((a) => a.is_available && !skip.has(a.name.trim().toLowerCase()));
    const sized = addOns.filter((a) => a.price == null && a.prices.length);
    const flat = addOns.filter((a) => a.price != null);
    const key = (a: (typeof addOns)[number]) => a.prices.map((p) => `${p.size_label}:${p.price}`).join("|");
    const bySizes = new Map<string, typeof addOns>();
    for (const a of sized) bySizes.set(key(a), [...(bySizes.get(key(a)) ?? []), a]);
    for (const list of bySizes.values()) {
      const name = list.length > 1 ? `${g.name} (${shortNames(list.map((a) => a.name))})` : list[0].name;
      out.push({ name, prices: list[0].prices.map((p) => ({ label: p.size_label, value: p.price, dineIn: null })) });
    }
    for (const a of flat) out.push({ name: a.name, prices: [{ label: null, value: a.price!, dineIn: null }] });
  }
  return out;
}

/* --------------------------------- pages --------------------------------- */

export function buildPages3(menu: Menu): D3Page[] {
  const cats = menu.categories.filter((c) => c.items.length > 0);
  const present = new Set(cats.map((c) => c.slug));
  const pages: D3Page[] = [];
  const bySlug = new Map<string, D3Page>();
  let posters = 0;

  for (const c of cats) {
    const host = GUESTS[c.slug];
    if (host && present.has(host)) continue; // drawn on its host's page below
    const theme = themeFor(c);
    if (theme === "launch") {
      // one poster per new dish
      c.items.forEach((item) => {
        const block = blockFor({ ...c, items: [item] });
        pages.push({ key: `${c.slug}-${item.slug}`, theme, main: block, guests: [], addOns: [], variant: posters++ });
      });
      continue;
    }
    const extrasNames = c.items.map((i) => i.name);
    const page: D3Page = {
      key: c.slug,
      theme,
      main: blockFor(c),
      guests: [],
      addOns: addOnsFor(menu.addOnGroups, c, extrasNames),
      variant: 0,
    };
    pages.push(page);
    bySlug.set(c.slug, page);
  }
  for (const c of cats) {
    const host = GUESTS[c.slug];
    if (host && bySlug.has(host)) bySlug.get(host)!.guests.push(blockFor(c));
  }
  // the Extras page also lists add-ons that aren't tied to one category (e.g. pizza toppings)
  const extras = bySlug.get("extras");
  if (extras) {
    const seen = new Set(pages.flatMap((p) => (p === extras ? [] : p.addOns.map((a) => a.name))));
    const names = extras.main.items.map((i) => i.name);
    const all = cats.flatMap((c) => addOnsFor(menu.addOnGroups, c, names));
    const unique = all.filter((a, k) => all.findIndex((b) => b.name === a.name) === k);
    extras.addOns = unique.filter((a) => a.prices.length > 1 || !seen.has(a.name));
  }
  return pages;
}

/** Split a list into rows of n. */
export function rows<T>(list: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
}
