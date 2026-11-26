import { AddOnManager } from "@/components/admin/AddOnManager";
import { PageHeader } from "@/components/admin/ui";
import { getAdminAddOnGroups, getAdminMenu } from "@/lib/admin-data";
import { requireOwner } from "@/lib/auth";

export const metadata = { title: "Add-ons" };

export default async function AddOnsPage() {
  const [, categories, groups] = await Promise.all([requireOwner(), getAdminMenu(), getAdminAddOnGroups()]);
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
