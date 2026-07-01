/**
 * Admin: create a manual booking (confirmed immediately) and reschedule an
 * existing booking.
 *
 *  POST   { ...bookingFields }            → create confirmed booking
 *  PATCH  { id, date, startMinutes }      → reschedule (new start, same duration)
 */
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import type { BookingRow } from "@/lib/supabase";
import {
  availableDates,
  candidateStartMinutes,
  locationTypes,
  type VehicleSize,
} from "@/lib/booking";
import { serviceDurationMinutes } from "@/lib/site";
import { calgaryWallToUtc } from "@/lib/time";
import { upsertCustomerForBooking } from "@/lib/admin-data";
import { activePricing } from "@/lib/pricing-config";
import { getPricingConfig } from "@/lib/pricing-data";
import {
  emailBookingFromRow,
  icsFromRow,
} from "@/lib/booking-email";
import {
  sendCustomerConfirmationEmail,
  sendCustomerRescheduledEmail,
} from "@/lib/email";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BOOKING_COLS =
  "id, created_at, service_id, service_name, vehicle, addons, location_type, start_at, end_at, duration_minutes, name, email, phone, address, notes, status, reviewed_at, reviewed_by, decline_reason, source, customer_id";

const conflict = () =>
  NextResponse.json(
    { error: "That time overlaps another booking or a blocked period." },
    { status: 409 },
  );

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

  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const tierId = str(body.tierId);
  const vehicle = str(body.vehicle) as VehicleSize;
  const locationType = str(body.locationType);
  const date = str(body.date);
  const startMinutes = Number(body.startMinutes);
  const name = str(body.name);
  const email = str(body.email);
  const phone = str(body.phone);
  const address = str(body.address);
  const notes = str(body.notes);
  const notify = body.notify !== false;
  const pricing = activePricing(await getPricingConfig());
  const addonIds = Array.isArray(body.addonIds)
    ? (body.addonIds as unknown[])
        .map((v) => String(v))
        .filter((id) => pricing.addons.some((a) => a.id === id))
    : [];

  const tier = pricing.services.find((service) => service.id === tierId);
  const location = locationTypes.find((l) => l.id === locationType);
  if (!tier || !pricing.vehicleSizes.some((v) => v.id === vehicle)) {
    return NextResponse.json(
      { error: "Choose a service and vehicle size." },
      { status: 400 },
    );
  }
  if (!location) {
    return NextResponse.json({ error: "Choose a location option." }, { status: 400 });
  }
  if (!availableDates().includes(date)) {
    return NextResponse.json(
      { error: "That date is outside the booking window." },
      { status: 400 },
    );
  }
  const durationMinutes =
    serviceDurationMinutes(tier, vehicle) +
    addonIds.reduce((sum, id) => {
      const addon = pricing.addons.find((a) => a.id === id);
      return sum + (addon?.addMinutes ?? 0);
    }, 0);
  if (!candidateStartMinutes(durationMinutes).includes(startMinutes)) {
    return NextResponse.json(
      { error: "That start time isn't valid for this service." },
      { status: 400 },
    );
  }
  if (!name || !phone) {
    return NextResponse.json({ error: "Name and phone are required." }, { status: 400 });
  }
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  }

  const startUtc = calgaryWallToUtc(date, startMinutes);
  const endUtc = new Date(startUtc.getTime() + durationMinutes * 60000);

  const supabase = getSupabase();
  if (await rangeBlocked(supabase, startUtc, endUtc)) return conflict();

  const customerId = await upsertCustomerForBooking({ email, name, phone });

  const { data, error } = await supabase
    .from("bookings")
    .insert({
      service_id: tierId,
      service_name: tier.name,
      vehicle,
      addons: addonIds,
      location_type: locationType,
      start_at: startUtc.toISOString(),
      end_at: endUtc.toISOString(),
      duration_minutes: durationMinutes,
      name,
      email,
      phone,
      address: location.requiresAddress ? address : null,
      notes: notes || null,
      status: "confirmed",
      source: "admin",
      reviewed_at: new Date().toISOString(),
      reviewed_by: admin.userId,
      customer_id: customerId,
    })
    .select(BOOKING_COLS)
    .single();

  if (error) {
    if (error.code === "23P01") return conflict();
    console.error("admin booking insert failed", error);
    return NextResponse.json({ error: "Could not save booking." }, { status: 500 });
  }

  const row = data as BookingRow;
  if (customerId) await bumpCustomer(supabase, customerId);

  if (notify) {
    try {
      await sendCustomerConfirmationEmail({
        booking: emailBookingFromRow(row),
        ics: icsFromRow(row),
      });
    } catch (err) {
      console.error("admin booking email failed", err);
    }
  }

  return NextResponse.json({ ok: true, id: row.id });
}

