"use client";

import { useMemo, useSyncExternalStore } from "react";
import { Icon } from "@/components/Icon";
import { dealStatus, type DealStatus } from "@/lib/deal-time";
import type { MenuItem } from "@/lib/types";

type Timed = Pick<MenuItem, "available_from" | "available_until" | "available_days">;

// One shared 15-second ticker for every timed deal on the page (not one timer per card).
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;
const notify = () => listeners.forEach((l) => l());
const onVisible = () => document.visibilityState === "visible" && notify();

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!timer) {
    timer = setInterval(notify, 15_000);
    document.addEventListener("visibilitychange", onVisible);
  }
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
      document.removeEventListener("visibilitychange", onVisible);
    }
  };
}
const noSubscribe = () => () => {};

/**
 * The current minute, read in the browser (pages are cached, so the server can't
 * know the time). null during the server render / first hydration pass.
 * With active=false it stays null and costs nothing (items without deal hours).
 */
export function useNowMinute(active = true): number | null {
  return useSyncExternalStore(
    active ? subscribe : noSubscribe,
    () => (active ? Math.floor(Date.now() / 60_000) : null),
    () => null,
  );
}

/** Live deal-hours status for an item, re-checked every few seconds. */
export function useDealStatus(item: Timed, timeZone: string): DealStatus {
  const minute = useNowMinute(Boolean(item.available_from && item.available_until));
  const { available_from, available_until, available_days } = item;
  return useMemo(
    () => dealStatus({ available_from, available_until, available_days }, minute == null ? null : new Date(minute * 60_000), timeZone || "Asia/Karachi"),
    [available_from, available_until, available_days, minute, timeZone],
  );
}

/** Pill on the photo: green "Until 4 PM" while available, otherwise the hours. */
export function DealTimeBadge({ status }: { status: DealStatus }) {
  if (!status.timed) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-1 font-label text-label-sm backdrop-blur-md ${
        status.open ? "bg-whatsapp text-on-secondary-fixed" : "bg-surface-base/85 text-text-primary"
      }`}
    >
      <Icon name="schedule" size={13} /> {status.badge}
    </span>
  );
}

/** One line under the name: "Available now · until 4 PM" / "Available 12 PM – 4 PM · Mon–Fri". */
export function DealTimeLine({ status, className = "" }: { status: DealStatus; className?: string }) {
  if (!status.timed) return null;
  return (
    <p className={`flex items-center gap-1 font-label ${status.open ? "text-mint-glow" : "text-amber-flame"} ${className}`}>
      <Icon name="schedule" size={14} className="shrink-0" />
      <span>{status.detail}</span>
    </p>
  );
}
