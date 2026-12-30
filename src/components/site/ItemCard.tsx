"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { formatRs } from "@/lib/format";
import { fromPrice, groupsForItem, MENU_PRICE_TYPE, unitPrice } from "@/lib/pricing";
import type { MenuItem } from "@/lib/types";
import { useCart, useUi } from "@/store/cart";
import { AnimatedPrice } from "./AnimatedPrice";
import { ItemBadges } from "./Badges";
import { DealTimeLine } from "./DealTime";
import { FoodImage } from "./FoodImage";
import { useItemDealStatus, useSite } from "./SiteProvider";

/** The one short line under the price on phones and tablets. */
function shortDetail(item: MenuItem, sizeWord: string) {
  if (item.tagline) return item.tagline;
  if (item.includes.length > 0) return `${item.includes.length} ${item.includes.length === 1 ? "item" : "items"} included`;
  if (item.variants.length > 1) return `${item.variants.length} ${sizeWord === "Size" ? "sizes" : "portions"}`;
  return item.description || item.serving_note || "";
}

/**
 * Phones and tablets: every card has the same parts and the same height (photo, 2 name
 * lines, price, 1 detail line, button); the item window shows the rest.
 * From laptop width (lg) the card itself also shows the details and the size buttons.
 */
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
  // deal hours: outside them the card stays visible but can't be added
  const time = useItemDealStatus(item);
  const timeClosed = time.timed && time.open === false;
  const unavailable = soldOut || timeClosed;
  const showSizes = item.variants.length > 1;
  const sizeWord = /pcs/i.test(item.variants[0].label) ? "Pieces" : "Size";

  function onAdd() {
    if (unavailable) return;
    // small cards have no size buttons: the size is chosen in the item window
    if (hasExtras || (showSizes && !window.matchMedia("(min-width: 64rem)").matches)) {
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
      className={`group flex h-full flex-col overflow-hidden rounded-2xl glass-card shadow-soft ring-1 ring-border-subtle transition-transform duration-300 ease-out hover:-translate-y-1 ${soldOut ? "opacity-75" : ""}`}
    >
      {/* photo: 4:3 on phones/tablets, fixed height on laptops */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-elevated min-[360px]:aspect-[4/3] lg:aspect-auto lg:h-44">
        <button
          type="button"
          onClick={() => openItem(item.id)}
          className="absolute inset-0 text-left"
          aria-label={`View details for ${item.name}`}
        >
          <div className={`absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.06] ${timeClosed ? "opacity-60 grayscale" : ""}`}>
            <FoodImage
              src={item.image_url}
              alt={item.name}
              categorySlug={categorySlug}
              sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, (min-width: 360px) 50vw, 100vw"
              priority={priority}
              iconSize={44}
            />
          </div>
        </button>
        <ItemBadges item={item} timeStatus={time} className="pointer-events-none absolute left-2 top-2" />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3 md:p-4 lg:gap-4">
        <div className="flex flex-col gap-1">
          {/* name, then price: stacked on small cards, side by side on laptops */}
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between lg:gap-4">
            <h3 className="min-h-12 min-w-0 lg:min-h-0 font-display text-body font-bold text-text-primary">
              <button type="button" onClick={() => openItem(item.id)} className="relative line-clamp-2 text-left before:absolute before:-inset-y-3 before:inset-x-0 before:content-[''] hover:text-primary lg:line-clamp-none">
                {item.name}
                {item.is_spicy && <span className="ml-1" aria-label="spicy">🌶️</span>}
              </button>
            </h3>
            {showSizes && (
              <p className="truncate font-display text-body font-bold tabular-nums text-amber-flame lg:hidden">from {formatRs(fromPrice(item, orderType))}</p>
            )}
            <AnimatedPrice
              value={unitPrice(variant, orderType)}
              className={`shrink-0 font-display text-body font-bold text-amber-flame ${showSizes ? "max-lg:hidden" : ""}`}
            />
          </div>
          <p className="h-5 truncate font-body text-caption text-text-secondary lg:hidden">{shortDetail(item, sizeWord)}</p>
          {item.tagline && <p className="hidden font-label text-caption text-text-secondary lg:block">{item.tagline}</p>}
          <DealTimeLine status={time} className="text-caption max-lg:hidden" />
        </div>

        {item.description && (
          <p className="hidden font-body text-caption text-text-secondary lg:line-clamp-3">
            {item.description}
          </p>
        )}
        {item.serving_note && (
          <p className="hidden font-label text-caption text-text-secondary lg:block">{item.serving_note}</p>
        )}

        {item.includes.length > 0 && (
          <ul className="hidden space-y-1 font-body text-caption text-text-secondary lg:block">
            {item.includes.map((line) => (
              <li key={line} className="flex gap-1">
                <Icon name="check" size={16} className="mt-0.5 shrink-0 text-text-secondary" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        )}

        {showSizes && (
          <div className="hidden flex-wrap items-center gap-2 lg:flex" role="radiogroup" aria-label={`${sizeWord} for ${item.name}`}>
            <span className="font-label text-caption text-text-secondary">{sizeWord}:</span>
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
                  // 40px tall pill, plus 2px of invisible tap area above and below = 44px target
                  className={`relative min-h-10 min-w-11 rounded-full px-4 font-label text-caption font-semibold tabular-nums transition-colors before:absolute before:-inset-y-0.5 before:inset-x-0 before:content-[''] disabled:opacity-40 ${
                    active
                      ? "bg-primary-container text-on-primary-container"
                      : "bg-surface-elevated text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {v.label}
                  <span> • {formatRs(unitPrice(v, orderType))}</span>
                </button>
              );
            })}
          </div>
        )}

        {item.variants[0].price_dine_in != null && (
          <p className="hidden font-body text-caption tabular-nums text-text-secondary lg:block">
            Dine-in price {formatRs(item.variants[0].price_dine_in)}
          </p>
        )}

        <button
          type="button"
          onClick={onAdd}
          disabled={unavailable}
          aria-label={timeClosed ? undefined : soldOut ? `Sold out: ${item.name}` : hasExtras ? `Customise & add: ${item.name}` : showSizes ? undefined : `Add to cart: ${item.name}`}
          className={`relative mt-auto flex min-h-12 w-full items-center justify-center gap-1 rounded-full px-2 font-label text-body font-semibold transition-colors active:scale-[0.97] disabled:cursor-not-allowed ${
            added
              ? "bg-whatsapp text-on-secondary-fixed"
              : unavailable
                ? "bg-surface-elevated text-text-secondary"
                : "bg-primary-container text-on-primary-container hover:brightness-110"
          }`}
        >
          <span key={added ? "added" : "add"} className={`flex items-center gap-1 ${added ? "anim-pop" : ""}`}>
            {soldOut ? (
              "Sold out"
            ) : timeClosed && time.timed ? (
              <>
                <Icon name="schedule" size={18} />
                <span className="lg:hidden">{time.badge}</span>
                <span className="hidden lg:inline">{time.closedButton}</span>
                <span className="sr-only">
                  : {item.name}, {time.detail}
                </span>
              </>
            ) : added ? (
              <>
                <Icon name="check" size={18} /> Added
              </>
            ) : (
              <>
                <Icon name={hasExtras ? "tune" : "add"} size={18} />
                <span className="whitespace-nowrap lg:hidden">{hasExtras ? "Customise" : showSizes ? (sizeWord === "Size" ? "Choose size" : "Choose pcs") : "Add"}</span>
                <span className="hidden lg:inline">{hasExtras ? "Customise & add" : "Add to cart"}</span>
                {!hasExtras && showSizes && <span className="sr-only">: {item.name}</span>}
              </>
            )}
          </span>
        </button>
      </div>
    </article>
  );
}
