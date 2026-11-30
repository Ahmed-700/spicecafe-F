import { describe, expect, it } from "vitest";
import { dealStatus, dealWindow, describeDays, describeWindow, formatMinutes, isWindowOpen } from "./deal-time";

const TZ = "Asia/Karachi";
// 2026-11-30 is a Monday. Times are Pakistan time (+05:00).
const at = (date: string, time: string) => new Date(`${date}T${time}:00+05:00`);
const MON = "2026-11-30", TUE = "2026-12-01", FRI = "2026-12-04", SAT = "2026-12-05", SUN = "2026-12-06";

const item = (from: string | null, until: string | null, days: string[] | null = null) => ({
  available_from: from,
  available_until: until,
  available_days: days,
});
const open = (i: ReturnType<typeof item>, d: Date) => isWindowOpen(dealWindow(i)!, d, TZ);

describe("deal hours", () => {
  it("no times = all-day deal", () => {
    expect(dealWindow(item(null, null))).toBeNull();
    expect(dealStatus(item(null, null), at(MON, "03:00"), TZ)).toEqual({ timed: false });
  });

  it("lunch deal 12 PM – 4 PM: start included, end excluded", () => {
    const lunch = item("12:00:00", "16:00:00");
    expect(open(lunch, at(MON, "11:59"))).toBe(false);
    expect(open(lunch, at(MON, "12:00"))).toBe(true);
    expect(open(lunch, at(MON, "15:59"))).toBe(true);
    expect(open(lunch, at(MON, "16:00"))).toBe(false);
  });

  it("uses Pakistan time whatever the phone's time zone", () => {
    const lunch = item("12:00", "16:00");
    // 07:30 UTC = 12:30 PM in Pakistan
    expect(open(lunch, new Date("2026-11-30T07:30:00Z"))).toBe(true);
    expect(open(lunch, new Date("2026-11-30T12:30:00Z"))).toBe(false); // 5:30 PM PKT
  });

  it("9 PM – 12 AM ends at midnight", () => {
    const late = item("21:00", "00:00");
    expect(open(late, at(MON, "20:59"))).toBe(false);
    expect(open(late, at(MON, "21:00"))).toBe(true);
    expect(open(late, at(MON, "23:59"))).toBe(true);
    expect(open(late, at(TUE, "00:00"))).toBe(false);
  });

  it("10 PM – 2 AM runs past midnight", () => {
    const night = item("22:00", "02:00");
    expect(open(night, at(MON, "23:30"))).toBe(true);
    expect(open(night, at(TUE, "01:59"))).toBe(true);
    expect(open(night, at(TUE, "02:00"))).toBe(false);
    expect(open(night, at(TUE, "12:00"))).toBe(false);
  });

  it("days: the after-midnight part belongs to the day it started", () => {
    const weekendNight = item("22:00", "02:00", ["fri", "sat"]);
    expect(open(weekendNight, at(FRI, "23:00"))).toBe(true);
    expect(open(weekendNight, at(SAT, "01:00"))).toBe(true); // Friday's night
    expect(open(weekendNight, at(SUN, "01:00"))).toBe(true); // Saturday's night
    expect(open(weekendNight, at(SUN, "23:00"))).toBe(false);
    expect(open(weekendNight, at(MON, "01:00"))).toBe(false); // Sunday not included
    const weekdayLunch = item("12:00", "16:00", ["mon", "tue", "wed", "thu", "fri"]);
    expect(open(weekdayLunch, at(TUE, "13:00"))).toBe(true);
    expect(open(weekdayLunch, at(SAT, "13:00"))).toBe(false);
  });

  it("all 7 days = every day", () => {
    expect(dealWindow(item("12:00", "16:00", ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]))!.days).toBeNull();
  });

  it("describes times and days in plain words", () => {
    expect(formatMinutes(720)).toBe("12 PM");
    expect(formatMinutes(0)).toBe("12 AM");
    expect(formatMinutes(990)).toBe("4:30 PM");
    expect(describeDays(["mon", "tue", "wed", "thu", "fri"])).toBe("Mon–Fri");
    expect(describeDays(["sat", "sun"])).toBe("Sat & Sun");
    expect(describeDays(["sun", "mon", "wed"])).toBe("Mon, Wed, Sun");
    expect(describeDays(["mon", "tue", "wed", "fri"])).toBe("Mon–Wed, Fri");
    expect(describeWindow(dealWindow(item("12:00", "16:00"))!)).toBe("12 PM – 4 PM");
    expect(describeWindow(dealWindow(item("21:00", "00:00", ["fri", "sat"]))!)).toBe("9 PM – 12 AM · Fri & Sat");
  });

  it("status texts for the website", () => {
    const lunch = item("12:00", "16:00");
    const before = dealStatus(lunch, at(MON, "10:00"), TZ);
    const during = dealStatus(lunch, at(MON, "13:00"), TZ);
    const after = dealStatus(lunch, at(MON, "18:00"), TZ);
    const unknown = dealStatus(lunch, null, TZ);
    expect(before).toMatchObject({ open: false, badge: "From 12 PM", closedButton: "Available from 12 PM" });
    expect(during).toMatchObject({ open: true, badge: "Until 4 PM", detail: "Available now · until 4 PM" });
    expect(after).toMatchObject({ open: false, badge: "12 PM – 4 PM", closedButton: "Not available now" });
    expect(unknown).toMatchObject({ open: null, detail: "Available 12 PM – 4 PM" });
  });
});
