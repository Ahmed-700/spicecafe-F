"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { formatRs } from "@/lib/format";
import type { Category } from "@/lib/types";
import { Field, inputCls } from "./ui";

export type PickedLine = {
  key: string;
  itemId: string;
  name: string;
  variantLabel: string;
  unitPrice: number;
  qty: number;
};

const HIDDEN_LABELS = new Set(["regular", "deal"]);

/** "2 × Chicken Tikka Pizza (Large)": the line customers see under the deal. */
export function pickedLineText(p: PickedLine) {
  const size = HIDDEN_LABELS.has(p.variantLabel.toLowerCase()) ? "" : ` (${p.variantLabel})`;
  return `${p.qty} × ${p.name}${size}`;
}

export function pickedTotal(picked: PickedLine[]) {
  return picked.reduce((sum, p) => sum + p.unitPrice * p.qty, 0);
}

/**
 * Build a deal from menu items: search, tap a size to add it, set how many.
 * Things that aren't menu items (drinks, sauces) go in the "Also included" box.
 */
export function DealBuilder({
  menu,
  picked,
  onPickedChange,
  extras,
  onExtrasChange,
}: {
  menu: Category[];
  picked: PickedLine[];
  onPickedChange: (next: PickedLine[]) => void;
  extras: string;
  onExtrasChange: (next: string) => void;
}) {
  const [query, setQuery] = useState("");

  // Regular menu items only (not other deals), grouped by category for browsing.
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menu
      .map((c) => ({
        category: c.name,
        items: c.items.filter((i) => i.type === "ITEM" && (!q || i.name.toLowerCase().includes(q) || c.name.toLowerCase().includes(q))),
      }))
      .filter((g) => g.items.length > 0);
  }, [menu, query]);

  const add = (itemId: string, name: string, variantLabel: string, unitPrice: number) => {
    const key = `${itemId}|${variantLabel}`;
    const existing = picked.find((p) => p.key === key);
    onPickedChange(
      existing
        ? picked.map((p) => (p.key === key ? { ...p, qty: Math.min(99, p.qty + 1) } : p))
        : [...picked, { key, itemId, name, variantLabel, unitPrice, qty: 1 }],
    );
  };
  const setQty = (key: string, qty: number) =>
    onPickedChange(qty <= 0 ? picked.filter((p) => p.key !== key) : picked.map((p) => (p.key === key ? { ...p, qty: Math.min(99, qty) } : p)));

  return (
    <div className="flex flex-col gap-4">
      {/* what's in the deal */}
      <div>
        <p className="mb-2 font-label text-label-md text-text-secondary">Menu items in this deal</p>
        {picked.length === 0 ? (
          <p className="rounded-lg bg-surface-elevated p-3 font-body text-body-sm text-text-secondary">
            Nothing picked yet. Search below and tap a size to add it.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {picked.map((p) => (
              <li key={p.key} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-elevated p-2 pl-3">
                <span className="font-body text-body-md text-text-primary">
                  {pickedLineText(p)}
                  <span className="ml-2 text-body-sm text-text-secondary">{formatRs(p.unitPrice * p.qty)}</span>
                </span>
                <span className="flex items-center gap-1">
                  <button type="button" onClick={() => setQty(p.key, p.qty - 1)} className="flex h-9 w-9 items-center justify-center rounded-lg text-text-primary hover:bg-surface-container-high" aria-label={`One less ${p.name}`}>
                    <Icon name="remove" size={18} />
                  </button>
                  <span className="w-6 text-center font-label text-label-lg text-text-primary">{p.qty}</span>
                  <button type="button" onClick={() => setQty(p.key, p.qty + 1)} className="flex h-9 w-9 items-center justify-center rounded-lg text-text-primary hover:bg-surface-container-high" aria-label={`One more ${p.name}`}>
                    <Icon name="add" size={18} />
                  </button>
                  <button type="button" onClick={() => setQty(p.key, 0)} className="flex h-9 w-9 items-center justify-center rounded-lg text-text-secondary hover:bg-chili-subtle hover:text-chili-neon" aria-label={`Remove ${p.name}`}>
                    <Icon name="delete" size={18} />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* pick from the menu */}
      <div className="rounded-lg ring-1 ring-border-subtle">
        <div className="relative border-b border-border-subtle p-2">
          <Icon name="search" size={18} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search the menu, e.g. zinger, pizza, fries"
            aria-label="Search menu items to add to the deal"
            className={`${inputCls} pl-9`}
          />
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 && <p className="p-2 font-body text-body-sm text-text-secondary">No menu items match.</p>}
          {results.map((g) => (
            <div key={g.category} className="mb-2">
              <p className="px-1 py-1 font-label text-label-sm uppercase text-text-secondary">{g.category}</p>
              <ul className="flex flex-col gap-1">
                {g.items.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-surface-elevated">
                    <span className="font-body text-body-md text-text-primary">{i.name}</span>
                    <span className="flex flex-wrap gap-1">
                      {i.variants.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => add(i.id, i.name, v.label, v.price)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-md bg-surface-elevated px-2 font-label text-label-sm text-text-primary ring-1 ring-border-subtle hover:bg-chili-subtle hover:ring-primary-container"
                          title={`Add ${i.name}${HIDDEN_LABELS.has(v.label.toLowerCase()) ? "" : ` (${v.label})`} to the deal`}
                        >
                          <Icon name="add" size={14} />
                          {HIDDEN_LABELS.has(v.label.toLowerCase()) ? "Add" : v.label}
                          <span className="text-text-secondary">{formatRs(v.price)}</span>
                        </button>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <Field label="Also included (one per line)" hint="Anything that isn't on the menu, e.g. drinks: “1.5 ltr Coke”.">
        <textarea
          className={inputCls}
          rows={3}
          value={extras}
          onChange={(e) => onExtrasChange(e.target.value)}
          placeholder={"1.5 ltr Coke\nDip sauce"}
        />
      </Field>
    </div>
  );
}
