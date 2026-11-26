import type { Metadata } from "next";
import { CartContents } from "@/components/site/Cart";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 pt-6">
      <h1 className="mb-6 font-display text-headline-xl-mobile text-text-primary">Your cart</h1>
      <CartContents />
    </div>
  );
}
