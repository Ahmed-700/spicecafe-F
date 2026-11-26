import type { Metadata } from "next";
import { Checkout } from "@/components/site/Checkout";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 md:px-8">
      <h1 className="mb-6 font-display text-headline-xl-mobile text-text-primary md:text-headline-xl">Checkout</h1>
      <Checkout />
    </div>
  );
}
