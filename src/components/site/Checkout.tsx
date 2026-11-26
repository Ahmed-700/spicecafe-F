"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { placeOrder } from "@/app/actions/order";
import { Icon } from "@/components/Icon";
import { formatRs, ORDER_TYPE_LABEL } from "@/lib/format";
import { createPublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/env";
import type { OrderType } from "@/lib/types";
import { useCart } from "@/store/cart";
import { OrderTypePicker, useCartTotals } from "./Cart";
import { useCartHydrated, useSite, useStoreOpen } from "./SiteProvider";

type Details = {
  name: string;
  phone: string;
  address: string;
  area: string;
  landmark: string;
  table: string;
  notes: string;
  pickup: "asap" | "later";
  pickupTime: string;
};

const SAVED_KEY = "spices-cafe-details";
const empty: Details = { name: "", phone: "", address: "", area: "", landmark: "", table: "", notes: "", pickup: "asap", pickupTime: "" };

function loadSaved(): Details {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    return raw ? { ...empty, ...JSON.parse(raw), notes: "", table: "" } : empty;
  } catch {
    return empty;
  }
}

/** "18:30" today in the cafe's time zone -> ISO timestamp with +05:00 offset. */
function pickupIso(time: string, timeZone: string) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return `${today}T${time}:00+05:00`;
}

const inputCls =
  "min-h-12 w-full rounded-xl bg-surface-card px-4 py-3 font-body text-body-md text-text-primary ring-1 ring-border-subtle placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-container aria-[invalid=true]:ring-error";

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-label text-label-md text-text-secondary">{label}</span>
      {children}
      {hint && !error && <span className="font-body text-body-sm text-text-secondary">{hint}</span>}
      {error && <span className="font-body text-body-sm text-error">{error}</span>}
    </label>
  );
}

