import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { DEFAULT_SETTINGS, MENU_TAG, SETTINGS_TAG } from "./menu";
import { createSessionClient } from "./supabase/server";
import type { AddOnGroup, Category, MenuItem, OrderType, Settings, StaffRole, Variant } from "./types";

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

export type StaffMember = {
  user_id: string;
  name: string;
  email: string | null;
  role: StaffRole;
  is_active: boolean;
  last_login_at: string | null;
};

export async function getStaffMembers(): Promise<StaffMember[]> {
  "use cache: private";
  cacheLife(ADMIN_LIFE);
  const supabase = await createSessionClient();
  const { data } = await supabase
    .from("staff_members")
    .select("user_id, name, email, role, is_active, last_login_at")
    .order("created_at");
  return (data ?? []).map((m) => ({ ...m, role: m.role as StaffRole }));
}

/* -------------------------------- dashboard -------------------------------- */

export type DashboardRange = "today" | "7d" | "30d";

export type DashboardStats = {
  orders_count: number;
  cancelled_count: number;
  pending_count: number;
  revenue: number;
  avg_order_value: number;
  by_type: Partial<Record<OrderType, number>>;
  top_items: { name: string; quantity: number; revenue: number }[];
};

function rangeStart(range: DashboardRange) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const start = new Date(`${today}T00:00:00+05:00`);
  if (range === "7d") start.setDate(start.getDate() - 6);
  if (range === "30d") start.setDate(start.getDate() - 29);
  return start;
}

/** Dashboard numbers. Reads the current date, which is allowed inside a private cache. */
export async function getDashboardData(range: DashboardRange) {
  "use cache: private";
  cacheLife(ADMIN_LIFE);
  const supabase = await createSessionClient();
  const from = rangeStart(range);
  const to = new Date(rangeStart("today").getTime() + 24 * 3600_000);
  const [{ data, error }, { count: soldOut }, { count: activeItems }] = await Promise.all([
    supabase.rpc("get_dashboard_stats", { p_from: from.toISOString(), p_to: to.toISOString() }),
    supabase.from("menu_items").select("id", { count: "exact", head: true }).eq("is_available", false),
    supabase.from("menu_items").select("id", { count: "exact", head: true }).eq("is_available", true),
  ]);
  const stats = (data ?? {
    orders_count: 0,
    cancelled_count: 0,
    pending_count: 0,
    revenue: 0,
    avg_order_value: 0,
    by_type: {},
    top_items: [],
  }) as DashboardStats;
  return { stats, error: error?.message ?? null, soldOut: soldOut ?? 0, activeItems: activeItems ?? 0 };
}
