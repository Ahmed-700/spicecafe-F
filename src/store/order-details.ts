"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { cleanDetails, EMPTY_DETAILS, type OrderDetails } from "@/lib/order-details";
import { safeStorage } from "./cart";

type State = {
  /** Kept on this phone for the next order. Never sent anywhere except in the customer's own message. */
  saved: OrderDetails | null;
  /** What is being typed now; forgotten when the page closes. */
  draft: OrderDetails | null;
  edit: (patch: Partial<OrderDetails>) => void;
  save: () => void;
  forget: () => void;
};

export const currentDetails = (s: Pick<State, "saved" | "draft">) => s.draft ?? s.saved ?? EMPTY_DETAILS;

export const useOrderDetails = create<State>()(
  persist(
    (set) => ({
      saved: null,
      draft: null,
      edit: (patch) => set((s) => ({ draft: { ...currentDetails(s), ...patch } })),
      save: () =>
        set((s) => {
          const details = cleanDetails(currentDetails(s));
          // the table is different on every visit, so it isn't remembered
          return { saved: { ...details, table: "" }, draft: details };
        }),
      forget: () => set({ saved: null, draft: null }),
    }),
    {
      name: "spices-cafe-details",
      version: 1,
      storage: safeStorage<Pick<State, "saved">>(),
      partialize: (s) => ({ saved: s.saved }),
      merge: (stored, state) => {
        const saved = (stored as { saved?: unknown } | null)?.saved;
        return { ...state, saved: saved ? cleanDetails(saved) : null };
      },
    },
  ),
);
