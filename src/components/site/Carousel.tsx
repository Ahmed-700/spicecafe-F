"use client";

import { useRef } from "react";
import { Icon } from "@/components/Icon";

/** Horizontal swipe carousel: native momentum scrolling + snap, arrow buttons on desktop. */
export function Carousel({ children, label }: { children: React.ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };
  return (
    <div className="relative">
      <div
        ref={ref}
        // scroll-padding = side padding, so the first card is already "snapped" on load.
        // (Otherwise the browser scrolls 16px on load, which also stops Chrome measuring LCP.)
        role="region"
        aria-label={label}
        tabIndex={0}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto scroll-smooth px-4 pb-2 md:-mx-8 md:scroll-px-8 md:px-8"
      >
        {children}
      </div>
      <div className="pointer-events-none absolute -top-14 right-0 hidden gap-2 md:flex">
        <button
          type="button"
          onClick={() => scroll(-1)}
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-surface-elevated text-text-primary ring-1 ring-border-subtle hover:bg-chili-subtle"
          aria-label="Scroll left"
        >
          <Icon name="arrow_back" />
        </button>
        <button
          type="button"
          onClick={() => scroll(1)}
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-surface-elevated text-text-primary ring-1 ring-border-subtle hover:bg-chili-subtle"
          aria-label="Scroll right"
        >
          <Icon name="arrow_forward" />
        </button>
      </div>
    </div>
  );
}
