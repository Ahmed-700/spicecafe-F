import type { Metadata } from "next";
import { LdScript } from "@/components/site/JsonLd";
import { CONTACT_DESCRIPTION, CONTACT_TITLE, pageSeo } from "@/lib/seo";
import { contactPageLd } from "@/lib/structured-data";
import { Icon } from "@/components/Icon";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { HoursTable } from "@/components/site/HoursTable";
import { SocialLinks } from "@/components/site/SocialLinks";
import { telHref, whatsappHref } from "@/lib/format";
import { getSettings } from "@/lib/menu";

export const metadata: Metadata = {
  ...pageSeo("/contact", { title: CONTACT_TITLE, description: CONTACT_DESCRIPTION }),
};

export default async function ContactPage() {
  const s = await getSettings();
  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.cafe_name} ${s.address ?? ""}`)}`;
  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 md:px-8">
      <LdScript data={contactPageLd(s.cafe_name)} />
      <h1 className="font-display text-headline-xl-mobile text-text-primary md:text-headline-xl">Hours & Contact</h1>
      <p className="mt-1 font-body text-body-lg text-text-secondary">{s.tagline} · Dine-in, Take Away & Delivery</p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <section className="flex flex-col gap-4 rounded-2xl bg-surface-card p-5 ring-1 ring-border-subtle">
          <h2 className="font-display text-headline-sm text-text-primary">Call or message us</h2>
          <div className="flex flex-col gap-2">
            {s.phones.map((p) => (
              <a
                key={p}
                href={telHref(p)}
                className="flex min-h-12 items-center gap-3 rounded-xl bg-surface-elevated px-4 font-label text-label-lg text-text-primary hover:bg-chili-subtle"
              >
                <Icon name="call" className="text-primary-container" /> {p}
              </a>
            ))}
            <a
              href={whatsappHref(s.whatsapp_number, `Assalam-o-Alaikum ${s.cafe_name}!`)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-12 items-center gap-3 rounded-xl bg-whatsapp px-4 font-label text-label-lg text-on-secondary-fixed"
            >
              <WhatsAppIcon /> WhatsApp us
            </a>
            {s.email && (
              <a href={`mailto:${s.email}`} className="flex min-h-12 items-center gap-3 rounded-xl bg-surface-elevated px-4 font-label text-label-lg text-text-primary">
                <Icon name="mail" className="text-primary-container" /> {s.email}
              </a>
            )}
          </div>
          <SocialLinks links={s.social_links} />
        </section>

        <section className="flex flex-col gap-4 rounded-2xl bg-surface-card p-5 ring-1 ring-border-subtle">
          <h2 className="font-display text-headline-sm text-text-primary">Opening hours</h2>
          <HoursTable settings={s} />
          {s.delivery_areas && (
            <p className="flex gap-2 font-body text-body-md text-text-secondary">
              <Icon name="moped" className="text-primary-container" /> Delivery areas: {s.delivery_areas}
            </p>
          )}
        </section>

        <section className="flex flex-col gap-3 rounded-2xl bg-surface-card p-5 ring-1 ring-border-subtle md:col-span-2">
          <h2 className="font-display text-headline-sm text-text-primary">Find us</h2>
          {s.address && (
            <address className="flex gap-2 font-body text-body-lg not-italic text-text-primary">
              <Icon name="location_on" className="mt-1 text-primary-container" /> {s.address}
            </address>
          )}
          <div className="relative h-72 overflow-hidden rounded-xl ring-1 ring-border-subtle">
            {s.map_embed_url ? (
              <iframe src={s.map_embed_url} title="Map to Spices Cafe" loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="absolute inset-0 h-full w-full border-0" />
            ) : (
              <a href={mapsLink} target="_blank" rel="noopener noreferrer" className="food-placeholder absolute inset-0 flex flex-col items-center justify-center gap-3">
                <Icon name="map" size={56} className="text-primary-container" />
                <span className="font-label text-label-lg text-text-primary">Open in Google Maps</span>
              </a>
            )}
          </div>
          <a href={mapsLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-label text-label-lg text-primary">
            Get directions <Icon name="open_in_new" size={16} />
          </a>
        </section>
      </div>
    </div>
  );
}
