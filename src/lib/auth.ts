import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isSupabaseConfigured } from "./env";
import { createSessionClient } from "./supabase/server";
import type { StaffRole } from "./types";

export type Staff = { userId: string; name: string; email: string | null; role: StaffRole };

/** The logged-in, active staff member, or null. Verifies the JWT (getClaims), then the staff table. */
export async function getStaff(): Promise<Staff | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;
  const { data: row } = await supabase
    .from("staff_members")
    .select("user_id, name, email, role, is_active")
    .eq("user_id", userId)
    .maybeSingle();
  if (!row || !row.is_active) return null;
  return { userId, name: row.name, email: row.email, role: row.role as StaffRole };
}

export async function requireStaff(): Promise<Staff> {
  // Admin pages are always rendered per request. Supabase checks the login
  // token's expiry with the current time, which Next.js won't allow while
  // prerendering, so stop prerendering here.
  await connection();
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  return staff;
}

/** OWNER-only pages: STAFF are sent to the orders screen. */
export async function requireOwner(): Promise<Staff> {
  const staff = await requireStaff();
  if (staff.role !== "OWNER") redirect("/admin/orders");
  return staff;
}

/** For server actions: throw instead of redirecting. */
export async function assertStaff(): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) throw new Error("Please log in again.");
  return staff;
}

export async function assertOwner(): Promise<Staff> {
  const staff = await assertStaff();
  if (staff.role !== "OWNER") throw new Error("Only the owner can do this.");
  return staff;
}
