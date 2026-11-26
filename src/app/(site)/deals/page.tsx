import type { Metadata } from "next";
import { ItemCard } from "@/components/site/ItemCard";
import { Stagger, StaggerItem } from "@/components/site/Reveal";
import { getMenu } from "@/lib/menu";

export const metadata: Metadata = {
  title: "Deals",
  description: "Spices Cafe burger deals, crunchy deals, pizza deals and family deals, with everything included and prices.",
  alternates: { canonical: "/deals" },
};

const GROUPS = [
  { slug: "burger-deals", title: "Burger Deals" },
  { slug: "crunchy-deals", title: "Crunchy Deals" },
  { slug: "pizza-deals", title: "Pizza Deals" },
  { slug: "family-deals", title: "Family Deals" },
  { slug: "new-launches", title: "New Launch Deals" },
];

export default async function DealsPage() {
  const menu = await getMenu();
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 md:px-8">
      <p className="font-label text-label-sm uppercase text-primary-container">Save more</p>
      <h1 className="font-display text-headline-xl-mobile text-text-primary md:text-headline-xl">Deals</h1>
      {GROUPS.map((g) => {
        const cat = menu.categories.find((c) => c.slug === g.slug);
        const items = cat?.items.filter((i) => i.type === "DEAL" || g.slug === "crunchy-deals") ?? [];
        if (!cat || items.length === 0) return null;
        return (
          <section key={g.slug} aria-labelledby={`d-${g.slug}`} className="pt-10">
            <h2 id={`d-${g.slug}`} className="font-display text-headline-lg text-text-primary">
              {g.title}
            </h2>
            {cat.subtitle && <p className="font-label text-label-md uppercase text-amber-flame">{cat.subtitle}</p>}
            <Stagger className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
