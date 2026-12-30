"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { HoldButton } from "@/components/HoldButton";
import { Icon } from "@/components/Icon";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { dealStatus } from "@/lib/deal-time";
import { formatRs, whatsappHref } from "@/lib/format";
import { detailErrors } from "@/lib/order-details";
import { findItem, priceMenuCart } from "@/lib/pricing";
import { buildOrderMessage } from "@/lib/whatsapp-order";
import { useCart, useUi } from "@/store/cart";
import { currentDetails, useOrderDetails } from "@/store/order-details";
import { useNowMinute } from "./DealTime";
import { FoodImage } from "./FoodImage";
import { OrderDetails } from "./OrderDetails";
import { Overlay } from "./Overlay";
import { useCartHydrated, useSite, useStoreOpen } from "./SiteProvider";

export function useCartTotals() {
  const { menu } = useSite();
  const lines = useCart((s) => s.lines);
  const orderType = useOrderDetails((s) => currentDetails(s).type);
  const totals = priceMenuCart(menu, lines, orderType);
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  return { lines, totals, count };
}

const ORDER_BTN =
  "flex min-h-14 items-center justify-center gap-2 rounded-full bg-whatsapp px-6 text-center font-label text-body font-semibold text-on-secondary-fixed shadow-soft transition active:scale-[0.98]";

