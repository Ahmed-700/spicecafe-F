"use server";

import { headers } from "next/headers";
import { isSupabaseConfigured } from "@/lib/env";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createServiceClient } from "@/lib/supabase/admin";
import { checkoutSchema, trackSchema, type CheckoutInput } from "@/lib/validation";

export type PlaceOrderResult =
  | { ok: true; orderNumber: string; trackingToken: string; total: number }
  | { ok: false; error: string; field?: string };

/**
 * Place an order. All prices are recalculated by the database function
 * public.place_order: anything price-related sent by the browser is ignored.
 */
export async function placeOrder(input: CheckoutInput): Promise<PlaceOrderResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Online ordering is not set up yet." };

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    // Silently reject bots that filled the honeypot
    if (issue.path[0] === "website") return { ok: false, error: "Something went wrong. Please try again." };
    return { ok: false, error: issue.message, field: String(issue.path[0] ?? "") };
  }
  const data = parsed.data;

  const ip = clientIp(await headers());
  const allowed =
    (await rateLimit(`order:ip:${ip}`, 5, 10 * 60_000)) &&
    (await rateLimit(`order:phone:${data.customer_phone}`, 5, 10 * 60_000));
  if (!allowed) {
    return { ok: false, error: "Too many orders in a short time. Please wait a few minutes or call us." };
  }

  // Only whitelisted fields go to the database (no prices, no source override).
  const payload = {
    order_type: data.order_type,
    customer_name: data.customer_name,
    customer_phone: data.customer_phone,
    notes: data.notes,
    payment_method: data.payment_method,
    source: "WEB",
    items: data.items.map((l) => ({
      variant_id: l.variant_id,
      quantity: l.quantity,
      add_on_ids: l.add_on_ids,
      notes: l.notes,
    })),
    address: data.order_type === "DELIVERY" ? data.address : null,
    area: data.order_type === "DELIVERY" ? data.area : null,
    landmark: data.order_type === "DELIVERY" ? data.landmark : null,
    pickup_time: data.order_type === "TAKEAWAY" ? (data.pickup_time ?? null) : null,
    table_number: data.order_type === "DINE_IN" ? data.table_number : null,
  };

  const { data: result, error } = await createServiceClient().rpc("place_order", { p: payload });
  if (error) {
    // Messages raised by place_order are written for customers.
    const msg = error.message && error.code === "P0001" ? error.message : "We couldn't place your order. Please try again or call us.";
    if (error.code !== "P0001") console.error("place_order failed", error);
    return { ok: false, error: msg };
  }
  const r = result as { order_number: string; tracking_token: string; total: number };
  return { ok: true, orderNumber: r.order_number, trackingToken: r.tracking_token, total: r.total };
}

export type TrackResult = { ok: true; token: string } | { ok: false; error: string };

/** /track page: order number + phone -> tracking token. Rate-limited against guessing. */
export async function findOrder(input: { order_number: string; phone: string }): Promise<TrackResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Order tracking is not set up yet." };
  const parsed = trackSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const ip = clientIp(await headers());
  if (!(await rateLimit(`track:${ip}`, 10, 10 * 60_000))) {
    return { ok: false, error: "Too many attempts. Please wait a few minutes." };
  }
  const { data, error } = await createServiceClient().rpc("find_order_token", {
    p_order_number: parsed.data.order_number,
    p_phone: parsed.data.phone,
  });
  if (error) {
    console.error("find_order_token failed", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
  if (!data) return { ok: false, error: "We couldn't find an order with that number and phone." };
  return { ok: true, token: data as string };
}
