import { ShowcaseManager } from "@/components/admin/ShowcaseManager";
import { PageHeader } from "@/components/admin/ui";
import { getAdminMenu, getAdminSettings, getAdminShowcase } from "@/lib/admin-data";
import { requireOwner } from "@/lib/auth";

export const metadata = { title: "Home showcase" };

export default async function ShowcasePage() {
  const [, menu, rows, settings] = await Promise.all([requireOwner(), getAdminMenu(), getAdminShowcase(), getAdminSettings()]);
  return (
    <>
      <PageHeader
        crumb="Website"
        title="Home Showcase"
        description="Choose the dishes and deals that take turns in the big photo card at the top of the home page, and how they change."
      />
      <ShowcaseManager menu={menu} rows={rows} effect={settings.showcase_effect} seconds={settings.showcase_seconds} timeZone={settings.timezone} />
    </>
  );
}
