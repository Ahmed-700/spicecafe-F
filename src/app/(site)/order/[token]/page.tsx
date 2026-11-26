import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderTracker } from "@/components/site/OrderTracker";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };

export default function OrderPage({ params }: PageProps<"/order/[token]">) {
  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 md:px-8">
      <Suspense fallback={<p className="py-20 text-center text-text-secondary">Loading your order…</p>}>
        <Tracker params={params} />
      </Suspense>
    </div>
  );
}

async function Tracker({ params }: { params: PageProps<"/order/[token]">["params"] }) {
  const { token } = await params;
  return <OrderTracker token={token} />;
}
