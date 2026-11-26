import Link from "next/link";
import { notFound } from "next/navigation";
import { ItemEditor } from "@/components/admin/ItemEditor";
import { PageHeader } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { getAdminMenu } from "@/lib/admin-data";
import { requireOwner } from "@/lib/auth";

export const metadata = { title: "Edit item" };

export default async function EditItemPage({ params, searchParams }: PageProps<"/admin/menu/[id]">) {
  await requireOwner();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const categories = await getAdminMenu();
  const isNew = id === "new";
  const item = isNew ? null : (categories.flatMap((c) => c.items).find((i) => i.id === id) ?? null);
  if (!isNew && !item) notFound();
  const type = sp.type === "DEAL" ? "DEAL" : "ITEM";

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
        defaultCategoryId={typeof sp.category === "string" ? sp.category : undefined}
        defaultType={type}
      />
    </>
  );
}
