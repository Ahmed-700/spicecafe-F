import { AddOnManager } from "@/components/admin/AddOnManager";
import { PageHeader } from "@/components/admin/ui";
import { getAdminMenu } from "@/lib/admin-data";
import { requireOwner } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import type { AddOnGroup } from "@/lib/types";

export const metadata = { title: "Add-ons" };

export default async function AddOnsPage() {
  await requireOwner();
  const supabase = await createSessionClient();
  const [categories, { data, error }] = await Promise.all([
    getAdminMenu(),
    supabase
      .from("add_on_groups")
      .select("*, add_ons(*, add_on_prices(size_label, price)), add_on_group_categories(category_id), add_on_group_items(item_id)")
      .order("sort_order"),
  ]);
  if (error) throw new Error(error.message);

  type Raw = Omit<AddOnGroup, "add_ons" | "category_ids" | "item_ids"> & {
    add_ons: (Omit<AddOnGroup["add_ons"][number], "prices"> & { add_on_prices: { size_label: string; price: number }[] })[];
    add_on_group_categories: { category_id: string }[];
    add_on_group_items: { item_id: string }[];
  };
  const groups: AddOnGroup[] = (data as unknown as Raw[]).map((g) => ({
    ...g,
    add_ons: g.add_ons
      .map(({ add_on_prices, ...a }) => ({ ...a, prices: add_on_prices }))
      .sort((a, b) => a.sort_order - b.sort_order),
    category_ids: g.add_on_group_categories.map((x) => x.category_id),
    item_ids: g.add_on_group_items.map((x) => x.item_id),
  }));

  return (
    <>
      <PageHeader
        crumb="Catalog"
        title="Add-ons & extras"
        description="Extras customers can add, like a cheese slice on burgers (flat price) or extra toppings on pizza (price depends on size)."
      />
      <AddOnManager
        groups={groups}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        items={categories.flatMap((c) => c.items.map((i) => ({ id: i.id, name: i.name, category: c.name })))}
      />
    </>
  );
}
