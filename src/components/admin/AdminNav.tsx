"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { Icon, type IconName } from "@/components/Icon";
import type { StaffRole } from "@/lib/types";

type NavItem = { href: string; label: string; icon: IconName; owner?: boolean; account?: boolean };
const ITEMS: NavItem[] = [
  { href: "/admin/menu", label: "Menu Items", icon: "restaurant" },
  { href: "/admin/deals", label: "Deals", icon: "sell", owner: true },
  { href: "/admin/showcase", label: "Home Showcase", icon: "slideshow", owner: true },
  { href: "/admin/categories", label: "Categories", icon: "category", owner: true },
  { href: "/admin/add-ons", label: "Add-ons & Sizes", icon: "tune", owner: true },
  { href: "/admin/settings", label: "Cafe Settings", icon: "settings", owner: true },
  // only accounts allowed in Supabase (staff_members.can_manage_account)
  { href: "/admin/account", label: "My Account", icon: "person", account: true },
];

const matches = (p: string | null, href: string) => p != null && (href === "/admin" ? p === "/admin" : p.startsWith(href));

/** Thin animated strip under a tab while its page is loading (only if it wasn't prefetched yet). */
function PendingStrip() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute inset-x-3 bottom-1 h-0.5 rounded-full bg-primary-container transition-opacity duration-150 ${
        pending ? "animate-pulse opacity-100" : "opacity-0"
      }`}
    />
  );
}

function Links({ role, canManageAccount, pathname, layout }: NavProps & { pathname: string | null }) {
  const items = ITEMS.filter((i) => (!i.owner || role === "OWNER") && (!i.account || canManageAccount));
  // Highlight the clicked tab immediately, before the new page has arrived.
  const [clicked, setClicked] = useState<{ href: string; from: string | null } | null>(null);
  const isActive = (href: string) =>
    clicked && clicked.from === pathname ? clicked.href === href : matches(pathname, href);

  if (layout === "top") {
    return (
      <nav aria-label="Admin" className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden">
        {items.map((i) => {
          const on = isActive(i.href);
          return (
            <Link
              key={i.href}
              href={i.href}
              prefetch={true}
              onClick={() => setClicked({ href: i.href, from: pathname })}
              aria-current={matches(pathname, i.href) ? "page" : undefined}
              className={`relative flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 font-label text-label-md transition-colors ${
                on ? "bg-chili-subtle text-primary-container" : "text-text-secondary"
              }`}
            >
              <Icon name={i.icon} size={18} /> {i.label}
              <PendingStrip />
            </Link>
          );
        })}
      </nav>
    );
  }
  return (
    <nav aria-label="Admin" className="flex flex-col gap-1">
      {items.map((i) => {
        const on = isActive(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            prefetch={true}
            onClick={() => setClicked({ href: i.href, from: pathname })}
            aria-current={matches(pathname, i.href) ? "page" : undefined}
            className={`relative flex min-h-11 items-center gap-3 rounded-lg px-3 font-label text-label-lg transition-colors ${
              on ? "bg-chili-subtle text-text-primary shadow-[inset_3px_0_0_#ff544e]" : "text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
            }`}
          >
            <Icon name={i.icon} size={20} className={on ? "text-primary-container" : ""} /> {i.label}
            <PendingStrip />
          </Link>
        );
      })}
    </nav>
  );
}

type NavProps = { role: StaffRole; canManageAccount: boolean; layout: "side" | "top" };

function WithPath(props: NavProps) {
  return <Links {...props} pathname={usePathname()} />;
}

export function AdminNav(props: NavProps) {
  return (
    <Suspense fallback={<Links {...props} pathname={null} />}>
      <WithPath {...props} />
    </Suspense>
  );
}
