"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-[70dvh] flex-col items-center justify-center gap-6 px-6 text-center">
      <div aria-hidden className="backdrop" />
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-chili-subtle text-primary-container">
        <Icon name="warning" size={40} />
      </span>
      <h1 className="font-display text-display text-text-primary">Something went wrong</h1>
      <p className="max-w-md font-body text-body text-text-secondary">
        Sorry about that. Please try again, or call us to place your order.
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        <button
          type="button"
          onClick={reset}
          className="flex min-h-12 items-center gap-2 rounded-full bg-primary-container px-6 font-label text-body font-semibold text-on-primary-container"
        >
          <Icon name="refresh" size={20} /> Try again
        </button>
        <Link href="/" className="flex min-h-12 items-center rounded-full bg-surface-elevated px-6 font-label text-body font-semibold text-text-primary">
          Go home
        </Link>
      </div>
    </main>
  );
}
