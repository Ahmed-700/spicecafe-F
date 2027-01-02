"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { GlidePill } from "@/components/GlidePill";
import { Icon, type IconName } from "@/components/Icon";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { ThemeIconButton } from "@/components/ThemeToggle";
import { whatsappHref } from "@/lib/format";
import { CartButton } from "./Cart";
import { TopInstallButton } from "./InstallButton";
import { LogoMark, siteLogo } from "./LogoMark";
import { useSite, useStoreOpen } from "./SiteProvider";

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const { settings } = useSite();
  const logo = siteLogo(settings);
  return (
    <LogoMark
      src={logo.src}
      darkSrc={logo.darkSrc}
      alt={settings.cafe_name}
      size={size === "lg" ? "xl" : (settings.logo_size ?? "md")}
      priority
    />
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
      className={`inline-flex items-center gap-2 rounded-full px-2 py-1 font-label text-caption font-semibold max-[359px]:px-2 ${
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
  const current = DESKTOP_NAV.find((n) => pathname != null && isActive(pathname, n.href));
  return (
    <nav aria-label="Main" className="group/glide relative isolate hidden items-center gap-1 md:flex">
      <GlidePill activeKey={current?.href ?? null} className="bg-chili-subtle" />
      {DESKTOP_NAV.map((n) => {
        const active = n === current;
        return (
          <Link
            key={n.href}
            href={n.href}
            data-glide={n.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-full px-4 font-label text-body font-semibold transition-colors ${
              active ? "bg-chili-subtle text-primary group-data-[glide=ready]/glide:bg-transparent" : "text-text-secondary hover:text-text-primary"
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
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border-subtle glass">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4 md:h-16 md:px-8">
        <Link href="/" aria-label={`${settings.cafe_name} home`} className="flex min-h-11 min-w-0 items-center [&_img]:min-w-0">
          <Logo />
        </Link>

        <Suspense fallback={<DesktopLinks pathname={null} />}>
          <DesktopLinksWithPath />
        </Suspense>

        <div className="flex shrink-0 items-center gap-2">
          <OpenBadge />
          <TopInstallButton />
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
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border-subtle glass pb-safe md:hidden"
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
              active ? "text-primary" : "text-text-secondary hover:text-on-surface"
            }`}
          >
            <Icon name={n.icon} size={22} fill={active} />
            <span className="font-label text-caption font-semibold">{n.label}</span>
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
    <div className="flex flex-col bg-surface">
      {settings.announcement && (
        <p className="bg-amber-subtle px-4 py-2 text-center font-label text-caption font-semibold text-amber-flame">
          {settings.announcement}
        </p>
      )}
      {!open && (
        <p role="status" className="flex items-center justify-center gap-2 bg-chili-subtle px-4 py-2 text-center font-label text-caption font-semibold text-chili-neon">
          <Icon name="schedule" size={16} />
          {settings.closed_message || "We're closed right now. You can still send your order on WhatsApp and we'll reply when we open."}
        </p>
      )}
    </div>
  );
}
