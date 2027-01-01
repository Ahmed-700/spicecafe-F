import { formatRs, ORDER_TYPE_LABEL } from "./format";
import { detailLines, type OrderDetails } from "./order-details";

export type OrderMessageLine = {
  name: string;
  variantLabel: string;
  quantity: number;
  addOnNames: string[];
  notes: string;
  lineTotal: number;
  /** deal hours, e.g. "12 PM – 4 PM", shown so the cafe sees it's a timed deal */
  hours?: string | null;
};

// Size labels that add nothing to the message ("Zinger Burger (Regular)").
const HIDDEN_LABELS = new Set(["regular", "deal"]);

/**
 * The pre-filled WhatsApp message, e.g.
 *
 *   Assalam-o-Alaikum Spices Cafe! I want to order:
 *
 *   • 2 × Chicken Tikka Pizza (Large) + Extra Chicken Topping – Rs 2,500
 *   • 1 × Zinger Burger + Cheese Slice – Rs 360
 *      Note: less spicy
 *
 *   Total: Rs 2,860
 *
 *   *Order type:* Delivery
 *   *Name:* Ali
 *   *Address:* House 12, Street 3
 *   *Call number:* 0321 1234567
 *
 * (*text* is bold in WhatsApp.)
 */
export function buildOrderMessage(cafeName: string, lines: OrderMessageLine[], total: number, details?: OrderDetails) {
  const items = lines.map((l) => {
    const size = HIDDEN_LABELS.has(l.variantLabel.trim().toLowerCase()) ? "" : ` (${l.variantLabel})`;
    const extras = l.addOnNames.length ? ` + ${l.addOnNames.join(", ")}` : "";
    const note = l.notes.trim() ? `\n   Note: ${l.notes.trim()}` : "";
    const hours = l.hours ? `\n   Deal hours: ${l.hours}` : "";
    return `• ${l.quantity} × ${l.name}${size}${extras} – ${formatRs(l.lineTotal)}${hours}${note}`;
  });
  const about = details?.type
    ? ["", `*Order type:* ${ORDER_TYPE_LABEL[details.type]}`, ...detailLines(details).map(([label, value]) => `*${label}:* ${value}`)]
    : [];
  return [`Assalam-o-Alaikum ${cafeName}! I want to order:`, "", ...items, "", `Total: ${formatRs(total)}`, ...about].join("\n");
}
