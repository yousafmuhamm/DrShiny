import { NextResponse } from "next/server";
import {
  getTier,
  priceCents,
  vehicleSizes,
  type BookingMetadata,
} from "@/lib/booking";
import { createAuthorization } from "@/lib/booking-store";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const date = str(body.date);
  const slot = str(body.slot);
  const tierId = str(body.tierId);
  const vehicle = str(body.vehicle);
  const name = str(body.name);
  const email = str(body.email);
  const phone = str(body.phone);
  const address = str(body.address);
  const notes = str(body.notes);
  const calendlyEventUri = str(body.calendlyEventUri);
  const calendlyInviteeUri = str(body.calendlyInviteeUri);

  const tier = getTier(tierId);
  const validVehicle = vehicleSizes.some((v) => v.id === vehicle);

  if (!tier || !validVehicle) {
    return NextResponse.json(
      { error: "Please choose a service and vehicle size." },
      { status: 400 },
    );
  }
  if (!calendlyEventUri || !slot) {
    return NextResponse.json(
      { error: "Please pick a time slot in the scheduler first." },
      { status: 400 },
    );
  }
  if (!name || !email || !phone) {
    return NextResponse.json(
      { error: "Name, email and phone are required." },
      { status: 400 },
    );
  }

  const amountCents = priceCents(tierId, vehicle as never);
  const metadata: BookingMetadata = {
    app: "drshiny",
    date,
    slot,
    tierId,
    tierName: tier.name,
    vehicle,
    name,
    email,
    phone,
    address,
    notes,
    calendlyEventUri,
    calendlyInviteeUri,
  };

  try {
    const { intentId, clientSecret, demo } = await createAuthorization({
      amountCents,
      metadata,
    });
    return NextResponse.json({ intentId, clientSecret, demo, amountCents });
  } catch (err) {
    console.error("create-intent failed", err);
    return NextResponse.json(
      { error: "Could not start payment. Please try again." },
      { status: 500 },
    );
  }
}
