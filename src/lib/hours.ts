// Opening-hours logic. Mirrors public.is_store_open() in the database.
import type { DayHours, OpeningHours, Settings } from "./types";

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type DayKey = (typeof DAYS)[number];
export const DAY_LABEL: Record<DayKey, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

const toMinutes = (t: string) => {
  const [h, m = "0", s = "0"] = t.split(":");
  return Number(h) * 60 + Number(m) + Number(s) / 60;
};

/** Day key + minutes since midnight in the cafe's time zone. */
export function localNow(now: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  const day = get("weekday").toLowerCase().slice(0, 3) as DayKey;
  return { day, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

export function hoursConfigured(hours: OpeningHours | null | undefined) {
  return Boolean(hours && Object.keys(hours).length > 0);
}

export function isWithinHours(hours: OpeningHours, now: Date, timeZone: string) {
  const { day, minutes } = localNow(now, timeZone);
  const idx = DAYS.indexOf(day);
  const today = hours[day];
  const yday = hours[DAYS[(idx + 6) % 7]];

  if (today) {
    const o = toMinutes(today.open);
    const c = toMinutes(today.close);
    if (c > o ? minutes >= o && minutes < c : minutes >= o) return true;
  }
  if (yday) {
    const o = toMinutes(yday.open);
    const c = toMinutes(yday.close);
    if (c <= o && minutes < c) return true;
  }
  return false;
}

export function isStoreOpen(
  settings: Pick<Settings, "is_accepting_orders" | "opening_hours" | "timezone">,
  now: Date = new Date(),
) {
  if (!settings.is_accepting_orders) return false;
  if (!hoursConfigured(settings.opening_hours)) return true;
  return isWithinHours(settings.opening_hours, now, settings.timezone || "Asia/Karachi");
}

/** "12:00" -> "12:00 PM" */
export function to12h(t: string) {
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function describeDay(h: DayHours | undefined) {
  if (!h) return "Closed";
  return `${to12h(h.open)} – ${to12h(h.close)}`;
}
