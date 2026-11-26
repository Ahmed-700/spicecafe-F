import { StaffManager } from "@/components/admin/StaffManager";
import { PageHeader } from "@/components/admin/ui";
import { requireOwner } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import type { StaffRole } from "@/lib/types";

export const metadata = { title: "Staff accounts" };

export default async function UsersPage() {
  const me = await requireOwner();
  const supabase = await createSessionClient();
  const { data } = await supabase
    .from("staff_members")
    .select("user_id, name, email, role, is_active, last_login_at")
    .order("created_at");
  return (
    <>
      <PageHeader crumb="Team" title="Staff Accounts" description="Who can log in to this admin panel." />
      <StaffManager
        meId={me.userId}
        members={(data ?? []).map((m) => ({ ...m, role: m.role as StaffRole }))}
      />
    </>
  );
}
