"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { formatRs } from "@/lib/format";
import { groupsForItem, MENU_PRICE_TYPE, unitPrice } from "@/lib/pricing";
import type { MenuItem } from "@/lib/types";
import { useCart, useUi } from "@/store/cart";
import { AnimatedPrice } from "./AnimatedPrice";
import { ItemBadges } from "./Badges";
import { DealTimeLine } from "./DealTime";
import { FoodImage } from "./FoodImage";
import { useItemDealStatus, useSite } from "./SiteProvider";

/** On phones/tablets cards are compact (2 per row); from laptop width (lg) they get roomier. */
const MAX_INCLUDES_COMPACT = 2;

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
  const hiddenIncludes = Math.max(0, item.includes.length - MAX_INCLUDES_COMPACT);

  function onAdd() {
    if (unavailable) return;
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
      className={`group flex h-full flex-col overflow-hidden rounded-2xl bg-surface-card shadow-lg ring-1 ring-border-subtle transition-transform duration-300 ease-out hover:-translate-y-1 ${soldOut ? "opacity-75" : ""}`}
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
        <ItemBadges item={item} timeStatus={time} className="pointer-events-none absolute left-2 top-2 lg:left-3 lg:top-3" />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-2.5 sm:p-3 lg:gap-3 lg:p-4">
        {/* name + price: stacked on small cards, side by side on laptops */}
        <div className="flex flex-col gap-0.5 lg:flex-row lg:items-start lg:justify-between lg:gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-[0.875rem] font-bold leading-[1.25rem] text-text-primary lg:text-headline-sm">
              <button type="button" onClick={() => openItem(item.id)} className="relative line-clamp-2 text-left before:absolute before:-inset-y-3 before:inset-x-0 before:content-[''] hover:text-primary lg:line-clamp-none">
                {item.name}
                {item.is_spicy && <span className="ml-1" aria-label="spicy">🌶️</span>}
              </button>
            </h3>
            {item.tagline && (
              <p className="mt-0.5 font-label text-[0.6875rem] leading-4 text-amber-flame lg:text-label-md">{item.tagline}</p>
            )}
            <DealTimeLine status={time} className="mt-1 text-[0.6875rem] leading-4 lg:text-label-sm" />
          </div>
          <AnimatedPrice
            value={unitPrice(variant, orderType)}
            className="shrink-0 font-display text-[0.9375rem] font-bold leading-5 text-amber-flame lg:text-price"
          />
        </div>

        {item.description && (
          <p className="line-clamp-2 font-body text-[0.75rem] leading-[1.125rem] text-text-secondary lg:line-clamp-3 lg:text-body-sm">
            {item.description}
          </p>
        )}
        {item.serving_note && (
          <p className="font-label text-[0.6875rem] uppercase leading-4 text-text-secondary">{item.serving_note}</p>
        )}

        {item.includes.length > 0 && (
          <ul className="space-y-1 font-body text-[0.75rem] leading-[1.125rem] text-text-secondary lg:text-body-sm">
            {item.includes.map((line, i) => (
              <li key={line} className={`gap-1.5 ${i >= MAX_INCLUDES_COMPACT ? "hidden lg:flex" : "flex"}`}>
                <Icon name="check" size={14} className="mt-0.5 text-mint-glow" />
                <span>{line}</span>
              </li>
            ))}
            {hiddenIncludes > 0 && (
              <li className="lg:hidden">
                <button
                  type="button"
                  onClick={() => openItem(item.id)}
                  className="-my-2 inline-flex min-h-11 min-w-11 items-center font-label text-[0.75rem] text-primary"
                >
                  +{hiddenIncludes} more
                </button>
              </li>
            )}
          </ul>
        )}

        {showSizes && (
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={`${sizeWord} for ${item.name}`}>
            <span className="hidden font-label text-label-sm text-text-secondary lg:inline">{sizeWord}:</span>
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
                  // 36px tall pill, plus 4px of invisible tap area above and below = 44px target
                  className={`relative min-h-9 min-w-11 rounded-full px-2.5 font-label text-[0.75rem] leading-none transition-colors before:absolute before:-inset-y-1 before:inset-x-0 before:content-[''] disabled:opacity-40 lg:px-3 lg:text-label-sm ${
                    active
                      ? "bg-primary-container text-on-primary-container"
                      : "bg-surface-elevated text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {v.label}
                  {/* price visible on laptops; read by screen readers everywhere */}
                  <span className="sr-only lg:not-sr-only"> • {formatRs(unitPrice(v, orderType))}</span>
                </button>
              );
            })}
          </div>
        )}

        {item.variants[0].price_dine_in != null && (
          <p className="font-body text-[0.6875rem] leading-4 text-mint-glow lg:text-body-sm">
            Dine-in price {formatRs(item.variants[0].price_dine_in)}
          </p>
        )}

        <button
          type="button"
          onClick={onAdd}
          disabled={unavailable}
          aria-label={timeClosed ? undefined : soldOut ? `Sold out: ${item.name}` : hasExtras ? `Customise & add: ${item.name}` : `Add to cart: ${item.name}`}
          className={`mt-auto flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl px-3 font-label text-[0.8125rem] font-semibold transition-colors active:scale-[0.97] disabled:cursor-not-allowed lg:rounded-full lg:text-label-lg ${
            added
              ? "bg-whatsapp text-on-secondary-fixed"
              : unavailable
                ? "bg-surface-elevated text-text-secondary"
                : "bg-primary-container text-on-primary-container hover:brightness-110"
          }`}
        >
          <span key={added ? "added" : "add"} className={`flex items-center gap-1.5 ${added ? "anim-pop" : ""}`}>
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
                <span className="lg:hidden">{hasExtras ? "Customise" : "Add"}</span>
                <span className="hidden lg:inline">{hasExtras ? "Customise & add" : "Add to cart"}</span>
              </>
            )}
          </span>
        </button>
      </div>
    </article>
  );
}
