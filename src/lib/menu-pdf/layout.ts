// Turns the live menu into the printable menu's content, and packs it into a
// two-column A4 layout (like a printed cafe menu). The PDF engine can't flow
// text across columns by itself, so heights are estimated here (slightly on
// the generous side) and sections are placed column by column, page by page.
// A long category continues in the next column as "Burgers (cont.)".
import { dealWindow, describeWindow } from "../deal-time";
import type { AddOnGroup, Category, Menu, MenuItem } from "../types";

/* ------------------------------- content ------------------------------- */

export type PdfItem = {
  name: string;
  /** small red tags after the name: SPICY, NEW, POPULAR */
  tags: string[];
  /** timed deal hours, shown on their own line, e.g. "9 PM – 12 AM · Fri & Sat" */
  hours: string | null;
  /** right-hand price, e.g. "300", "from 300", "4 pcs 480" */
  price: string;
  /** one price per size column when the whole category shares sizes (pizzas, pasta) */
  cells: string[] | null;
  /** sizes with prices when they don't fit the price slot, e.g. "5 pcs 300 · 10 pcs 600" */
  sizes: string | null;
  desc: string | null;
};

export type PdfSection = {
  key: string;
  title: string;
  /** right side of the section heading, e.g. "Small / Medium / Large / X-Large" or "Deals" */
  note: string | null;
  /** tinted box with a red edge (Happy Hour Deals, New Launches) */
  highlight: boolean;
  /** size column headings ("S", "M", "L", "XL" or "5 pcs", "10 pcs") when prices are in columns */
  cellLabels: string[] | null;
  items: PdfItem[];
};

export type PdfAddOnGroup = { name: string; lines: { name: string; price: string }[] };

const HIGHLIGHT = new Set(["happy-hour-deals", "new-launches"]);
const HIDDEN_LABELS = new Set(["regular", "deal"]);
const num = (n: number) => n.toLocaleString("en-US");

