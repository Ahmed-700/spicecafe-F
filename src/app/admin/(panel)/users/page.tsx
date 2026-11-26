import { StaffManager } from "@/components/admin/StaffManager";
import { PageHeader } from "@/components/admin/ui";
import { getStaffMembers } from "@/lib/admin-data";
import { requireOwner } from "@/lib/auth";

export const metadata = { title: "Staff accounts" };

export default async function UsersPage() {
  const [me, members] = await Promise.all([requireOwner(), getStaffMembers()]);
  return (
    <>
      <PageHeader crumb="Team" title="Staff Accounts" description="Who can log in to this admin panel." />
      <StaffManager meId={me.userId} members={members} />
    </>
  );
}