export async function PATCH(request: Request) {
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
  const date = typeof body.date === "string" ? body.date.trim() : "";
  const startMinutes = Number(body.startMinutes);
  const notify = body.notify !== false;
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });

  const supabase = getSupabase();
  const { data: existing, error: loadErr } = await supabase
    .from("bookings")
    .select(BOOKING_COLS)
    .eq("id", id)
    .maybeSingle<BookingRow>();
  if (loadErr || !existing) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }
  if (existing.status === "declined" || existing.status === "cancelled") {
    return NextResponse.json(
      { error: "Can't reschedule a declined or cancelled booking." },
      { status: 409 },
    );
  }

  const duration = existing.duration_minutes;
  if (!availableDates().includes(date)) {
    return NextResponse.json(
      { error: "That date is outside the booking window." },
      { status: 400 },
    );
  }
  if (!candidateStartMinutes(duration).includes(startMinutes)) {
    return NextResponse.json(
      { error: "That start time isn't valid for this service." },
      { status: 400 },
    );
  }

  const startUtc = calgaryWallToUtc(date, startMinutes);
  const endUtc = new Date(startUtc.getTime() + duration * 60000);
  if (await rangeBlocked(supabase, startUtc, endUtc)) return conflict();

  const { data, error } = await supabase
    .from("bookings")
    .update({
      start_at: startUtc.toISOString(),
      end_at: endUtc.toISOString(),
    })
    .eq("id", id)
    .select(BOOKING_COLS)
    .single();

  if (error) {
    if (error.code === "23P01") return conflict();
    console.error("reschedule failed", error);
    return NextResponse.json({ error: "Could not reschedule." }, { status: 500 });
  }

  const row = data as BookingRow;
  if (notify && row.status === "confirmed") {
    try {
      await sendCustomerRescheduledEmail({
        booking: emailBookingFromRow(row),
        ics: icsFromRow(row),
      });
    } catch (err) {
      console.error("reschedule email failed", err);
    }
  }

  return NextResponse.json({ ok: true, id: row.id });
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

  // Cancelling frees the slot (the overlap constraint only covers
  // pending/confirmed) while preserving the row for history.
  const { error } = await getSupabase()
    .from("bookings")
    .update({
      status: "cancelled",
      reviewed_at: new Date().toISOString(),
      reviewed_by: admin.userId,
    })
    .eq("id", id)
    .in("status", ["pending", "confirmed"]);

  if (error) {
    console.error("cancel failed", error);
    return NextResponse.json({ error: "Could not cancel." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, status: "cancelled" });
}

/** True if [start,end) overlaps a blocked period (the bookings overlap is
 *  enforced by the DB constraint; this covers blocked_times). */
async function rangeBlocked(
  supabase: ReturnType<typeof getSupabase>,
  start: Date,
  end: Date,
): Promise<boolean> {
  const { data } = await supabase
    .from("blocked_times")
    .select("id")
    .lt("start_at", end.toISOString())
    .gt("end_at", start.toISOString())
    .limit(1);
  return (data ?? []).length > 0;
}

async function bumpCustomer(
  supabase: ReturnType<typeof getSupabase>,
  customerId: string,
) {
  const { data } = await supabase
    .from("customers")
    .select("total_bookings")
    .eq("id", customerId)
    .maybeSingle<{ total_bookings: number }>();
  await supabase
    .from("customers")
    .update({ total_bookings: (data?.total_bookings ?? 0) + 1 })
    .eq("id", customerId);
}
