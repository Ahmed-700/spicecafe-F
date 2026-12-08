import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isSupabaseConfigured } from "./env";
import { cleanMapEmbedUrl } from "./structured-data";
import { createPublicClient } from "./supabase/public";
import type { AddOnGroup, Category, Menu, MenuItem, Settings, ShowcaseRow, Variant } from "./types";

export const MENU_TAG = "menu";
export const SETTINGS_TAG = "settings";

export const DEFAULT_SETTINGS: Settings = {
  cafe_name: "Spices Cafe",
  tagline: "Premium Dining Experience",
  address: "7/9-R Rehman Garh, 6KM Kacha Khuh, Abdul Hakim Road",
  phones: ["0317-0078675", "0349-1919877"],
  whatsapp_number: "923491919877",
  email: null,
  social_links: {},
  opening_hours: {},
  timezone: "Asia/Karachi",
  is_accepting_orders: true,
  closed_message: null,
  delivery_fee: 0,
  free_delivery_above: null,
  minimum_order: 0,
  prep_minutes: null,
  delivery_minutes: null,
  delivery_areas: null,
  map_embed_url: null,
  announcement: null,
  logo_url: null,
  hero_image_url: null,
  logo_size: "md",
  logo_dark_url: null,
  postal_code: null,
  showcase_effect: "fade",
  showcase_seconds: 5,
};

const bySort = <T extends { sort_order: number }>(a: T, b: T) => a.sort_order - b.sort_order;

type RawItem = Omit<MenuItem, "variants"> & { item_variants: Variant[] };
type RawCategory = Omit<Category, "items"> & { menu_items: RawItem[] };

/** Full public menu. Cached until an admin edit calls updateTag("menu"). */
export async function getMenu(): Promise<Menu> {
  "use cache";
  cacheTag(MENU_TAG);
  cacheLife("max");

  if (!isSupabaseConfigured()) return { categories: [], addOnGroups: [] };
  const supabase = createPublicClient();

  const [cats, groups] = await Promise.all([
    supabase
      .from("categories")
      .select(
        "id, name, slug, subtitle, description, image_url, sort_order, is_active, menu_items(id, category_id, type, name, slug, section, tagline, description, includes, serving_note, image_url, is_spicy, is_new, is_featured, is_available, sort_order, available_from, available_until, available_days, item_variants(id, label, price, price_dine_in, sort_order, is_available))",
      )
      .eq("is_active", true)
      .order("sort_order"),
    supabase
      .from("add_on_groups")
      .select(
        "id, name, slug, description, min_select, max_select, sort_order, is_active, add_ons(id, group_id, name, price, sort_order, is_available, add_on_prices(size_label, price)), add_on_group_categories(category_id), add_on_group_items(item_id)",
      )
      .eq("is_active", true)
      .order("sort_order"),
  ]);
  if (cats.error) throw new Error(`Could not load menu: ${cats.error.message}`);
  if (groups.error) throw new Error(`Could not load add-ons: ${groups.error.message}`);

  const categories: Category[] = (cats.data as unknown as RawCategory[])
    .map(({ menu_items, ...c }) => ({
      ...c,
      items: menu_items
        .map(({ item_variants, ...i }) => ({ ...i, includes: i.includes ?? [], variants: item_variants.sort(bySort) }))
        .filter((i) => i.variants.length > 0)
        .sort(bySort),
    }))
    // An empty category (e.g. created in the admin panel before its items are
    // added) is hidden everywhere: tabs, home page, sitemap, category links.
    // It appears automatically once it has at least one item.
    .filter((c) => c.items.length > 0);

  type RawGroup = Omit<AddOnGroup, "add_ons" | "category_ids" | "item_ids"> & {
    add_ons: (Omit<AddOnGroup["add_ons"][number], "prices"> & { add_on_prices: { size_label: string; price: number }[] })[];
    add_on_group_categories: { category_id: string }[];
    add_on_group_items: { item_id: string }[];
  };
  const addOnGroups: AddOnGroup[] = (groups.data as unknown as RawGroup[]).map((g) => ({
    id: g.id,
    name: g.name,
    slug: g.slug,
    description: g.description,
    min_select: g.min_select,
    max_select: g.max_select,
    sort_order: g.sort_order,
    is_active: g.is_active,
    add_ons: g.add_ons.map(({ add_on_prices, ...a }) => ({ ...a, prices: add_on_prices })).sort(bySort),
    category_ids: g.add_on_group_categories.map((x) => x.category_id),
    item_ids: g.add_on_group_items.map((x) => x.item_id),
  }));

  return { categories, addOnGroups };
}

/** Cafe settings (contact, hours, fees...). Cached until an admin edit. */
export async function getSettings(): Promise<Settings> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("max");

  if (!isSupabaseConfigured()) return DEFAULT_SETTINGS;
  const { data, error } = await createPublicClient().from("settings").select("*").maybeSingle();
  if (error) throw new Error(`Could not load settings: ${error.message}`);
  if (!data) return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...data,
    phones: data.phones ?? [],
    social_links: data.social_links ?? {},
    opening_hours: data.opening_hours ?? {},
    // keep only the link if the whole <iframe …> code was pasted
    map_embed_url: cleanMapEmbedUrl(data.map_embed_url),
  } as Settings;
}

export function allItems(menu: Menu) {
  return menu.categories.flatMap((c) => c.items);
}

/** Slug of the "Happy Hour Deals" category (created by 04_timed_deals_and_showcase.sql; the name can change, the slug doesn't). */
export const HAPPY_HOUR_SLUG = "happy-hour-deals";

/** Home page showcase rows, in order. Cached until an admin edit. */
export async function getShowcase(): Promise<ShowcaseRow[]> {
  "use cache";
  cacheTag(MENU_TAG);
  cacheLife("max");

  if (!isSupabaseConfigured()) return [];
  const { data, error } = await createPublicClient().from("home_showcase").select("item_id, label, sort_order").order("sort_order");
  if (error) throw new Error(`Could not load the home showcase: ${error.message}`);
  return (data ?? []) as ShowcaseRow[];
}

/** When the menu last changed (items, sizes/prices or categories), for the sitemap. Cached until an admin edit. */
export async function getMenuLastUpdated(): Promise<Date | null> {
  "use cache";
  cacheTag(MENU_TAG);
  cacheLife("max");

  if (!isSupabaseConfigured()) return null;
  const supabase = createPublicClient();
  const latest = async (table: "menu_items" | "item_variants" | "categories") => {
    const { data, error } = await supabase.from(table).select("updated_at").order("updated_at", { ascending: false }).limit(1);
    return error ? null : ((data?.[0]?.updated_at as string | undefined) ?? null);
  };
  const times = (await Promise.all([latest("menu_items"), latest("item_variants"), latest("categories")]))
    .filter((t): t is string => Boolean(t))
    .map((t) => new Date(t).getTime())
    .filter((t) => Number.isFinite(t));
  return times.length ? new Date(Math.max(...times)) : null;
}
