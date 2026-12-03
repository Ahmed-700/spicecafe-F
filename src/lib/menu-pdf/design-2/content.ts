// Design 2 ("Dark & Gold") of the printable menu: turns the live menu into
// numbered section cards. Each category gets the layout that suits it:
//   feature — a single item: big title, description, size boxes, large photo
//   deals   — all deals: boxes with photo, what's included and a gold price badge
//   table   — items sharing sizes, or without descriptions (pasta, pizzas, drinks):
//             category photo on the left, names with price columns on the right
//   cards   — everything else: a grid of photo cards (burgers, rolls, shawarma...)
// The PDF engine moves whole rows to the next page, so no height maths needed here.
import { dealWindow, describeWindow } from "../../deal-time";
import type { AddOnGroup, Category, Menu, MenuItem } from "../../types";
import { shorten } from "../layout";

export type D2Price = { label: string | null; value: string };

export type D2Item = {
  name: string;
  tags: string[];
  /** timed deal hours, e.g. "9 PM – 12 AM · Fri & Sat" */
  hours: string | null;
  desc: string | null;
  /** what a deal (or platter) includes, one per line */
  includes: string[];
  prices: D2Price[];
  /** table layout with columns: one price per column ("" when the item doesn't come in that size) */
  cells: string[] | null;
  photo: string | null;
};

export type D2Layout = "feature" | "deals" | "table" | "cards";

export type D2Section = {
  key: string;
  number: number;
  title: string;
  /** right side of the title bar, e.g. "Premium Appetizers Collection" */
  note: string | null;
  /** red pill in the title bar, e.g. "New Launch" */
  pill: string | null;
  layout: D2Layout;
  /** table layout: the category photo on the left */
  photo: string | null;
  /** table layout: price column headings, e.g. ["S", "M", "L", "XL"] */
  columns: string[] | null;
  items: D2Item[];
};

export type D2AddOnGroup = { name: string; lines: { name: string; price: string }[] };

const PILLS: Record<string, string> = { "new-launches": "New Launch", "happy-hour-deals": "Limited Hours" };
const HIDDEN_LABELS = new Set(["regular", "deal"]);
const SHORT_SIZE: Record<string, string> = { small: "S", medium: "M", large: "L", "x-large": "XL", "extra large": "XL" };

export const rs = (n: number) => `RS ${n.toLocaleString("en-US")}`;
const num = (n: number) => n.toLocaleString("en-US");
const httpsOnly = (url: string | null) => (url && /^https:\/\//.test(url) ? url : null);

function tagsFor(item: MenuItem) {
  const tags: string[] = [];
  if (item.is_spicy) tags.push("Spicy");
  if (item.is_new) tags.push("New");
  if (item.is_featured) tags.push("Popular");
  return tags;
}

function pricesFor(item: MenuItem): D2Price[] {
  return item.variants.map((v) => ({
    label: item.variants.length === 1 && HIDDEN_LABELS.has(v.label.trim().toLowerCase()) ? null : v.label,
    value: rs(v.price),
  }));
}

/**
 * Price columns for a table: most items come in 2+ sizes, all from the same
 * short list (max 4), always in the same order — e.g. pizzas S / M / L / XL
 * where one pizza has no XL and another only comes in Large. Returns the size
 * names, or null.
 */
export function tableColumns(items: MenuItem[]): string[] | null {
  const multi = items.filter((i) => i.variants.length > 1).length;
  if (items.length < 2 || multi < Math.max(2, items.length / 2) || items.some((i) => !i.variants.length)) return null;
  const order: string[] = [];
  for (const i of items) {
    let last = -1;
    for (const v of i.variants) {
      let at = order.indexOf(v.label);
      if (at < 0) {
        // a new size: it must come after every size already seen in this item
        order.splice(last + 1, 0, v.label);
        at = last + 1;
      }
      if (at <= last) return null; // sizes in a different order: not a clean table
      last = at;
    }
  }
  return order.length <= 4 ? order : null;
}

const columnHeading = (labels: string[]) => {
  const short = labels.map((l) => SHORT_SIZE[l.trim().toLowerCase()]);
  return labels.length >= 3 && short.every(Boolean) ? short : labels;
};

function layoutFor(category: Category, columns: string[] | null): D2Layout {
  const items = category.items;
  if (items.length === 1) return "feature";
  if (items.every((i) => i.type === "DEAL")) return "deals";
  if (columns) return "table";
  if (items.every((i) => !i.description && !i.includes.length)) return "table";
  return "cards";
}

function itemFor(item: MenuItem, columns: string[] | null, descMax: number): D2Item {
  const w = dealWindow(item);
  const isDeal = item.type === "DEAL";
  const desc = [item.serving_note, item.description].filter(Boolean).join(" · ") || null;
  return {
    name: item.name,
    tags: tagsFor(item),
    hours: w ? describeWindow(w) : null,
    desc: desc ? shorten(desc, descMax) : null,
    includes: isDeal || !item.description ? item.includes : [],
    prices: pricesFor(item),
    cells: columns ? columns.map((label) => {
      const v = item.variants.find((x) => x.label === label);
      return v ? num(v.price) : "";
    }) : null,
    photo: httpsOnly(item.image_url),
  };
}

export function buildSections2(menu: Menu): D2Section[] {
  return menu.categories
    .filter((c) => c.items.length > 0)
    .map((c, k) => {
      const columns = tableColumns(c.items);
      const layout = layoutFor(c, columns);
      const descMax = layout === "feature" ? 220 : layout === "table" ? 80 : 95;
      return {
        key: c.slug,
        number: k + 1,
        title: c.name,
        note: c.subtitle,
        pill: PILLS[c.slug] ?? null,
        layout,
        photo: httpsOnly(c.image_url) ?? httpsOnly(c.items.find((i) => i.image_url)?.image_url ?? null),
        columns: columns ? columnHeading(columns) : null,
        items: c.items.map((i) => itemFor(i, layout === "table" ? columns : null, descMax)),
      };
    });
}

export function buildAddOns2(groups: AddOnGroup[]): D2AddOnGroup[] {
  return groups
    .filter((g) => g.is_active && g.add_ons.length)
    .map((g) => ({
      name: g.name,
      lines: g.add_ons.map((a) => ({
        name: a.name,
        price: a.price != null ? `+${num(a.price)}` : a.prices.map((p) => `${p.size_label} +${num(p.price)}`).join(" / "),
      })),
    }));
}

/** Split a list into rows of n. */
export function rows<T>(list: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
}
