import Link from "next/link";
import { BRAND_LOGO, LogoMark } from "@/components/site/LogoMark";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <div aria-hidden className="backdrop" />
      <Link href="/" aria-label="Spices Cafe home">
        <LogoMark {...BRAND_LOGO} alt="Spices Cafe" height={96} priority />
      </Link>
      <p className="font-label text-caption font-semibold uppercase tracking-wide text-text-secondary">Error 404</p>
      <h1 className="font-display text-display text-text-primary">This page got too spicy</h1>
      <p className="max-w-md font-body text-body text-text-secondary">
        We couldn&apos;t find what you were looking for. The menu is still hot and ready.
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        <Link href="/menu" className="flex min-h-12 items-center rounded-full bg-primary-container px-6 font-label text-body font-semibold text-on-primary-container">
          See the menu
        </Link>
        <Link href="/" className="flex min-h-12 items-center rounded-full bg-surface-elevated px-6 font-label text-body font-semibold text-text-primary">
          Go home
        </Link>
      </div>
    </main>
  );
}
