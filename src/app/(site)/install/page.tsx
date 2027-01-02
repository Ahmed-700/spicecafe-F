import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { InstallPanel } from "@/components/site/InstallPanel";
import { Icon } from "@/components/Icon";
import { pageSeo } from "@/lib/seo";

// The link (and QR code) the owner shares from the admin panel. Not meant for Google.
export const metadata: Metadata = {
  ...pageSeo("/install", {
    title: "Install the Spices Cafe app",
    description: "Add Spices Cafe to your home screen and order faster. Free, no app store needed.",
  }),
  robots: { index: false, follow: true },
};

export default function InstallPage() {
  return (
    <div className="mx-auto max-w-md px-4 pt-6 md:pt-12">
      <section className="flex flex-col gap-6 rounded-2xl glass-card p-6 text-center shadow-soft ring-1 ring-border-subtle md:p-8">
        <Image src="/icons/icon-192.png" alt="" width={96} height={96} priority className="mx-auto rounded-2xl ring-1 ring-border-subtle" />
        <div>
          <h1 className="font-display text-section text-text-primary">Install the Spices Cafe app</h1>
          <p className="mt-2 font-body text-body text-text-secondary">
            Order faster, right from your home screen. Free, no app store needed.
          </p>
        </div>
        <InstallPanel />
        <div className="flex flex-col items-center gap-4 border-t border-border-subtle pt-6">
          <div>
            <h2 className="font-display text-body font-bold text-text-primary">Installing on another phone?</h2>
            <p className="mt-1 font-body text-caption text-text-secondary">Scan this code with that phone&apos;s camera.</p>
          </div>
          {/* always black on white, also in dark mode: cameras need it */}
          <Image
            src="/install/qr.png"
            alt="QR code for www.spices.cafe/install"
            width={200}
            height={200}
            unoptimized
            className="rounded-xl bg-white ring-1 ring-border-subtle"
          />
        </div>
        <Link href="/menu" className="inline-flex min-h-11 items-center justify-center gap-1 font-label text-body font-semibold text-primary hover:text-text-primary">
          See the menu <Icon name="chevron_right" size={20} />
        </Link>
      </section>
    </div>
  );
}
