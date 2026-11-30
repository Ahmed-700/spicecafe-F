"use client";

import { LayoutGroup, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

export type SectionTab = { slug: string; name: string };

/**
 * Sticky row of pills that jump to sections on the page (Menu page categories,
 * Deals page groups). The pill of the section under the bar is highlighted as
 * you scroll. Each section needs id={`${idPrefix}${slug}`}.
 */
export function SectionTabs({ sections, idPrefix, label }: { sections: SectionTab[]; idPrefix: string; label: string }) {
  const [active, setActive] = useState<string | null>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const activeSlug = sections.some((s) => s.slug === active) ? active : (sections[0]?.slug ?? null);
  const key = sections.map((s) => s.slug).join("|");

  // scroll-spy: highlight the section that's under the sticky bar
  useEffect(() => {
    const els = key
      .split("|")
      .map((slug) => document.getElementById(`${idPrefix}${slug}`))
      .filter((el): el is HTMLElement => Boolean(el));
    const observer = new IntersectionObserver(
      (entries) => {
        const top = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id.slice(idPrefix.length));
      },
      { rootMargin: "-140px 0px -60% 0px" },
    );
    els.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [key, idPrefix]);

  // Keep the active pill centred in the strip. Scrolls only the strip (never the
  // page) and only when needed, so nothing scrolls on load.
  useEffect(() => {
    const strip = tabsRef.current;
    const tab = activeSlug ? strip?.querySelector<HTMLElement>(`[data-slug="${activeSlug}"]`) : null;
    if (!strip || !tab) return;
    const target = Math.max(0, tab.offsetLeft - strip.clientWidth / 2 + tab.clientWidth / 2);
    if (Math.abs(strip.scrollLeft - target) > 4) strip.scrollTo({ left: target, behavior: "smooth" });
  }, [activeSlug]);

  const jump = (slug: string) => {
    setActive(slug);
    const el = document.getElementById(`${idPrefix}${slug}`);
    if (!el) return;
    const OFFSET = 130; // header + this pill bar
    const go = (behavior: ScrollBehavior) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - OFFSET, behavior });
    go("smooth");
    // Long pages only draw far-away sections when they come near (content-visibility),
    // so their real height appears during the scroll and the target can move.
    // Once the scroll stops, check where the section landed and correct it.
    let tries = 0;
    const settle = () => {
      if (Math.abs(el.getBoundingClientRect().top - OFFSET) > 8 && tries++ < 5) {
        go("instant");
        setTimeout(settle, 120);
      } else {
        setActive(slug);
      }
    };
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.removeEventListener("scrollend", finish);
      settle();
    };
    window.addEventListener("scrollend", finish);
    setTimeout(finish, 1000); // browsers without the scrollend event
  };

  if (sections.length < 2) return null;
  return (
    <div className="sticky top-14 z-30 -mx-4 mt-1 bg-surface/90 px-4 py-1.5 backdrop-blur-xl md:top-16 md:-mx-8 md:mt-3 md:px-8 md:py-2">
      <LayoutGroup id={idPrefix}>
        <div ref={tabsRef} role="tablist" aria-label={label} className="no-scrollbar relative flex gap-2 overflow-x-auto py-1">
          {sections.map((s) => {
            const on = s.slug === activeSlug;
            return (
              <button
                key={s.slug}
                type="button"
                role="tab"
                aria-selected={on}
                data-slug={s.slug}
                onClick={() => jump(s.slug)}
                className={`relative min-h-9 shrink-0 rounded-full px-4 font-label text-label-md transition-colors before:absolute before:-inset-y-1 before:inset-x-0 before:content-[''] ${
                  on ? "text-on-primary-container" : "bg-surface-field text-text-secondary shadow-sm ring-1 ring-border-subtle hover:text-text-primary dark:shadow-none dark:ring-0"
                }`}
              >
                {on && (
                  <motion.span
                    layoutId="active-section-pill"
                    className="absolute inset-0 rounded-full bg-primary-container"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <span className="relative">{s.name}</span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>
    </div>
  );
}
