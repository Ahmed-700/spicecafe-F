import { describe, expect, it } from "vitest";
import { canTransition, mobileNumber, normalizePhone, typeMobile, nextStatus, formatRs } from "./format";
import { isWithinHours } from "./hours";
import { cleanDetails, detailErrors, EMPTY_DETAILS } from "./order-details";
import { addOnPrice, priceCart, priceMenuCart, unitPrice } from "./pricing";
import { buildOrderMessage } from "./whatsapp-order";
import type { AddOnGroup, Category, Menu, MenuItem, OrderType } from "./types";

const v = (id: string, label: string, price: number, price_dine_in: number | null = null) => ({
  id,
  label,
  price,
  price_dine_in,
  sort_order: 0,
  is_available: true,
});

const item = (id: string, category_id: string, name: string, variants: MenuItem["variants"]): MenuItem => ({
  id,
  category_id,
  type: "ITEM",
  name,
  slug: id,
  section: null,
  tagline: null,
  description: null,
  includes: [],
  serving_note: null,
  image_url: null,
  is_spicy: false,
  is_new: false,
  is_featured: false,
  is_available: true,
  sort_order: 0,
  available_from: null,
  available_until: null,
  available_days: null,
  variants,
});

const cat = (id: string, items: MenuItem[]): Category => ({
  id,
  name: id,
  slug: id,
  subtitle: null,
  description: null,
  image_url: null,
  sort_order: 0,
  is_active: true,
  items,
});

const student = item("student", "burgers", "Student Burger", [v("student-r", "Regular", 180, 150)]);
const zinger = item("zinger", "burgers", "Zinger Burger", [v("zinger-r", "Regular", 300)]);
const tikka = item("tikka", "pizzas", "Chicken Tikka Pizza", [
  v("tikka-s", "Small", 450),
  v("tikka-m", "Medium", 830),
  v("tikka-l", "Large", 1100),
  v("tikka-xl", "X-Large", 1650),
]);
const deal = { ...item("teen", "deals", "Teen Ka Tadka", [v("teen-d", "Deal", 1000)]), type: "DEAL" as const };

const groups: AddOnGroup[] = [
  {
    id: "g-burger",
    name: "Burger Extras",
    slug: "burger-extras",
    description: null,
    min_select: 0,
    max_select: null,
    sort_order: 1,
    is_active: true,
    category_ids: ["burgers"],
    item_ids: [],
    add_ons: [{ id: "cheese", group_id: "g-burger", name: "Cheese Slice", price: 60, sort_order: 1, is_available: true, prices: [] }],
  },
  {
    id: "g-top",
    name: "Extra Toppings",
    slug: "extra-toppings",
    description: null,
    min_select: 0,
    max_select: null,
    sort_order: 2,
    is_active: true,
    category_ids: ["pizzas"],
    item_ids: [],
    add_ons: [
      {
        id: "chicken-top",
        group_id: "g-top",
        name: "Extra Chicken Topping",
        price: null,
        sort_order: 1,
        is_available: true,
        prices: [
          { size_label: "Small", price: 70 },
          { size_label: "Medium", price: 100 },
          { size_label: "Large", price: 150 },
          { size_label: "X-Large", price: 200 },
        ],
      },
    ],
  },
];

const menu: Menu = {
  categories: [cat("burgers", [student, zinger]), cat("pizzas", [tikka]), cat("deals", [deal])],
  addOnGroups: groups,
};
const settings = { delivery_fee: 100, free_delivery_above: 2000, minimum_order: 300 };

