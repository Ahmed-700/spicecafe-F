import { describe, expect, it } from "vitest";
import type { AddOnGroup, Category, Menu, MenuItem } from "../types";
import { blockHeight, buildAddOns, buildSections, hoursLine, packPages, shorten, type Block } from "./layout";

let n = 0;
const v = (label: string, price: number) => ({ id: `v${++n}`, label, price, price_dine_in: null, sort_order: 0, is_available: true });
const item = (name: string, variants: ReturnType<typeof v>[], extra: Partial<MenuItem> = {}): MenuItem => ({
  id: `i${++n}`, category_id: "c", type: "ITEM", name, slug: name, section: null, tagline: null, description: null, includes: [],
  serving_note: null, image_url: null, is_spicy: false, is_new: false, is_featured: false, is_available: true, sort_order: 0,
  available_from: null, available_until: null, available_days: null, variants, ...extra,
});
const cat = (slug: string, name: string, items: MenuItem[], extra: Partial<Category> = {}): Category => ({
  id: slug, name, slug, subtitle: null, description: null, image_url: null, sort_order: 0, is_active: true, items, ...extra,
});
const sizes = (p: number[]) => ["Small", "Medium", "Large", "X-Large"].map((l, k) => v(l, p[k]));

describe("menu PDF content", () => {
  const menu: Menu = {
    addOnGroups: [],
    categories: [
      cat("traditional-pizzas", "Traditional Pizzas", [item("Chicken Tikka Pizza", sizes([450, 830, 1100, 1650]), { is_featured: true }), item("Fajita", sizes([450, 830, 1100, 1650]), { is_spicy: true })]),
      cat("fries", "Fries", [item("Plain Fries", [v("Small", 60), v("Medium", 170), v("Large", 300)]), item("Loaded Fries", [v("Half", 350), v("Full", 550)])], { subtitle: "Curated Fries Collection" }),
      cat("burgers", "Burgers", [item("Zinger Burger", [v("Regular", 300)], { description: "Crispy zinger." }), item("Spin Roll", [v("4 pcs", 480)])]),
      cat("happy-hour-deals", "Happy Hour Deals", [item("Lunch Deal", [v("Deal", 1250)], { type: "DEAL", includes: ["1 Zinger", "1 fries"], available_from: "12:00", available_until: "16:00" })]),
    ],
  };
  const [pizzas, fries, burgers, happy] = buildSections(menu);

  it("pizza-style categories get S / M / L / XL price columns", () => {
    expect(pizzas.cellLabels).toEqual(["S", "M", "L", "XL"]);
    expect(pizzas.items[0].cells).toEqual(["450", "830", "1,100", "1,650"]);
    expect(pizzas.items[0].tags).toEqual(["Popular"]);
    expect(pizzas.items[1].tags).toEqual(["Spicy"]);
  });

  it("mixed sizes: short ones inline, long ones as 'from' + a sizes line", () => {
    expect(fries.cellLabels).toBeNull();
    expect(fries.note).toBe("Curated Fries Collection");
    expect(fries.items[0]).toMatchObject({ price: "from 60", sizes: "Small 60 · Medium 170 · Large 300" });
    expect(fries.items[1]).toMatchObject({ price: "Half 350 / Full 550", sizes: null });
  });

  it("single prices; 'Regular' / 'Deal' labels are hidden, others shown", () => {
    expect(burgers.items[0]).toMatchObject({ price: "300", desc: "Crispy zinger." });
    expect(burgers.items[1].price).toBe("4 pcs 480");
  });

  it("deals: highlight box, what's included, and deal hours", () => {
    expect(happy.highlight).toBe(true);
    expect(happy.note).toBe("Deals");
    expect(happy.items[0]).toMatchObject({ price: "1,250", desc: "1 Zinger, 1 fries", hours: "12 PM – 4 PM" });
  });

  it("add-ons: flat and per-size prices", () => {
    const g: AddOnGroup = {
      id: "g", name: "Toppings", slug: "t", description: null, min_select: 0, max_select: null, sort_order: 0, is_active: true, category_ids: [], item_ids: [],
      add_ons: [
        { id: "a", group_id: "g", name: "Cheese Slice", price: 60, sort_order: 0, is_available: true, prices: [] },
        { id: "b", group_id: "g", name: "Extra Chicken", price: null, sort_order: 1, is_available: true, prices: [{ size_label: "Small", price: 70 }, { size_label: "Large", price: 150 }] },
      ],
    };
    expect(buildAddOns([g])[0].lines).toEqual([{ name: "Cheese Slice", price: "+60" }, { name: "Extra Chicken", price: "Small +70 / Large +150" }]);
  });

  it("text helpers", () => {
    expect(shorten("short")).toBe("short");
    const long = shorten("word ".repeat(60), 50);
    expect(long.length).toBeLessThanOrEqual(51);
    expect(long.endsWith("…")).toBe(true);
    const day = { open: "10:30", close: "02:00" };
    expect(hoursLine({ mon: day, tue: day, wed: day, thu: day, fri: day, sat: day, sun: day })).toBe("Open daily 10:30 AM – 2 AM");
    expect(hoursLine({ mon: day })).toBeNull();
  });
});

