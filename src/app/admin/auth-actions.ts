"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { assertStaff, STAFF_TAG } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { friendlyPasswordError, passwordProblem } from "@/lib/password";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createPublicClient } from "@/lib/supabase/public";
import { createSessionClient } from "@/lib/supabase/server";

const GENERIC = "Wrong email or password.";

export async function login(_: unknown, formData: FormData): Promise<{ error: string } | undefined> {
  if (!isSupabaseConfigured()) return { error: "Supabase is not configured yet (.env.local)." };
  const parsed = z
    .object({ email: z.string().trim().email(), password: z.string().min(1).max(200) })
    .safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: GENERIC };

  const ip = clientIp(await headers());
  const ok =
    (await rateLimit(`login:ip:${ip}`, 10, 15 * 60_000)) &&
    (await rateLimit(`login:email:${parsed.data.email.toLowerCase()}`, 5, 15 * 60_000));
  if (!ok) return { error: "Too many attempts. Please wait 15 minutes and try again." };

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { error: GENERIC };

  // Must be an active staff member, otherwise sign straight back out.
  const { data: staff } = await supabase
    .from("staff_members")
    .select("is_active, role")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (!staff?.is_active) {
    await supabase.auth.signOut();
    return { error: GENERIC };
  }
  await supabase.rpc("touch_last_login");
  // Clear any cached/prefetched admin pages in this browser from a previous login.
  updateTag(STAFF_TAG);
  redirect("/admin/menu");
}

export async function logout() {
  if (isSupabaseConfigured()) {
    const supabase = await createSessionClient();
    await supabase.auth.signOut();
  }
  // Remove all cached/prefetched admin pages from this browser.
  updateTag(STAFF_TAG);
  redirect("/admin/login");
}

/**
 * Change the logged-in staff member's own password (My Account page).
 *
 * 1. Checks the form rules again (lib/password.ts).
 * 2. Verifies the CURRENT password with a separate, throwaway login, so a
 *    wrong current password is refused whatever the Supabase settings are.
 * 3. Saves the new password, also passing the current one (Supabase checks it
 *    too when "Require current password when updating" is on).
 * 4. Logs out every OTHER device; this one stays logged in.
 */
export async function changePassword(input: { current: string; next: string; confirm: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const staff = await assertStaff();
    if (!staff.canManageAccount) return { ok: false, error: "This account can't change its password here. Please ask the owner." };
    const data = { current: String(input?.current ?? ""), next: String(input?.next ?? ""), confirm: String(input?.confirm ?? "") };
    const problem = passwordProblem(data);
    if (problem) return { ok: false, error: problem };

    const ip = clientIp(await headers());
    const allowed = (await rateLimit(`pw:user:${staff.userId}`, 5, 15 * 60_000)) && (await rateLimit(`pw:ip:${ip}`, 10, 15 * 60_000));
    if (!allowed) return { ok: false, error: "Too many attempts. Please wait 15 minutes and try again." };

    const supabase = await createSessionClient();
    const { data: me } = await supabase.auth.getUser();
    const email = me.user?.email;
    if (!me.user || me.user.id !== staff.userId || !email) return { ok: false, error: "Please log in again." };

    // throwaway client: doesn't touch this browser's login cookies
    const check = createPublicClient();
    const { error: wrong } = await check.auth.signInWithPassword({ email, password: data.current });
    if (wrong) return { ok: false, error: "Your current password is wrong." };
    await check.auth.signOut({ scope: "local" });

    const { error } = await supabase.auth.updateUser({ password: data.next, current_password: data.current });
    if (error) return { ok: false, error: friendlyPasswordError(error) };

    // other phones/computers have to log in again with the new password
    const { error: othersError } = await supabase.auth.signOut({ scope: "others" });
    if (othersError) console.error("Password changed, but other devices could not be logged out:", othersError.message);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong" };
  }
}
