import Link from "next/link";
import { notFound } from "next/navigation";
import { ItemEditor } from "@/components/admin/ItemEditor";
import { PageHeader } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { getAdminMenu } from "@/lib/admin-data";
import { requireOwner } from "@/lib/auth";

export const metadata = { title: "Edit item" };

export default async function EditItemPage({ params, searchParams }: PageProps<"/admin/menu/[id]">) {
  const [{ id }, sp, , categories] = await Promise.all([params, searchParams, requireOwner(), getAdminMenu()]);
  const isNew = id === "new";
  const item = isNew ? null : (categories.flatMap((c) => c.items).find((i) => i.id === id) ?? null);
  if (!isNew && !item) notFound();
  const type = sp.type === "DEAL" ? "DEAL" : "ITEM";
  // New deals start in a deal category (e.g. "Burger Deals") unless one was chosen.
  const defaultCategoryId =
    typeof sp.category === "string"
      ? sp.category
      : type === "DEAL"
        ? categories.find((c) => c.slug.endsWith("-deals"))?.id
        : undefined;

  return (
    <>
      <Link href={item?.type === "DEAL" || type === "DEAL" ? "/admin/deals" : "/admin/menu"} className="mb-4 inline-flex min-h-11 items-center gap-1 font-label text-label-lg text-text-secondary hover:text-text-primary">
        <Icon name="arrow_back" size={18} /> Back
      </Link>
      <PageHeader
        crumb={item ? "Edit" : "New"}
        title={item ? item.name : type === "DEAL" ? "New deal" : "New menu item"}
        description={sp.created ? "Created! Now add a photo if you have one." : undefined}
      />
      <ItemEditor
        key={item?.id ?? "new"}
        item={item}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        menu={categories}
        defaultCategoryId={defaultCategoryId}
        defaultType={type}
      />
    </>
  );
}
