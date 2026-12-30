import type { Metadata } from "next";
import { LdScript } from "@/components/site/JsonLd";
import { MENU_DESCRIPTION, MENU_TITLE, pageSeo } from "@/lib/seo";
import { menuPageLd } from "@/lib/structured-data";
import { MenuBrowser } from "@/components/site/MenuBrowser";

export const metadata: Metadata = {
  ...pageSeo("/menu", { title: MENU_TITLE, description: MENU_DESCRIPTION }),
};

export default function MenuPage() {
  return (
    <>
      <LdScript data={menuPageLd("Spices Cafe")} />
      <header className="mx-auto max-w-7xl px-4 pt-4 md:px-8 md:pt-6">
        <p className="font-label text-caption font-semibold uppercase tracking-wide text-text-secondary">Spices Cafe</p>
        <h1 className="font-display text-display text-text-primary">Our Menu</h1>
      </header>
      <MenuBrowser />
    </>
  );
}
