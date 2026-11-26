"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { isSupabaseConfigured } from "@/lib/env";
import { formatRs, formatTime, ORDER_TYPE_LABEL, STATUS_LABEL, statusSteps, telHref, whatsappHref } from "@/lib/format";
import { createPublicClient } from "@/lib/supabase/public";
import type { OrderStatus, TrackedOrder } from "@/lib/types";
import { useSite } from "./SiteProvider";

const STEP_ICON: Record<OrderStatus, IconName> = {
  PENDING: "receipt_long",
  CONFIRMED: "check_circle",
  PREPARING: "skillet",
  READY: "done_all",
  OUT_FOR_DELIVERY: "moped",
  COMPLETED: "celebration",
  CANCELLED: "cancel",
};

const POLL_MS = 12_000;

export function OrderTracker({ token }: { token: string }) {
  const { settings } = useSite();
  const reduce = useReducedMotion();
  const [order, setOrder] = useState<TrackedOrder | null | undefined>(undefined);
  const [isNew, setIsNew] = useState(false);

  const load = useCallback(async () => {
    if (!isSupabaseConfigured()) return setOrder(null);
    const { data, error } = await createPublicClient().rpc("get_order_by_token", { p_token: token });
    if (!error) setOrder((data as TrackedOrder | null) ?? null);
  }, [token]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch of external data
    load();
    try {
       
      setIsNew(sessionStorage.getItem(`order-${token}`) === "new");
    } catch {
      /* ignore */
    }
    const t = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load, token]);

  if (order === undefined) {
    return <p className="py-20 text-center font-body text-body-md text-text-secondary">Loading your order…</p>;
  }
  if (order === null) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <Icon name="sentiment_dissatisfied" size={48} className="text-text-secondary" />
        <h1 className="font-display text-headline-md text-text-primary">Order not found</h1>
        <p className="font-body text-body-md text-text-secondary">Check the link, or look it up with your order number.</p>
        <Link href="/track" className="rounded-full bg-primary-container px-6 py-3 font-label text-label-lg text-on-primary-container">
          Track an order
        </Link>
      </div>
    );
  }

  const cancelled = order.status === "CANCELLED";
  const steps = statusSteps(order.order_type);
  const currentIdx = steps.indexOf(order.status);
  const at = (s: OrderStatus) => order.timeline.find((t) => t.status === s)?.at;
  const tz = settings.timezone;

  const waSummary = [
    `Assalam-o-Alaikum ${settings.cafe_name}! My order ${order.order_number}:`,
    ...order.items.map(
      (i) => `• ${i.quantity} × ${i.name} (${i.variant})${i.add_ons.length ? ` + ${i.add_ons.map((a) => a.name).join(", ")}` : ""}`,
    ),
    `Total: ${formatRs(order.total)} (${ORDER_TYPE_LABEL[order.order_type]})`,
    order.address ? `Address: ${order.address}${order.area ? `, ${order.area}` : ""}${order.landmark ? ` (near ${order.landmark})` : ""}` : "",
    `Name: ${order.customer_name}, ${order.customer_phone}`,
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <div className="flex flex-col gap-6">
      {isNew && !cancelled && (
        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center gap-3 rounded-2xl bg-mint-subtle p-4 ring-1 ring-mint-glow/30"
        >
          <Icon name="check_circle" fill size={36} className="text-mint-glow" />
          <div>
            <h2 className="font-display text-headline-sm text-text-primary">Thank you, {order.customer_name.split(" ")[0]}! Your order is placed.</h2>
            <p className="font-body text-body-sm text-text-secondary">Keep this page open: it updates by itself. Bookmark it to check later.</p>
          </div>
        </motion.div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-label text-label-sm uppercase text-text-secondary">Order number</p>
          <h1 className="font-display text-headline-xl-mobile tracking-tight text-text-primary md:text-headline-xl">{order.order_number}</h1>
          <p className="font-body text-body-md text-text-secondary">
            {ORDER_TYPE_LABEL[order.order_type]} · placed at {formatTime(order.created_at, tz)}
            {order.pickup_time && ` · pickup ${formatTime(order.pickup_time, tz)}`}
            {order.table_number && ` · table ${order.table_number}`}
          </p>
        </div>
        <span
          aria-live="polite"
          className={`rounded-full px-4 py-2 font-label text-label-lg ${
            cancelled ? "bg-chili-subtle text-chili-neon" : order.status === "COMPLETED" ? "bg-mint-subtle text-mint-glow" : "bg-amber-subtle text-amber-flame"
          }`}
        >
          {STATUS_LABEL[order.status]}
        </span>
      </div>

      {cancelled ? (
        <div className="rounded-2xl bg-chili-subtle p-5 ring-1 ring-chili-neon/30">
          <p className="font-display text-headline-sm text-text-primary">This order was cancelled.</p>
          {order.cancel_reason && <p className="mt-1 font-body text-body-md text-text-secondary">Reason: {order.cancel_reason}</p>}
          <p className="mt-2 font-body text-body-md text-text-secondary">Questions? Call us and we&apos;ll help.</p>
        </div>
      ) : (
        <ol className="relative flex flex-col gap-0 rounded-2xl bg-surface-card p-5 ring-1 ring-border-subtle" aria-label="Order progress">
          {steps.map((s, i) => {
            const done = i < currentIdx;
            const current = i === currentIdx;
            const time = at(s);
            return (
              <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
                {i < steps.length - 1 && (
                  <span className="absolute left-5 top-11 h-[calc(100%-2.25rem)] w-0.5 overflow-hidden rounded bg-border-subtle" aria-hidden>
                    <motion.span
                      className="block h-full w-full origin-top bg-mint-glow"
                      initial={false}
                      animate={{ scaleY: done ? 1 : 0 }}
                      transition={{ duration: reduce ? 0 : 0.6 }}
                    />
                  </span>
                )}
                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center">
                  {current && !reduce && order.status !== "COMPLETED" && (
                    <motion.span
                      className="absolute inset-0 rounded-full bg-primary-container/40"
                      animate={{ scale: [1, 1.6], opacity: [0.6, 0] }}
                      transition={{ duration: 1.6, repeat: Infinity }}
                      aria-hidden
                    />
                  )}
                  <span
                    className={`relative flex h-10 w-10 items-center justify-center rounded-full ${
                      done || (current && order.status === "COMPLETED")
                        ? "bg-mint-glow text-on-secondary-fixed"
                        : current
                          ? "bg-primary-container text-on-primary-container"
                          : "bg-surface-elevated text-text-secondary"
                    }`}
                  >
                    <Icon name={STEP_ICON[s]} size={20} fill={done || current} />
                  </span>
                </span>
                <div className="pt-2">
                  <p className={`font-label text-label-lg ${done || current ? "text-text-primary" : "text-text-secondary"}`}>
                    {STATUS_LABEL[s]}
                    {current && <span className="sr-only"> (current step)</span>}
                  </p>
                  {time && <p className="font-body text-body-sm text-text-secondary">{formatTime(time, tz)}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl bg-surface-card p-5 ring-1 ring-border-subtle">
          <h2 className="font-display text-headline-sm text-text-primary">Your order</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {order.items.map((i, idx) => (
              <li key={idx} className="flex justify-between gap-3 font-body text-body-md">
                <span className="text-text-primary">
                  {i.quantity} × {i.name}
                  <span className="block text-body-sm text-text-secondary">
                    {i.variant}
                    {i.add_ons.length > 0 && ` · ${i.add_ons.map((a) => a.name).join(", ")}`}
                  </span>
                  {i.notes && <span className="block text-body-sm italic text-text-secondary">“{i.notes}”</span>}
                </span>
                <span className="shrink-0 text-text-primary">{formatRs(i.line_total)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 flex flex-col gap-1 border-t border-border-subtle pt-3 font-body text-body-md">
            <div className="flex justify-between text-text-secondary">
              <dt>Subtotal</dt>
              <dd>{formatRs(order.subtotal)}</dd>
            </div>
            {order.order_type === "DELIVERY" && (
              <div className="flex justify-between text-text-secondary">
                <dt>Delivery</dt>
                <dd>{order.delivery_fee ? formatRs(order.delivery_fee) : "Free"}</dd>
              </div>
            )}
            <div className="flex justify-between font-display text-headline-sm text-text-primary">
              <dt>Total ({order.payment_method === "COD" ? "cash on delivery" : "pay at counter"})</dt>
              <dd>{formatRs(order.total)}</dd>
            </div>
          </dl>
        </section>

        <section className="flex flex-col gap-3 rounded-2xl bg-surface-card p-5 ring-1 ring-border-subtle">
          <h2 className="font-display text-headline-sm text-text-primary">Need help with this order?</h2>
          <a
            href={whatsappHref(settings.whatsapp_number, `Assalam-o-Alaikum! I have a question about my order ${order.order_number}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-mint-glow px-5 font-label text-label-lg text-on-secondary-fixed"
          >
            <Icon name="chat" fill size={20} /> Message us on WhatsApp
          </a>
          <a
            href={whatsappHref(settings.whatsapp_number, waSummary)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-surface-elevated px-5 font-label text-label-lg text-text-primary ring-1 ring-border-subtle"
          >
            <Icon name="content_copy" size={18} /> Also send my order on WhatsApp
          </a>
          <div className="flex flex-wrap gap-2">
            {settings.phones.map((p) => (
              <a key={p} href={telHref(p)} className="flex min-h-11 items-center gap-2 rounded-full bg-surface-elevated px-4 font-label text-label-md text-text-primary">
                <Icon name="call" size={18} className="text-primary-container" /> {p}
              </a>
            ))}
          </div>
          <p className="font-body text-body-sm text-text-secondary">This page refreshes automatically every few seconds.</p>
        </section>
      </div>
    </div>
  );
}
