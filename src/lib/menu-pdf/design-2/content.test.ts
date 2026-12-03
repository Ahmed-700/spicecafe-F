import { describe, expect, test } from "vitest";
import type { Category, Menu, MenuItem } from "../../types";
import { buildSections2, rows, tableColumns } from "./content";

let n = 0;
function item(name: string, variants: [string, number][], extra: Partial<MenuItem> = {}): MenuItem {
  n++;
  return {
    id: `i${n}`, name, slug: `i${n}`, type: "ITEM", is_new: false, section: null, tagline: null, includes: [], is_spicy: false,
    image_url: `https://x.supabase.co/storage/v1/object/public/menu-images/item/${n}.webp`, sort_order: n, category_id: "c",
    description: null, is_featured: false, is_available: true, serving_note: null, available_days: null, available_from: null, available_until: null,
    variants: variants.map(([label, price], k) => ({ id: `v${n}-${k}`, item_id: `i${n}`, label, price, sort_order: k, is_default: k === 0 })),
    ...extra,
  } as MenuItem;
}
const cat = (slug: string, items: MenuItem[], extra: Partial<Category> = {}): Category =>
  ({ id: slug, name: slug, slug, subtitle: null, description: null, image_url: "https://x.supabase.co/c.webp", sort_order: 0, is_active: true, items, ...extra }) as Category;
const menu = (categories: Category[]): Menu => ({ categories, addOnGroups: [] }) as unknown as Menu;

describe("tableColumns", () => {
  test("shared sizes, with one item missing a size and one with a single size", () => {
    const sizes: [string, number][] = [["Small", 1], ["Medium", 2], ["Large", 3], ["X-Large", 4]];
    expect(tableColumns([item("a", sizes), item("b", sizes.slice(0, 3)), item("c", [["Large", 9]])])).toEqual(["Small", "Medium", "Large", "X-Large"]);
  });
  test("not a table: mostly single prices, sizes in a different order, or more than 4 sizes", () => {
    expect(tableColumns([item("a", [["Regular", 1]]), item("b", [["Regular", 2]])])).toBeNull();
    expect(tableColumns([item("a", [["S", 1], ["M", 2]]), item("b", [["M", 1], ["S", 2]])])).toBeNull();
    const five: [string, number][] = [["a", 1], ["b", 2], ["c", 3], ["d", 4], ["e", 5]];
    expect(tableColumns([item("a", five), item("b", five)])).toBeNull();
  });
});

describe("buildSections2", () => {
  const sections = buildSections2(
    menu([
      cat("new-launches", [item("Combo", [["Deal", 1100]], { type: "DEAL", includes: ["1 x Sandwich", "Fries"] })]),
      cat("burger-deals", [item("Solo", [["Deal", 400]], { type: "DEAL", includes: ["Burger"] }), item("Duo", [["Deal", 800]], { type: "DEAL" })]),
      cat("pizzas", [item("Tikka", [["Small", 450], ["Large", 1100]]), item("Fajita", [["Small", 450], ["Large", 1200]])]),
      cat("burgers", [item("Zinger", [["Regular", 300]], { description: "Crispy" }), item("Beef", [["Regular", 450]], { is_spicy: true })]),
      cat("drinks", [item("Coke", [["Regular", 80]]), item("Water", [["Regular", 50]])]),
      cat("empty", []),
    ]),
  );
  test("numbers the non-empty categories and picks a layout for each", () => {
    expect(sections.map((s) => [s.number, s.key, s.layout])).toEqual([
      [1, "new-launches", "feature"],
      [2, "burger-deals", "deals"],
      [3, "pizzas", "table"],
      [4, "burgers", "cards"],
      [5, "drinks", "table"],
    ]);
  });
  test("prices, pills, columns and tags", () => {
    expect(sections[0].pill).toBe("New Launch");
    expect(sections[0].items[0].prices).toEqual([{ label: null, value: "RS 1,100" }]);
    expect(sections[0].items[0].includes).toEqual(["1 x Sandwich", "Fries"]);
    expect(sections[2].columns).toEqual(["Small", "Large"]);
    expect(sections[2].items[1].cells).toEqual(["450", "1,200"]);
    expect(sections[3].items[1].tags).toEqual(["Spicy"]);
    expect(sections[4].items[0].cells).toBeNull();
  });
  test("only https photos are used", () => {
    const s = buildSections2(menu([cat("x", [item("a", [["Regular", 1]], { image_url: "http://evil/a.png" })], { image_url: "file:///etc/passwd" })]));
    expect(s[0].items[0].photo).toBeNull();
    expect(s[0].photo).toBeNull();
  });
});

test("rows", () => {
  expect(rows([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
});
