import { NextResponse } from "next/server";
import {
  addons,
  availableDates,
  bookingDurationMinutes,
  candidateStartMinutes,
  estimateTotalCents,
  formatDate,
  getTier,
  hasEstimatedTotal,
  locationTypes,
  minutesToTimeLabel,
  vehicleSizes,
  type VehicleSize,
} from "@/lib/booking";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { calgaryWallToUtc } from "@/lib/time";
import { buildIcs } from "@/lib/ics";
import {
  sendCustomerConfirmationEmail,
  sendOwnerLeadEmail,
  OWNER_EMAIL,
  type EmailBooking,
} from "@/lib/email";
import { shopAddress } from "@/lib/site";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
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
  const addonIds = Array.isArray(body.addonIds)
    ? (body.addonIds as unknown[]).map((v) => String(v)).filter((id) =>
        addons.some((a) => a.id === id),
      )
    : [];

  const tier = getTier(tierId);
  const location = locationTypes.find((l) => l.id === locationType);

  if (!tier || !vehicleSizes.some((v) => v.id === vehicle)) {
    return NextResponse.json(
      { error: "Please choose a service and vehicle size." },
      { status: 400 },
    );
  }
  if (!location) {
    return NextResponse.json(
      { error: "Please choose a location option." },
      { status: 400 },
    );
  }
  if (!availableDates().includes(date)) {
    return NextResponse.json(
      { error: "That date is outside the booking window." },
      { status: 400 },
    );
  }

  const durationMinutes = bookingDurationMinutes(tierId, addonIds);
  if (!candidateStartMinutes(durationMinutes).includes(startMinutes)) {
    return NextResponse.json(
      { error: "That start time isn't available for this service." },
      { status: 400 },
    );
  }
  if (!name || !phone) {
    return NextResponse.json(
      { error: "Name and phone are required." },
      { status: 400 },
    );
  }
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }
  if (location.requiresAddress && !address) {
    return NextResponse.json(
      { error: "A service address is required for mobile bookings." },
      { status: 400 },
    );
  }

  const startUtc = calgaryWallToUtc(date, startMinutes);
  const endUtc = new Date(startUtc.getTime() + durationMinutes * 60000);
  if (startUtc.getTime() <= Date.now()) {
    return NextResponse.json(
      { error: "That time has already passed. Pick another slot." },
      { status: 400 },
    );
  }

  const totalCents = estimateTotalCents(tierId, vehicle, addonIds);
  const totalIsEstimate = hasEstimatedTotal(addonIds);
  const vehicleLabel = vehicleSizes.find((v) => v.id === vehicle)?.label ?? vehicle;
  const addonLabels = addonIds.map(
    (id) => addons.find((a) => a.id === id)?.label ?? id,
  );
  const whenLabel = `${formatDate(date)}, ${minutesToTimeLabel(startMinutes)}`;
  const resolvedAddress = location.requiresAddress ? address : shopAddress;

  let bookingId = "";

  if (supabaseConfigured) {
    const supabase = getSupabase();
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
      })
      .select("id")
      .single();

    if (error) {
      // 23P01 = exclusion-constraint violation → the slot was just taken.
      if (error.code === "23P01") {
        return NextResponse.json(
          { error: "That time was just booked — please pick another slot." },
          { status: 409 },
        );
      }
      console.error("booking insert failed", error);
      return NextResponse.json(
        { error: "Could not save your booking. Please try again." },
        { status: 500 },
      );
    }
    bookingId = data.id as string;
  }

  // Build emails + calendar invite. Failures here must not fail the booking.
  const emailBooking: EmailBooking = {
    serviceName: tier.name,
    vehicleLabel,
    addonLabels,
    locationLabel: location.label,
    whenLabel,
    durationMinutes,
    totalCents,
    totalIsEstimate,
    name,
    email,
    phone,
    address: resolvedAddress,
    notes: notes || undefined,
  };

  const ics = buildIcs({
    uid: `${bookingId || startUtc.getTime()}@drshiny`,
    start: startUtc,
    end: endUtc,
    summary: `Dr. Shiny — ${tier.name} (${vehicleLabel})`,
    description: [
      `Service: ${tier.name} (${vehicleLabel})`,
      addonLabels.length ? `Add-ons: ${addonLabels.join(", ")}` : "",
      `Location: ${location.label}`,
      `Customer: ${name} · ${phone} · ${email}`,
      resolvedAddress ? `Address: ${resolvedAddress}` : "",
      notes ? `Notes: ${notes}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
    location: resolvedAddress,
    organizerEmail: OWNER_EMAIL,
    attendeeEmail: email,
  });

  try {
    await Promise.all([
      sendOwnerLeadEmail({ booking: emailBooking, ics }),
      sendCustomerConfirmationEmail({ booking: emailBooking, ics }),
    ]);
  } catch (err) {
    console.error("booking emails failed", err);
  }

  return NextResponse.json({
    ok: true,
    id: bookingId || null,
    demo: !supabaseConfigured,
  });
}
