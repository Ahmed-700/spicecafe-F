import { CategoryManager } from "@/components/admin/CategoryManager";
import { PageHeader } from "@/components/admin/ui";
import { getAdminMenu } from "@/lib/admin-data";
import { requireOwner } from "@/lib/auth";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireOwner();
  const categories = await getAdminMenu();
  return (
    <>
      <PageHeader
        crumb="Catalog"
        title="Categories"
        description="Rename, reorder, hide or add a photo to each menu section. The order here is the order on the website."
      />
      <CategoryManager
        categories={categories.map(({ items, ...c }) => ({ ...c, count: items.length }))}
      />
    </>
  );
}
