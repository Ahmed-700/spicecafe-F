"use client";

import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { btnPrimary } from "./ui";

/**
 * Save button that shows what is really happening: a moving band while the server works
 * (it doesn't report a percentage), then a fill and a check once it says the save worked.
 * After an error it simply goes back to normal; the form shows the message.
 */
export function SaveButton({
  pending,
  ok = false,
  label,
  pendingLabel = "Saving…",
  doneLabel = "Saved",
  icon,
  disabled = false,
  onClick,
}: {
  pending: boolean;
  /** The last save worked. Leave out when the form closes after saving. */
  ok?: boolean;
  label: string;
  pendingLabel?: string;
  doneLabel?: string;
  icon?: IconName;
  disabled?: boolean;
  /** Without it, this is the form's submit button. */
  onClick?: () => void;
}) {
  const [wasPending, setWasPending] = useState(pending);
  const [done, setDone] = useState(false);
  if (wasPending !== pending) {
    setWasPending(pending);
    setDone(!pending && ok);
  }
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 1600);
    return () => clearTimeout(t);
  }, [done]);

  const state = pending ? "pending" : done ? "done" : "idle";
  const cell = (s: typeof state) =>
    `col-start-1 row-start-1 flex items-center gap-2 ${state === s ? (s === "done" ? "anim-pop" : "") : "invisible"}`;

  return (
    <button
      type={onClick ? "button" : "submit"}
      onClick={onClick}
      disabled={pending || disabled}
      data-state={state}
      className={`${btnPrimary} relative isolate overflow-hidden data-[state=pending]:opacity-100!`}
    >
      {state === "pending" && <span aria-hidden className="busy-band" />}
      <span
        aria-hidden
        className={`absolute inset-0 -z-10 origin-left bg-whatsapp ${state === "done" ? "scale-x-100 transition-transform duration-300 ease-out" : "scale-x-0"}`}
      />
      {/* all three texts share one cell, so the button never changes size */}
      <span className="grid items-center justify-items-center">
        <span className={cell("idle")}>
          {icon && <Icon name={icon} size={18} />} {label}
        </span>
        <span className={cell("pending")}>{pendingLabel}</span>
        <span className={`${cell("done")} text-on-secondary-fixed`}>
          <Icon name="check" size={18} /> {doneLabel}
        </span>
      </span>
    </button>
  );
}
