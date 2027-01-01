import type { OrderStatus, OrderType } from "./types";

/** 1100 -> "Rs 1,100" */
export function formatRs(amount: number) {
  return `Rs ${Math.round(amount).toLocaleString("en-US")}`;
}

/** '0349-1919877' / '+92 349 1919877' -> '03491919877'. Invalid -> null. Mirrors public.normalize_phone. */
export function normalizePhone(input: string): string | null {
  let d = input.replace(/[\s\-()]/g, "");
  if (/^\+923\d{9}$/.test(d)) d = "0" + d.slice(3);
  else if (/^923\d{9}$/.test(d)) d = "0" + d.slice(2);
  else if (/^00923\d{9}$/.test(d)) d = "0" + d.slice(4);
  return /^03\d{9}$/.test(d) ? d : null;
}

/** Any way of writing a Pakistani mobile number (+92, 0092, 92, dashes, spaces, no first 0) -> '0321 1234567'. Anything else -> null. */
export function mobileNumber(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (/^\D*\+/.test(input) && !digits.startsWith("92")) return null; // another country
  const n = digits.match(/^(?:(?:00)?92)?0?(3\d{9})$/)?.[1];
  return n ? `0${n.slice(0, 3)} ${n.slice(3)}` : null;
}

/**
 * Tidies a mobile number while it is being typed: '03211' -> '0321 1', and +92 becomes 0 once
 * the number is complete. Also says where the cursor belongs, so digits can be fixed in the middle.
 */
export function typeMobile(text: string, caret: number): { text: string; caret: number } {
  const allowed = (s: string) => s.replace(/[^\d+\s()-]/g, "");
  const digits = text.replace(/\D/g, "");
  const whole = mobileNumber(text);
  if (whole && /^(00)?92/.test(digits)) return { text: whole, caret: whole.length };
  if (!digits.startsWith("03") || text.includes("+")) return { text: allowed(text), caret: allowed(text.slice(0, caret)).length };
  const before = text.slice(0, caret).replace(/\D/g, "").length;
  return {
    text: digits.length > 4 ? `${digits.slice(0, 4)} ${digits.slice(4)}` : digits,
    caret: before > 4 ? before + 1 : before,
  };
}

/** '0317-0078675' -> 'tel:+923170078675' */
export function telHref(phone: string) {
  const n = normalizePhone(phone);
  return n ? `tel:+92${n.slice(1)}` : `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** WhatsApp click-to-chat link with a pre-filled message. `number` = international digits, e.g. 923491919877. */
export function whatsappHref(number: string | null | undefined, text?: string) {
  const n = (number ?? "").replace(/\D/g, "") || "923491919877";
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export const ORDER_TYPE_LABEL: Record<OrderType, string> = {
  DELIVERY: "Delivery",
  TAKEAWAY: "Take Away",
  DINE_IN: "Dine-in",
};

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Order received",
  CONFIRMED: "Confirmed",
  PREPARING: "Preparing",
  READY: "Ready",
  OUT_FOR_DELIVERY: "Out for delivery",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

/** Steps a customer sees for an order type. */
export function statusSteps(type: OrderType): OrderStatus[] {
  return type === "DELIVERY"
    ? ["PENDING", "CONFIRMED", "PREPARING", "READY", "OUT_FOR_DELIVERY", "COMPLETED"]
    : ["PENDING", "CONFIRMED", "PREPARING", "READY", "COMPLETED"];
}

/** Next status for the one-tap admin button (mirrors public.can_transition). */
export function nextStatus(status: OrderStatus, type: OrderType): OrderStatus | null {
  switch (status) {
    case "PENDING":
      return "CONFIRMED";
    case "CONFIRMED":
      return "PREPARING";
    case "PREPARING":
      return "READY";
    case "READY":
      return type === "DELIVERY" ? "OUT_FOR_DELIVERY" : "COMPLETED";
    case "OUT_FOR_DELIVERY":
      return "COMPLETED";
    default:
      return null;
  }
}

export function canTransition(from: OrderStatus, to: OrderStatus, type: OrderType) {
  if (from === "COMPLETED" || from === "CANCELLED") return false;
  if (to === "CANCELLED") return true;
  return nextStatus(from, type) === to;
}

export function formatTime(iso: string, timeZone = "Asia/Karachi") {
  return new Date(iso).toLocaleTimeString("en-PK", { hour: "numeric", minute: "2-digit", timeZone });
}

export function formatDateTime(iso: string, timeZone = "Asia/Karachi") {
  return new Date(iso).toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  });
}
