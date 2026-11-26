import type { Metadata } from "next";
import { TrackForm } from "@/components/site/TrackForm";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Check the status of your Spices Cafe order with your order number and phone number.",
};

export default function TrackPage() {
  return (
    <div className="mx-auto max-w-lg px-4 pt-6">
      <h1 className="font-display text-headline-xl-mobile text-text-primary">Track your order</h1>
      <p className="mt-1 font-body text-body-md text-text-secondary">
        Enter the order number you got after ordering (like SC-261126-0042) and the phone number you used.
      </p>
      <TrackForm />
    </div>
  );
}