describe("pricing", () => {
  it("uses the dine-in override only for dine-in", () => {
    expect(unitPrice(student.variants[0], "DINE_IN")).toBe(150);
    expect(unitPrice(student.variants[0], "TAKEAWAY")).toBe(180);
    expect(unitPrice(student.variants[0], "DELIVERY")).toBe(180);
  });

  it("prices extra toppings by pizza size", () => {
    const top = groups[1].add_ons[0];
    expect(addOnPrice(top, "Small")).toBe(70);
    expect(addOnPrice(top, "X-Large")).toBe(200);
    expect(addOnPrice(top, "Regular")).toBeNull();
  });

  it("adds per-size add-ons and multiplies by quantity", () => {
    const t = priceCart(menu, [{ itemId: "tikka", variantId: "tikka-l", addOnIds: ["chicken-top"], quantity: 2 }], "TAKEAWAY", settings);
    expect(t.lines[0].lineTotal).toBe((1100 + 150) * 2);
    expect(t.total).toBe(2500);
  });

  it("adds flat add-ons (cheese slice on a burger)", () => {
    const t = priceCart(menu, [{ itemId: "zinger", variantId: "zinger-r", addOnIds: ["cheese"], quantity: 1 }], "DINE_IN", settings);
    expect(t.subtotal).toBe(360);
  });

  it("rejects an add-on that doesn't belong to the item", () => {
    const t = priceCart(menu, [{ itemId: "tikka", variantId: "tikka-s", addOnIds: ["cheese"], quantity: 1 }], "DELIVERY", settings);
    expect(t.lines[0].ok).toBe(false);
    expect(t.subtotal).toBe(0);
  });

  it("prices deals as a single variant", () => {
    const t = priceCart(menu, [{ itemId: "teen", variantId: "teen-d", addOnIds: [], quantity: 1 }], "TAKEAWAY", settings);
    expect(t.subtotal).toBe(1000);
  });

  it("charges the delivery fee below the free-delivery threshold only", () => {
    const small = priceCart(menu, [{ itemId: "zinger", variantId: "zinger-r", addOnIds: [], quantity: 1 }], "DELIVERY", settings);
    expect(small.deliveryFee).toBe(100);
    expect(small.total).toBe(400);
    const big = priceCart(menu, [{ itemId: "tikka", variantId: "tikka-xl", addOnIds: [], quantity: 2 }], "DELIVERY", settings);
    expect(big.deliveryFee).toBe(0);
    const pickup = priceCart(menu, [{ itemId: "zinger", variantId: "zinger-r", addOnIds: [], quantity: 1 }], "TAKEAWAY", settings);
    expect(pickup.deliveryFee).toBe(0);
  });

  it("flags the minimum order", () => {
    const t = priceCart(menu, [{ itemId: "student", variantId: "student-r", addOnIds: [], quantity: 1 }], "DINE_IN", settings);
    expect(t.meetsMinimum).toBe(false);
  });

  it("flags sold-out items and leaves them out of the total", () => {
    const soldOut: Menu = {
      ...menu,
      categories: [cat("burgers", [{ ...zinger, is_available: false }, student])],
    };
    const t = priceCart(
      soldOut,
      [
        { itemId: "zinger", variantId: "zinger-r", addOnIds: [], quantity: 1 },
        { itemId: "student", variantId: "student-r", addOnIds: [], quantity: 1 },
      ],
      "TAKEAWAY",
      settings,
    );
    expect(t.errors).toHaveLength(1);
    expect(t.subtotal).toBe(180);
  });

  it("formats rupees", () => {
    expect(formatRs(1100)).toBe("Rs 1,100");
  });
});

describe("WhatsApp order message", () => {
  it("lists items with size, extras, notes, prices and the total", () => {
    const msg = buildOrderMessage(
      "Spices Cafe",
      [
        { name: "Chicken Tikka Pizza", variantLabel: "Large", quantity: 2, addOnNames: ["Extra Chicken Topping"], notes: "", lineTotal: 2500 },
        { name: "Zinger Burger", variantLabel: "Regular", quantity: 1, addOnNames: ["Cheese Slice"], notes: "less spicy", lineTotal: 360 },
        { name: "Teen Ka Tadka", variantLabel: "Deal", quantity: 1, addOnNames: [], notes: "", lineTotal: 1000 },
      ],
      3860,
    );
    expect(msg).toBe(
      [
        "Assalam-o-Alaikum Spices Cafe! I want to order:",
        "",
        "• 2 × Chicken Tikka Pizza (Large) + Extra Chicken Topping – Rs 2,500",
        "• 1 × Zinger Burger + Cheese Slice – Rs 360",
        "   Note: less spicy",
        "• 1 × Teen Ka Tadka – Rs 1,000",
        "",
        "Total: Rs 3,860",
      ].join("\n"),
    );
  });

  it("shows a timed deal's hours", () => {
    const msg = buildOrderMessage(
      "Spices Cafe",
      [{ name: "Lunch Deal", variantLabel: "Deal", quantity: 1, addOnNames: [], notes: "no onions", lineTotal: 800, hours: "12 PM – 4 PM" }],
      800,
    );
    expect(msg).toContain("• 1 × Lunch Deal – Rs 800\n   Deal hours: 12 PM – 4 PM\n   Note: no onions");
  });
});

describe("order details in the WhatsApp message", () => {
  const line = [{ name: "Zinger Burger", variantLabel: "Regular", quantity: 1, addOnNames: [], notes: "", lineTotal: 300 }];
  const d = { ...EMPTY_DETAILS, name: " Ali ", address: "House 12\n Street 3 ", phone: "+92 321-1234567", table: "4" };
  const end = (type: OrderType, patch = {}) => buildOrderMessage("Spices Cafe", line, 300, { ...d, type, ...patch }).split("Total: Rs 300")[1];

  it("adds only the lines that belong to the order type", () => {
    expect(end("DELIVERY")).toBe("\n\n*Order type:* Delivery\n*Name:* Ali\n*Address:* House 12, Street 3\n*Call number:* 0321 1234567");
    expect(end("TAKEAWAY")).toBe("\n\n*Order type:* Take Away\n*Name:* Ali");
    expect(end("DINE_IN")).toBe("\n\n*Order type:* Dine-in\n*Name:* Ali\n*Table:* 4");
  });

  it("leaves out empty optional lines", () => {
    expect(end("DINE_IN", { table: "" })).not.toContain("Table");
  });

  it("says what is missing, in screen order", () => {
    const fields = (x: object) => detailErrors({ ...EMPTY_DETAILS, ...x }).map((e) => e.field);
    expect(fields({})).toEqual(["type", "name"]);
    expect(fields({ type: "DELIVERY", name: "  " })).toEqual(["name", "address", "phone"]);
    expect(fields({ type: "DELIVERY", name: "Ali", address: "House 12", phone: "0321 123" })).toEqual(["phone"]);
    expect(fields({ type: "DELIVERY", name: "Ali", address: "House 12", phone: "3211234567" })).toEqual([]);
    expect(fields({ type: "TAKEAWAY", name: "Ali" })).toEqual([]);
    expect(fields({ type: "DINE_IN", name: "Ali" })).toEqual([]);
  });

  it("ignores damaged saved details and limits their length", () => {
    expect(cleanDetails("oops")).toEqual(EMPTY_DETAILS);
    expect(cleanDetails({ type: "DRONE", name: 5, address: "x".repeat(500) })).toEqual({ ...EMPTY_DETAILS, address: "x".repeat(200) });
  });
});

