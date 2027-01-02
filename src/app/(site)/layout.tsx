import { Suspense } from "react";
import { AppPrompts } from "@/components/site/AppPrompts";
import { CartDrawer, FloatingCartBar, Toast } from "@/components/site/Cart";
import { ConfirmToast } from "@/components/site/ConfirmToast";
import { Banners, BottomNav, Header } from "@/components/site/Chrome";
import { Footer } from "@/components/site/Footer";
import { ItemSheet } from "@/components/site/ItemSheet";
import { SiteProvider } from "@/components/site/SiteProvider";
import { isSupabaseConfigured } from "@/lib/env";
import { getMenu, getSettings } from "@/lib/menu";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [menu, settings] = await Promise.all([getMenu(), getSettings()]);
  return (
    <SiteProvider menu={menu} settings={settings}>
      <div aria-hidden className="backdrop" />
      <a
        href="#main"
        className="sr-only z-[80] rounded-full bg-primary-container px-4 py-2 text-on-primary-container focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <Header />
      <div className="pt-14 md:pt-16">
        <Banners />
        {!isSupabaseConfigured() && (
          <p className="bg-amber-subtle px-4 py-2 text-center font-label text-caption font-semibold text-amber-flame">
            Setup needed: add your Supabase keys to .env.local to load the menu (see README).
          </p>
        )}
        <main id="main">{children}</main>
        <Footer settings={settings} categories={menu.categories} />
      </div>
      <BottomNav />
      <Suspense fallback={null}>
        <FloatingCartBar />
      </Suspense>
      <Suspense fallback={null}>
        <AppPrompts />
      </Suspense>
      <ItemSheet />
      <CartDrawer />
      <Toast />
      <ConfirmToast />
    </SiteProvider>
  );
}
