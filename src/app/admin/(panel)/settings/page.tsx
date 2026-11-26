import { SettingsForm } from "@/components/admin/SettingsForm";
import { PageHeader } from "@/components/admin/ui";
import { requireOwner } from "@/lib/auth";
import { DEFAULT_SETTINGS } from "@/lib/menu";
import { createSessionClient } from "@/lib/supabase/server";
import type { Settings } from "@/lib/types";

export const metadata = { title: "Cafe settings" };

export default async function SettingsPage() {
  await requireOwner();
  const supabase = await createSessionClient();
  const { data } = await supabase.from("settings").select("*").maybeSingle();
  const settings = {
    ...DEFAULT_SETTINGS,
    ...(data ?? {}),
    phones: data?.phones ?? [],
    social_links: data?.social_links ?? {},
    opening_hours: data?.opening_hours ?? {},
  } as Settings;
  return (
    <>
      <PageHeader crumb="Store" title="Cafe Settings" description="Contact details, opening hours, delivery fee and what the website shows." />
      <SettingsForm settings={settings} />
    </>
  );
}