export function Checkout() {
  const router = useRouter();
  const { settings } = useSite();
  const hydrated = useCartHydrated();
  const open = useStoreOpen(settings);
  const { lines, orderType, totals, count } = useCartTotals();
  const setOrderType = useCart((s) => s.setOrderType);
  const clear = useCart((s) => s.clear);

  const [d, setD] = useState<Details>(empty);
  const [honeypot, setHoneypot] = useState("");
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [serverTotal, setServerTotal] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();

  // restore the customer's details from last time
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from localStorage
    setD(loadSaved());
  }, []);

  // Ask the server to price the cart too (it's what will actually be charged).
  const quoteKey = JSON.stringify([orderType, lines.map((l) => [l.variantId, l.quantity, l.addOnIds])]);
  useEffect(() => {
    if (!isSupabaseConfigured() || lines.length === 0) return;
    let cancelled = false;
    createPublicClient()
      .rpc("quote_order", {
        p: {
          order_type: orderType,
          items: lines.map((l) => ({ variant_id: l.variantId, quantity: l.quantity, add_on_ids: l.addOnIds })),
        },
      })
      .then(({ data }) => {
        if (!cancelled && data) setServerTotal((data as { total: number }).total);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- quoteKey captures lines + orderType
  }, [quoteKey]);

  const set = (k: keyof Details) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setD((cur) => ({ ...cur, [k]: e.target.value }));

  if (!hydrated) return <p className="p-6 text-text-secondary">Loading…</p>;
  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <p className="font-display text-headline-sm text-text-primary">Your cart is empty</p>
        <Link href="/menu" className="rounded-full bg-primary-container px-6 py-3 font-label text-label-lg text-on-primary-container">
          Browse the menu
        </Link>
      </div>
    );
  }

  const canOrder = open && totals.meetsMinimum && totals.errors.length === 0;
  const fieldError = (f: string) => (error?.field === f ? error.message : undefined);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const common = {
      customer_name: d.name,
      customer_phone: d.phone,
      notes: d.notes,
      website: honeypot,
      items: lines.map((l) => ({ variant_id: l.variantId, quantity: l.quantity, add_on_ids: l.addOnIds, notes: l.notes })),
    };
    const input =
      orderType === "DELIVERY"
        ? { ...common, order_type: "DELIVERY" as const, address: d.address, area: d.area, landmark: d.landmark, payment_method: "COD" as const }
        : orderType === "TAKEAWAY"
          ? {
              ...common,
              order_type: "TAKEAWAY" as const,
              pickup_time: d.pickup === "later" && d.pickupTime ? pickupIso(d.pickupTime, settings.timezone) : null,
              payment_method: "PAY_AT_COUNTER" as const,
            }
          : { ...common, order_type: "DINE_IN" as const, table_number: d.table, payment_method: "PAY_AT_COUNTER" as const };

    startTransition(async () => {
      const res = await placeOrder(input);
      if (!res.ok) {
        setError({ message: res.error, field: res.field });
        return;
      }
      try {
        const { name, phone, address, area, landmark } = d;
        localStorage.setItem(SAVED_KEY, JSON.stringify({ name, phone, address, area, landmark }));
        sessionStorage.setItem(`order-${res.trackingToken}`, "new");
      } catch {
        /* storage unavailable: fine */
      }
      clear();
      router.push(`/order/${res.trackingToken}`);
    });
  }

  const shownTotal = serverTotal ?? totals.total;

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_400px]" noValidate>
      <div className="flex flex-col gap-6">
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-headline-sm text-text-primary">1. How would you like your order?</h2>
          <OrderTypePicker value={orderType} onChange={(t: OrderType) => setOrderType(t)} />
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="font-display text-headline-sm text-text-primary">2. Your details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Your name" error={fieldError("customer_name")}>
              <input className={inputCls} value={d.name} onChange={set("name")} autoComplete="name" required maxLength={80} aria-invalid={Boolean(fieldError("customer_name"))} />
            </Field>
            <Field label="Mobile number" hint="We'll call this number if we need to." error={fieldError("customer_phone")}>
              <input
                className={inputCls}
                value={d.phone}
                onChange={set("phone")}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="03XX-XXXXXXX"
                required
                aria-invalid={Boolean(fieldError("customer_phone"))}
              />
            </Field>
          </div>

          {orderType === "DELIVERY" && (
            <>
              <Field label="Delivery address" error={fieldError("address")}>
                <input className={inputCls} value={d.address} onChange={set("address")} autoComplete="street-address" placeholder="House / street / village" required maxLength={300} aria-invalid={Boolean(fieldError("address"))} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Area (optional)">
                  <input className={inputCls} value={d.area} onChange={set("area")} maxLength={100} />
                </Field>
                <Field label="Nearby landmark (optional)">
                  <input className={inputCls} value={d.landmark} onChange={set("landmark")} maxLength={150} placeholder="e.g. near the mosque" />
                </Field>
              </div>
              {settings.delivery_areas && (
                <p className="flex gap-2 font-body text-body-sm text-text-secondary">
                  <Icon name="moped" size={18} className="text-primary-container" /> We deliver to: {settings.delivery_areas}
                </p>
              )}
            </>
          )}

          {orderType === "TAKEAWAY" && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 font-label text-label-md text-text-secondary">Pickup time</legend>
              <div className="flex flex-wrap gap-2">
                {(["asap", "later"] as const).map((p) => (
                  <label
                    key={p}
                    className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 ring-1 has-[:focus-visible]:ring-2 ${
                      d.pickup === p ? "bg-chili-subtle text-text-primary ring-primary-container" : "bg-surface-card text-text-secondary ring-border-subtle"
                    }`}
                  >
                    <input type="radio" name="pickup" className="sr-only" checked={d.pickup === p} onChange={() => setD((c) => ({ ...c, pickup: p }))} />
                    {p === "asap" ? "As soon as possible" : "Later today"}
                  </label>
                ))}
                {d.pickup === "later" && (
                  <input type="time" aria-label="Pickup time" className={`${inputCls} w-40`} value={d.pickupTime} onChange={set("pickupTime")} required />
                )}
              </div>
            </fieldset>
          )}

          {orderType === "DINE_IN" && (
            <Field label="Table number (optional)">
              <input className={inputCls} value={d.table} onChange={set("table")} maxLength={20} inputMode="numeric" />
            </Field>
          )}

          <Field label="Order notes (optional)">
            <textarea className={inputCls} value={d.notes} onChange={set("notes")} rows={2} maxLength={500} placeholder="Anything we should know?" />
          </Field>

          {/* honeypot: hidden from people, bots fill it in */}
          <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label>
              Website
              <input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
            </label>
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-display text-headline-sm text-text-primary">3. Payment</h2>
          <div className="flex items-center gap-3 rounded-xl bg-surface-card p-4 ring-1 ring-primary-container">
            <Icon name="payments" size={24} className="text-amber-flame" />
            <div>
              <p className="font-label text-label-lg text-text-primary">
                {orderType === "DELIVERY" ? "Cash on Delivery" : "Pay at the Counter"}
              </p>
              <p className="font-body text-body-sm text-text-secondary">
                {orderType === "DELIVERY" ? "Pay the rider in cash when your food arrives." : "Pay in cash when you collect or after your meal."}
              </p>
            </div>
          </div>
        </section>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-xl bg-surface-card p-4 ring-1 ring-border-subtle">
          <h2 className="font-display text-headline-sm text-text-primary">Order summary</h2>
          <p className="font-body text-body-sm text-text-secondary">{ORDER_TYPE_LABEL[orderType]} · {count} items</p>
          <ul className="mt-3 flex flex-col gap-2 border-t border-border-subtle pt-3">
            {lines.map((l, i) => (
              <li key={l.key} className="flex justify-between gap-3 font-body text-body-md">
                <span className="text-text-primary">
                  {l.quantity} × {l.name}
                  <span className="block font-body text-body-sm text-text-secondary">
                    {l.variantLabel}
                    {l.addOnNames.length > 0 && ` · ${l.addOnNames.join(", ")}`}
                  </span>
                  {!totals.lines[i].ok && <span className="block text-body-sm text-error">{totals.lines[i].error}</span>}
                </span>
                <span className="shrink-0 text-text-primary">{formatRs(totals.lines[i].lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 flex flex-col gap-1.5 border-t border-border-subtle pt-3 font-body text-body-md">
            <div className="flex justify-between text-text-secondary">
              <dt>Subtotal</dt>
              <dd>{formatRs(totals.subtotal)}</dd>
            </div>
            {orderType === "DELIVERY" && (
              <div className="flex justify-between text-text-secondary">
                <dt>Delivery fee</dt>
                <dd>{totals.deliveryFee === 0 ? "Free" : formatRs(totals.deliveryFee)}</dd>
              </div>
            )}
            <div className="flex justify-between font-display text-headline-sm text-text-primary">
              <dt>Total</dt>
              <dd>{formatRs(shownTotal)}</dd>
            </div>
          </dl>
          {serverTotal != null && serverTotal !== totals.total && (
            <p className="mt-2 font-body text-body-sm text-amber-flame">Prices were just updated by the cafe. The total above is the latest.</p>
          )}
        </div>

        {!open && (
          <p className="rounded-xl bg-chili-subtle p-3 font-body text-body-sm text-chili-neon">
            {settings.closed_message || "We're closed right now, so online ordering is paused."}
          </p>
        )}
        {!totals.meetsMinimum && (
          <p className="rounded-xl bg-amber-subtle p-3 font-body text-body-sm text-amber-flame">
            Minimum order is {formatRs(totals.minimumOrder)}.
          </p>
        )}
        {error && !error.field && (
          <p role="alert" className="rounded-xl bg-chili-subtle p-3 font-body text-body-sm text-chili-neon">
            {error.message}
          </p>
        )}
        {error?.field && (
          <p role="alert" className="sr-only">
            {error.message}
          </p>
        )}

        <button
          type="submit"
          disabled={!canOrder || pending}
          className="flex min-h-14 items-center justify-center gap-2 rounded-full bg-primary-container px-6 font-label text-label-lg text-on-primary-container shadow-[0_8px_30px_rgba(255,69,69,0.3)] transition active:scale-[0.98] disabled:bg-surface-card disabled:text-text-muted disabled:shadow-none"
        >
          {pending ? "Placing your order…" : `Place order · ${formatRs(shownTotal)}`}
        </button>
        <p className="text-center font-body text-body-sm text-text-secondary">
          By placing the order you agree to pay {formatRs(shownTotal)} in cash.
        </p>
      </aside>
    </form>
  );
}
