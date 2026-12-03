"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { ThemeIconButton } from "@/components/ThemeToggle";
import { whatsappHref } from "@/lib/format";
import { CartButton } from "./Cart";
import { useSite, useStoreOpen } from "./SiteProvider";

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const { settings } = useSite();
  if (settings.logo_url) {
    return (
      <span className={`relative block ${size === "lg" ? "h-16 w-40" : "h-10 w-28"}`}>
        <Image src={settings.logo_url} alt={settings.cafe_name} fill sizes="160px" className="object-contain object-left" priority />
      </span>
    );
  }
  // Placeholder wordmark until the real logo is uploaded in Admin → Settings.
  return (
    <span className="flex items-center gap-1.5">
      <Icon name="local_fire_department" fill size={size === "lg" ? 34 : 24} className="text-brand" />
      <span className={`whitespace-nowrap font-display font-extrabold tracking-tight text-text-primary ${size === "lg" ? "text-headline-lg" : "text-headline-sm max-[359px]:text-base"}`}>
        Spices <span className="text-brand">Cafe</span>
      </span>
    </span>
  );
}

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/menu", label: "Menu", icon: "restaurant" },
  { href: "/deals", label: "Deals", icon: "sell" },
  { href: "/contact", label: "Hours & Contact", icon: "schedule" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function OpenBadge() {
  const { settings } = useSite();
  const open = useStoreOpen(settings);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-label text-label-sm max-[359px]:px-2 ${
        open ? "bg-mint-subtle text-mint-glow ring-1 ring-emerald-200 dark:ring-0" : "bg-chili-subtle text-chili-neon ring-1 ring-red-200 dark:ring-0"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${open ? "animate-pulse bg-whatsapp" : "bg-chili-neon"}`} />
      {/* very small phones: just the coloured dot (text kept for screen readers) */}
      <span className="max-[359px]:sr-only">{open ? "Open" : "Closed"}</span>
    </span>
  );
}

const DESKTOP_NAV = NAV.slice(1);

function DesktopLinksWithPath() {
  return <DesktopLinks pathname={usePathname()} />;
}

function DesktopLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
      {DESKTOP_NAV.map((n) => {
        const active = pathname != null && isActive(pathname, n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-4 py-2 font-label text-label-lg transition-colors ${
              active ? "bg-chili-subtle text-primary-container" : "text-text-secondary hover:text-text-primary"
            }`}
          >
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Header() {
  const { settings } = useSite();
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border-subtle bg-surface/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4 md:h-16 md:px-8">
        <Link href="/" aria-label={`${settings.cafe_name} home`} className="flex min-h-11 items-center">
          <Logo />
        </Link>

        <Suspense fallback={<DesktopLinks pathname={null} />}>
          <DesktopLinksWithPath />
        </Suspense>

        <div className="flex items-center gap-2">
          <OpenBadge />
          {/* phones: the theme switch is in the footer, to keep this header uncluttered */}
          <ThemeIconButton className="hidden md:flex" />
          <a
            href={whatsappHref(settings.whatsapp_number, `Assalam-o-Alaikum ${settings.cafe_name}!`)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat with us on WhatsApp"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-elevated text-mint-glow ring-1 ring-border-subtle transition-colors hover:bg-mint-subtle dark:ring-0"
          >
            <WhatsAppIcon size={20} />
          </a>
          <CartButton />
        </div>
      </div>
    </header>
  );
}

export function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border-subtle bg-surface-card/95 pb-safe shadow-[0_-4px_16px_rgba(15,23,42,0.06)] backdrop-blur-xl md:hidden dark:bg-surface/90 dark:shadow-none"
    >
      <Suspense fallback={<BottomLinks pathname={null} />}>
        <BottomLinksWithPath />
      </Suspense>
    </nav>
  );
}

function BottomLinksWithPath() {
  return <BottomLinks pathname={usePathname()} />;
}

function BottomLinks({ pathname }: { pathname: string | null }) {
  return (
    <div className="flex h-16 items-center justify-around px-2">
      {NAV.map((n) => {
        const active = pathname != null && isActive(pathname, n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 px-2 transition-colors ${
              active ? "text-primary-container" : "text-text-secondary hover:text-on-surface"
            }`}
          >
            <Icon name={n.icon} size={22} fill={active} />
            <span className="font-label text-label-sm">{n.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

/** Announcement bar (Admin → Settings) and the "we're closed" banner. */
export function Banners() {
  const { settings } = useSite();
  const open = useStoreOpen(settings);
  return (
    <div className="flex flex-col">
      {settings.announcement && (
        <p className="bg-amber-subtle px-4 py-2 text-center font-label text-label-md text-amber-flame">
          {settings.announcement}
        </p>
      )}
      {!open && (
        <p role="status" className="flex items-center justify-center gap-2 bg-chili-subtle px-4 py-2 text-center font-label text-label-md text-chili-neon">
          <Icon name="schedule" size={16} />
          {settings.closed_message || "We're closed right now. You can still send your order on WhatsApp and we'll reply when we open."}
        </p>
      )}
    </div>
  );
}

export function FloatingWhatsApp() {
  const { settings } = useSite();
  return (
    <a
      href={whatsappHref(settings.whatsapp_number, `Assalam-o-Alaikum ${settings.cafe_name}! I would like to place an order.`)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Order on WhatsApp"
      className="fixed bottom-6 right-6 z-40 hidden h-14 w-14 items-center justify-center rounded-full bg-whatsapp text-on-secondary-fixed shadow-[0_8px_30px_rgba(0,208,132,0.35)] transition hover:scale-105 md:flex"
    >
      <WhatsAppIcon size={26} />
    </a>
  );
}
