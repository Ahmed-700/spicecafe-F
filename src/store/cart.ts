"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { IconName } from "@/components/icon-paths";

export type CartLine = {
  /** same item + variant + add-ons = same line */
  key: string;
  itemId: string;
  variantId: string;
  addOnIds: string[];
  quantity: number;
  notes: string;
  // display snapshot (used if the item later disappears from the menu)
  name: string;
  variantLabel: string;
  addOnNames: string[];
  imageUrl: string | null;
};

type CartState = {
  lines: CartLine[];
  add: (line: Omit<CartLine, "key">) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

export function lineKey(itemId: string, variantId: string, addOnIds: string[], notes: string) {
  return [itemId, variantId, [...addOnIds].sort().join("+"), notes.trim().toLowerCase()].join("|");
}

/** localStorage that never throws: when it's blocked or full, things just aren't remembered next time. */
export function safeStorage<T>() {
  const attempt = <R>(run: () => R) => {
    try {
      return run();
    } catch {
      return null;
    }
  };
  return createJSONStorage<T>(() => ({
    getItem: (k) => attempt(() => localStorage.getItem(k)),
    setItem: (k, v) => void attempt(() => localStorage.setItem(k, v)),
    removeItem: (k) => void attempt(() => localStorage.removeItem(k)),
  }));
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (line) =>
        set((s) => {
          const key = lineKey(line.itemId, line.variantId, line.addOnIds, line.notes);
          const existing = s.lines.find((l) => l.key === key);
          if (existing) {
            return {
              lines: s.lines.map((l) =>
                l.key === key ? { ...l, quantity: Math.min(50, l.quantity + line.quantity) } : l,
              ),
            };
          }
          return { lines: [...s.lines, { ...line, key }] };
        }),
      setQuantity: (key, quantity) =>
        set((s) => ({
          lines:
            quantity <= 0
              ? s.lines.filter((l) => l.key !== key)
              : s.lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(50, quantity) } : l)),
        })),
      remove: (key) => set((s) => ({ lines: s.lines.filter((l) => l.key !== key) })),
      clear: () => set({ lines: [] }),
    }),
    {
      name: "spices-cafe-cart",
      version: 2,
      // v1 also stored an order type (delivery / take away / dine-in); keep only the items.
      migrate: (persisted) => ({ lines: (persisted as { lines?: CartLine[] } | null)?.lines ?? [] }) as CartState,
      storage: safeStorage<CartState>(),
    },
  ),
);

/** Non-persisted UI state: which item sheet is open, cart drawer, toasts. */
type UiState = {
  sheetItemId: string | null;
  cartOpen: boolean;
  toast: { id: number; text: string } | null;
  confirm: ConfirmRequest | null;
  bump: number;
  openItem: (id: string) => void;
  closeItem: () => void;
  setCartOpen: (open: boolean) => void;
  showToast: (text: string) => void;
  /** Ask the customer to confirm a destructive action with the site's own pop-up. */
  askConfirm: (request: Omit<ConfirmRequest, "id">) => void;
  closeConfirm: () => void;
  bumpCart: () => void;
};

export type ConfirmRequest = {
  id: number;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  /** can't be undone: the red button has to be held (keyboards: a normal press) */
  hold?: boolean;
  /** default: a bin */
  icon?: IconName;
  onConfirm: () => void;
};

export const useUi = create<UiState>()((set) => ({
  sheetItemId: null,
  cartOpen: false,
  toast: null,
  confirm: null,
  bump: 0,
  openItem: (id) => set({ sheetItemId: id }),
  closeItem: () => set({ sheetItemId: null }),
  setCartOpen: (cartOpen) => set({ cartOpen }),
  showToast: (text) => set({ toast: { id: Date.now(), text } }),
  askConfirm: (request) => set({ confirm: { ...request, id: Date.now() } }),
  closeConfirm: () => set({ confirm: null }),
  bumpCart: () => set((s) => ({ bump: s.bump + 1 })),
}));

/** Ask before taking a dish out (trash button, or "−" when only 1 is left). Same pop-up on the menu cards and in the cart. */
export function askRemove(line: Pick<CartLine, "key" | "name">, onRemoved?: () => void) {
  useUi.getState().askConfirm({
    title: `Remove ${line.name}?`,
    message: "It will be taken out of your cart.",
    confirmLabel: "Remove",
    cancelLabel: "Keep it",
    onConfirm: () => {
      onRemoved?.();
      useCart.getState().remove(line.key);
      useUi.getState().showToast(`Removed ${line.name} from your cart`);
    },
  });
}
