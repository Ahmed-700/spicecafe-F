import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { Carousel } from "@/components/site/Carousel";
import { FoodImage } from "@/components/site/FoodImage";
import { type ShowcaseSlide, SiteShowcase } from "@/components/site/HeroShowcase";
import { HoursTable } from "@/components/site/HoursTable";
import { CARD_GRID } from "@/components/site/grid";
import { ItemCard } from "@/components/site/ItemCard";
import { SpiceDecor } from "@/components/site/Motion";
import { HeroHeadline, HeroZoom, Reveal, Stagger, StaggerItem } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/Section";
import { telHref, whatsappHref } from "@/lib/format";
import { getMenu, getSettings, getShowcase, HAPPY_HOUR_SLUG } from "@/lib/menu";
import { findItem } from "@/lib/pricing";
import { JsonLd } from "@/components/site/JsonLd";
import { CAFE_AREA, HOME_DESCRIPTION, HOME_TITLE, pageSeo } from "@/lib/seo";

export const metadata = pageSeo("/", { title: HOME_TITLE, description: HOME_DESCRIPTION });

const DEAL_CATEGORIES = ["burger-deals", "crunchy-deals", "pizza-deals", "family-deals"];

export default async function HomePage() {
  const [menu, settings, showcase] = await Promise.all([getMenu(), getSettings(), getShowcase()]);
  const newLaunches = menu.categories.find((c) => c.slug === "new-launches");
  const happyHour = menu.categories.find((c) => c.slug === HAPPY_HOUR_SLUG);
  // Home Showcase slides picked in the admin panel (sold-out or hidden items are skipped)
  const slides = showcase.flatMap((row): ShowcaseSlide[] => {
    const found = findItem(menu, row.item_id);
    if (!found || !found.item.is_available || !found.item.variants.some((v) => v.is_available)) return [];
    return [{ item: found.item, categorySlug: found.category.slug, label: row.label }];
  });
  const deals = menu.categories
    .filter((c) => DEAL_CATEGORIES.includes(c.slug))
    .flatMap((c) => c.items.filter((i) => i.type === "DEAL").map((item) => ({ item, slug: c.slug })));
  const featured = menu.categories
    .filter((c) => c.slug !== "new-launches")
    .flatMap((c) => c.items.filter((i) => i.is_featured).map((item) => ({ item, slug: c.slug })))
    .slice(0, 8);
  const heroItem = newLaunches?.items[0];
  const itemCount = menu.categories.reduce((n, c) => n + c.items.length, 0);

  const services: { icon: IconName; title: string; text: string }[] = [
    { icon: "restaurant", title: "Dine-in", text: "Sit down and enjoy it fresh and hot." },
    { icon: "takeout_dining", title: "Take Away", text: "Order ahead, pick it up on your way." },
    { icon: "moped", title: "Delivery", text: "Hot food brought to your door." },
  ];

  return (
    <>
      <JsonLd menu={menu} settings={settings} />

      {/* ------------------------------ Hero ------------------------------ */}
      <section className="mx-auto max-w-7xl px-4 pt-4 md:px-8 md:pt-8">
        <div className="relative overflow-hidden rounded-2xl bg-surface-card shadow-xl ring-1 ring-border-subtle">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-chili-subtle via-transparent to-amber-subtle" />
          <SpiceDecor />
          <div className="relative grid items-center gap-6 p-5 md:grid-cols-2 md:gap-10 md:p-12">
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-subtle px-3 py-1 font-label text-label-sm text-mint-glow">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-whatsapp" />
                  Dine-in • Take Away • Delivery
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-subtle px-2.5 py-1 font-label text-label-sm text-amber-flame">
                  <Icon name="bolt" fill size={14} /> {settings.tagline ?? "Premium Dining Experience"}
                </span>
              </div>
              <HeroHeadline
                eyebrow={`${settings.cafe_name} · ${CAFE_AREA}`}
                text="Fire-Grilled Flavor, Sizzling Spices & Artisan Bites"
                className="font-display text-headline-xl-mobile text-text-primary md:text-headline-2xl"
              />
              {settings.address && (
                <p className="flex items-start gap-2 font-body text-body-md text-text-secondary">
                  <Icon name="location_on" size={18} className="mt-0.5 text-primary-container" />
                  {settings.address}
                </p>
              )}
              <Reveal onLoad delay={0.35} className="flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/menu"
                  className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary-container px-6 font-label text-label-lg text-on-primary-container shadow-[0_8px_30px_rgba(255,69,69,0.3)] transition hover:brightness-110 active:scale-[0.98]"
                >
                  <Icon name="restaurant" size={20} /> Order Now
                </Link>
                <a
                  href={whatsappHref(settings.whatsapp_number, `Assalam-o-Alaikum ${settings.cafe_name}! I would like to place an order.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-whatsapp px-6 font-label text-label-lg text-on-secondary-fixed transition hover:opacity-95 active:scale-[0.98]"
                >
                  <WhatsAppIcon size={20} /> Order via WhatsApp
                </a>
              </Reveal>
              <p className="font-label text-label-sm text-text-secondary">
                Add to cart, then order on WhatsApp · {itemCount > 0 ? `${itemCount} dishes & deals` : "Full menu online"}
              </p>
            </div>

            <HeroZoom className="relative aspect-[4/3] overflow-hidden rounded-xl ring-1 ring-border-subtle md:aspect-square">
              {slides.length > 0 ? (
                <SiteShowcase slides={slides} />
              ) : (
                <>
                  <FoodImage
                    src={settings.hero_image_url ?? heroItem?.image_url}
                    alt={heroItem ? heroItem.name : "Spices Cafe food"}
                    categorySlug="burgers"
                    sizes="(min-width: 768px) 560px, 100vw"
                    priority
                    iconSize={120}
                  />
                  {heroItem && (
                    <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-xl bg-surface-base/80 p-3 backdrop-blur-md">
                      <div>
                        <p className="font-label text-label-sm uppercase text-mint-glow">New launch</p>
                        <p className="font-display text-headline-sm text-text-primary">{heroItem.name}</p>
                      </div>
                      <Link
                        href="/menu/new-launches"
                        className="flex h-11 shrink-0 items-center rounded-full bg-primary-container px-4 font-label text-label-md text-on-primary-container"
                      >
                        Try it
                      </Link>
                    </div>
                  )}
                </>
              )}
            </HeroZoom>
          </div>
        </div>
      </section>

      {/* --------------------------- Services --------------------------- */}
      <section aria-label="Services" className="mx-auto mt-6 max-w-7xl px-4 md:px-8">
        <Stagger className="grid grid-cols-3 gap-2 md:gap-4">
          {services.map((s) => (
            <StaggerItem key={s.title} className="flex flex-col items-center gap-2 rounded-xl bg-surface-card p-3 text-center ring-1 ring-border-subtle md:flex-row md:p-5 md:text-left">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-chili-subtle text-primary-container">
                <Icon name={s.icon} size={22} />
              </span>
              <span>
                <span className="block font-display text-body-lg font-semibold text-text-primary">{s.title}</span>
                <span className="hidden font-body text-body-sm text-text-secondary md:block">{s.text}</span>
              </span>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* -------------------------- New launches -------------------------- */}
      {newLaunches && newLaunches.items.length > 0 && (
        <section aria-labelledby="new-launches" className="mx-auto mt-14 max-w-7xl px-4 md:px-8">
          <SectionHeading id="new-launches" eyebrow="Just launched" title="New Launches" href="/menu/new-launches" />
          <Stagger className={CARD_GRID}>
            {newLaunches.items.map((item) => (
              <StaggerItem key={item.id}>
                <ItemCard item={item} categorySlug={newLaunches.slug} />
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}

      {/* ------------------------- Happy hour deals ------------------------- */}
      {happyHour && happyHour.items.length > 0 && (
        <section aria-labelledby="happy-hour" className="mx-auto mt-14 max-w-7xl px-4 md:px-8">
          <SectionHeading id="happy-hour" eyebrow={happyHour.subtitle ?? "Deal hours"} title={happyHour.name} href={`/menu/${happyHour.slug}`} />
          <Carousel label={happyHour.name}>
            {happyHour.items.map((item) => (
              <div key={item.id} className="w-[64%] shrink-0 snap-start min-[480px]:w-[44%] md:w-[31%] xl:w-[23.5%]">
                <ItemCard item={item} categorySlug={happyHour.slug} />
              </div>
            ))}
          </Carousel>
        </section>
      )}

      {/* ---------------------------- Hot deals ---------------------------- */}
      {deals.length > 0 && (
        <section aria-labelledby="hot-deals" className="mx-auto mt-14 max-w-7xl px-4 md:px-8">
          <SectionHeading id="hot-deals" eyebrow="Save more" title="Hot Deals" href="/deals" linkLabel="All deals" />
          <Carousel label="Hot deals">
            {deals.map(({ item, slug }) => (
              <div key={item.id} className="w-[64%] shrink-0 snap-start min-[480px]:w-[44%] md:w-[31%] xl:w-[23.5%]">
                <ItemCard item={item} categorySlug={slug} />
              </div>
            ))}
          </Carousel>
        </section>
      )}

      {/* --------------------------- Categories --------------------------- */}
      {menu.categories.length > 0 && (
        <section aria-labelledby="categories" className="mx-auto mt-14 max-w-7xl px-4 md:px-8">
          <SectionHeading id="categories" eyebrow="Explore" title="Our Menu" href="/menu" linkLabel="Full menu" />
          {/* one swipeable row, like Hot Deals: ~2.5 tiles on phones, ~3.5 on tablets, 6 on laptops */}
          <Carousel label="Menu categories">
            {menu.categories.map((c) => (
              <div key={c.id} className="w-[40%] shrink-0 snap-start sm:w-[28%] lg:w-[calc((100%-5rem)/6)]">
                <Link
                  href={`/menu/${c.slug}`}
                  className="group relative block aspect-square overflow-hidden rounded-xl ring-1 ring-border-subtle"
                >
                  <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-110">
                    <FoodImage src={c.image_url} alt={c.name} categorySlug={c.slug} sizes="(min-width: 1024px) 200px, (min-width: 640px) 28vw, 40vw" iconSize={48} />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-surface-base via-surface-base/30 to-transparent" />
                  <div className="absolute inset-x-3 bottom-3">
                    <p className="font-display text-body-lg font-semibold text-text-primary">{c.name}</p>
                    <p className="font-label text-label-sm text-text-secondary">{c.items.length} items</p>
                  </div>
                </Link>
              </div>
            ))}
          </Carousel>
        </section>
      )}

      {/* ---------------------------- Featured ---------------------------- */}
      {featured.length > 0 && (
        <section aria-labelledby="featured" className="mx-auto mt-14 max-w-7xl px-4 md:px-8">
          <SectionHeading id="featured" eyebrow="Customer favourites" title="Featured" href="/menu" />
          {/* one swipeable row with arrows, same as Hot Deals */}
          <Carousel label="Featured dishes">
            {featured.map(({ item, slug }) => (
              <div key={item.id} className="w-[64%] shrink-0 snap-start min-[480px]:w-[44%] md:w-[31%] xl:w-[23.5%]">
                <ItemCard item={item} categorySlug={slug} />
              </div>
            ))}
          </Carousel>
        </section>
      )}

      {/* ------------------------- Why Spices Cafe ------------------------- */}
      <section aria-labelledby="why" className="mx-auto mt-14 max-w-7xl px-4 md:px-8">
        <SectionHeading id="why" eyebrow="Why us" title="Why Spices Cafe" />
        <Stagger className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              { icon: "local_dining", title: `${menu.categories.length || 17} menu categories`, text: "Burgers, pizzas, shawarma, wings, pasta, platters and family deals." },
              { icon: "shopping_bag", title: "Build your order", text: "Pick sizes and extras, add everything to your cart and see the total." },
              { icon: "chat", title: "Order on WhatsApp", text: "One tap sends your whole order to us on WhatsApp, already typed out." },
              { icon: "call", title: "Call us anytime", text: "Prefer to talk? Call us and we'll take your order on the phone." },
            ] as { icon: IconName; title: string; text: string }[]
          ).map((f) => (
            <StaggerItem key={f.title} className="rounded-xl bg-surface-card p-5 ring-1 ring-border-subtle">
              <Icon name={f.icon} size={28} className="text-amber-flame" />
              <p className="mt-3 font-display text-headline-sm text-text-primary">{f.title}</p>
              <p className="mt-1 font-body text-body-md text-text-secondary">{f.text}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* ----------------------------- Visit us ----------------------------- */}
      <section aria-labelledby="visit" className="mx-auto mt-14 max-w-7xl px-4 md:px-8">
        <SectionHeading id="visit" eyebrow="Find us" title="Visit Spices Cafe" href="/contact" linkLabel="Contact" />
        <Reveal className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-4 rounded-xl bg-surface-card p-5 ring-1 ring-border-subtle">
            {settings.address && (
              <p className="flex gap-3 font-body text-body-lg text-text-primary">
                <Icon name="location_on" className="mt-1 text-primary-container" /> {settings.address}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {settings.phones.map((p) => (
                <a
                  key={p}
                  href={telHref(p)}
                  className="flex min-h-11 items-center gap-2 rounded-full bg-surface-elevated px-4 font-label text-label-lg text-text-primary hover:bg-chili-subtle"
                >
                  <Icon name="call" size={18} className="text-primary-container" /> {p}
                </a>
              ))}
            </div>
            <HoursTable settings={settings} />
          </div>
          <div className="relative min-h-64 overflow-hidden rounded-xl bg-surface-card ring-1 ring-border-subtle">
            {settings.map_embed_url ? (
              <iframe
                src={settings.map_embed_url}
                title="Map to Spices Cafe"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="absolute inset-0 h-full w-full border-0 dark:grayscale-[30%] dark:invert-[90%] dark:hue-rotate-180"
              />
            ) : (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${settings.cafe_name} ${settings.address ?? ""}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="food-placeholder absolute inset-0 flex flex-col items-center justify-center gap-3 text-center"
              >
                <Icon name="map" size={56} className="text-primary-container" />
                <span className="font-label text-label-lg text-text-primary">Open in Google Maps</span>
              </a>
            )}
          </div>
        </Reveal>
      </section>
    </>
  );
}
