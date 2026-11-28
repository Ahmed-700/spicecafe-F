import { describe, expect, it } from "vitest";
import { editDistance, exactMatch, fuzzyMatch, normalize, queryTokens, toDoc } from "./search";

const doc = (s: string) => toDoc([s]);
const exact = (text: string, q: string) => exactMatch(doc(text), queryTokens(q));
const fuzzy = (text: string, q: string) => fuzzyMatch(doc(text), queryTokens(q));

describe("menu search", () => {
  it("normalizes case, accents and punctuation", () => {
    expect(normalize("  Mom's  CRÈME-Brûlée! ")).toBe("mom s creme brulee");
    expect(queryTokens("  ZINGER   burger ")).toEqual(["zinger", "burger"]);
  });

  it("exact search matches every word, in any order, inside longer words", () => {
    expect(exact("Zinger Burger", "burger zinger")).toBe(true);
    expect(exact("Chicken Tikka Pizza", "tikka piz")).toBe(true);
    expect(exact("Zinger Burger", "zinger pizza")).toBe(false);
  });

  it("counts typos, including swapped letters", () => {
    expect(editDistance("piza", "pizza", 1)).toBe(1);
    expect(editDistance("pizaz", "pizza", 1)).toBe(1); // swap
    expect(editDistance("burgar", "burger", 1)).toBe(1);
    expect(editDistance("pasta", "pizza", 1)).toBeGreaterThan(1);
  });

  it("forgives common typos", () => {
    expect(fuzzy("Chicken Tikka Pizza", "piza")).toBe(true);
    expect(fuzzy("Zinger Burger", "burgar")).toBe(true);
    expect(fuzzy("Chicken Shawarma", "shwarma")).toBe(true);
    expect(fuzzy("Zinger Burger", "zingr")).toBe(true); // still typing
    expect(fuzzy("Chicken Paratha Roll", "parata rol")).toBe(true);
    expect(fuzzy("Crunchy Chicken Wings", "chiken wngs")).toBe(true);
  });

  it("does not match unrelated words or very short typos", () => {
    expect(fuzzy("Zinger Burger", "pizza")).toBe(false);
    expect(fuzzy("Fries", "pie")).toBe(false); // 3 letters: no typo allowance
    expect(fuzzy("Pasta", "qwertyxyz")).toBe(false);
    expect(fuzzy("Zinger Burger", "piza burger")).toBe(false); // every word must match
  });
});