/** Cart lines + total + order details + "Order Now on WhatsApp". Used in the drawer and on /cart. */
export function CartContents({ onNavigate }: { onNavigate?: () => void }) {
  const { menu, settings } = useSite();
  const hydrated = useCartHydrated();
  const open = useStoreOpen(settings);
  const { lines, totals, count } = useCartTotals();
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);
  const clear = useCart((s) => s.clear);
  const [sent, setSent] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const details = useOrderDetails(currentDetails);
  const hasSaved = useOrderDetails((s) => s.saved != null);
  const saveDetails = useOrderDetails((s) => s.save);
  const [editing, setEditing] = useState(false);
  const [checked, setChecked] = useState(false); // tapped the button: from now on, mark what is missing
  const missing = detailErrors(details);
  const showMissing = () => {
    setEditing(true);
    setChecked(true);
    // after the fields are on screen (and the name isn't there until a type is chosen)
    requestAnimationFrame(() => boxRef.current?.querySelector<HTMLElement>(`[data-field="${missing[0].field}"]`)?.focus());
  };
  const { askConfirm, showToast } = useUi.getState();
  const minute = useNowMinute(lines.length > 0);
  // deal hours per line: a timed deal outside its hours blocks the order until removed
  const timeOf = (i: number) => {
    const item = totals.lines[i]?.item;
    return item ? dealStatus(item, minute == null ? null : new Date(minute * 60_000), settings.timezone || "Asia/Karachi") : ({ timed: false } as const);
  };

  /** Ask before taking an item out (trash button, or "−" when only 1 is left). */
  const confirmRemove = (key: string, name: string) =>
    askConfirm({
      title: `Remove ${name}?`,
      message: "It will be taken out of your cart.",
      confirmLabel: "Remove",
      cancelLabel: "Keep it",
      onConfirm: () => {
        remove(key);
        showToast(`Removed ${name} from your cart`);
      },
    });

  const clearCart = () => {
    clear();
    showToast("Your cart is now empty");
  };
  /** Keyboards, screen readers and people who can't hold the button get the pop-up. */
  const confirmClear = () =>
    askConfirm({
      title: "Clear your cart?",
      message: `All ${count} ${count === 1 ? "item" : "items"} will be removed from your cart.`,
      confirmLabel: "Clear cart",
      cancelLabel: "Cancel",
      onConfirm: clearCart,
    });

  if (!hydrated) return <div className="p-6 text-text-secondary">Loading your cart…</div>;

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-chili-subtle text-primary-container">
          <Icon name="shopping_bag" size={40} />
        </span>
        <p className="font-display text-body font-bold text-text-primary">Your cart is empty</p>
        <p className="font-body text-body text-text-secondary">Add something tasty from the menu.</p>
        <Link
          href="/menu"
          onClick={onNavigate}
          className="rounded-full bg-primary-container px-6 py-4 font-label text-body font-semibold text-on-primary-container"
        >
          Browse the menu
        </Link>
      </div>
    );
  }

  // Only items that are still available go into the WhatsApp message.
  const outOfHours = lines.map((l, i) => ({ l, t: timeOf(i) })).filter(({ t }) => t.timed && t.open === false);
  const orderable = lines
    .map((l, i) => ({ l, p: totals.lines[i], t: timeOf(i) }))
    .filter(({ p }) => p.ok)
    .map(({ l, p, t }) => ({
      hours: t.timed ? t.window : null,
      name: l.name,
      variantLabel: l.variantLabel,
      quantity: l.quantity,
      addOnNames: p.addOns.map((a) => a.name),
      notes: l.notes,
      lineTotal: p.lineTotal,
    }));
  const message = buildOrderMessage(settings.cafe_name, orderable, totals.subtotal, details);
  const orderLabel = (
    <>
      <WhatsAppIcon size={22} /> Order Now on WhatsApp · {formatRs(totals.subtotal)}
    </>
  );
  const whatsappPhone = settings.phones.find((ph) => ph.replace(/\D/g, "").slice(-9) === (settings.whatsapp_number ?? "").slice(-9)) ?? settings.phones[0];

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-4" aria-live="polite">
        <AnimatePresence initial={false}>
          {lines.map((l, i) => {
            const p = totals.lines[i];
            const t = timeOf(i);
            const slug = findItem(menu, l.itemId)?.category.slug;
            const showSize = !["regular", "deal"].includes(l.variantLabel.toLowerCase());
            const details = [showSize ? l.variantLabel : null, ...l.addOnNames].filter(Boolean).join(" · ");
            return (
              <motion.li
                key={l.key}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -24 }}
                className="flex gap-4 rounded-xl bg-surface-card p-4 ring-1 ring-border-subtle"
              >
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg">
                  <FoodImage src={l.imageUrl} alt={l.name} categorySlug={slug} sizes="64px" iconSize={28} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display text-body font-semibold text-text-primary">{l.name}</p>
                      {details && <p className="font-body text-caption text-text-secondary">{details}</p>}
                      {l.notes && <p className="font-body text-caption italic text-text-secondary">“{l.notes}”</p>}
                      {!p.ok && <p className="font-body text-caption text-error">{p.error}</p>}
                      {p.ok && t.timed && (
                        <p className={`flex items-center gap-1 font-body text-caption ${t.open === false ? "text-error" : "text-mint-glow"}`}>
                          <Icon name="schedule" size={14} className="shrink-0" />
                          {t.open === false ? `Only available ${t.window}. Remove it to send your order.` : `Deal hours ${t.window}`}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => confirmRemove(l.key, l.name)}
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
                        onClick={() => (l.quantity <= 1 ? confirmRemove(l.key, l.name) : setQuantity(l.key, l.quantity - 1))}
                        className="flex h-10 w-10 items-center justify-center text-text-primary"
                        aria-label={`Decrease ${l.name}`}
                      >
                        <Icon name="remove" size={18} />
                      </button>
                      <span className="w-6 text-center font-label text-body font-semibold tabular-nums text-text-primary">{l.quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity(l.key, l.quantity + 1)}
                        className="flex h-10 w-10 items-center justify-center text-text-primary"
                        aria-label={`Increase ${l.name}`}
                      >
                        <Icon name="add" size={18} />
                      </button>
                    </div>
                    <span className="font-display text-body font-bold tabular-nums text-amber-flame">{formatRs(p.lineTotal)}</span>
                  </div>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      <div className="flex items-center justify-between rounded-xl bg-surface-card p-4 ring-1 ring-border-subtle">
        <span className="font-body text-body text-text-secondary">
          Total ({count} {count === 1 ? "item" : "items"})
        </span>
        <span className="font-display text-section tabular-nums text-text-primary">{formatRs(totals.subtotal)}</span>
      </div>

      {orderable.length > 0 && (
        <div ref={boxRef}>
          <OrderDetails
            open={editing || !hasSaved || missing.length > 0}
            onOpen={setEditing}
            errors={checked ? Object.fromEntries(missing.map((m) => [m.field, m.text])) : {}}
          />
        </div>
      )}

      {!open && (
        <p className="flex items-start gap-2 rounded-xl bg-amber-subtle p-4 font-body text-caption text-amber-flame">
          <Icon name="schedule" size={18} />
          We&apos;re closed right now. You can still send your order on WhatsApp and we&apos;ll reply when we open.
        </p>
      )}

      {outOfHours.length > 0 ? (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-chili-subtle p-4 font-body text-caption text-chili-neon">
          <Icon name="schedule" size={18} className="mt-1 shrink-0" />
          <span>
            {outOfHours.map(({ l }) => l.name).join(", ")} {outOfHours.length === 1 ? "isn't" : "aren't"} available right now. Remove{" "}
            {outOfHours.length === 1 ? "it" : "them"} from your cart to send your order.
          </span>
        </p>
      ) : orderable.length > 0 ? (
        missing.length > 0 ? (
          // same look, but it leads to the first empty field instead of WhatsApp
          <button type="button" onClick={showMissing} className={ORDER_BTN}>
            {orderLabel}
          </button>
        ) : (
          <a
            href={whatsappHref(settings.whatsapp_number, message)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              saveDetails();
              setEditing(false);
              setChecked(false);
              setSent(true);
            }}
            className={ORDER_BTN}
          >
            {orderLabel}
          </a>
        )
      ) : (
        <p className="rounded-xl bg-chili-subtle p-4 text-center font-body text-caption text-chili-neon">
          The items in your cart are not available right now.
        </p>
      )}

      <p role="status" className="text-center font-body text-caption text-text-secondary">
        {sent ? (
          <>
            WhatsApp opened with your order: just press <b className="text-text-primary">Send</b>. Didn&apos;t open? Message us on{" "}
            {whatsappPhone}.
          </>
        ) : outOfHours.length > 0 ? null : (
          "Your order opens in WhatsApp with everything filled in. Just press Send."
        )}
      </p>

      <HoldButton
        hint="Keep holding to clear"
        onHold={clearCart}
        onPress={confirmClear}
        onSecondTap={confirmClear}
        fillClassName="bg-chili-subtle"
        className="mx-auto min-h-11 rounded-full px-4 font-label text-caption font-semibold text-text-secondary hover:text-error"
      >
        <Icon name="delete" size={18} /> Clear cart
      </HoldButton>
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
        <h2 className="font-display text-section text-text-primary">Your cart</h2>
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
      className={`relative flex h-11 w-11 items-center justify-center rounded-full bg-surface-elevated text-text-primary ring-1 ring-border-subtle hover:bg-chili-subtle dark:ring-0 ${className}`}
      aria-label={`Open cart, ${shown} items`}
    >
      <Icon name="shopping_bag" size={20} />
      {shown > 0 && (
        <motion.span
          key={bump}
          initial={{ scale: 0.6 }}
          animate={{ scale: [1.35, 1] }}
          transition={{ duration: 0.35 }}
          className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-container px-1 font-label text-caption font-semibold text-on-primary-container"
        >
          {shown}
        </motion.span>
      )}
    </button>
  );
}

/** Mobile: sticky "View cart" bar above the bottom nav. Not on the cart page, where it would cover the order form. */
export function FloatingCartBar() {
  const hydrated = useCartHydrated();
  const { totals, count } = useCartTotals();
  const bump = useUi((s) => s.bump);
  const setCartOpen = useUi((s) => s.setCartOpen);
  const show = usePathname() !== "/cart" && hydrated && count > 0;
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
            className="flex min-h-12 w-full items-center justify-between rounded-full bg-primary-container px-6 font-label text-body font-semibold text-on-primary-container shadow-soft"
          >
            <span className="flex items-center gap-2">
              <motion.span key={bump} animate={{ scale: [1, 1.25, 1] }} transition={{ duration: 0.35 }} className="flex">
                <Icon name="shopping_bag" size={20} />
              </motion.span>
              {count} {count === 1 ? "item" : "items"}
            </span>
            <span className="tabular-nums">View cart · {formatRs(totals.total)}</span>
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
            className="flex max-w-md items-center gap-2 rounded-full bg-surface-sheet px-4 py-2 font-label text-caption font-semibold text-text-primary shadow-float ring-1 ring-border-interactive"
          >
            <Icon name="check_circle" size={18} fill className="text-mint-glow" />
            {toast.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
