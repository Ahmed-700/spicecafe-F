"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Icon, type IconName } from "@/components/Icon";
import type { StaffRole } from "@/lib/types";

type NavItem = { href: string; label: string; icon: IconName; owner?: boolean };
const ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "dashboard", owner: true },
  { href: "/admin/orders", label: "Live Orders", icon: "bolt" },
  { href: "/admin/menu", label: "Menu Items", icon: "restaurant" },
  { href: "/admin/deals", label: "Deals", icon: "sell", owner: true },
  { href: "/admin/categories", label: "Categories", icon: "category", owner: true },
  { href: "/admin/add-ons", label: "Add-ons & Sizes", icon: "tune", owner: true },
  { href: "/admin/settings", label: "Cafe Settings", icon: "settings", owner: true },
  { href: "/admin/users", label: "Staff Accounts", icon: "group", owner: true },
];

const active = (p: string | null, href: string) => p != null && (href === "/admin" ? p === "/admin" : p.startsWith(href));

function Links({ role, pathname, layout }: { role: StaffRole; pathname: string | null; layout: "side" | "top" }) {
  const items = ITEMS.filter((i) => !i.owner || role === "OWNER");
  if (layout === "top") {
    return (
      <nav aria-label="Admin" className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden">
        {items.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active(pathname, i.href) ? "page" : undefined}
            className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 font-label text-label-md ${
              active(pathname, i.href) ? "bg-chili-subtle text-primary-container" : "text-text-secondary"
            }`}
          >
            <Icon name={i.icon} size={18} /> {i.label}
          </Link>
        ))}
      </nav>
    );
  }
  return (
    <nav aria-label="Admin" className="flex flex-col gap-1">
      {items.map((i) => {
        const on = active(pathname, i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-lg px-3 font-label text-label-lg transition-colors ${
              on ? "bg-chili-subtle text-text-primary shadow-[inset_3px_0_0_#ff544e]" : "text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
            }`}
          >
            <Icon name={i.icon} size={20} className={on ? "text-primary-container" : ""} /> {i.label}
          </Link>
        );
      })}
    </nav>
  );
}

function WithPath(props: { role: StaffRole; layout: "side" | "top" }) {
  return <Links {...props} pathname={usePathname()} />;
}

export function AdminNav(props: { role: StaffRole; layout: "side" | "top" }) {
  return (
    <Suspense fallback={<Links {...props} pathname={null} />}>
      <WithPath {...props} />
    </Suspense>
  );
}
