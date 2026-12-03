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
        <p className="font-label text-label-sm uppercase text-primary-container">Spices Cafe</p>
        <h1 className="font-display text-[clamp(1.5rem,5vw+0.5rem,2.5rem)] font-extrabold leading-tight tracking-tight text-text-primary">Our Menu</h1>
      </header>
      <MenuBrowser />
    </>
  );
}
