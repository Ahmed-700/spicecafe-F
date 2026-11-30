"use client";

import { Suspense, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { fromPrice, MENU_PRICE_TYPE } from "@/lib/pricing";
import { exactMatch, fuzzyMatch, queryTokens, type SearchDoc, toDoc } from "@/lib/search";
import type { Category, MenuItem } from "@/lib/types";
import { CARD_GRID } from "./grid";
import { ItemCard } from "./ItemCard";
import { SectionTabs } from "./SectionTabs";
import { useSite } from "./SiteProvider";

type Filter = "spicy" | "new" | "deals" | "under500";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "spicy", label: "🌶️ Spicy" },
  { id: "new", label: "New" },
  { id: "deals", label: "Deals" },
  { id: "under500", label: "Under Rs 500" },
];

function passesFilters(item: MenuItem, filters: Filter[]) {
  for (const f of filters) {
    if (f === "spicy" && !item.is_spicy) return false;
    if (f === "new" && !item.is_new) return false;
    if (f === "deals" && item.type !== "DEAL") return false;
    if (f === "under500" && fromPrice(item, MENU_PRICE_TYPE) >= 500) return false;
  }
  return true;
}

export function MenuBrowser({ onlyCategorySlug }: { onlyCategorySlug?: string }) {
  const { menu } = useSite();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filter[]>([]);

  const source = useMemo(
    () => (onlyCategorySlug ? menu.categories.filter((c) => c.slug === onlyCategorySlug) : menu.categories),
    [menu.categories, onlyCategorySlug],
  );
  // searchable text per item, built once per menu
  const docs = useMemo(() => {
    const m = new Map<string, SearchDoc>();
    for (const c of source) for (const i of c.items) m.set(i.id, toDoc([i.name, i.tagline, i.description, i.section, c.name, ...i.includes]));
    return m;
  }, [source]);
  const tokens = useMemo(() => queryTokens(query), [query]);
  // exact matches first; only if there are none, allow small typos ("piza" → pizza)
  const { visible, fuzzy } = useMemo(() => {
    const run = (match: (d: SearchDoc, t: string[]) => boolean) =>
      source
        .map((c) => ({
          ...c,
          items: c.items.filter((i) => passesFilters(i, filters) && (tokens.length === 0 || match(docs.get(i.id)!, tokens))),
        }))
        .filter((c) => c.items.length > 0);
    const exact = run(exactMatch);
    if (exact.length > 0 || tokens.length === 0) return { visible: exact, fuzzy: false };
    const close = run(fuzzyMatch);
    return { visible: close, fuzzy: close.length > 0 };
  }, [source, docs, tokens, filters]);
  const toggle = (f: Filter) => setFilters((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]));

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-8">
      <div className="flex flex-col gap-2.5 pt-3 md:gap-3 md:pt-4">
        <div className="relative">
          <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary md:left-4" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search burgers, wings, pasta, pizzas, deals..."
            aria-label="Search the menu"
            className="h-11 w-full rounded-xl bg-surface-field pl-11 shadow-sm dark:shadow-none pr-4 font-body text-base text-text-primary md:h-12 md:rounded-full md:pl-12 md:text-body-md ring-1 ring-border-subtle placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-container"
          />
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1" role="group" aria-label="Filters">
          {FILTERS.map((f) => {
            const on = filters.includes(f.id);
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(f.id)}
                className={`relative min-h-9 shrink-0 rounded-full px-3.5 font-label text-label-md ring-1 transition-colors before:absolute before:-inset-y-1 before:inset-x-0 before:content-[''] ${
                  on ? "bg-amber-subtle text-amber-flame ring-amber-flame/40" : "bg-surface-card text-text-secondary shadow-sm ring-border-subtle hover:text-text-primary dark:shadow-none"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {!onlyCategorySlug && (
        <SectionTabs sections={visible.map((c) => ({ slug: c.slug, name: c.name }))} idPrefix="cat-" label="Menu categories" />
      )}

      <p role="status" className={fuzzy ? "mt-3 font-body text-body-sm text-text-secondary" : "sr-only"}>
        {fuzzy ? `No exact match for "${query.trim()}". Showing dishes with a similar name.` : ""}
      </p>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <Icon name="search" size={40} className="text-text-secondary" />
          <p className="font-display text-headline-sm text-text-primary">No dishes match</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilters([]);
            }}
            className="rounded-full bg-surface-elevated px-5 py-2 font-label text-label-lg text-text-primary"
          >
            Clear search & filters
          </button>
        </div>
      ) : (
        // Each category is its own Suspense boundary so React hydrates them in
        // separate small tasks (keeps the page responsive on slow phones).
        visible.map((c, ci) => (
          <Suspense key={c.id} fallback={null}>
            <CategorySection category={c} priority={ci === 0} hideHeading={Boolean(onlyCategorySlug)} />
          </Suspense>
        ))
      )}
    </div>
  );
}

function CategorySection({
  category,
  priority,
  hideHeading,
}: {
  category: Category;
  priority: boolean;
  hideHeading: boolean;
}) {
  // group by sub-heading (e.g. "Chicken Nuggets", "Curated Wings Selection")
  const groups: { section: string | null; items: MenuItem[] }[] = [];
  for (const item of category.items) {
    const last = groups[groups.length - 1];
    if (last && last.section === item.section) last.items.push(item);
    else groups.push({ section: item.section, items: [item] });
  }
  const showSubheads = groups.length > 1;

  return (
    <section
      id={`cat-${category.slug}`}
      aria-labelledby={`h-${category.slug}`}
      // off-screen sections skip layout/paint until scrolled near (big win on phones)
      className={`scroll-mt-32 pt-6 md:pt-8 ${priority ? "" : "[contain-intrinsic-size:auto_900px] [content-visibility:auto]"}`}
    >
      <h2 id={`h-${category.slug}`} className={hideHeading ? "sr-only" : "font-display text-[clamp(1.25rem,4.5vw+0.25rem,1.75rem)] font-bold leading-tight tracking-tight text-text-primary"}>
        {category.name}
      </h2>
      {!hideHeading && category.subtitle && (
        <p className="mt-0.5 font-label text-label-sm uppercase text-amber-flame md:text-label-md">{category.subtitle}</p>
      )}
      {!hideHeading && category.description && (
        <p className="mt-1 max-w-3xl font-body text-body-sm text-text-secondary md:text-body-md">{category.description}</p>
      )}
      {groups.map((g, gi) => (
        <div key={`${g.section}-${gi}`} className="mt-3 md:mt-4">
          {showSubheads && g.section && <h3 className="mb-2 font-display text-[0.8125rem] font-semibold text-text-secondary md:mb-3 md:text-headline-sm">{g.section}</h3>}
          <div className={CARD_GRID}>
            {g.items.map((item, i) => (
              <ItemCard key={item.id} item={item} categorySlug={category.slug} priority={priority && gi === 0 && i < 2} />
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
