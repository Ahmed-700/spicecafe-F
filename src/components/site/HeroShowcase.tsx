"use client";

import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { formatRs } from "@/lib/format";
import { fromPrice, MENU_PRICE_TYPE } from "@/lib/pricing";
import type { MenuItem, ShowcaseEffect } from "@/lib/types";
import { useUi } from "@/store/cart";
import { DealTimeLine, useDealStatus } from "./DealTime";
import { FoodImage } from "./FoodImage";
import { useSite } from "./SiteProvider";

export type ShowcaseSlide = { item: MenuItem; categorySlug: string; label: string | null };

/** Label shown above the name when the owner didn't type one. */
export function autoLabel(item: MenuItem) {
  if (item.available_from) return "Happy hour deal";
  if (item.is_new) return "New launch";
  if (item.type === "DEAL") return "Deal";
  return "Chef's pick";
}

const EASE = [0.32, 0.72, 0, 1] as const;

/** Enter / show / leave animations per effect. `custom` = direction (1 next, -1 previous). */
const VARIANTS: Record<ShowcaseEffect, Variants> = {
  fade: {
    enter: { opacity: 0 },
    center: { opacity: 1, transition: { duration: 0.9, ease: "easeInOut" } },
    exit: { opacity: 0, transition: { duration: 0.9, ease: "easeInOut" } },
  },
  slide: {
    enter: (d: number) => ({ x: d > 0 ? "100%" : "-100%" }),
    center: { x: 0, transition: { duration: 0.65, ease: EASE } },
    exit: (d: number) => ({ x: d > 0 ? "-100%" : "100%", transition: { duration: 0.65, ease: EASE } }),
  },
  zoom: {
    enter: { opacity: 0, scale: 1.18 },
    center: { opacity: 1, scale: 1, transition: { duration: 1.1, ease: EASE } },
    exit: { opacity: 0, scale: 1.04, transition: { duration: 0.8, ease: "easeIn" } },
  },
};

/**
 * Rotating hero card: the dishes and deals the owner picked in the admin panel
 * (Home Showcase). Autoplays, swipes on phones, arrows on desktop, dots to jump.
 * Pauses on hover, touch, keyboard focus, the pause button, or a hidden tab.
 */
