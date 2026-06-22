/**
 * Cron: auto-expire stale pending booking requests.
 *
 * A pending booking holds its time slot (DB exclusion constraint). This job is
 * the backstop that frees slots a spam-fill would otherwise hold indefinitely —
 * the front-line defense is the rate limit + Turnstile on POST /api/booking.
 *
 * Default TTL is generous (24h) so genuine requests stay held until the owner
 * reviews them; lower PENDING_TTL_MINUTES if you review faster and want spam to
 * self-heal sooner.
 *
 * Auth: Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`. When CRON_SECRET
 * is unset the route refuses to run (so it can't be triggered anonymously).
 */
import { NextResponse } from "next/server";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const DEFAULT_TTL_MINUTES = 1440; // 24h

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!supabaseConfigured) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const ttlMinutes =
    Number(process.env.PENDING_TTL_MINUTES) || DEFAULT_TTL_MINUTES;
  const cutoff = new Date(Date.now() - ttlMinutes * 60_000).toISOString();

  const { data, error } = await getSupabase()
    .from("bookings")
    .update({
      status: "declined",
      decline_reason: "Auto-expired (no review within window)",
      reviewed_at: new Date().toISOString(),
    })
    .eq("status", "pending")
    .lt("created_at", cutoff)
    .select("id");

  if (error) {
    console.error("expire-pending failed", error);
    return NextResponse.json({ error: "Update failed." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, expired: data?.length ?? 0 });
}
