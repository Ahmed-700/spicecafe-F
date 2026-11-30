"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { isStoreOpen } from "@/lib/hours";
import { MENU_PRICE_TYPE, priceLine } from "@/lib/pricing";
import type { Menu, MenuItem, Settings } from "@/lib/types";
import { useDealStatus } from "./DealTime";
import { useCart, useUi } from "@/store/cart";

type SiteData = { menu: Menu; settings: Settings };
const SiteContext = createContext<SiteData | null>(null);

export function SiteProvider({ menu, settings, children }: SiteData & { children: React.ReactNode }) {
  const value = useMemo(() => ({ menu, settings }), [menu, settings]);
  return (
    <SiteContext.Provider value={value}>
      <CartRevalidator menu={menu} />
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used inside <SiteProvider>");
  return ctx;
}

/**
 * When the app loads, check the saved cart against the current menu: drop lines
 * whose item is gone or sold out and tell the customer.
 */
function CartRevalidator({ menu }: { menu: Menu }) {
  useEffect(() => {
    if (menu.categories.length === 0) return;
    const run = () => {
      const { lines, remove } = useCart.getState();
      const removed: string[] = [];
      for (const l of lines) {
        const priced = priceLine(menu, l, MENU_PRICE_TYPE);
        if (!priced.ok) {
          remove(l.key);
          removed.push(`${l.name} (${l.variantLabel})`);
        }
      }
      if (removed.length) {
        useUi.getState().showToast(`Removed from your cart (no longer available): ${removed.join(", ")}`);
      }
    };
    if (useCart.persist.hasHydrated()) run();
    else return useCart.persist.onFinishHydration(run);
  }, [menu]);
  return null;
}

/** True after the cart has loaded from localStorage (avoids hydration mismatch). */
export function useCartHydrated() {
  return useSyncExternalStore(
    (cb) => useCart.persist.onFinishHydration(cb),
    () => useCart.persist.hasHydrated(),
    () => false,
  );
}

/** Open/closed right now. Evaluated in the browser (time-dependent), re-checked every minute. */
export function useStoreOpen(settings: Settings) {
  return useSyncExternalStore(
    (cb) => {
      const t = setInterval(cb, 60_000);
      return () => clearInterval(t);
    },
    () => isStoreOpen(settings),
    () => settings.is_accepting_orders,
  );
}

/** Live deal-hours status for a menu item, in the cafe's time zone. */
export function useItemDealStatus(item: Pick<MenuItem, "available_from" | "available_until" | "available_days">) {
  const { settings } = useSite();
  return useDealStatus(item, settings.timezone);
}
