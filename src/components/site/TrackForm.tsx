"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { findOrder } from "@/app/actions/order";
import { Icon } from "@/components/Icon";

const inputCls =
  "min-h-12 w-full rounded-xl bg-surface-card px-4 py-3 font-body text-body-md text-text-primary ring-1 ring-border-subtle placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-container";

export function TrackForm() {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="mt-6 flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const res = await findOrder({ order_number: orderNumber, phone });
          if (res.ok) router.push(`/order/${res.token}`);
          else setError(res.error);
        });
      }}
    >
      <label className="flex flex-col gap-1.5">
        <span className="font-label text-label-md text-text-secondary">Order number</span>
        <input className={`${inputCls} uppercase`} value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="SC-261126-0042" required />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="font-label text-label-md text-text-secondary">Phone number</span>
        <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" placeholder="03XX-XXXXXXX" required />
      </label>
      {error && (
        <p role="alert" className="rounded-xl bg-chili-subtle p-3 font-body text-body-sm text-chili-neon">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary-container px-6 font-label text-label-lg text-on-primary-container disabled:opacity-60"
      >
        <Icon name="search" size={20} /> {pending ? "Looking…" : "Find my order"}
      </button>
    </form>
  );
}
