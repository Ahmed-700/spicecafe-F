import type { Metadata } from "next";
import { CARD_GRID } from "@/components/site/grid";
import { ItemCard } from "@/components/site/ItemCard";
import { Stagger, StaggerItem } from "@/components/site/Reveal";
import { getMenu, HAPPY_HOUR_SLUG } from "@/lib/menu";

export const metadata: Metadata = {
  title: "Deals",
  description: "Spices Cafe happy hour deals, burger deals, crunchy deals, pizza deals and family deals, with everything included and prices.",
  alternates: { canonical: "/deals" },
};

const GROUPS = [
  // title null = use the category's own name (the owner can rename it)
  { slug: HAPPY_HOUR_SLUG, title: null },
  { slug: "burger-deals", title: "Burger Deals" },
  { slug: "crunchy-deals", title: "Crunchy Deals" },
  { slug: "pizza-deals", title: "Pizza Deals" },
  { slug: "family-deals", title: "Family Deals" },
  { slug: "new-launches", title: "New Launch Deals" },
];

export default async function DealsPage() {
  const menu = await getMenu();
  return (
    <div className="mx-auto max-w-7xl px-4 pt-4 md:px-8 md:pt-6">
      <p className="font-label text-label-sm uppercase text-primary-container">Save more</p>
      <h1 className="font-display text-[clamp(1.5rem,5vw+0.5rem,2.5rem)] font-extrabold leading-tight tracking-tight text-text-primary">Deals</h1>
      {GROUPS.map((g) => {
        const cat = menu.categories.find((c) => c.slug === g.slug);
        const items = cat?.items.filter((i) => i.type === "DEAL" || g.slug === "crunchy-deals") ?? [];
        if (!cat || items.length === 0) return null;
        return (
          <section key={g.slug} aria-labelledby={`d-${g.slug}`} className="pt-7 md:pt-10">
            <h2 id={`d-${g.slug}`} className="font-display text-[clamp(1.25rem,4.5vw+0.25rem,1.75rem)] font-bold leading-tight tracking-tight text-text-primary">
              {g.title ?? cat.name}
            </h2>
            {cat.subtitle && <p className="mt-0.5 font-label text-label-sm uppercase text-amber-flame md:text-label-md">{cat.subtitle}</p>}
            <Stagger className={`mt-3 md:mt-4 ${CARD_GRID}`}>
              {items.map((item) => (
                <StaggerItem key={item.id}>
                  <ItemCard item={item} categorySlug={cat.slug} />
                </StaggerItem>
              ))}
            </Stagger>
          </section>
        );
      })}
    </div>
  );
}
