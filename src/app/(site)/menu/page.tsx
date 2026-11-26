import type { Metadata } from "next";
import { MenuBrowser } from "@/components/site/MenuBrowser";

export const metadata: Metadata = {
  title: "Menu",
  description:
    "The full Spices Cafe menu: appetizers, fries, pasta, paratha rolls, shawarma, burgers, sandwiches, platters, pizzas and deals, with prices.",
  alternates: { canonical: "/menu" },
};

export default function MenuPage() {
  return (
    <>
      <header className="mx-auto max-w-7xl px-4 pt-6 md:px-8">
        <p className="font-label text-label-sm uppercase text-primary-container">Spices Cafe</p>
        <h1 className="font-display text-headline-xl-mobile text-text-primary md:text-headline-xl">Our Menu</h1>
      </header>
      <MenuBrowser />
    </>
  );
}
