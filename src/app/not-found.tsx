import Link from "next/link";
import { Icon } from "@/components/Icon";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <span className="flex h-24 w-24 items-center justify-center rounded-full bg-chili-subtle text-primary-container">
        <Icon name="local_fire_department" fill size={52} />
      </span>
      <p className="font-label text-label-sm uppercase text-primary-container">Error 404</p>
      <h1 className="font-display text-headline-xl-mobile text-text-primary md:text-headline-xl">This page got too spicy</h1>
      <p className="max-w-md font-body text-body-lg text-text-secondary">
        We couldn&apos;t find what you were looking for. The menu is still hot and ready.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/menu" className="flex min-h-12 items-center rounded-full bg-primary-container px-6 font-label text-label-lg text-on-primary-container">
          See the menu
        </Link>
        <Link href="/" className="flex min-h-12 items-center rounded-full bg-surface-elevated px-6 font-label text-label-lg text-text-primary">
          Go home
        </Link>
      </div>
    </main>
  );
}
