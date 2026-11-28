import { isSupabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Daily keep-alive for the free Supabase plan, which pauses a project after
 * about a week without database activity. The public menu is cached, so
 * customer visits don't touch the database; this does one tiny read a day.
 *
 * Called by Vercel Cron (see vercel.json). Vercel sends
 * "Authorization: Bearer <CRON_SECRET>"; anyone else gets 401.
 * Read-only: it never changes anything.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  // reading the request header also makes this run fresh on every call (never cached)
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "Not allowed" }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return Response.json({ ok: false, error: "Supabase is not configured" }, { status: 500 });
  }

  const startedAt = Date.now();
  const { error } = await createPublicClient().from("settings").select("id").limit(1);
  if (error) {
    console.error("Supabase keep-alive failed:", error.message);
    return Response.json({ ok: false, error: "Database did not respond" }, { status: 503 });
  }
  console.log(`Supabase keep-alive OK (${Date.now() - startedAt} ms)`);
  return Response.json({ ok: true, checkedAt: new Date().toISOString() });
}
