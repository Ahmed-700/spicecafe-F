"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { formatRs } from "@/lib/format";
import { addOnPrice, findItem, groupsForItem, MENU_PRICE_TYPE, priceLine, unitPrice } from "@/lib/pricing";
import type { Category, MenuItem } from "@/lib/types";
import { useCart, useUi } from "@/store/cart";
import { AnimatedPrice } from "./AnimatedPrice";
import { ItemBadges } from "./Badges";
import { DealTimeLine } from "./DealTime";
import { FoodImage } from "./FoodImage";
import { Overlay } from "./Overlay";
import { useItemDealStatus, useSite } from "./SiteProvider";

export function ItemSheet() {
  const { menu } = useSite();
  const sheetItemId = useUi((s) => s.sheetItemId);
  const closeItem = useUi((s) => s.closeItem);
  const found = sheetItemId ? findItem(menu, sheetItemId) : null;

  return (
    <Overlay open={Boolean(found)} onClose={closeItem} label={found?.item.name ?? "Item"}>
      {found && <SheetBody key={found.item.id} item={found.item} category={found.category} onDone={closeItem} />}
    </Overlay>
  );
}

function SheetBody({ item, category, onDone }: { item: MenuItem; category: Category; onDone: () => void }) {
  const { menu } = useSite();
  const orderType = MENU_PRICE_TYPE;
  const add = useCart((s) => s.add);
  const { bumpCart, showToast } = useUi.getState();

  const firstAvailable = item.variants.find((v) => v.is_available) ?? item.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable.id);
  const [addOnIds, setAddOnIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");

  const variant = item.variants.find((v) => v.id === variantId) ?? firstAvailable;
  const groups = groupsForItem(item, menu.addOnGroups);
  // drop add-ons that have no price for a newly chosen size
  const validAddOnIds = addOnIds.filter((id) =>
    groups.some((g) => g.add_ons.some((a) => a.id === id && addOnPrice(a, variant.label) != null)),
  );
  const priced = priceLine(menu, { itemId: item.id, variantId: variant.id, addOnIds: validAddOnIds, quantity }, orderType);
  const soldOut = !item.is_available || !variant.is_available;
  const time = useItemDealStatus(item);
  const timeClosed = time.timed && time.open === false;
  const sizeWord = /pcs/i.test(item.variants[0].label) ? "Pieces" : "Size";

  function toggleAddOn(id: string, groupMax: number | null, groupIds: string[]) {
    setAddOnIds((cur) => {
      if (cur.includes(id)) return cur.filter((x) => x !== id);
      const chosenInGroup = cur.filter((x) => groupIds.includes(x));
      if (groupMax === 1) return [...cur.filter((x) => !groupIds.includes(x)), id];
      if (groupMax != null && chosenInGroup.length >= groupMax) return cur;
      return [...cur, id];
    });
  }

  function onAdd() {
    if (!priced.ok || timeClosed) return;
    const addOnNames = priced.addOns.map((a) => a.name);
    add({
      itemId: item.id,
      variantId: variant.id,
      addOnIds: validAddOnIds,
      quantity,
      notes: notes.trim().slice(0, 200),
      name: item.name,
      variantLabel: variant.label,
      addOnNames,
      imageUrl: item.image_url,
    });
    bumpCart();
    showToast(`Added ${quantity} × ${item.name} to your cart`);
    onDone();
  }

  return (
    <>
      <div className="overflow-y-auto overscroll-contain">
        <div className="relative mx-4 mb-4 aspect-[4/3] overflow-hidden rounded-xl md:mx-6 md:mt-4">
          <FoodImage
            src={item.image_url}
            alt={item.name}
            categorySlug={category.slug}
            sizes="(min-width: 768px) 520px, 100vw"
            iconSize={88}
          />
          <ItemBadges item={item} timeStatus={time} className="absolute left-4 top-4" />
          <button
            type="button"
            onClick={onDone}
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full glass text-text-primary"
            aria-label="Close"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        <div className="flex flex-col gap-6 px-4 pb-6 md:px-6">
          <div>
            <p className="font-label text-caption font-semibold uppercase text-text-secondary">{category.name}</p>
            <h2 className="mt-1 font-display text-section text-text-primary">
              {item.name} {item.is_spicy && <span aria-label="spicy">🌶️</span>}
            </h2>
            {item.tagline && <p className="font-label text-caption text-text-secondary">{item.tagline}</p>}
            {time.timed && (
              <div className={`mt-4 rounded-xl p-4 ${time.open ? "bg-mint-subtle" : "bg-amber-subtle"}`}>
                <DealTimeLine status={time} className="text-caption font-semibold" />
                {timeClosed && (
                  <p className="mt-1 font-body text-caption text-text-secondary">
                    You can add this deal to your cart during these hours ({time.window}).
                  </p>
                )}
              </div>
            )}
            {item.description && <p className="mt-2 font-body text-body text-text-secondary">{item.description}</p>}
            {item.serving_note && (
              <p className="mt-2 font-label text-caption font-semibold uppercase text-text-secondary">Served as {item.serving_note}</p>
            )}
          </div>

          {item.includes.length > 0 && (
            <section>
              <h3 className="mb-2 font-label text-caption font-semibold uppercase text-text-secondary">What&apos;s included</h3>
              <ul className="space-y-2 font-body text-body text-text-primary">
                {item.includes.map((line) => (
                  <li key={line} className="flex gap-2">
                    <Icon name="check_circle" size={18} fill className="mt-1 text-mint-glow" />
                    {line}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {item.variants.length > 1 && (
            <fieldset>
              <legend className="mb-2 font-label text-caption font-semibold uppercase text-text-secondary">Choose {sizeWord.toLowerCase()}</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {item.variants.map((v) => {
                  const active = v.id === variant.id;
                  return (
                    <label
                      key={v.id}
                      className={`flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-xl px-2 py-2 text-center ring-1 transition-colors has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-40 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-container ${
                        active
                          ? "bg-chili-subtle text-text-primary ring-primary-container"
                          : "bg-surface-card text-text-secondary ring-border-subtle hover:ring-border-interactive"
                      }`}
                    >
                      <input
                        type="radio"
                        name="variant"
                        className="sr-only"
                        checked={active}
                        disabled={!v.is_available}
                        onChange={() => setVariantId(v.id)}
                      />
                      <span className="font-label text-body font-semibold">{v.label}</span>
                      <span className="font-display text-body font-semibold text-amber-flame">
                        {v.is_available ? formatRs(unitPrice(v, orderType)) : "Sold out"}
                      </span>
                    </label>
                  );
                })}
              </div>
              {variant.price_dine_in != null && (
                <p className="mt-2 font-body text-caption text-mint-glow">
                  Dine-in price {formatRs(variant.price_dine_in)}
                </p>
              )}
            </fieldset>
          )}
          {item.variants.length === 1 && variant.price_dine_in != null && (
            <p className="font-body text-caption text-mint-glow">
              Dine-in price {formatRs(variant.price_dine_in)}
            </p>
          )}

          {groups.map((g) => {
            const ids = g.add_ons.map((a) => a.id);
            return (
              <fieldset key={g.id}>
                <legend className="mb-2 font-label text-caption font-semibold uppercase text-text-secondary">
                  {g.name}
                  {g.min_select > 0 ? " (required)" : " (optional)"}
                </legend>
                <div className="flex flex-col gap-2">
                  {g.add_ons.map((a) => {
                    const price = addOnPrice(a, variant.label);
                    const unavailable = !a.is_available || price == null;
                    const checked = validAddOnIds.includes(a.id);
                    return (
                      <label
                        key={a.id}
                        className={`flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-xl bg-surface-card px-4 py-2 ring-1 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-40 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-container ${
                          checked ? "ring-primary-container" : "ring-border-subtle"
                        }`}
                      >
                        <span className="flex items-center gap-4">
                          <input
                            type="checkbox"
                            className="h-5 w-5 accent-[#ff544e]"
                            checked={checked}
                            disabled={unavailable}
                            onChange={() => toggleAddOn(a.id, g.max_select, ids)}
                          />
                          <span className="font-body text-body text-text-primary">{a.name}</span>
                        </span>
                        <span className="font-label text-caption font-semibold text-amber-flame">
                          {price == null ? "n/a" : `+${formatRs(price)}`}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}

          <label className="flex flex-col gap-2">
            <span className="font-label text-caption font-semibold uppercase text-text-secondary">Special instructions</span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={200}
              rows={2}
              placeholder="e.g. less spicy, no onions"
              className="rounded-xl bg-surface-card px-4 py-4 font-body text-body text-text-primary ring-1 ring-border-subtle placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-container"
            />
          </label>
        </div>
      </div>

      <div className="flex items-center gap-4 border-t border-border-subtle bg-surface-sheet px-4 py-4 pb-safe md:px-6">
        <div className="flex items-center rounded-full bg-surface-card ring-1 ring-border-subtle">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="flex h-11 w-11 items-center justify-center text-text-primary disabled:opacity-40"
            disabled={quantity <= 1}
            aria-label="Decrease quantity"
          >
            <Icon name="remove" />
          </button>
          <span className="w-8 text-center font-display text-body font-bold text-text-primary" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(50, q + 1))}
            className="flex h-11 w-11 items-center justify-center text-text-primary"
            aria-label="Increase quantity"
          >
            <Icon name="add" />
          </button>
        </div>
        <button
          type="button"
          onClick={onAdd}
          disabled={!priced.ok || soldOut || timeClosed}
          className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary-container px-4 font-label text-body font-semibold text-on-primary-container transition active:scale-[0.98] disabled:bg-surface-card disabled:text-text-muted"
        >
          {soldOut ? (
            "Sold out"
          ) : timeClosed && time.timed ? (
            <>
              <Icon name="schedule" size={18} /> {time.closedButton}
            </>
          ) : (
            <>
              Add to cart · <AnimatedPrice value={priced.lineTotal} />
            </>
          )}
        </button>
      </div>
    </>
  );
}
