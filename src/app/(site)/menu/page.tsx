import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import { MenuBrowser } from "@/components/site/MenuBrowser";

export const metadata: Metadata = {
  title: "Menu",
  description:
    "The full Spices Cafe menu: appetizers, fries, pasta, paratha rolls, shawarma, burgers, sandwiches, platters, pizzas and deals, with prices.",
  ...pageSeo("/menu"),
};

export default function MenuPage() {
  return (
    <>
      <header className="mx-auto max-w-7xl px-4 pt-4 md:px-8 md:pt-6">
        <p className="font-label text-label-sm uppercase text-primary-container">Spices Cafe</p>
        <h1 className="font-display text-[clamp(1.5rem,5vw+0.5rem,2.5rem)] font-extrabold leading-tight tracking-tight text-text-primary">Our Menu</h1>
      </header>
      <MenuBrowser />
    </>
  );
}
