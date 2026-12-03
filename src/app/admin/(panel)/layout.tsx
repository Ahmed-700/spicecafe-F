import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { StoreToggle } from "@/components/admin/StoreToggle";
import { ThemeIconButton } from "@/components/ThemeToggle";
import { ConfirmToast } from "@/components/site/ConfirmToast";
import { Icon } from "@/components/Icon";
import { getStoreOpenFlag } from "@/lib/admin-data";
import { requireStaff } from "@/lib/auth";
import { logout } from "../auth-actions";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Spices Hub" },
  robots: { index: false, follow: false },
};

// The admin is per-request (login session); it doesn't need instant prefetch validation.
export const instant = false;

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-surface-base font-body text-text-secondary">Loading…</div>
      }
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  const [staff, accepting] = await Promise.all([requireStaff(), getStoreOpenFlag()]);

  return (
    <div className="min-h-dvh bg-surface-base lg:grid lg:grid-cols-[260px_1fr]">
      {/* sidebar (desktop / tablet landscape) */}
      <aside className="no-print sticky top-0 hidden h-dvh flex-col justify-between border-r border-border-subtle bg-surface-card p-5 lg:flex">
        <div className="flex flex-col gap-8">
          <Link href="/admin/menu" className="flex items-center gap-2">
            <Icon name="local_fire_department" fill size={30} className="text-brand" />
            <span>
              <span className="block font-display text-headline-sm font-bold text-text-primary">Spices Hub</span>
              <span className="block font-label text-label-sm uppercase text-primary-container">Kitchen admin</span>
            </span>
          </Link>
          <div>
            <p className="mb-2 px-3 font-label text-label-sm uppercase text-text-secondary">Store management</p>
            <AdminNav role={staff.role} canManageAccount={staff.canManageAccount} layout="side" />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Link href="/" target="_blank" className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-surface-elevated font-label text-label-md text-text-primary ring-1 ring-border-subtle">
            <Icon name="storefront" size={18} /> Customer site
          </Link>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="no-print sticky top-0 z-30 border-b border-border-subtle bg-surface-base/85 backdrop-blur-xl">
          <div className="flex min-h-16 items-center justify-between gap-3 px-3 md:px-6">
            <Link href="/admin/menu" className="flex items-center gap-2 lg:hidden">
              <Icon name="local_fire_department" fill size={26} className="text-brand" />
              <span className="font-display text-body-lg font-bold text-text-primary">Spices Hub</span>
            </Link>
            <div className="hidden lg:block" />
            <div className="flex items-center gap-2">
              <StoreToggle key={String(accepting)} initial={accepting} canEdit={staff.role === "OWNER"} />
              <Link
                href="/"
                target="_blank"
                className="hidden min-h-10 items-center gap-2 rounded-lg bg-primary-container px-3 font-label text-label-md text-on-primary-container md:flex"
              >
                <Icon name="visibility" size={18} /> View live site
              </Link>
              <ThemeIconButton className="h-10 w-10" />
              <form action={logout}>
                <button
                  type="submit"
                  className="flex min-h-10 items-center gap-2 rounded-lg px-2 font-label text-label-md text-text-secondary hover:text-text-primary"
                  title={`Logged in as ${staff.name} (${staff.role})`}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary font-label text-label-md text-on-primary">
                    {staff.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden sm:inline">Log out</span>
                  <Icon name="logout" size={18} />
                </button>
              </form>
            </div>
          </div>
          <AdminNav role={staff.role} canManageAccount={staff.canManageAccount} layout="top" />
        </header>
        <main className="px-3 py-5 md:px-6 md:py-8">{children}</main>
        {/* the site's own confirmation pop-up (e.g. "Remove this photo?") */}
        <ConfirmToast />
      </div>
    </div>
  );
}