/** Cut a description to ~max characters at a word boundary. */
export function shorten(text: string, max = 105) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 15)).replace(/[,;:.\s]+$/, "")}…`;
}

function tagsFor(item: MenuItem) {
  const tags: string[] = [];
  if (item.is_spicy) tags.push("Spicy");
  if (item.is_new) tags.push("New");
  if (item.is_featured) tags.push("Popular");
  return tags;
}

const SHORT_SIZE: Record<string, string> = { small: "S", medium: "M", large: "L", "x-large": "XL", "extra large": "XL", regular: "R" };
/** Column headings: S / M / L / XL for 3+ pizza-style sizes, otherwise the labels as they are. */
function cellLabels(labels: string[]) {
  const short = labels.map((l) => SHORT_SIZE[l.trim().toLowerCase()]);
  return labels.length >= 3 && short.every(Boolean) ? short : labels;
}

function description(item: MenuItem) {
  const parts = [item.serving_note, item.type === "DEAL" && item.includes.length ? item.includes.join(", ") : item.description ?? (item.includes.length ? item.includes.join(", ") : null)];
  const text = parts.filter(Boolean).join(" · ");
  // what a deal includes matters, so deals get more room
  return text ? shorten(text, item.type === "DEAL" ? 170 : 105) : null;
}

/** All items of a category share the same size names (e.g. pizzas): put the names in the heading. */
function commonSizes(category: Category): string[] | null {
  const multi = category.items.filter((i) => i.variants.length > 1);
  if (multi.length < 2 || multi.length !== category.items.length) return null;
  const labels = multi[0].variants.map((v) => v.label);
  return multi.every((i) => i.variants.length === labels.length && i.variants.every((v, k) => v.label === labels[k])) ? labels : null;
}

export function buildSections(menu: Menu): PdfSection[] {
  return menu.categories
    .filter((c) => c.items.length > 0)
    .map((c) => {
      const shared = commonSizes(c);
      const items = c.items.map((i): PdfItem => {
        const vs = i.variants;
        let price = vs.length ? num(vs[0].price) : "";
        let sizes: string | null = null;
        let cells: string[] | null = null;
        if (shared) {
          cells = vs.map((v) => num(v.price));
          price = "";
        } else if (vs.length > 1) {
          const inline = vs.map((v) => `${v.label} ${num(v.price)}`).join(" / ");
          if (inline.length <= 24) price = inline;
          else {
            price = `from ${num(Math.min(...vs.map((v) => v.price)))}`;
            sizes = vs.map((v) => `${v.label} ${num(v.price)}`).join(" · ");
          }
        } else if (vs[0] && !HIDDEN_LABELS.has(vs[0].label.toLowerCase())) {
          price = `${vs[0].label} ${num(vs[0].price)}`;
        }
        const w = dealWindow(i);
        return { name: i.name, tags: tagsFor(i), hours: w ? describeWindow(w) : null, price, cells, sizes, desc: description(i) };
      });
      const isDeals = c.items.every((i) => i.type === "DEAL");
      return {
        key: c.slug,
        title: c.name,
        note: shared ? null : c.subtitle ? c.subtitle : isDeals ? "Deals" : null,
        highlight: HIGHLIGHT.has(c.slug),
        cellLabels: shared ? cellLabels(shared) : null,
        items,
      };
    });
}

export function buildAddOns(groups: AddOnGroup[]): PdfAddOnGroup[] {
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

/* -------------------------------- sizes -------------------------------- */
// Everything in PDF points (1/72 inch). A4 = 595.28 × 841.89.

export const PAGE = { width: 595.28, height: 841.89, top: 34, side: 36, bottom: 26, gap: 24 };
export const COL_WIDTH = (PAGE.width - PAGE.side * 2 - PAGE.gap) / 2; // ≈ 249.6
export const FIRST_HEADER = 92;
export const OTHER_HEADER = 50;
export const FOOTER = 34;
const SAFETY = 1; // the estimates below already run a little above the real heights

// average character widths, slightly generous (measured against the rendered PDF)
const NAME_CH = 5.0; // Lato bold 10pt
const DESC_CH = 3.6; // Lato 7.9pt
const PRICE_CH = 5.25; // Red Hat Mono 8.6pt (0.6em)
const SIZES_CH = 4.45; // Red Hat Mono 7.2pt
const TAG_CH = 4.3; // Red Hat Mono 6.4pt uppercase + letter spacing

/** width of one size column (prices like "1,650" in 8.6pt mono) */
export const CELL_W = 32;

export const LINE = { name: 12.6, desc: 10.6 + 1.5, sizes: 9.8 + 1.5, hours: 9.2 };
export const ITEM_GAP = 6.5;
export const SECTION_HEAD = 30;
export const SECTION_GAP = 15;
export const HIGHLIGHT_PAD = 10;
/** text width inside the tinted highlight box (padding + red edge + border) */
export const BOX_INNER = COL_WIDTH - HIGHLIGHT_PAD * 2 - 2.4 - 0.6;

const lines = (chars: number, perChar: number, width: number) => Math.max(1, Math.ceil((chars * perChar) / width));

/** Room left for the name (+ tags) once the price / price columns and a short dotted leader are placed. */
export function nameMaxWidth(item: PdfItem, width = COL_WIDTH) {
  return width - (item.cells ? item.cells.length * CELL_W : item.price.length * PRICE_CH) - 14;
}

const tagsWidth = (tags: string[]) => tags.reduce((w, t) => w + t.length * TAG_CH + 8, 0);

/** Tags sit after the name when both fit on one line; otherwise they get their own small line. */
export function tagsInline(item: PdfItem, width = COL_WIDTH) {
  return item.tags.length > 0 && item.name.length * NAME_CH + tagsWidth(item.tags) <= nameMaxWidth(item, width);
}

export function itemHeight(item: PdfItem, width = COL_WIDTH) {
  const inline = tagsInline(item, width);
  const nameLines = lines(item.name.length * NAME_CH + (inline ? tagsWidth(item.tags) : 0), 1, nameMaxWidth(item, width));
  let h = nameLines * LINE.name;
  if (item.tags.length && !inline) h += LINE.hours;
  if (item.hours) h += LINE.hours;
  if (item.sizes) h += lines(item.sizes.length, SIZES_CH, width) * LINE.sizes;
  if (item.desc) h += lines(item.desc.length, DESC_CH, width) * LINE.desc;
  return h + ITEM_GAP;
}

/** a long per-size price list goes on its own line under the add-on name */
export const addOnWraps = (l: { name: string; price: string }) => l.name.length * DESC_CH + l.price.length * SIZES_CH + 16 > COL_WIDTH;

export function addOnsHeight(groups: PdfAddOnGroup[]) {
  let h = 24; // title + rule
  for (const g of groups) {
    h += 13;
    for (const l of g.lines) h += addOnWraps(l) ? 21 : 11;
    h += 4;
  }
  return h;
}

export const INFO_CARD = 82;

/* ------------------------------- packing ------------------------------- */

export type Block =
  | { kind: "section"; section: PdfSection; items: PdfItem[]; cont: boolean }
  | { kind: "addons"; groups: PdfAddOnGroup[] }
  | { kind: "info" };

export type PdfPage = { columns: [Block[], Block[]] };

export function blockHeight(b: Block) {
  if (b.kind === "addons") return addOnsHeight(b.groups);
  if (b.kind === "info") return INFO_CARD;
  const pad = b.section.highlight ? HIGHLIGHT_PAD * 2 : 0;
  const inner = b.section.highlight ? BOX_INNER : COL_WIDTH;
  return SECTION_HEAD + pad + b.items.reduce((h, i) => h + itemHeight(i, inner), 0);
}

const capacity = (pageIndex: number) =>
  (PAGE.height - PAGE.top - PAGE.bottom - FOOTER - (pageIndex === 0 ? FIRST_HEADER : OTHER_HEADER)) * SAFETY;

/**
 * Place sections column by column. A section that doesn't fit is split if at
 * least its heading and 2 items fit (and 2+ items remain), otherwise it moves
 * to the next column. Extras and the "scan to order" card go at the end.
 */
export function packPages(sections: PdfSection[], addOns: PdfAddOnGroup[]): PdfPage[] {
  const pages: PdfPage[] = [{ columns: [[], []] }];
  const usedBy: [number, number][] = [[0, 0]];
  let page = 0, col: 0 | 1 = 0;
  const used = () => usedBy[page][col];
  const next = () => {
    if (col === 0) col = 1;
    else {
      pages.push({ columns: [[], []] });
      usedBy.push([0, 0]);
      page++;
      col = 0;
    }
  };
  const place = (b: Block, p = page, c: 0 | 1 = col) => {
    pages[p].columns[c].push(b);
    usedBy[p][c] += blockHeight(b) + SECTION_GAP;
  };
  const room = () => capacity(page) - used();

  for (const section of sections) {
    let items = section.items;
    let cont = false;
    while (items.length) {
      const whole: Block = { kind: "section", section, items, cont };
      if (blockHeight(whole) <= room()) {
        place(whole);
        break;
      }
      // how many items fit here? (never leave a single item behind on its own)
      let fit = 0;
      while (fit < items.length && blockHeight({ kind: "section", section, items: items.slice(0, fit + 1), cont }) <= room()) fit++;
      if (items.length - fit === 1) fit--;
      const columnEmpty = used() === 0;
      if (fit >= 2 || (columnEmpty && fit >= 1)) {
        place({ kind: "section", section, items: items.slice(0, fit), cont });
        items = items.slice(fit);
        cont = true;
        next();
      } else if (columnEmpty) {
        // a single item taller than a whole column: place it anyway
        place({ kind: "section", section, items: items.slice(0, 1), cont });
        items = items.slice(1);
        cont = true;
        next();
      } else next();
    }
  }
  // extras box + "scan to order" card: use any gap left on the last page first
  for (const b of [addOns.length ? ({ kind: "addons", groups: addOns } as Block) : null, { kind: "info" } as Block].filter(Boolean) as Block[]) {
    const h = blockHeight(b);
    const last = pages.length - 1;
    // any column of the last page with room (e.g. the bottom of the left column)
    const spot = ([0, 1] as const).find((c) => capacity(last) - usedBy[last][c] >= h);
    if (spot !== undefined) {
      place(b, last, spot);
      continue;
    }
    if (h > room()) next();
    place(b);
  }
  // drop an empty trailing page (can't happen often, but keep it clean)
  return pages.filter((p) => p.columns[0].length || p.columns[1].length);
}

/** "Open daily 10:30 AM – 2 AM" when every day is the same, otherwise null. */
export function hoursLine(hours: Partial<Record<string, { open: string; close: string } | null>>) {
  const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) => hours[d]);
  if (days.some((d) => !d)) return null;
  const same = days.every((d) => d!.open === days[0]!.open && d!.close === days[0]!.close);
  if (!same) return null;
  const fmt = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    const hh = h % 12 === 0 ? 12 : h % 12;
    return `${hh}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h >= 12 ? "PM" : "AM"}`;
  };
  return `Open daily ${fmt(days[0]!.open)} – ${fmt(days[0]!.close)}`;
}
