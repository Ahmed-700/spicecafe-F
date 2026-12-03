import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { MenuBrowser } from "@/components/site/MenuBrowser";
import { getMenu } from "@/lib/menu";
import { LdScript } from "@/components/site/JsonLd";
import { categoryDescription, categoryTitle, pageSeo } from "@/lib/seo";
import { categoryPageLd } from "@/lib/structured-data";

export async function generateStaticParams() {
  const menu = await getMenu();
  // at least one param is required for a prerendered dynamic route
  return menu.categories.length ? menu.categories.map((c) => ({ category: c.slug })) : [{ category: "burgers" }];
}

export async function generateMetadata({ params }: PageProps<"/menu/[category]">): Promise<Metadata> {
  const { category } = await params;
  const menu = await getMenu();
  const c = menu.categories.find((x) => x.slug === category);
  if (!c) return { title: "Menu" };
  const prices = c.items.flatMap((i) => i.variants.map((v) => v.price)).filter((p) => p > 0);
  return pageSeo(`/menu/${c.slug}`, {
    title: categoryTitle(c.name),
    description: categoryDescription(c.name, c.items.map((i) => i.name), prices.length ? Math.min(...prices) : null),
  });
}

export default async function CategoryPage({ params }: PageProps<"/menu/[category]">) {
  const { category } = await params;
  const menu = await getMenu();
  const c = menu.categories.find((x) => x.slug === category);
  if (!c) notFound();

  return (
    <>
      <LdScript data={categoryPageLd(c, "Spices Cafe")} />
      <header className="mx-auto max-w-7xl px-4 pt-3 md:px-8 md:pt-6">
        <Link href="/menu" className="inline-flex min-h-11 items-center gap-1 font-label text-label-lg text-text-secondary hover:text-text-primary">
          <Icon name="arrow_back" size={18} /> Full menu
        </Link>
        <h1 className="font-display text-[clamp(1.5rem,5vw+0.5rem,2.5rem)] font-extrabold leading-tight tracking-tight text-text-primary">{c.name}</h1>
        {c.subtitle && <p className="font-label text-label-md uppercase text-amber-flame">{c.subtitle}</p>}
        {c.description && <p className="mt-1 max-w-3xl font-body text-body-md text-text-secondary">{c.description}</p>}
      </header>
      <MenuBrowser onlyCategorySlug={c.slug} />
      <nav aria-label="Other categories" className="mx-auto mt-10 max-w-7xl px-4 md:px-8">
        <h2 className="mb-3 font-label text-label-md uppercase text-text-secondary">More from the menu</h2>
        <div className="flex flex-wrap gap-2">
          {menu.categories
            .filter((x) => x.slug !== c.slug)
            .map((x) => (
              <Link
                key={x.id}
                href={`/menu/${x.slug}`}
                className="rounded-full bg-surface-elevated px-4 py-2 font-label text-label-md text-text-secondary hover:text-text-primary"
              >
                {x.name}
              </Link>
            ))}
        </div>
      </nav>
    </>
  );
}
