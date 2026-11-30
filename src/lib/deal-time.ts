// Deal hours: "Lunch deal 12 PM – 4 PM", "Late night 9 PM – 12 AM (Fri & Sat)".
//
// Times are the cafe's local time (settings.timezone, Asia/Karachi), so the
// answer is the same on every phone. A window whose end is at or before its
// start runs past midnight (10 PM – 2 AM); the part after midnight belongs to
// the day it started on, exactly like the opening hours.
import { DAYS, type DayKey, localNow } from "./hours";
import type { MenuItem } from "./types";

export type DealWindow = { from: number; until: number; days: DayKey[] | null };
type Timed = Pick<MenuItem, "available_from" | "available_until" | "available_days">;

const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
};

/** The item's time window, or null if it's available all day. */
export function dealWindow(item: Timed): DealWindow | null {
  if (!item.available_from || !item.available_until) return null;
  const days = (item.available_days ?? []).filter((d): d is DayKey => (DAYS as readonly string[]).includes(d));
  return {
    from: toMinutes(item.available_from),
    until: toMinutes(item.available_until),
    days: days.length === 0 || days.length === 7 ? null : DAYS.filter((d) => days.includes(d)),
  };
}

/** Is the window open at `now`? */
export function isWindowOpen(w: DealWindow, now: Date, timeZone: string) {
  const { day, minutes } = localNow(now, timeZone);
  const yesterday = DAYS[(DAYS.indexOf(day) + 6) % 7];
  const startsOn = (d: DayKey) => w.days == null || w.days.includes(d);
  const overnight = w.until <= w.from;
  if (startsOn(day)) {
    if (overnight ? minutes >= w.from : minutes >= w.from && minutes < w.until) return true;
  }
  // after midnight, still inside yesterday's late window
  return overnight && startsOn(yesterday) && minutes < w.until;
}

/** 720 -> "12 PM", 990 -> "4:30 PM", 0 -> "12 AM" */
export function formatMinutes(total: number) {
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h >= 12 ? "PM" : "AM"}`;
}

const SHORT: Record<DayKey, string> = { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" };

/** {mon..fri} -> "Mon–Fri", {sat,sun} -> "Sat & Sun", {mon,wed} -> "Mon, Wed", null -> "" */
export function describeDays(days: DayKey[] | null) {
  if (!days) return "";
  const idx = days.map((d) => DAYS.indexOf(d)).sort((a, b) => a - b);
  if (idx.length === 2) return `${SHORT[DAYS[idx[0]]]} & ${SHORT[DAYS[idx[1]]]}`;
  const runs: string[] = [];
  for (let i = 0; i < idx.length; ) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1] === idx[j] + 1) j++;
    runs.push(j - i >= 2 ? `${SHORT[DAYS[idx[i]]]}–${SHORT[DAYS[idx[j]]]}` : idx.slice(i, j + 1).map((k) => SHORT[DAYS[k]]).join(", "));
    i = j + 1;
  }
  return runs.join(", ");
}

/** "12 PM – 4 PM" (+ " · Mon–Fri" when not every day) */
export function describeWindow(w: DealWindow) {
  const days = describeDays(w.days);
  return `${formatMinutes(w.from)} – ${formatMinutes(w.until)}${days ? ` · ${days}` : ""}`;
}

export type DealStatus =
  | { timed: false }
  | {
      timed: true;
      /** null = not known yet (server render, before the browser clock is read) */
      open: boolean | null;
      /** short pill text on the photo */
      badge: string;
      /** one line under the name */
      detail: string;
      /** text on the disabled add button when closed */
      closedButton: string;
      window: string;
    };

/** Everything the site shows for an item's hours at `now` (null now = unknown). */
export function dealStatus(item: Timed, now: Date | null, timeZone: string): DealStatus {
  const w = dealWindow(item);
  if (!w) return { timed: false };
  const window = describeWindow(w);
  if (!now) return { timed: true, open: null, badge: window.split(" · ")[0], detail: `Available ${window}`, closedButton: "Not available now", window };

  if (isWindowOpen(w, now, timeZone)) {
    return { timed: true, open: true, badge: `Until ${formatMinutes(w.until)}`, detail: `Available now · until ${formatMinutes(w.until)}`, closedButton: "", window };
  }
  const { day, minutes } = localNow(now, timeZone);
  const laterToday = (w.days == null || w.days.includes(day)) && minutes < w.from;
  if (laterToday) {
    return {
      timed: true,
      open: false,
      badge: `From ${formatMinutes(w.from)}`,
      detail: `Available today ${formatMinutes(w.from)} – ${formatMinutes(w.until)}`,
      closedButton: `Available from ${formatMinutes(w.from)}`,
      window,
    };
  }
  return { timed: true, open: false, badge: window.split(" · ")[0], detail: `Available ${window}`, closedButton: "Not available now", window };
}
