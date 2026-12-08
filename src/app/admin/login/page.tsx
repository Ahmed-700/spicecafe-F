import type { Metadata } from "next";
import { BRAND_LOGO, LogoMark } from "@/components/site/LogoMark";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Admin login", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface-base px-4">
      <div className="w-full max-w-sm rounded-2xl bg-surface-card p-6 shadow-2xl ring-1 ring-border-subtle">
        <div className="mb-6 flex flex-col items-start gap-1">
          <LogoMark {...BRAND_LOGO} alt="Spices Cafe" height={52} priority />
          <p className="font-label text-label-sm uppercase text-primary-container">Kitchen admin</p>
        </div>
        <h1 className="font-display text-headline-md text-text-primary">Log in</h1>
        <p className="mb-5 font-body text-body-sm text-text-secondary">For Spices Cafe staff only.</p>
        <LoginForm />
      </div>
    </main>
  );
}
