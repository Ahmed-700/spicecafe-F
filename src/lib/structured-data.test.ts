import { describe, expect, it } from "vitest";
import { categoryDescription, CONTACT_DESCRIPTION, CONTACT_TITLE, DEALS_DESCRIPTION, DEALS_TITLE, HOME_DESCRIPTION, HOME_TITLE, MENU_DESCRIPTION, MENU_TITLE } from "./seo";
import { breadcrumbLd, cleanMapEmbedUrl, ldJson, mapGeo, mapsLink, priceRange } from "./structured-data";
import type { Menu } from "./types";

// What is saved in Cafe Settings on the live site today: the link plus the rest of Google's <iframe> code.
const PASTED =
  'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2045.6129505103784!2d72.12857081963853!3d30.427675980666844!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x392353002dcc9de1%3A0x9ff27cfcdfe1cbec!2sSpices%20Cafe!5e0!3m2!1sen!2s!4v1796040241816!5m2!1sen!2s" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>';

describe("Google Maps link", () => {
  it("keeps only the embed link from pasted <iframe> code", () => {
    const clean = cleanMapEmbedUrl(PASTED)!;
    expect(clean.startsWith("https://www.google.com/maps/embed?pb=")).toBe(true);
    expect(clean.endsWith("!5m2!1sen!2s")).toBe(true);
    expect(clean).not.toMatch(/["<> ]/);
    expect(cleanMapEmbedUrl(`<iframe src="${PASTED.split('"')[0]}" width="600"></iframe>`)).toBe(clean);
    expect(cleanMapEmbedUrl(clean)).toBe(clean);
    expect(cleanMapEmbedUrl("https://evil.example/maps/embed?x")).toBeNull();
    expect(cleanMapEmbedUrl("")).toBeNull();
  });

  it("reads the cafe's coordinates from the embed", () => {
    expect(mapGeo(cleanMapEmbedUrl(PASTED))).toEqual({ latitude: 30.42768, longitude: 72.12857 });
    expect(mapGeo(null)).toBeNull();
  });

  it("builds a Google Maps link to the exact place (cid)", () => {
    expect(mapsLink(cleanMapEmbedUrl(PASTED), { cafe_name: "Spices Cafe", address: null })).toBe("https://maps.google.com/?cid=11525411821924240364");
    expect(mapsLink(null, { cafe_name: "Spices Cafe", address: "Abdul Hakim Road" })).toBe(
      "https://www.google.com/maps/search/?api=1&query=Spices%20Cafe%20Abdul%20Hakim%20Road",
    );
  });
});

describe("structured data", () => {
  it("price range comes from the real menu prices", () => {
    const v = (price: number) => ({ id: String(price), label: "x", price, price_dine_in: null, sort_order: 0, is_available: true });
    const menu = { addOnGroups: [], categories: [{ items: [{ variants: [v(60), v(300)] }, { variants: [v(4200)] }] }] } as unknown as Menu;
    expect(priceRange(menu)).toBe("Rs 60 – Rs 4,200");
    expect(priceRange({ addOnGroups: [], categories: [] })).toBeNull();
  });

  it("escapes < so the JSON can't close its <script> tag", () => {
    expect(ldJson({ name: "</script><b>" })).toBe('{"name":"\\u003c/script>\\u003cb>"}');
  });

  it("breadcrumbs use absolute URLs in order", () => {
    const b = breadcrumbLd([
      { name: "Home", path: "/" },
      { name: "Menu", path: "/menu" },
    ]);
    expect(b.itemListElement.map((x) => x.position)).toEqual([1, 2]);
    expect(b.itemListElement[1].item).toMatch(/^https?:\/\/[^/]+\/menu$/);
  });
});

describe("titles and descriptions", () => {
  it("fit Google's limits and mention Rehman Garh", () => {
    for (const t of [HOME_TITLE, MENU_TITLE, DEALS_TITLE, CONTACT_TITLE]) {
      expect(t.length).toBeLessThanOrEqual(60);
      expect(t).toContain("Rehman Garh");
    }
    for (const d of [HOME_DESCRIPTION, MENU_DESCRIPTION, DEALS_DESCRIPTION, CONTACT_DESCRIPTION]) {
      expect(d.length).toBeGreaterThanOrEqual(130);
      expect(d.length).toBeLessThanOrEqual(160);
      expect(d).toMatch(/Rehman Garh/);
    }
  });

  it("category descriptions list dishes but stay under 160 characters", () => {
    const d = categoryDescription("Burgers", ["Zinger Burger", "Student Burger", "Mighty Zinger", "Beef Burger", "Chicken Burger", "Fish Burger"], 180);
    expect(d.startsWith("Burgers at Spices Cafe, Rehman Garh: Zinger Burger, Student Burger")).toBe(true);
    expect(d).toContain("From Rs 180.");
    expect(d.length).toBeLessThanOrEqual(160);
  });
});
