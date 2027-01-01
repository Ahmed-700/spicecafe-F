import { mobileNumber } from "./format";
import type { OrderType } from "./types";

/** Who the order is for and how they get it. Typed in the cart, sent only in the WhatsApp message. */
export type OrderDetails = {
  type: OrderType | null;
  name: string;
  address: string;
  /** SIM number for calls: often not the number they use for WhatsApp */
  phone: string;
  table: string;
};

export type DetailField = keyof OrderDetails;

export const EMPTY_DETAILS: OrderDetails = { type: null, name: "", address: "", phone: "", table: "" };

export const DETAIL_MAX = { name: 60, address: 200, phone: 30, table: 20 } as const;

export const WRONG_PHONE = "Please enter a correct number, e.g. 0321 1234567";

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
    phone: (typeof d.phone === "string" && mobileNumber(d.phone)) || tidy(d.phone, DETAIL_MAX.phone),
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
  if (d.type === "DELIVERY" && !mobileNumber(d.phone)) {
    errors.push({ field: "phone", text: d.phone ? WRONG_PHONE : "Please add your SIM call number" });
  }
  return errors;
}

/** The labelled lines that belong to the chosen order type; empty optional ones are left out. */
export function detailLines(details: OrderDetails): [label: string, value: string][] {
  const d = cleanDetails(details);
  const lines: [string, string][] = [["Name", d.name]];
  if (d.type === "DELIVERY") lines.push(["Address", d.address], ["Call number", d.phone]);
  if (d.type === "DINE_IN") lines.push(["Table", d.table]);
  return lines.filter(([, value]) => value);
}