describe("cart prices by order type", () => {
  it("uses the dine-in price only for dine-in", () => {
    const menu: Menu = { categories: [cat("c", [item("i", "c", "Student Burger", [v("a", "Regular", 200, 250), v("b", "Large", 300)])])], addOnGroups: [] };
    const lines = ["a", "b"].map((variantId) => ({ itemId: "i", variantId, addOnIds: [], quantity: 1 }));
    expect(priceMenuCart(menu, lines).subtotal).toBe(500);
    expect(priceMenuCart(menu, lines, "DELIVERY").subtotal).toBe(500);
    expect(priceMenuCart(menu, lines, "DINE_IN").subtotal).toBe(550);
  });
});

describe("SIM call number", () => {
  it.each(["03211234567", "0321 1234567", "0321-1234567", "+92 321 1234567", "+923211234567", "923211234567", "0092 321 1234567", "3211234567", "(0321) 123 4567", "+92 (0)321 1234567", "\u202a+92 321 1234567\u202c"])(
    "%s is accepted",
    (input) => expect(mobileNumber(input)).toBe("0321 1234567"),
  );
  it.each(["", "0321", "0321 123456", "0321 12345678", "0421 1234567", "065 1234567", "+1 321 1234567", "+44 3211234567", "+3211234567", "hello"])("%s is refused", (input) =>
    expect(mobileNumber(input)).toBeNull(),
  );

  const typed = (keys: string) => [...keys].reduce((v, k) => typeMobile(v + k, v.length + 1).text, "");
  it("adds the space while typing, whichever way it is written", () => {
    expect(typed("0321")).toBe("0321");
    expect(typed("03211")).toBe("0321 1");
    for (const keys of ["03211234567", "0321 1234567", "0321-1234567", "+92 321 1234567", "923211234567", "0092 321 1234567"]) expect(typed(keys)).toBe("0321 1234567");
  });
  it("keeps the cursor on the digit being corrected", () => {
    expect(typeMobile("032 1234567", 3)).toEqual({ text: "0321 234567", caret: 3 });
    expect(typeMobile("0325 1234567", 4)).toEqual({ text: "0325 1234567", caret: 4 });
    expect(typeMobile("0321 1239", 9)).toEqual({ text: "0321 1239", caret: 9 });
  });
});

describe("phone validation", () => {
  it.each([
    ["03491919877", "03491919877"],
    ["0349-1919877", "03491919877"],
    ["+92 349 1919877", "03491919877"],
    ["923491919877", "03491919877"],
    ["12345", null],
    ["0449-1919877", null],
  ])("%s -> %s", (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });
});

describe("order status rules", () => {
  it("follows the delivery flow", () => {
    expect(nextStatus("READY", "DELIVERY")).toBe("OUT_FOR_DELIVERY");
    expect(nextStatus("READY", "TAKEAWAY")).toBe("COMPLETED");
  });
  it("blocks skipping and changes after completion", () => {
    expect(canTransition("PENDING", "READY", "DELIVERY")).toBe(false);
    expect(canTransition("COMPLETED", "CANCELLED", "DELIVERY")).toBe(false);
    expect(canTransition("PREPARING", "CANCELLED", "DINE_IN")).toBe(true);
  });
});

describe("opening hours", () => {
  // 2026-11-26 is a Thursday. 15:00 UTC = 20:00 in Pakistan (UTC+5).
  const at = (iso: string) => new Date(iso);
  it("is open inside today's hours", () => {
    expect(isWithinHours({ thu: { open: "12:00", close: "23:00" } }, at("2026-11-26T15:00:00Z"), "Asia/Karachi")).toBe(true);
  });
  it("handles hours that run past midnight", () => {
    const hours = { wed: { open: "18:00", close: "02:00" } };
    // Thursday 01:00 PKT = Wednesday 20:00 UTC
    expect(isWithinHours(hours, at("2026-11-25T20:00:00Z"), "Asia/Karachi")).toBe(true);
    // Thursday 03:00 PKT
    expect(isWithinHours(hours, at("2026-11-25T22:00:00Z"), "Asia/Karachi")).toBe(false);
  });
  it("is closed on a day with no hours", () => {
    expect(isWithinHours({ fri: { open: "12:00", close: "23:00" } }, at("2026-11-26T15:00:00Z"), "Asia/Karachi")).toBe(false);
  });
});
