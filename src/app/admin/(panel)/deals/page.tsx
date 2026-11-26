import Link from "next/link";
import { MenuCatalog } from "@/components/admin/MenuCatalog";
import { btnPrimary, PageHeader } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { getAdminMenu } from "@/lib/admin-data";
import { requireOwner } from "@/lib/auth";

export const metadata = { title: "Deals" };

export default async function AdminDealsPage() {
  const [staff, categories] = await Promise.all([requireOwner(), getAdminMenu()]);
  return (
    <>
      <PageHeader
        crumb="Catalog"
        title="Deals"
        description="Bundles like Teen Ka Tadka or the family deals. Edit the price and the “what's included” list."
        actions={
          <Link href="/admin/menu/new?type=DEAL" className={btnPrimary}>
            <Icon name="add_circle" size={20} /> Add new deal
          </Link>
        }
      />
      <MenuCatalog categories={categories} role={staff.role} type="DEAL" />
    </>
  );
}
