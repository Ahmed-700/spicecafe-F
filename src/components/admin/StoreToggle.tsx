"use client";

import { useState, useTransition } from "react";
import { setAcceptingOrders } from "@/app/admin/actions";
import { useUi } from "@/store/cart";

/** Open / Closed switch in the admin header (shown on the website). OWNER can flip it. */
export function StoreToggle({ initial, canEdit }: { initial: boolean; canEdit: boolean }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const toggle = () => {
    if (!canEdit) return;
    if (!on) return save(true);
    useUi.getState().askConfirm({
      title: "Show the cafe as closed?",
      message: "Customers can still browse the menu and send WhatsApp orders.",
      confirmLabel: "Show as closed",
      cancelLabel: "Stay open",
      icon: "storefront",
      onConfirm: () => save(false),
    });
  };

  const save = (next: boolean) => {
    setOn(next);
    start(async () => {
      const res = await setAcceptingOrders(next);
      if (!res.ok) {
        setOn(!next);
        setError(res.error);
      } else setError(null);
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={!canEdit || pending}
      role="switch"
      aria-checked={on}
      title={error ?? (canEdit ? "Tap to show the cafe as open or closed on the website" : "Only the owner can change this")}
      className={`flex min-h-10 items-center gap-2 rounded-lg px-3 font-label text-label-md ring-1 transition-colors disabled:cursor-default ${
        on ? "bg-mint-subtle text-mint-glow ring-mint-glow/30" : "bg-chili-subtle text-chili-neon ring-chili-neon/30"
      }`}
    >
      <span className={`h-2 w-2 rounded-full ${on ? "animate-pulse bg-whatsapp" : "bg-chili-neon"}`} />
      <span className="hidden sm:inline">{on ? "Cafe open" : "Shown as closed"}</span>
      <span className="sm:hidden">{on ? "Open" : "Closed"}</span>
    </button>
  );
}
