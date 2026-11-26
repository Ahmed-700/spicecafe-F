"use client";

import type { OrderStatus, OrderType } from "@/lib/types";

export type AdminOrder = {
  id: string;
  order_number: string;
  order_type: OrderType;
  status: OrderStatus;
  customer_name: string;
  customer_phone: string;
  address: string | null;
  area: string | null;
  landmark: string | null;
  table_number: string | null;
  pickup_time: string | null;
  notes: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  payment_method: string;
  payment_status: string;
  source: string;
  cancel_reason: string | null;
  created_at: string;
  seen_at: string | null;
  order_items: {
    item_name: string;
    variant_label: string;
    quantity: number;
    unit_price: number;
    add_ons: { name: string; price: number }[];
    notes: string | null;
    line_total: number;
    sort_order: number;
  }[];
};

export const ORDER_SELECT =
  "id, order_number, order_type, status, customer_name, customer_phone, address, area, landmark, table_number, pickup_time, notes, subtotal, delivery_fee, total, payment_method, payment_status, source, cancel_reason, created_at, seen_at, order_items(item_name, variant_label, quantity, unit_price, add_ons, notes, line_total, sort_order)";

export const NEXT_LABEL: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: "Confirm",
  PREPARING: "Start preparing",
  READY: "Mark ready",
  OUT_FOR_DELIVERY: "Out for delivery",
  COMPLETED: "Complete",
};

/** Short "ding-ding" made with Web Audio (no sound file needed). */
let ctx: AudioContext | null = null;
export function unlockAudio() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return true;
  } catch {
    return false;
  }
}
export function playChime() {
  if (!ctx) return;
  const now = ctx.currentTime;
  [0, 0.28, 0.56].forEach((t, i) => {
    const osc = ctx!.createOscillator();
    const gain = ctx!.createGain();
    osc.type = "sine";
    osc.frequency.value = i === 2 ? 1320 : 990;
    gain.gain.setValueAtTime(0.0001, now + t);
    gain.gain.exponentialRampToValueAtTime(0.4, now + t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.25);
    osc.connect(gain).connect(ctx!.destination);
    osc.start(now + t);
    osc.stop(now + t + 0.3);
  });
}

/** Start/end of a calendar day in Pakistan time, as ISO strings. */
export function dayRange(date: string) {
  const start = new Date(`${date}T00:00:00+05:00`);
  const end = new Date(start.getTime() + 24 * 3600_000);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function todayPk() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export function minutesAgo(iso: string, now: number) {
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ${m % 60} min ago`;
}
