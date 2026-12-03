import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { DEFAULT_SETTINGS, MENU_TAG, SETTINGS_TAG } from "./menu";
import { cleanMapEmbedUrl } from "./structured-data";
import { createSessionClient } from "./supabase/server";
import type { AddOnGroup, Category, MenuItem, Settings, ShowcaseRow, Variant } from "./types";

// Admin data is cached with "use cache: private": kept only in the logged-in
// user's browser (never shared, never stored on the server), so admin tabs can
// be prefetched and open instantly. 30 seconds is the shortest lifetime Next.js
// will prefetch. Every admin save clears this cache straight away, so your own
// edits always show immediately. (Orders are NOT cached; they're always live.)
const ADMIN_LIFE = { stale: 30, revalidate: 30, expire: 300 };

type RawItem = Omit<MenuItem, "variants"> & { item_variants: Variant[] };
type RawCategory = Omit<Category, "items"> & { menu_items: RawItem[] };

const bySort = <T extends { sort_order: number }>(a: T, b: T) => a.sort_order - b.sort_order;

/** Full menu for the admin (includes hidden categories and sold-out items). */
export async function getAdminMenu(): Promise<Category[]> {
  "use cache: private";
  cacheTag(MENU_TAG);
  cacheLife(ADMIN_LIFE);
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*, menu_items(*, item_variants(*))")
    .order("sort_order");
  if (error) throw new Error(error.message);
  return (data as unknown as RawCategory[]).map(({ menu_items, ...c }) => ({
    ...c,
    items: menu_items
      .map(({ item_variants, ...i }) => ({ ...i, includes: i.includes ?? [], variants: item_variants.sort(bySort) }))
      .sort(bySort),
  }));
}

/** Add-on groups with their options, per-size prices and links. */
export async function getAdminAddOnGroups(): Promise<AddOnGroup[]> {
  "use cache: private";
  cacheTag(MENU_TAG);
  cacheLife(ADMIN_LIFE);
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("add_on_groups")
    .select("*, add_ons(*, add_on_prices(size_label, price)), add_on_group_categories(category_id), add_on_group_items(item_id)")
    .order("sort_order");
  if (error) throw new Error(error.message);

  type Raw = Omit<AddOnGroup, "add_ons" | "category_ids" | "item_ids"> & {
    add_ons: (Omit<AddOnGroup["add_ons"][number], "prices"> & { add_on_prices: { size_label: string; price: number }[] })[];
    add_on_group_categories: { category_id: string }[];
    add_on_group_items: { item_id: string }[];
  };
  return (data as unknown as Raw[]).map((g) => ({
    ...g,
    add_ons: g.add_ons.map(({ add_on_prices, ...a }) => ({ ...a, prices: add_on_prices })).sort(bySort),
    category_ids: g.add_on_group_categories.map((x) => x.category_id),
    item_ids: g.add_on_group_items.map((x) => x.item_id),
  }));
}

/** All cafe settings (Settings page). */
export async function getAdminSettings(): Promise<Settings> {
  "use cache: private";
  cacheTag(SETTINGS_TAG);
  cacheLife(ADMIN_LIFE);
  const supabase = await createSessionClient();
  const { data } = await supabase.from("settings").select("*").maybeSingle();
  return {
    ...DEFAULT_SETTINGS,
    ...(data ?? {}),
    phones: data?.phones ?? [],
    social_links: data?.social_links ?? {},
    opening_hours: data?.opening_hours ?? {},
    map_embed_url: cleanMapEmbedUrl(data?.map_embed_url),
  } as Settings;
}

/** Open/closed flag for the admin header. 5 minutes so it's part of the instant page shell. */
export async function getStoreOpenFlag(): Promise<boolean> {
  "use cache: private";
  cacheTag(SETTINGS_TAG);
  cacheLife({ stale: 300, revalidate: 300, expire: 300 });
  const supabase = await createSessionClient();
  const { data } = await supabase.from("settings").select("is_accepting_orders").maybeSingle();
  return data?.is_accepting_orders ?? true;
}

/** Home page showcase rows (admin Home Showcase page). */
export async function getAdminShowcase(): Promise<ShowcaseRow[]> {
  "use cache: private";
  cacheTag(MENU_TAG);
  cacheLife(ADMIN_LIFE);
  const supabase = await createSessionClient();
  const { data, error } = await supabase.from("home_showcase").select("item_id, label, sort_order").order("sort_order");
  if (error) throw new Error(error.message);
  return (data ?? []) as ShowcaseRow[];
}
