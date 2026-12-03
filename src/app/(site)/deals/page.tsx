import type { Metadata } from "next";
import { LdScript } from "@/components/site/JsonLd";
import { DEALS_DESCRIPTION, DEALS_TITLE, pageSeo } from "@/lib/seo";
import { dealsPageLd } from "@/lib/structured-data";
import { CARD_GRID } from "@/components/site/grid";
import { ItemCard } from "@/components/site/ItemCard";
import { Stagger, StaggerItem } from "@/components/site/Reveal";
import { SectionTabs } from "@/components/site/SectionTabs";
import { getMenu, HAPPY_HOUR_SLUG } from "@/lib/menu";

export const metadata: Metadata = {
  ...pageSeo("/deals", { title: DEALS_TITLE, description: DEALS_DESCRIPTION }),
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
  // only groups that have deals right now (an empty category is hidden)
  const groups = GROUPS.flatMap((g) => {
    const cat = menu.categories.find((c) => c.slug === g.slug);
    const items = cat?.items.filter((i) => i.type === "DEAL" || g.slug === "crunchy-deals") ?? [];
    return cat && items.length ? [{ ...g, cat, items, title: g.title ?? cat.name }] : [];
  });
  return (
    <div className="mx-auto max-w-7xl px-4 pt-4 md:px-8 md:pt-6">
      <LdScript data={dealsPageLd(groups.map((g) => ({ category: g.cat, items: g.items, title: g.title })), "Spices Cafe")} />
      <p className="font-label text-label-sm uppercase text-primary-container">Save more</p>
      <h1 className="font-display text-[clamp(1.5rem,5vw+0.5rem,2.5rem)] font-extrabold leading-tight tracking-tight text-text-primary">Deals</h1>
      <SectionTabs sections={groups.map((g) => ({ slug: g.slug, name: g.title }))} idPrefix="deals-" label="Deal types" />
      {groups.map(({ slug, title, cat, items }) => {
        return (
          <section key={slug} id={`deals-${slug}`} aria-labelledby={`d-${slug}`} className="scroll-mt-32 pt-7 md:pt-10">
            <h2 id={`d-${slug}`} className="font-display text-[clamp(1.25rem,4.5vw+0.25rem,1.75rem)] font-bold leading-tight tracking-tight text-text-primary">
              {title}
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
