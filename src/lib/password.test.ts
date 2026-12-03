import { describe, expect, it } from "vitest";
import { friendlyPasswordError, passwordProblem } from "./password";

const form = (current: string, next: string, confirm = next) => passwordProblem({ current, next, confirm });

describe("change password rules", () => {
  it("accepts a good change", () => {
    expect(form("old-pass-1", "NewPass2026")).toBeNull();
  });

  it("explains each problem in plain words", () => {
    expect(form("", "NewPass2026")).toBe("Enter your current password.");
    expect(form("old-pass-1", "short")).toBe("The new password must be at least 8 characters.");
    expect(form("old-pass-1", "x".repeat(73))).toMatch(/too long/);
    expect(form("old-pass-1", " NewPass2026")).toMatch(/space/);
    expect(form("SamePass123", "SamePass123")).toMatch(/different/);
    expect(form("old-pass-1", "NewPass2026", "NewPass2025")).toBe("The two new passwords don't match.");
  });

  it("counts bytes for the 72 limit (Urdu letters are 2 bytes each)", () => {
    expect(form("old-pass-1", "پاس".repeat(10))).toBeNull(); // 60 bytes
    expect(form("old-pass-1", "پاس".repeat(13))).toMatch(/too long/); // 78 bytes
  });

  it("turns Supabase errors into friendly messages", () => {
    expect(friendlyPasswordError({ code: "same_password" })).toMatch(/different/);
    expect(friendlyPasswordError({ code: "weak_password" })).toMatch(/too weak/);
    expect(friendlyPasswordError({ code: "invalid_credentials" })).toBe("Your current password is wrong.");
    expect(friendlyPasswordError({ message: "Current password required" })).toBe("Your current password is wrong.");
    expect(friendlyPasswordError({ code: "reauthentication_needed" })).toMatch(/log in again/);
    expect(friendlyPasswordError({ code: "something_new" })).toMatch(/Couldn't change/);
  });
});