export function HeroShowcase({
  slides,
  effect,
  seconds,
  timeZone,
  onTry,
}: {
  slides: ShowcaseSlide[];
  effect: ShowcaseEffect;
  seconds: number;
  timeZone: string;
  /** "Try it" action; omitted in the admin preview */
  onTry?: (itemId: string) => void;
}) {
  const reduce = useReducedMotion();
  const [state, setState] = useState({ index: 0, dir: 1 });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [preloadNext, setPreloadNext] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const count = slides.length;
  const index = count ? state.index % count : 0;
  const paused = hovered || focused || touching || stopped || hidden;
  const go = useCallback((step: number) => setState((s) => ({ index: (s.index + step + count) % count, dir: step })), [count]);

  // autoplay
  useEffect(() => {
    if (count < 2 || paused) return;
    const t = setTimeout(() => go(1), Math.min(10, Math.max(3, seconds)) * 1000);
    return () => clearTimeout(t);
  }, [index, paused, count, seconds, go]);

  // stop while the tab is in the background
  useEffect(() => {
    const onVis = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // after the page has settled, start loading the next slide's photo (never blocks the first one)
  useEffect(() => {
    const t = setTimeout(() => setPreloadNext(true), 1500);
    return () => clearTimeout(t);
  }, []);

  if (count === 0) return null;
  const slide = slides[index];
  const next = slides[(index + 1) % count];
  const variants = VARIANTS[reduce ? "fade" : effect] ?? VARIANTS.fade;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured dishes and deals"
      className="group absolute inset-0 touch-pan-y"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setFocused(false)}
      onTouchStart={(e) => {
        touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        setTouching(true);
      }}
      onTouchEnd={(e) => {
        const start = touch.current;
        touch.current = null;
        setTouching(false);
        if (!start || count < 2) return;
        const dx = e.changedTouches[0].clientX - start.x;
        const dy = e.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
      }}
    >
      {/* photos */}
      <AnimatePresence initial={false} custom={state.dir}>
        <motion.div
          key={`${slide.item.id}-${index}`}
          custom={state.dir}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          className="absolute inset-0"
          role="group"
          aria-roledescription="slide"
          aria-label={`${index + 1} of ${count}: ${slide.item.name}`}
        >
          <FoodImage
            src={slide.item.image_url}
            alt={slide.item.name}
            categorySlug={slide.categorySlug}
            sizes="(min-width: 768px) 560px, 100vw"
            priority={index === 0}
            iconSize={120}
          />
        </motion.div>
      </AnimatePresence>
      {preloadNext && count > 1 && next.item.image_url && (
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-0">
          <FoodImage src={next.item.image_url} alt="" sizes="(min-width: 768px) 560px, 100vw" />
        </div>
      )}

      {count > 1 && (
        <>
          {/* dots + pause */}
          <div className="absolute inset-x-0 top-3 flex justify-center">
            <div className="flex items-center gap-0.5 rounded-full bg-surface-base/70 px-1.5 backdrop-blur-md">
              {slides.map((s, i) => (
                <button
                  key={s.item.id}
                  type="button"
                  onClick={() => go(i - index)}
                  aria-label={`Show ${i + 1}: ${s.item.name}`}
                  aria-current={i === index ? "true" : undefined}
                  // 28px tall + 8px invisible tap area above and below = 44px; full 44px wide when there's room
                  className={`relative flex h-7 items-center justify-center before:absolute before:inset-x-0 before:-inset-y-2 before:content-[''] ${count <= 4 ? "w-11" : "w-8"}`}
                >
                  <span className={`block h-2 rounded-full transition-all duration-300 ${i === index ? "w-5 bg-primary-container" : "w-2 bg-text-secondary/50"}`} />
                </button>
              ))}
              <button
                type="button"
                onClick={() => setStopped((v) => !v)}
                aria-label={stopped ? "Play slideshow" : "Pause slideshow"}
                className="relative flex h-7 w-11 items-center justify-center text-text-primary before:absolute before:inset-x-0 before:-inset-y-2 before:content-['']"
              >
                <Icon name={stopped ? "play_arrow" : "pause"} size={16} />
              </button>
            </div>
          </div>

          {/* desktop arrows */}
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous"
            className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface-base/80 text-text-primary opacity-0 backdrop-blur-md transition-opacity focus-visible:opacity-100 group-hover:opacity-100 md:flex"
          >
            <Icon name="arrow_back" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next"
            className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface-base/80 text-text-primary opacity-0 backdrop-blur-md transition-opacity focus-visible:opacity-100 group-hover:opacity-100 md:flex"
          >
            <Icon name="arrow_forward" />
          </button>
        </>
      )}

      {/* caption card */}
      <div className="absolute inset-x-3 bottom-3 overflow-hidden rounded-xl bg-surface-base/80 backdrop-blur-md" aria-live={paused ? "polite" : "off"}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${slide.item.id}-${index}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.35, delay: 0.15 } }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.2 } }}
          >
            <Caption slide={slide} timeZone={timeZone} onTry={onTry} />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function Caption({ slide, timeZone, onTry }: { slide: ShowcaseSlide; timeZone: string; onTry?: (id: string) => void }) {
  const { item } = slide;
  const time = useDealStatus(item, timeZone);
  const price = fromPrice(item, MENU_PRICE_TYPE);
  return (
    <div className="flex items-center justify-between gap-3 p-3">
      <div className="min-w-0">
        <p className="truncate font-label text-label-sm uppercase text-mint-glow">{slide.label || autoLabel(item)}</p>
        <p className="line-clamp-2 font-display text-headline-sm leading-tight text-text-primary">{item.name}</p>
        {time.timed ? (
          <DealTimeLine status={time} className="text-label-sm" />
        ) : (
          price > 0 && (
            <p className="font-label text-label-md text-amber-flame">
              {item.variants.length > 1 ? "from " : ""}
              {formatRs(price)}
            </p>
          )
        )}
      </div>
      {onTry ? (
        <button
          type="button"
          onClick={() => onTry(item.id)}
          className="flex h-11 shrink-0 items-center rounded-full bg-primary-container px-4 font-label text-label-md text-on-primary-container transition hover:brightness-110 active:scale-[0.97]"
        >
          Try it
        </button>
      ) : (
        <span className="flex h-11 shrink-0 items-center rounded-full bg-primary-container px-4 font-label text-label-md text-on-primary-container">Try it</span>
      )}
    </div>
  );
}

/** The showcase on the website: "Try it" opens the item's options sheet. */
export function SiteShowcase({ slides }: { slides: ShowcaseSlide[] }) {
  const { settings } = useSite();
  const openItem = useUi((s) => s.openItem);
  return (
    <HeroShowcase
      slides={slides}
      effect={settings.showcase_effect}
      seconds={settings.showcase_seconds}
      timeZone={settings.timezone}
      onTry={openItem}
    />
  );
}
