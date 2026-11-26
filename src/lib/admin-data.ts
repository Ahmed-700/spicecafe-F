import "server-only";
import { createSessionClient } from "./supabase/server";
import type { Category, MenuItem, Variant } from "./types";

type RawItem = Omit<MenuItem, "variants"> & { item_variants: Variant[] };
type RawCategory = Omit<Category, "items"> & { menu_items: RawItem[] };

const bySort = <T extends { sort_order: number }>(a: T, b: T) => a.sort_order - b.sort_order;

/** Full menu for the admin (includes hidden categories and sold-out items), always fresh. */
export async function getAdminMenu(): Promise<Category[]> {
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
