/**
 * Admin: block off time (days off / breaks) so the public calendar can't book it.
 *
 *  POST   { date, startMinutes, endMinutes, reason? }   → create a block
 *  DELETE { id }                                         → remove a block
 */
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { calgaryWallToUtc } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const admin = await requireAdminApi();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!supabaseConfigured) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const date = typeof body.date === "string" ? body.date.trim() : "";
  const startMinutes = Number(body.startMinutes);
  const endMinutes = Number(body.endMinutes);
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Pick a date." }, { status: 400 });
  }
  if (
    !Number.isFinite(startMinutes) ||
    !Number.isFinite(endMinutes) ||
    endMinutes <= startMinutes
  ) {
    return NextResponse.json(
      { error: "End time must be after the start time." },
      { status: 400 },
    );
  }

  const startUtc = calgaryWallToUtc(date, startMinutes);
  const endUtc = calgaryWallToUtc(date, endMinutes);

  const { error } = await getSupabase().from("blocked_times").insert({
    start_at: startUtc.toISOString(),
    end_at: endUtc.toISOString(),
    reason: reason || null,
    created_by: admin.userId,
  });
  if (error) {
    console.error("block insert failed", error);
    return NextResponse.json({ error: "Could not save block." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const admin = await requireAdminApi();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!supabaseConfigured) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const id = typeof body.id === "string" ? body.id : "";
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });

  const { error } = await getSupabase().from("blocked_times").delete().eq("id", id);
  if (error) {
    console.error("block delete failed", error);
    return NextResponse.json({ error: "Could not remove block." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