describe("menu PDF page packing", () => {
  // a big menu: 18 categories with 3–9 items each, some long
  const big: Menu = {
    addOnGroups: [],
    categories: Array.from({ length: 18 }, (_, c) =>
      cat(`c${c}`, `Category ${c}`, Array.from({ length: 3 + (c % 7) }, (_, i) => item(`Dish ${c}-${i} with a fairly long name`, [v("Regular", 100 + i)], { description: "A tasty description that runs over one line on the printed menu for sure." }))),
    ),
  };
  const sections = buildSections(big);
  const pages = packPages(sections, [{ name: "Extras", lines: [{ name: "Cheese", price: "+60" }] }]);
  const blocks = pages.flatMap((p) => [...p.columns[0], ...p.columns[1]]);
  const sectionBlocks = blocks.filter((b): b is Extract<Block, { kind: "section" }> => b.kind === "section");

  it("every dish appears exactly once, in menu order", () => {
    const placed = sectionBlocks.flatMap((b) => b.items.map((i) => i.name));
    expect(placed).toEqual(sections.flatMap((s) => s.items.map((i) => i.name)));
  });

  it("never leaves a single dish alone when a category is split", () => {
    for (const b of sectionBlocks) if (b.cont || b.items.length < b.section.items.length) expect(b.items.length).toBeGreaterThanOrEqual(2);
  });

  it("columns stay within the page", () => {
    pages.forEach((p, i) => {
      for (const col of p.columns) {
        const h = col.reduce((t, b) => t + blockHeight(b) + 15, 0);
        expect(h).toBeLessThanOrEqual((841.89 - 34 - 26 - 34 - (i === 0 ? 92 : 50)) + 15);
      }
    });
  });

  it("extras and the card use free space at the bottom of the last page's left column", () => {
    // left column nearly full of one category, right column full of another: the card must
    // not start a new page when there is room left in either column of the last page
    const menu2: Menu = {
      addOnGroups: [],
      categories: [cat("a", "A", Array.from({ length: 6 }, (_, i) => item(`A${i}`, [v("Regular", 100)]))), cat("b", "B", Array.from({ length: 14 }, (_, i) => item(`B${i}`, [v("Regular", 100)], { description: "Two lines of description text for this dish so it is a bit taller than usual." })))],
    };
    const p2 = packPages(buildSections(menu2), [{ name: "Extras", lines: [{ name: "Cheese", price: "+60" }] }]);
    expect(p2).toHaveLength(1);
    expect(p2[0].columns.flat().map((b) => b.kind)).toContain("info");
  });

  it("extras and the scan-to-order card come last", () => {
    expect(blocks.at(-1)?.kind).toBe("info");
    expect(blocks.filter((b) => b.kind === "addons")).toHaveLength(1);
    expect(blocks.findIndex((b) => b.kind === "addons")).toBeGreaterThan(blocks.findLastIndex((b) => b.kind === "section") - 2);
  });
});
