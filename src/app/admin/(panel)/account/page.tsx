import { ChangePasswordForm } from "@/components/admin/ChangePasswordForm";
import { Card, PageHeader } from "@/components/admin/ui";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "My account" };

export default async function AccountPage() {
  const staff = await requireStaff();
  // only accounts allowed in Supabase (staff_members.can_manage_account) can open this page
  if (!staff.canManageAccount) redirect("/admin/menu");
  return (
    <>
      <PageHeader crumb="Account" title="My Account" description="Your login details. Change your password here." />
      <div className="flex max-w-2xl flex-col gap-4">
        <Card>
          <h2 className="mb-3 font-display text-headline-sm text-text-primary">Logged in as</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-body text-body-md">
            <dt className="text-text-secondary">Name</dt>
            <dd className="text-text-primary">{staff.name}</dd>
            {staff.email && (
              <>
                <dt className="text-text-secondary">Email</dt>
                <dd className="break-all text-text-primary">{staff.email}</dd>
              </>
            )}
            <dt className="text-text-secondary">Role</dt>
            <dd className="text-text-primary">{staff.role === "OWNER" ? "Owner" : "Staff"}</dd>
          </dl>
        </Card>
        <Card>
          <h2 className="mb-1 font-display text-headline-sm text-text-primary">Change password</h2>
          <p className="mb-4 font-body text-body-sm text-text-secondary">
            For safety you need your current password. After the change, other phones and computers are logged out; this one stays logged in.
          </p>
          <ChangePasswordForm />
        </Card>
      </div>
    </>
  );
}
