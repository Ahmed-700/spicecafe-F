import Link from "next/link";
import { Icon } from "@/components/Icon";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { ThemeSegmented } from "@/components/ThemeToggle";
import { telHref, whatsappHref } from "@/lib/format";
import type { Category, Settings } from "@/lib/types";
import { InstallButton } from "./InstallButton";
import { LogoMark, siteLogo } from "./LogoMark";
import { SocialLinks } from "./SocialLinks";

export function Footer({ settings, categories }: { settings: Settings; categories: Category[] }) {
  return (
    <footer className="mt-16 border-t border-border-subtle bg-surface-base pb-36 pt-12 md:pb-12">
      <div className="mx-auto mb-12 flex max-w-7xl flex-wrap items-center justify-center gap-4 border-b border-border-subtle px-4 pb-8 md:justify-start md:px-8">
        <ThemeSegmented />
        <InstallButton />
      </div>
      <div className="mx-auto grid max-w-7xl gap-12 px-4 md:grid-cols-4 md:px-8">
        <div className="md:col-span-1">
          <Link href="/" aria-label={`${settings.cafe_name} home`} className="inline-flex">
            <LogoMark {...siteLogo(settings)} alt={settings.cafe_name} size="xl" />
          </Link>
          <p className="mt-2 font-body text-body text-text-secondary">{settings.tagline}</p>
          <p className="mt-1 font-body text-caption text-text-secondary">Dine-in · Take Away · Delivery</p>
          <SocialLinks links={settings.social_links} className="mt-4" />
        </div>

        <div>
          <h2 className="font-label text-caption font-semibold uppercase text-text-secondary">Menu</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 font-body text-caption md:grid-cols-1">
            {categories.slice(0, 8).map((c) => (
              <li key={c.id}>
                <Link href={`/menu/${c.slug}`} className="text-text-secondary hover:text-text-primary">
                  {c.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/menu" className="text-primary hover:text-text-primary">
                Full menu →
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="font-label text-caption font-semibold uppercase text-text-secondary">Order</h2>
          <ul className="mt-4 flex flex-col gap-2 font-body text-caption">
            <li><Link href="/deals" className="text-text-secondary hover:text-text-primary">Deals</Link></li>
            <li><Link href="/cart" className="text-text-secondary hover:text-text-primary">Your cart</Link></li>
            <li><Link href="/contact" className="text-text-secondary hover:text-text-primary">Hours & contact</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="font-label text-caption font-semibold uppercase text-text-secondary">Visit or call</h2>
          <address className="mt-4 flex flex-col gap-2 font-body text-caption not-italic text-text-secondary">
            {settings.address && (
              <span className="flex gap-2">
                <Icon name="location_on" size={18} className="text-primary-container" /> {settings.address}
              </span>
            )}
            {settings.phones.map((p) => (
              <a key={p} href={telHref(p)} className="flex gap-2 hover:text-text-primary">
                <Icon name="call" size={18} className="text-primary-container" /> {p}
              </a>
            ))}
            <a
              href={whatsappHref(settings.whatsapp_number)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex gap-2 text-mint-glow hover:brightness-110"
            >
              <WhatsAppIcon size={18} /> WhatsApp
            </a>
          </address>
        </div>
      </div>
      <p className="mx-auto mt-12 max-w-7xl px-4 font-body text-caption text-text-secondary md:px-8">
        © {settings.cafe_name}. Prices in Pakistani Rupees. Order on WhatsApp: add items to your cart and tap “Order Now”.
      </p>
    </footer>
  );
}
