"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { formatRs } from "@/lib/format";
import { groupsForItem, MENU_PRICE_TYPE, unitPrice } from "@/lib/pricing";
import type { MenuItem } from "@/lib/types";
import { useCart, useUi } from "@/store/cart";
import { AnimatedPrice } from "./AnimatedPrice";
import { ItemBadges } from "./Badges";
import { FoodImage } from "./FoodImage";
import { useSite } from "./SiteProvider";

export function ItemCard({
  item,
  categorySlug,
  priority = false,
}: {
  item: MenuItem;
  categorySlug: string;
  priority?: boolean;
}) {
  const { menu } = useSite();
  const orderType = MENU_PRICE_TYPE;
  const add = useCart((s) => s.add);
  const { openItem, bumpCart, showToast } = useUi.getState();

  const firstAvailable = item.variants.find((v) => v.is_available) ?? item.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable.id);
  const [added, setAdded] = useState(false);
  const variant = item.variants.find((v) => v.id === variantId) ?? firstAvailable;
  const hasExtras = groupsForItem(item, menu.addOnGroups).some((g) => g.add_ons.length > 0);
  const soldOut = !item.is_available || !item.variants.some((v) => v.is_available);
  const showSizes = item.variants.length > 1;
  const sizeWord = /pcs/i.test(item.variants[0].label) ? "Pieces" : "Size";

  function onAdd() {
    if (soldOut) return;
    if (hasExtras) {
      openItem(item.id);
      return;
    }
    add({
      itemId: item.id,
      variantId: variant.id,
      addOnIds: [],
      quantity: 1,
      notes: "",
      name: item.name,
      variantLabel: variant.label,
      addOnNames: [],
      imageUrl: item.image_url,
    });
    bumpCart();
    showToast(`Added ${item.name}${showSizes ? ` (${variant.label})` : ""} to your cart`);
    setAdded(true);
    setTimeout(() => setAdded(false), 1300);
  }

  return (
    <article
      className={`group flex flex-col transition-transform duration-300 ease-out hover:-translate-y-1 overflow-hidden rounded-xl bg-surface-card shadow-lg ring-1 ring-border-subtle ${soldOut ? "opacity-75" : ""}`}
    >
      <div className="relative h-44 w-full overflow-hidden bg-surface-elevated">
        <button
          type="button"
          onClick={() => openItem(item.id)}
          className="absolute inset-0 text-left"
          aria-label={`View details for ${item.name}`}
        >
          <div className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.06]">
            <FoodImage
              src={item.image_url}
              alt={item.name}
              categorySlug={categorySlug}
              sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 100vw"
              priority={priority}
            />
          </div>
        </button>
        <ItemBadges item={item} className="pointer-events-none absolute left-3 top-3" />
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-headline-sm text-text-primary">
              <button type="button" onClick={() => openItem(item.id)} className="text-left hover:text-primary">
                {item.name}
                {item.is_spicy && <span className="ml-1" aria-label="spicy">🌶️</span>}
              </button>
            </h3>
            {item.tagline && <p className="mt-0.5 font-label text-label-md text-amber-flame/90">{item.tagline}</p>}
            {item.description && (
              <p className="mt-1 line-clamp-3 font-body text-body-sm text-text-secondary">{item.description}</p>
            )}
            {item.serving_note && (
              <p className="mt-1 font-label text-label-sm uppercase text-text-secondary">{item.serving_note}</p>
            )}
          </div>
          <AnimatedPrice
            value={unitPrice(variant, orderType)}
            className="shrink-0 font-display text-price text-amber-flame"
          />
        </div>

        {item.includes.length > 0 && (
          <ul className="space-y-1 font-body text-body-sm text-text-secondary">
            {item.includes.map((line) => (
              <li key={line} className="flex gap-2">
                <Icon name="check" size={16} className="mt-0.5 text-mint-glow" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        )}

        {showSizes && (
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={`${sizeWord} for ${item.name}`}>
            <span className="font-label text-label-sm text-text-secondary">{sizeWord}:</span>
            {item.variants.map((v) => {
              const active = v.id === variant.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={!v.is_available}
                  onClick={() => setVariantId(v.id)}
                  className={`min-h-8 rounded-full px-3 py-1 font-label text-label-sm transition-colors disabled:opacity-40 ${
                    active
                      ? "bg-primary-container text-on-primary-container"
                      : "bg-surface-elevated text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {v.label} • {formatRs(unitPrice(v, orderType))}
                </button>
              );
            })}
          </div>
        )}

        {item.variants[0].price_dine_in != null && (
          <p className="font-body text-body-sm text-mint-glow">
            Dine-in price {formatRs(item.variants[0].price_dine_in)}
          </p>
        )}

        <button
          type="button"
          onClick={onAdd}
          disabled={soldOut}
          className={`mt-auto flex active:scale-[0.97] min-h-11 w-full items-center justify-center gap-2 rounded-full px-4 py-3 font-label text-label-lg transition-colors disabled:cursor-not-allowed ${
            added
              ? "bg-mint-glow text-on-secondary-fixed"
              : soldOut
                ? "bg-surface-elevated text-text-secondary"
                : "bg-primary-container text-on-primary-container hover:brightness-110"
          }`}
        >
          <span key={added ? "added" : "add"} className={`flex items-center gap-2 ${added ? "anim-pop" : ""}`}>
              {soldOut ? (
                "Sold out"
              ) : added ? (
                <>
                  <Icon name="check" size={18} /> Added
                </>
              ) : (
                <>
                  <Icon name={hasExtras ? "tune" : "add"} size={18} />
                  {hasExtras ? "Customise & add" : "Add to cart"}
                </>
              )}
          </span>
        </button>
      </div>
    </article>
  );
}
