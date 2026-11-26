import { SettingsForm } from "@/components/admin/SettingsForm";
import { PageHeader } from "@/components/admin/ui";
import { getAdminSettings } from "@/lib/admin-data";
import { requireOwner } from "@/lib/auth";

export const metadata = { title: "Cafe settings" };

export default async function SettingsPage() {
  const [, settings] = await Promise.all([requireOwner(), getAdminSettings()]);
  return (
    <>
      <PageHeader crumb="Store" title="Cafe Settings" description="Contact details, opening hours, delivery fee and what the website shows." />
      <SettingsForm settings={settings} />
    </>
  );
}
