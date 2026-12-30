import type { OrderType } from "./types";

/** Who the order is for and how they get it. Typed in the cart, sent only in the WhatsApp message. */
export type OrderDetails = {
  type: OrderType | null;
  name: string;
  address: string;
  landmark: string;
  table: string;
};

export type DetailField = keyof OrderDetails;

export const EMPTY_DETAILS: OrderDetails = { type: null, name: "", address: "", landmark: "", table: "" };

export const DETAIL_MAX = { name: 60, address: 200, landmark: 100, table: 20 } as const;

const TYPES: OrderType[] = ["DELIVERY", "TAKEAWAY", "DINE_IN"];

/** One tidy line: several address lines become "House 12, Street 3". */
const tidy = (value: unknown, max: number) =>
  (typeof value === "string" ? value : "")
    .split(/\s*\n\s*/)
    .map((s) => s.trim())
    .filter(Boolean)
    .join(", ")
    .replace(/,\s*,/g, ",")
    .replace(/\s+/g, " ")
    .slice(0, max)
    .trim();

/** Trims everything and drops whatever isn't valid (also used on what comes back from storage). */
export function cleanDetails(raw: unknown): OrderDetails {
  const d = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    type: TYPES.find((t) => t === d.type) ?? null,
    name: tidy(d.name, DETAIL_MAX.name),
    address: tidy(d.address, DETAIL_MAX.address),
    landmark: tidy(d.landmark, DETAIL_MAX.landmark),
    table: tidy(d.table, DETAIL_MAX.table),
  };
}

/** What still has to be filled in, in the order it appears on screen. */
export function detailErrors(details: OrderDetails): { field: DetailField; text: string }[] {
  const d = cleanDetails(details);
  const errors: { field: DetailField; text: string }[] = [];
  if (!d.type) errors.push({ field: "type", text: "Please choose Delivery, Take Away or Dine-in" });
  if (!d.name) errors.push({ field: "name", text: "Please add your name" });
  if (d.type === "DELIVERY" && !d.address) errors.push({ field: "address", text: "Please add your address" });
  return errors;
}

/** The labelled lines that belong to the chosen order type; empty optional ones are left out. */
export function detailLines(details: OrderDetails): [label: string, value: string][] {
  const d = cleanDetails(details);
  const lines: [string, string][] = [["Name", d.name]];
  if (d.type === "DELIVERY") lines.push(["Address", d.address], ["Landmark", d.landmark]);
  if (d.type === "DINE_IN") lines.push(["Table", d.table]);
  return lines.filter(([, value]) => value);
}
