/**
 * Admin: approve or decline a pending booking request.
 *
 * POST { id, action: "approve" | "decline", reason? }
 *  - approve → status "confirmed", send owner lead (+.ics) + customer confirm.
 *  - decline → status "declined", send customer decline email. Slot frees up
 *    because the overlap constraint only covers pending/confirmed.
 */
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import type { BookingRow } from "@/lib/supabase";
import {
  emailBookingFromRow,
  icsFromRow,
} from "@/lib/booking-email";
import {
  sendOwnerLeadEmail,
  sendCustomerConfirmationEmail,
  sendCustomerDeclinedEmail,
} from "@/lib/email";

export const dynamic = "force-dynamic";

const BOOKING_COLS =
  "id, created_at, service_id, service_name, vehicle, addons, location_type, start_at, end_at, duration_minutes, name, email, phone, address, notes, status, reviewed_at, reviewed_by, decline_reason, source, customer_id";

export async function POST(request: Request) {
  const admin = await requireAdminApi();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!supabaseConfigured) {
    return NextResponse.json(
      { error: "Database not configured." },
      { status: 503 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  const action = body.action === "decline" ? "decline" : "approve";
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";

  if (!id) {
    return NextResponse.json({ error: "Missing booking id." }, { status: 400 });
  }

  const supabase = getSupabase();

  // Load the request and make sure it's still pending.
  const { data: existing, error: loadErr } = await supabase
    .from("bookings")
    .select(BOOKING_COLS)
    .eq("id", id)
    .maybeSingle<BookingRow>();
  if (loadErr || !existing) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }
  if (existing.status !== "pending") {
    return NextResponse.json(
      { error: `This request was already ${existing.status}.` },
      { status: 409 },
    );
  }

  const nowIso = new Date().toISOString();

  if (action === "approve") {
    const { data: updated, error } = await supabase
      .from("bookings")
      .update({
        status: "confirmed",
        reviewed_at: nowIso,
        reviewed_by: admin.userId,
      })
      .eq("id", id)
      .eq("status", "pending")
      .select(BOOKING_COLS)
      .maybeSingle<BookingRow>();

    if (error || !updated) {
      console.error("approve failed", error);
      return NextResponse.json(
        { error: "Could not approve. Please try again." },
        { status: 500 },
      );
    }

    // Bump the customer's booking count.
    if (updated.customer_id) {
      await incrementCustomerBookings(supabase, updated.customer_id);
    }

    const emailBooking = emailBookingFromRow(updated);
    const ics = icsFromRow(updated);
    try {
      await Promise.all([
        sendOwnerLeadEmail({ booking: emailBooking, ics }),
        sendCustomerConfirmationEmail({ booking: emailBooking, ics }),
      ]);
    } catch (err) {
      console.error("approval emails failed", err);
    }

    return NextResponse.json({ ok: true, status: "confirmed" });
  }

  // Decline.
  const { data: updated, error } = await supabase
    .from("bookings")
    .update({
      status: "declined",
      reviewed_at: nowIso,
      reviewed_by: admin.userId,
      decline_reason: reason || null,
    })
    .eq("id", id)
    .eq("status", "pending")
    .select(BOOKING_COLS)
    .maybeSingle<BookingRow>();

  if (error || !updated) {
    console.error("decline failed", error);
    return NextResponse.json(
      { error: "Could not decline. Please try again." },
      { status: 500 },
    );
  }

  const emailBooking = emailBookingFromRow(updated);
  try {
    await sendCustomerDeclinedEmail({ booking: emailBooking, reason });
  } catch (err) {
    console.error("decline email failed", err);
  }

  return NextResponse.json({ ok: true, status: "declined" });
}

/** Increment a customer's total_bookings counter (best-effort). */
async function incrementCustomerBookings(
  supabase: ReturnType<typeof getSupabase>,
  customerId: string,
) {
  const { data } = await supabase
    .from("customers")
    .select("total_bookings")
    .eq("id", customerId)
    .maybeSingle<{ total_bookings: number }>();
  const next = (data?.total_bookings ?? 0) + 1;
  await supabase
    .from("customers")
    .update({ total_bookings: next })
    .eq("id", customerId);
}
