import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "./env";
import { createSessionClient } from "./supabase/server";
import type { StaffRole } from "./types";

export type Staff = {
  userId: string;
  name: string;
  email: string | null;
  role: StaffRole;
  /** May open My Account (change password). Set per account in Supabase (06_account_access.sql). */
  canManageAccount: boolean;
};

export const STAFF_TAG = "admin-staff";

/** Verifies the login token (getClaims), then the staff table. Always live, never cached. */
async function loadStaff(): Promise<Staff | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;
  const { data: row } = await supabase
    .from("staff_members")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (!row || !row.is_active) return null;
  return { userId, name: row.name, email: row.email, role: row.role as StaffRole, canManageAccount: row.can_manage_account === true };
}

/**
 * The logged-in staff member, for rendering admin PAGES.
 *
 * "use cache: private" keeps the result only in this user's browser (never in
 * a shared server cache), so admin tabs can be prefetched and open instantly.
 * A 5-minute lifetime lets it be part of each page's prefetched shell. Any
 * admin save, login or logout clears it immediately. Data changes are still
 * checked live by server actions (assertStaff) and by the database itself.
 */
export async function getStaff(): Promise<Staff | null> {
  "use cache: private";
  cacheTag(STAFF_TAG);
  cacheLife({ stale: 300, revalidate: 300, expire: 300 });
  return loadStaff();
}

export async function requireStaff(): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  return staff;
}

/** OWNER-only pages: STAFF are sent to Menu Items (where they can mark items sold out). */
export async function requireOwner(): Promise<Staff> {
  const staff = await requireStaff();
  if (staff.role !== "OWNER") redirect("/admin/menu");
  return staff;
}

/** For server actions: always a live check, throws instead of redirecting. */
export async function assertStaff(): Promise<Staff> {
  const staff = await loadStaff();
  if (!staff) throw new Error("Please log in again.");
  return staff;
}

export async function assertOwner(): Promise<Staff> {
  const staff = await assertStaff();
  if (staff.role !== "OWNER") throw new Error("Only the owner can do this.");
  return staff;
}
