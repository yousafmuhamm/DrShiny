import { NextResponse } from "next/server";
import {
  availableDates,
  candidateStartMinutes,
  formatDate,
  locationTypes,
  minutesToTimeLabel,
  type VehicleSize,
} from "@/lib/booking";
import { activePricing } from "@/lib/pricing-config";
import { getPricingConfig } from "@/lib/pricing-data";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { calgaryWallToUtc } from "@/lib/time";
import {
  sendCustomerRequestReceivedEmail,
  sendOwnerNewRequestEmail,
  type EmailBooking,
} from "@/lib/email";
import { upsertCustomerForBooking } from "@/lib/admin-data";
import { shopAddress, serviceDurationMinutes } from "@/lib/site";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { verifyTurnstile } from "@/lib/turnstile";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Accept any phone with 10–15 digits once separators/country code are stripped. */
function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

export async function POST(request: Request) {
  // ── Abuse guards (before any DB write or email) ──────────────────────────
  // A pending booking holds the time slot, so an unthrottled endpoint lets an
  // attacker occupy the whole calendar and spam emails. Two layers: a per-IP
  // rate limit and a Turnstile CAPTCHA token (both no-op until configured).
  const ip = clientIp(request);
  const burst = rateLimit(`booking:burst:${ip}`, 5, 60_000); // 5 / minute
  const hourly = rateLimit(`booking:hour:${ip}`, 20, 60 * 60_000); // 20 / hour
  if (!burst.ok || !hourly.ok) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.max(burst.retryAfterSeconds, hourly.retryAfterSeconds)),
        },
      },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const turnstileToken =
    typeof body.turnstileToken === "string" ? body.turnstileToken : undefined;
  if (!(await verifyTurnstile(turnstileToken, ip))) {
    return NextResponse.json(
      { error: "Could not verify you're human. Please refresh and try again." },
      { status: 400 },
    );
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
    ? (body.addonIds as unknown[]).map((v) => String(v))
    : [];

  const pricing = activePricing(await getPricingConfig());
  const tier = pricing.services.find((s) => s.id === tierId);
  const location = locationTypes.find((l) => l.id === locationType);
  const selectedAddons = addonIds
    .map((id) => pricing.addons.find((a) => a.id === id))
    .filter((addon): addon is (typeof pricing.addons)[number] => Boolean(addon));
  const validAddonIds = selectedAddons.map((addon) => addon.id);

  if (!tier || !pricing.vehicleSizes.some((v) => v.id === vehicle)) {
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

  const durationMinutes =
    serviceDurationMinutes(tier, vehicle) +
    selectedAddons.reduce((sum, addon) => sum + addon.addMinutes, 0);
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
  if (!isValidPhone(phone)) {
    return NextResponse.json(
      { error: "Please enter a valid phone number." },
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

  const totalCents =
    tier.prices[vehicle] * 100 +
    selectedAddons.reduce((sum, addon) => sum + (addon.priceCents ?? 0), 0);
  const totalIsEstimate = selectedAddons.some(
    (addon) => addon.priceType === "from" || addon.priceType === "quote",
  );
  const vehicleLabel =
    pricing.vehicleSizes.find((v) => v.id === vehicle)?.label ?? vehicle;
  const addonLabels = selectedAddons.map((addon) => addon.label);
  const whenLabel = `${formatDate(date)}, ${minutesToTimeLabel(startMinutes)}`;
  const resolvedAddress = location.requiresAddress ? address : shopAddress;

  let bookingId = "";

  if (supabaseConfigured) {
    const supabase = getSupabase();

    // Link (or create) the customer profile so the CRM has history.
    const customerId = await upsertCustomerForBooking({
      email,
      name,
      phone,
    });

    const { data, error } = await supabase
      .from("bookings")
      .insert({
        service_id: tierId,
        service_name: tier.name,
        vehicle,
        addons: validAddonIds,
        location_type: locationType,
        start_at: startUtc.toISOString(),
        end_at: endUtc.toISOString(),
        duration_minutes: durationMinutes,
        name,
        email,
        phone,
        address: location.requiresAddress ? address : null,
        notes: notes || null,
        status: "pending",
        source: "web",
        customer_id: customerId,
      })
      .select("id")
      .single();

    if (error) {
      // 23P01 = exclusion-constraint violation → the slot was just taken.
      if (error.code === "23P01") {
        return NextResponse.json(
          { error: "That time was just requested — please pick another slot." },
          { status: 409 },
        );
      }
      console.error("booking insert failed", error);
      return NextResponse.json(
        { error: "Could not save your request. Please try again." },
        { status: 500 },
      );
    }
    bookingId = data.id as string;
  }

  // A request notification to owner + customer. Failures must not fail the
  // request. No calendar invite yet — that's sent when the owner approves.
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

  try {
    await Promise.all([
      sendOwnerNewRequestEmail({ booking: emailBooking }),
      sendCustomerRequestReceivedEmail({ booking: emailBooking }),
    ]);
  } catch (err) {
    console.error("request emails failed", err);
  }

  return NextResponse.json({
    ok: true,
    id: bookingId || null,
    pending: true,
    demo: !supabaseConfigured,
  });
}
