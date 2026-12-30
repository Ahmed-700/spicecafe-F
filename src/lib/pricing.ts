// Pure pricing logic shared by the cart UI and tests. It mirrors
// public._price_order in the database, which is what actually charges the
// customer: the server never trusts these numbers, but the customer should
// see exactly the same total before placing the order.

import type { AddOn, AddOnGroup, Menu, MenuItem, OrderType, Settings, Variant } from "./types";

/**
 * The website is an online menu that sends orders by WhatsApp, so there is no
 * delivery fee, and the menu shows the normal (take away / delivery) prices with
 * the dine-in price as a note. The cart uses dine-in prices once Dine-in is chosen.
 */
export const MENU_PRICE_TYPE: OrderType = "TAKEAWAY";
const NO_FEES = { delivery_fee: 0, free_delivery_above: null, minimum_order: 0 };

/** Prices the website's cart: no fees, normal prices until an order type is chosen. */
export function priceMenuCart(menu: Menu, lines: CartLineInput[], orderType: OrderType | null = null) {
  return priceCart(menu, lines, orderType ?? MENU_PRICE_TYPE, NO_FEES);
}

export type CartLineInput = {
  itemId: string;
  variantId: string;
  addOnIds: string[];
  quantity: number;
};

export type PricedLine = {
  ok: boolean;
  error: string | null;
  item: MenuItem | null;
  variant: Variant | null;
  unitPrice: number;
  addOns: { id: string; name: string; price: number }[];
  addOnsTotal: number;
  quantity: number;
  lineTotal: number;
};

export type CartTotals = {
  lines: PricedLine[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  minimumOrder: number;
  meetsMinimum: boolean;
  errors: string[];
};

/** Variant price for an order type (Dine-in override, e.g. Student Burger). */
export function unitPrice(variant: Pick<Variant, "price" | "price_dine_in">, orderType: OrderType) {
  return orderType === "DINE_IN" && variant.price_dine_in != null ? variant.price_dine_in : variant.price;
}

/** Add-on price for the chosen size, or null when it isn't offered for that size. */
export function addOnPrice(addOn: Pick<AddOn, "price" | "prices">, variantLabel: string): number | null {
  const sized = addOn.prices.find((p) => p.size_label === variantLabel);
  if (sized) return sized.price;
  return addOn.price;
}

/** Add-on groups that apply to an item (linked to the item or to its category). */
export function groupsForItem(item: Pick<MenuItem, "id" | "category_id">, groups: AddOnGroup[]) {
  return groups
    .filter((g) => g.is_active && (g.item_ids.includes(item.id) || g.category_ids.includes(item.category_id)))
    .sort((a, b) => a.sort_order - b.sort_order);
}

/** Lowest price shown on cards ("from Rs X"). */
export function fromPrice(item: MenuItem, orderType: OrderType = "DELIVERY") {
  const prices = item.variants.filter((v) => v.is_available).map((v) => unitPrice(v, orderType));
  return prices.length ? Math.min(...prices) : Math.min(...item.variants.map((v) => v.price));
}

export function findItem(menu: Menu, itemId: string) {
  for (const c of menu.categories) {
    const item = c.items.find((i) => i.id === itemId);
    if (item) return { item, category: c };
  }
  return null;
}

export function priceLine(menu: Menu, line: CartLineInput, orderType: OrderType): PricedLine {
  const base: PricedLine = {
    ok: false,
    error: null,
    item: null,
    variant: null,
    unitPrice: 0,
    addOns: [],
    addOnsTotal: 0,
    quantity: line.quantity,
    lineTotal: 0,
  };
  const found = findItem(menu, line.itemId);
  const variant = found?.item.variants.find((v) => v.id === line.variantId) ?? null;
  if (!found || !variant) return { ...base, error: "This item is no longer on the menu" };

  const { item, category } = found;
  base.item = item;
  base.variant = variant;
  if (!item.is_available || !variant.is_available || !category.is_active) {
    return { ...base, error: `${item.name} (${variant.label}) is sold out` };
  }
  if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 50) {
    return { ...base, error: `Please choose a quantity between 1 and 50 for ${item.name}` };
  }

  const groups = groupsForItem(item, menu.addOnGroups);
  const ids = [...new Set(line.addOnIds)];
  const addOns: PricedLine["addOns"] = [];
  for (const id of ids) {
    const group = groups.find((g) => g.add_ons.some((a) => a.id === id));
    const addOn = group?.add_ons.find((a) => a.id === id);
    const price = addOn ? addOnPrice(addOn, variant.label) : null;
    if (!group || !addOn || !addOn.is_available || price == null) {
      return { ...base, error: `An extra chosen for ${item.name} is not available` };
    }
    addOns.push({ id, name: addOn.name, price });
  }
  for (const g of groups) {
    const chosen = g.add_ons.filter((a) => ids.includes(a.id)).length;
    if (g.max_select != null && chosen > g.max_select) {
      return { ...base, error: `Too many extras chosen for ${item.name}` };
    }
    if (chosen < g.min_select) {
      return { ...base, error: `Please choose the required options for ${item.name}` };
    }
  }

  const unit = unitPrice(variant, orderType);
  const addOnsTotal = addOns.reduce((s, a) => s + a.price, 0);
  return {
    ...base,
    ok: true,
    unitPrice: unit,
    addOns,
    addOnsTotal,
    lineTotal: (unit + addOnsTotal) * line.quantity,
  };
}

export function deliveryFeeFor(
  subtotal: number,
  orderType: OrderType,
  settings: Pick<Settings, "delivery_fee" | "free_delivery_above">,
) {
  if (orderType !== "DELIVERY") return 0;
  if (settings.free_delivery_above != null && subtotal >= settings.free_delivery_above) return 0;
  return settings.delivery_fee;
}

export function priceCart(
  menu: Menu,
  lines: CartLineInput[],
  orderType: OrderType,
  settings: Pick<Settings, "delivery_fee" | "free_delivery_above" | "minimum_order">,
): CartTotals {
  const priced = lines.map((l) => priceLine(menu, l, orderType));
  const subtotal = priced.reduce((s, l) => s + (l.ok ? l.lineTotal : 0), 0);
  const deliveryFee = deliveryFeeFor(subtotal, orderType, settings);
  return {
    lines: priced,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    minimumOrder: settings.minimum_order,
    meetsMinimum: subtotal >= settings.minimum_order,
    errors: priced.filter((l) => !l.ok).map((l) => l.error!),
  };
}
