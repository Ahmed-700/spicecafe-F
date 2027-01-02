import Link from "next/link";
import { MenuCatalog } from "@/components/admin/MenuCatalog";
import { MenuPdfCard } from "@/components/admin/MenuPdfCard";
import { ShareAppCard } from "@/components/admin/ShareAppCard";
import { btnPrimary, PageHeader } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { getAdminMenu } from "@/lib/admin-data";
import { requireStaff } from "@/lib/auth";
import { SITE_URL } from "@/lib/env";

export const metadata = { title: "Menu items" };

export default async function AdminMenuPage() {
  const [staff, categories] = await Promise.all([requireStaff(), getAdminMenu()]);
  return (
    <>
      <PageHeader
        crumb="Catalog"
        title="Menu Items & Prices"
        description="Mark items sold out, change prices and sizes, and upload photos. Changes show on the website straight away."
        actions={
          staff.role === "OWNER" ? (
            <Link href="/admin/menu/new" className={btnPrimary}>
              <Icon name="add_circle" size={20} /> Add new item
            </Link>
          ) : undefined
        }
      />
      <MenuPdfCard url={`${SITE_URL}/menu.pdf`} />
      <ShareAppCard url={`${SITE_URL}/install`} />
      <MenuCatalog categories={categories} role={staff.role} />
    </>
  );
}
