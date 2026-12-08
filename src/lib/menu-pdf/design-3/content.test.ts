import { describe, expect, test } from "vitest";
import type { AddOnGroup, Category, Menu, MenuItem } from "../../types";
import { addOnsFor, buildPages3, groupsFor, themeFor } from "./content";

let n = 0;
function item(name: string, variants: [string, number, number?][], extra: Partial<MenuItem> = {}): MenuItem {
  n++;
  return {
    id: `i${n}`, name, slug: `i${n}`, type: "ITEM", is_new: false, section: null, tagline: null, includes: [], is_spicy: false,
    image_url: `https://x.supabase.co/storage/v1/object/public/menu-images/item/${n}.webp`, sort_order: n, category_id: "c",
    description: null, is_featured: false, is_available: true, serving_note: null, available_days: null, available_from: null, available_until: null,
    variants: variants.map(([label, price, dine], k) => ({ id: `v${n}-${k}`, label, price, price_dine_in: dine ?? null, sort_order: k, is_available: true })),
    ...extra,
  } as MenuItem;
}
const cat = (slug: string, items: MenuItem[], extra: Partial<Category> = {}): Category =>
  ({ id: slug, name: slug, slug, subtitle: null, description: null, image_url: "https://x.supabase.co/c.webp", sort_order: 0, is_active: true, items, ...extra }) as Category;
const deal = (name: string, price: number) => item(name, [["Deal", price]], { type: "DEAL", includes: ["1 x Burger"] });
const group = (name: string, addOns: { name: string; price?: number; prices?: [string, number][] }[], categoryIds: string[], itemIds: string[] = []): AddOnGroup =>
  ({
    id: name, name, slug: name, description: null, min_select: 0, max_select: null, sort_order: 0, is_active: true,
    add_ons: addOns.map((a, k) => ({ id: `${name}${k}`, group_id: name, name: a.name, price: a.price ?? null, sort_order: k, is_available: true, prices: (a.prices ?? []).map(([size_label, price]) => ({ size_label, price })) })),
    category_ids: categoryIds,
    item_ids: itemIds,
  }) as AddOnGroup;

describe("page styles", () => {
  test("known categories get the printed menu's style", () => {
    expect(themeFor(cat("appetizers", [item("Nuggets", [["5 pcs", 300]])]))).toBe("burgundy");
    expect(themeFor(cat("burgers", [item("Zinger", [["Regular", 300]])]))).toBe("ornate");
    expect(themeFor(cat("family-deals", [deal("A", 1)]))).toBe("family");
  });
  test("a new category gets a style from its content", () => {
    expect(themeFor(cat("combo-deals", [deal("A", 1), deal("B", 2)]))).toBe("dealsStack");
    expect(themeFor(cat("combo-deals", [deal("A", 1), deal("B", 2), deal("C", 3), deal("D", 4)]))).toBe("dealsGrid");
    expect(themeFor(cat("calzones", [item("A", [["S", 1], ["L", 2]]), item("B", [["S", 1], ["L", 2]])]))).toBe("pizzaSig");
    expect(themeFor(cat("desserts", [item("Brownie", [["Regular", 200]], { description: "Warm" })]))).toBe("ornate");
    expect(themeFor(cat("starters", [item("A", [["Regular", 1]], { section: "Wings" })]))).toBe("burgundy");
  });
});

describe("groupsFor", () => {
  test("consecutive items with the same section form one numbered group", () => {
    const groups = groupsFor([
      item("Classic Nuggets", [["5 pcs", 300]], { section: "Chicken Nuggets" }),
      item("Arabian Nuggets", [["5 pcs", 350]], { section: "Chicken Nuggets" }),
      item("Hot Wings", [["5 pcs", 300]], { section: "Wings" }),
      item("Hot Shots", [["5 pcs", 300]]),
    ]);
    expect(groups.map((g) => [g.title, g.items.length])).toEqual([["Chicken Nuggets", 2], ["Wings", 1], ["Hot Shots", 1]]);
  });
});

describe("add-ons", () => {
  const pizzas = cat("traditional-pizzas", [item("Tikka", [["Small", 450]])]);
  const burgers = cat("burgers", [item("Zinger", [["Regular", 300]])]);
  const groups = [
    group("Burger Extras", [{ name: "Cheese Slice", price: 60 }], ["burgers"]),
    group("Extra Toppings", [{ name: "Extra Chicken Topping", prices: [["Small", 70], ["Large", 150]] }, { name: "Extra Cheese Topping", prices: [["Small", 70], ["Large", 150]] }], ["traditional-pizzas"]),
  ];
  test("toppings with the same sized prices share one line", () => {
    expect(addOnsFor(groups, pizzas)).toEqual([
      { name: "Extra Toppings (Chicken / Cheese)", prices: [{ label: "Small", value: 70, dineIn: null }, { label: "Large", value: 150, dineIn: null }] },
    ]);
  });
  test("a flat add-on for burgers, skipped where it is already a menu item", () => {
    expect(addOnsFor(groups, burgers)).toEqual([{ name: "Cheese Slice", prices: [{ label: null, value: 60, dineIn: null }] }]);
    expect(addOnsFor(groups, burgers, ["Cheese Slice"])).toEqual([]);
  });
});

describe("buildPages3", () => {
  const m = {
    categories: [
      cat("new-launches", [item("Combo", [["Deal", 1100]], { type: "DEAL", is_new: true }), item("Doner", [["Regular", 1100]])]),
      cat("burgers", [item("Student Burger", [["Regular", 180, 150]])]),
      cat("signature-pizzas", [item("Special", [["Small", 550], ["Large", 1450]])]),
      cat("crust-pizza", [item("Royal Crust", [["Medium", 1000]])]),
      cat("prime-chicken-broast", [item("Broast", [["3 Pcs", 500], ["6 Pcs", 1000]])]),
      cat("extras", [item("Cheese Slice", [["Regular", 60]])]),
      cat("beverages", [item("Coke", [["Regular", 80]])]),
      cat("empty", []),
    ],
    addOnGroups: [group("Burger Extras", [{ name: "Cheese Slice", price: 60 }], ["burgers"])],
  } as unknown as Menu;
  const pages = buildPages3(m);

  test("one poster per new launch, alternating styles", () => {
    expect(pages.filter((p) => p.theme === "launch").map((p) => p.variant)).toEqual([0, 1]);
  });
  test("small categories join their host page; a missing host gives them their own page", () => {
    expect(pages.map((p) => p.theme === "launch" ? "poster" : p.key)).toEqual(["poster", "poster", "burgers", "signature-pizzas", "prime-chicken-broast", "extras"]);
    expect(pages.find((p) => p.key === "signature-pizzas")!.guests.map((g) => g.slug)).toEqual(["crust-pizza"]);
    expect(pages.find((p) => p.key === "extras")!.guests.map((g) => g.slug)).toEqual(["beverages"]);
  });
  test("dine-in price and add-on badge come through", () => {
    const burgersPage = pages.find((p) => p.key === "burgers")!;
    expect(burgersPage.main.items[0].prices).toEqual([{ label: null, value: 180, dineIn: 150 }]);
    expect(burgersPage.addOns.map((a) => a.name)).toEqual(["Cheese Slice"]);
    // already listed as an Extras item, so not repeated there
    expect(pages.find((p) => p.key === "extras")!.addOns).toEqual([]);
  });
});
