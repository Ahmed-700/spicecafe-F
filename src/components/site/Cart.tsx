"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect } from "react";
import { Icon } from "@/components/Icon";
import { formatRs, ORDER_TYPE_LABEL } from "@/lib/format";
import { findItem, priceCart } from "@/lib/pricing";
import type { OrderType } from "@/lib/types";
import { useCart, useUi } from "@/store/cart";
import { FoodImage } from "./FoodImage";
import { Overlay } from "./Overlay";
import { useCartHydrated, useSite, useStoreOpen } from "./SiteProvider";

export function useCartTotals() {
  const { menu, settings } = useSite();
  const lines = useCart((s) => s.lines);
  const orderType = useCart((s) => s.orderType);
  const totals = priceCart(menu, lines, orderType, settings);
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  return { lines, orderType, totals, count };
}

export function OrderTypePicker({ value, onChange }: { value: OrderType; onChange: (t: OrderType) => void }) {
  const options: { type: OrderType; icon: "moped" | "takeout_dining" | "restaurant" }[] = [
    { type: "DELIVERY", icon: "moped" },
    { type: "TAKEAWAY", icon: "takeout_dining" },
    { type: "DINE_IN", icon: "restaurant" },
  ];
  return (
    <div role="radiogroup" aria-label="Order type" className="grid grid-cols-3 gap-2">
      {options.map((o) => {
        const active = o.type === value;
        return (
          <button
            key={o.type}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.type)}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 font-label text-label-md ring-1 transition-colors ${
              active
                ? "bg-chili-subtle text-text-primary ring-primary-container"
                : "bg-surface-card text-text-secondary ring-border-subtle hover:text-text-primary"
            }`}
          >
            <Icon name={o.icon} size={22} className={active ? "text-primary-container" : ""} />
            {ORDER_TYPE_LABEL[o.type]}
          </button>
        );
      })}
    </div>
  );
}

/** Cart lines + totals. Used in the drawer and on /cart. */
export function CartContents({ onNavigate }: { onNavigate?: () => void }) {
  const { menu, settings } = useSite();
  const hydrated = useCartHydrated();
  const open = useStoreOpen(settings);
  const { lines, orderType, totals, count } = useCartTotals();
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);
  const setOrderType = useCart((s) => s.setOrderType);

  if (!hydrated) return <div className="p-6 text-text-secondary">Loading your cart…</div>;

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-chili-subtle text-primary-container">
          <Icon name="shopping_bag" size={40} />
        </span>
        <p className="font-display text-headline-sm text-text-primary">Your cart is empty</p>
        <p className="font-body text-body-md text-text-secondary">Add something tasty from the menu.</p>
        <Link
          href="/menu"
          onClick={onNavigate}
          className="rounded-full bg-primary-container px-6 py-3 font-label text-label-lg text-on-primary-container"
        >
          Browse the menu
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <OrderTypePicker value={orderType} onChange={setOrderType} />

      <ul className="flex flex-col gap-3" aria-live="polite">
        <AnimatePresence initial={false}>
          {lines.map((l, i) => {
            const p = totals.lines[i];
            const slug = findItem(menu, l.itemId)?.category.slug;
            return (
              <motion.li
                key={l.key}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -24 }}
                className="flex gap-3 rounded-xl bg-surface-card p-3 ring-1 ring-border-subtle"
              >
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg">
                  <FoodImage src={l.imageUrl} alt={l.name} categorySlug={slug} sizes="64px" iconSize={28} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display text-body-lg font-semibold text-text-primary">{l.name}</p>
                      <p className="font-body text-body-sm text-text-secondary">
                        {l.variantLabel}
                        {l.addOnNames.length > 0 && ` · ${l.addOnNames.join(", ")}`}
                      </p>
                      {l.notes && <p className="font-body text-body-sm italic text-text-secondary">“{l.notes}”</p>}
                      {!p.ok && <p className="font-body text-body-sm text-error">{p.error}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(l.key)}
                      className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center text-text-secondary hover:text-error"
                      aria-label={`Remove ${l.name}`}
                    >
                      <Icon name="delete" size={20} />
                    </button>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <div className="flex items-center rounded-full bg-surface-elevated">
                      <button
                        type="button"
                        onClick={() => setQuantity(l.key, l.quantity - 1)}
                        className="flex h-9 w-9 items-center justify-center text-text-primary"
                        aria-label={`Decrease ${l.name}`}
                      >
                        <Icon name="remove" size={18} />
                      </button>
                      <span className="w-6 text-center font-label text-label-lg text-text-primary">{l.quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity(l.key, l.quantity + 1)}
                        className="flex h-9 w-9 items-center justify-center text-text-primary"
                        aria-label={`Increase ${l.name}`}
                      >
                        <Icon name="add" size={18} />
                      </button>
                    </div>
                    <span className="font-display text-body-lg font-bold text-amber-flame">{formatRs(p.lineTotal)}</span>
                  </div>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      <dl className="flex flex-col gap-2 rounded-xl bg-surface-card p-4 font-body text-body-md ring-1 ring-border-subtle">
        <div className="flex justify-between text-text-secondary">
          <dt>Subtotal ({count} items)</dt>
          <dd>{formatRs(totals.subtotal)}</dd>
        </div>
        {orderType === "DELIVERY" && (
          <div className="flex justify-between text-text-secondary">
            <dt>Delivery fee</dt>
            <dd>{totals.deliveryFee === 0 ? "Free" : formatRs(totals.deliveryFee)}</dd>
          </div>
        )}
        <div className="flex justify-between border-t border-border-subtle pt-2 font-display text-headline-sm text-text-primary">
          <dt>Total</dt>
          <dd>{formatRs(totals.total)}</dd>
        </div>
        {orderType === "DELIVERY" && settings.free_delivery_above != null && totals.deliveryFee > 0 && (
          <p className="text-body-sm text-mint-glow">
            Add {formatRs(settings.free_delivery_above - totals.subtotal)} more for free delivery.
          </p>
        )}
      </dl>

      {!totals.meetsMinimum && (
        <p className="flex items-start gap-2 rounded-xl bg-amber-subtle p-3 font-body text-body-sm text-amber-flame">
          <Icon name="info" size={18} /> Minimum order is {formatRs(totals.minimumOrder)}. Add{" "}
          {formatRs(totals.minimumOrder - totals.subtotal)} more to check out.
        </p>
      )}
      {!open && (
        <p className="flex items-start gap-2 rounded-xl bg-chili-subtle p-3 font-body text-body-sm text-chili-neon">
          <Icon name="schedule" size={18} />
          {settings.closed_message || "We're closed right now, so online ordering is paused."}
        </p>
      )}

      {totals.meetsMinimum && totals.errors.length === 0 && open ? (
        <Link
          href="/checkout"
          onClick={onNavigate}
          className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary-container px-6 font-label text-label-lg text-on-primary-container transition active:scale-[0.98]"
        >
          Checkout · {formatRs(totals.total)} <Icon name="arrow_forward" size={18} />
        </Link>
      ) : (
        <button
          type="button"
          disabled
          className="min-h-12 rounded-full bg-surface-card px-6 font-label text-label-lg text-text-secondary"
        >
          Checkout
        </button>
      )}
    </div>
  );
}

export function CartDrawer() {
  const cartOpen = useUi((s) => s.cartOpen);
  const setCartOpen = useUi((s) => s.setCartOpen);
  const close = () => setCartOpen(false);
  return (
    <Overlay open={cartOpen} onClose={close} label="Your cart" variant="drawer">
      <div className="flex items-center justify-between px-4 pb-2 md:px-6 md:pt-4">
        <h2 className="font-display text-headline-md text-text-primary">Your cart</h2>
        <button
          type="button"
          onClick={close}
          className="flex h-11 w-11 items-center justify-center rounded-full text-text-secondary hover:bg-surface-card"
          aria-label="Close cart"
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="overflow-y-auto overscroll-contain px-4 pb-6 pb-safe md:px-6">
        <CartContents onNavigate={close} />
      </div>
    </Overlay>
  );
}

/** Cart icon with an animated count badge. */
export function CartButton({ className = "" }: { className?: string }) {
  const hydrated = useCartHydrated();
  const count = useCart((s) => s.lines.reduce((n, l) => n + l.quantity, 0));
  const bump = useUi((s) => s.bump);
  const setCartOpen = useUi((s) => s.setCartOpen);
  const shown = hydrated ? count : 0;
  return (
    <button
      type="button"
      onClick={() => setCartOpen(true)}
      className={`relative flex h-11 w-11 items-center justify-center rounded-full bg-surface-elevated text-text-primary hover:bg-chili-subtle ${className}`}
      aria-label={`Open cart, ${shown} items`}
    >
      <Icon name="shopping_bag" size={20} />
      {shown > 0 && (
        <motion.span
          key={bump}
          initial={{ scale: 0.6 }}
          animate={{ scale: [1.35, 1] }}
          transition={{ duration: 0.35 }}
          className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-container px-1 font-label text-label-sm text-on-primary-container"
        >
          {shown}
        </motion.span>
      )}
    </button>
  );
}

/** Mobile: sticky "View cart" bar above the bottom nav. */
export function FloatingCartBar() {
  const hydrated = useCartHydrated();
  const { totals, count } = useCartTotals();
  const bump = useUi((s) => s.bump);
  const setCartOpen = useUi((s) => s.setCartOpen);
  const show = hydrated && count > 0;
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 34 }}
          className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] z-40 px-4 pb-2 md:hidden"
        >
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex min-h-12 w-full items-center justify-between rounded-full bg-primary-container px-5 font-label text-label-lg text-on-primary-container shadow-[0_8px_30px_rgba(255,69,69,0.35)]"
          >
            <span className="flex items-center gap-2">
              <motion.span key={bump} animate={{ scale: [1, 1.25, 1] }} transition={{ duration: 0.35 }} className="flex">
                <Icon name="shopping_bag" size={20} />
              </motion.span>
              {count} {count === 1 ? "item" : "items"}
            </span>
            <span>View cart · {formatRs(totals.total)}</span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Toast() {
  const toast = useUi((s) => s.toast);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => useUi.setState({ toast: null }), 3200);
    return () => clearTimeout(t);
  }, [toast]);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-20 z-[70] flex justify-center px-4">
      <AnimatePresence>
        {toast && (
          <motion.p
            key={toast.id}
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            className="flex max-w-md items-center gap-2 rounded-full bg-surface-elevated px-4 py-2.5 font-label text-label-md text-text-primary shadow-xl ring-1 ring-border-interactive"
          >
            <Icon name="check_circle" size={18} fill className="text-mint-glow" />
            {toast.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
