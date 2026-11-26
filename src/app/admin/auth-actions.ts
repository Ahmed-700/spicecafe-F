"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { STAFF_TAG } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { clientIp, rateLimit } from "@/lib/rate-limit";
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
  redirect(staff.role === "OWNER" ? "/admin" : "/admin/orders");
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
