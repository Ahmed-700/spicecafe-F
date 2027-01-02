import { describe, expect, it } from "vitest";
import { AWAY_MS, isAway, wayFromBrowser } from "./install";

const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";

describe("how to install", () => {
  it.each([
    ["Android Chrome", ANDROID, "Linux armv81", 5, "manual"],
    ["iPhone", IPHONE, "iPhone", 5, "ios"],
    ["iPad that says it is a Mac", MAC, "MacIntel", 5, "ios"],
    ["Mac", MAC, "MacIntel", 0, "manual"],
    ["Instagram on iPhone", `${IPHONE} Instagram 350.0`, "iPhone", 5, "inapp"],
    ["Facebook on Android", ANDROID.replace("Pixel 8", "Pixel 8; wv") + " [FB_IAB/FB4A;FBAV/480.0]", "Linux armv81", 5, "inapp"],
    ["any other Android app", ANDROID.replace("Pixel 8", "Pixel 8; wv"), "Linux armv81", 5, "inapp"],
  ])("%s", (_, ua, platform, touch, way) => expect(wayFromBrowser(ua, platform, touch)).toBe(way));
});

describe("coming back after closing the message", () => {
  const now = 1_800_000_000_000;
  it("is a new visit after 30 minutes away", () => {
    expect(isAway(now - AWAY_MS + 1, now)).toBe(false);
    expect(isAway(now - AWAY_MS, now)).toBe(true);
  });
  it("treats a damaged saved time as a new visit", () => expect(isAway(NaN, now)).toBe(true));
});
